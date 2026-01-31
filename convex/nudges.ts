/* eslint-disable @typescript-eslint/no-explicit-any */
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";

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

function getTodayDateKey(): string {
  const now = new Date();
  return now.toISOString().split("T")[0];
}

// Send a nudge to partner
export const sendNudge = mutation({
  args: { devToken: v.optional(v.string()) },
  handler: async (ctx, args): Promise<any> => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user?.pairId) throw new Error("Not paired with anyone");

    const pair: any = await ctx.db.get(user.pairId);
    if (!pair || !pair.isActive || !pair.user2Id) {
      throw new Error("No active pairing");
    }

    const partnerId = pair.user1Id === user._id ? pair.user2Id : pair.user1Id;
    const dateKey = getTodayDateKey();

    await ctx.db.insert("nudges", {
      senderId: user._id,
      targetId: partnerId,
      pairId: pair._id,
      timestamp: Date.now(),
      dateKey,
    });

    // Schedule push notification if partner has a token
    const partner: any = await ctx.db.get(partnerId);
    if (partner?.pushToken) {
      // Need to cast to any because we are mocking the internal API types in this environment
      // In real Convex dev, this would be strictly typed
      await (ctx.scheduler as any).runAfter(0, (api as any).push.sendPush, {
        pushToken: partner.pushToken,
        title: "Thinking of you 💕",
        body: `${user.displayName} sent you a nudge!`,
        data: { type: "nudge" },
      });
    }

    return { success: true };
  },
});

// Get today's nudge counts
export const getTodayNudgeCounts = query({
  args: { devToken: v.optional(v.string()) },
  handler: async (ctx, args): Promise<any> => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user?.pairId) return null;

    const pair: any = await ctx.db.get(user.pairId);
    if (!pair || !pair.isActive || !pair.user2Id) return null;

    const partnerId = pair.user1Id === user._id ? pair.user2Id : pair.user1Id;
    const dateKey = getTodayDateKey();

    const allNudges = await ctx.db
      .query("nudges")
      .withIndex("by_pair", (q: any) => q.eq("pairId", pair._id))
      .filter((q: any) => q.eq(q.field("dateKey"), dateKey))
      .collect();

    const myNudges = allNudges.filter((n: any) => n.senderId === user._id);
    const partnerNudges = allNudges.filter((n: any) => n.senderId === partnerId);
    const nudgesToMe = allNudges.filter((n: any) => n.targetId === user._id);

    const lastNudgeToMe = nudgesToMe.length > 0 
      ? Math.max(...nudgesToMe.map((n: any) => n.timestamp))
      : undefined;
    const lastNudgeFromMe = myNudges.length > 0
      ? Math.max(...myNudges.map((n: any) => n.timestamp))
      : undefined;

    return {
      myCount: myNudges.length,
      partnerCount: partnerNudges.length,
      lastNudgeToMe,
      lastNudgeFromMe,
    };
  },
});
