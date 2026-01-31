/* eslint-disable @typescript-eslint/no-explicit-any */
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Time in ms before a user is considered offline
export const HEARTBEAT_THRESHOLD = 10000; // 10 seconds

// Helper to get authenticated user (supports dev auth)
async function getAuthenticatedUser(ctx: any, devToken?: string) {
  if (devToken) {
    return await ctx.db
      .query("users")
      .withIndex("by_token", (q: any) => q.eq("tokenIdentifier", devToken))
      .unique();
  }
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return await ctx.db
    .query("users")
    .withIndex("by_token", (q: any) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
}

// Send heartbeat / update cursor
export const updatePresence = mutation({
  args: {
    devToken: v.optional(v.string()),
    isDrawing: v.boolean(),
    currentX: v.optional(v.number()),
    currentY: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user?.pairId) return;

    // Check if presence record exists
    const existing = await ctx.db
      .query("presence")
      .withIndex("by_user", (q: any) => q.eq("userId", user._id))
      .unique();

    const data = {
      userId: user._id,
      pairId: user.pairId,
      lastActive: Date.now(),
      isDrawing: args.isDrawing,
      currentX: args.currentX,
      currentY: args.currentY,
    };

    if (existing) {
      await ctx.db.patch(existing._id, data);
    } else {
      await ctx.db.insert("presence", data);
    }
  },
});

// Get partner's presence
export const getPartnerPresence = query({
  args: { devToken: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user?.pairId) return null;

    const pair: any = await ctx.db.get(user.pairId);
    if (!pair) return null;

    const partnerId = pair.user1Id === user._id ? pair.user2Id : pair.user1Id;
    if (!partnerId) return null;

    const presence = await ctx.db
      .query("presence")
      .withIndex("by_user", (q: any) => q.eq("userId", partnerId))
      .unique();

    if (!presence) return null;

    // Check if online
    const isOnline = Date.now() - presence.lastActive < HEARTBEAT_THRESHOLD;

    return {
      ...presence,
      isOnline,
    };
  },
});

// Send a drawing stroke
export const sendStroke = mutation({
  args: {
    devToken: v.optional(v.string()),
    points: v.array(v.number()),
    color: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user?.pairId) return;

    // Keep strokes ephemeral - maybe clean up old ones?
    // For now just insert
    await ctx.db.insert("strokes", {
      userId: user._id,
      pairId: user.pairId,
      points: args.points,
      color: args.color,
      timestamp: Date.now(),
    });
  },
});

// Get recent strokes (last 5 seconds)
export const getRecentStrokes = query({
  args: { devToken: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user?.pairId) return [];

    const fiveSecondsAgo = Date.now() - 5000;

    const strokes = await ctx.db
      .query("strokes")
      .withIndex("by_pair_time", (q: any) => 
        q.eq("pairId", user.pairId).gt("timestamp", fiveSecondsAgo)
      )
      .collect();

    return strokes;
  },
});

// Cleanup old strokes and presence (cron candidate)
export const cleanupEphemeral = mutation({
  args: {},
  handler: async (ctx) => {
    const tenSecondsAgo = Date.now() - 10000;
    
    // Cleanup strokes
    const oldStrokes = await ctx.db
      .query("strokes")
      .filter((q: any) => q.lt(q.field("timestamp"), tenSecondsAgo))
      .collect();
      
    for (const s of oldStrokes) {
      await ctx.db.delete(s._id);
    }
    
    // Cleanup old presence (maybe > 1 hour)
    const oneHourAgo = Date.now() - 3600000;
    const oldPresence = await ctx.db
      .query("presence")
      .filter((q: any) => q.lt(q.field("lastActive"), oneHourAgo))
      .collect();
      
    for (const p of oldPresence) {
      await ctx.db.delete(p._id);
    }
  },
});
