/* eslint-disable @typescript-eslint/no-explicit-any */
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Helper to get authenticated user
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

// Get the current shared moment
export const getMoment = query({
  args: { devToken: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user?.pairId) return null;

    const moment = await ctx.db
      .query("moments")
      .withIndex("by_pair", (q: any) => q.eq("pairId", user.pairId))
      .order("desc")
      .first();

    if (!moment) return null;

    // Generate signed URL if we had real storage
    // For MVP/Dev, just return the URL directly or a placeholder
    return {
      ...moment,
      // url: await ctx.storage.getUrl(moment.storageId), 
      // mocking url for now since we don't have real storage yet
      url: moment.imageUrl, 
    };
  },
});

// Upload a new moment
export const uploadMoment = mutation({
  args: {
    devToken: v.optional(v.string()),
    storageId: v.string(),
    imageUrl: v.string(),
    caption: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user?.pairId) throw new Error("Not paired");

    // Delete old moments for this pair (only 1 allowed)
    const oldMoments = await ctx.db
      .query("moments")
      .withIndex("by_pair", (q: any) => q.eq("pairId", user.pairId))
      .collect();

    for (const m of oldMoments) {
      await ctx.db.delete(m._id);
    }

    await ctx.db.insert("moments", {
      pairId: user.pairId,
      userId: user._id,
      storageId: args.storageId,
      imageUrl: args.imageUrl,
      caption: args.caption,
      timestamp: Date.now(),
    });
  },
});
