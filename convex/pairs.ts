/* eslint-disable @typescript-eslint/no-explicit-any */
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Helper to get user from dev token or real auth
async function getAuthenticatedUser(ctx: any, devToken?: string): Promise<any> {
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

// Generate a random 6-character alphanumeric code
function createPairCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Get current pair for user
export const getCurrentPair = query({
  args: { devToken: v.optional(v.string()) },
  handler: async (ctx, args): Promise<any> => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user?.pairId) return null;

    const pair: any = await ctx.db.get(user.pairId);
    if (!pair || !pair.isActive) return null;

    const partnerId = pair.user1Id === user._id ? pair.user2Id : pair.user1Id;
    const partner = partnerId ? await ctx.db.get(partnerId) : null;

    return {
      pair,
      partner,
      currentUser: user,
    };
  },
});

// Get pending pair code
export const getPendingPairCode = query({
  args: { devToken: v.optional(v.string()) },
  handler: async (ctx, args): Promise<any> => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user) return null;

    const pendingPair = await ctx.db
      .query("pairs")
      .withIndex("by_user1", (q: any) => q.eq("user1Id", user._id))
      .filter((q: any) => q.eq(q.field("user2Id"), undefined))
      .first();

    if (!pendingPair) return null;
    if (pendingPair.codeExpiresAt < Date.now()) return null;

    return {
      pairCode: pendingPair.pairCode,
      expiresAt: pendingPair.codeExpiresAt,
    };
  },
});

// Generate a new pair code
export const generatePairCode = mutation({
  args: { devToken: v.optional(v.string()) },
  handler: async (ctx, args): Promise<any> => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user) throw new Error("Not authenticated");

    if (user.pairId) {
      const existingPair: any = await ctx.db.get(user.pairId);
      if (existingPair?.isActive && existingPair.user2Id) {
        throw new Error("Already paired with a partner");
      }
    }

    const existingPendingPairs = await ctx.db
      .query("pairs")
      .withIndex("by_user1", (q: any) => q.eq("user1Id", user._id))
      .filter((q: any) => q.eq(q.field("user2Id"), undefined))
      .collect();

    for (const pair of existingPendingPairs) {
      await ctx.db.patch(pair._id, { isActive: false });
    }

    let pairCode = createPairCode();
    let attempts = 0;
    while (attempts < 10) {
      const existing = await ctx.db
        .query("pairs")
        .withIndex("by_code", (q: any) => q.eq("pairCode", pairCode))
        .filter((q: any) => q.gt(q.field("codeExpiresAt"), Date.now()))
        .first();
      if (!existing) break;
      pairCode = createPairCode();
      attempts++;
    }

    const expiresAt = Date.now() + 24 * 60 * 60 * 1000;

    const pairId = await ctx.db.insert("pairs", {
      user1Id: user._id,
      user2Id: undefined,
      pairCode,
      codeExpiresAt: expiresAt,
      createdAt: Date.now(),
      isActive: true,
    });

    await ctx.db.patch(user._id, { pairId });
    return { pairCode, expiresAt };
  },
});

// Join with a pair code
export const joinWithCode = mutation({
  args: { 
    pairCode: v.string(),
    devToken: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<any> => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user) throw new Error("Not authenticated");

    if (user.pairId) {
      const existingPair: any = await ctx.db.get(user.pairId);
      if (existingPair?.isActive && existingPair.user2Id) {
        throw new Error("Already paired with a partner");
      }
    }

    const normalizedCode = args.pairCode.toUpperCase().trim();
    const pair: any = await ctx.db
      .query("pairs")
      .withIndex("by_code", (q: any) => q.eq("pairCode", normalizedCode))
      .first();

    if (!pair) throw new Error("Invalid pair code");
    if (!pair.isActive) throw new Error("This pair code has been cancelled");
    if (pair.codeExpiresAt < Date.now()) throw new Error("This pair code has expired");
    if (pair.user2Id) throw new Error("This pair code has already been used");
    if (pair.user1Id === user._id) throw new Error("You cannot pair with yourself");

    await ctx.db.patch(pair._id, { user2Id: user._id });
    await ctx.db.patch(user._id, { pairId: pair._id });
    return { success: true };
  },
});

// Unpair from partner
export const unpair = mutation({
  args: { devToken: v.optional(v.string()) },
  handler: async (ctx, args): Promise<any> => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user?.pairId) throw new Error("Not paired");

    const pair: any = await ctx.db.get(user.pairId);
    if (!pair) throw new Error("Pair not found");

    await ctx.db.patch(pair._id, { isActive: false });
    await ctx.db.patch(user._id, { pairId: undefined });

    if (pair.user2Id && pair.user2Id !== user._id) {
      await ctx.db.patch(pair.user2Id, { pairId: undefined });
    }
    if (pair.user1Id !== user._id) {
      await ctx.db.patch(pair.user1Id, { pairId: undefined });
    }

    return { success: true };
  },
});
