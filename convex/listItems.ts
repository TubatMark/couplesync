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

// Get list items for a pair
export const getListItems = query({
  args: { 
    type: v.union(v.literal("grocery"), v.literal("todo")),
    devToken: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<any[]> => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user?.pairId) return [];

    const pair: any = await ctx.db.get(user.pairId);
    if (!pair || !pair.isActive) return [];

    const items = await ctx.db
      .query("listItems")
      .withIndex("by_pair_type", (q: any) => q.eq("pairId", pair._id))
      .filter((q: any) => q.eq(q.field("type"), args.type))
      .order("desc")
      .collect();

    const enrichedItems = await Promise.all(
      items.map(async (item: any) => {
        const creator: any = await ctx.db.get(item.creatorId);
        const completedByUser: any = item.completedBy ? await ctx.db.get(item.completedBy) : null;
        return {
          ...item,
          creatorName: creator?.displayName || "Unknown",
          completedByName: completedByUser?.displayName,
        };
      })
    );

    return enrichedItems;
  },
});

// Add a new list item
export const addItem = mutation({
  args: {
    type: v.union(v.literal("grocery"), v.literal("todo")),
    text: v.string(),
    devToken: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<any> => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user?.pairId) throw new Error("Not paired");

    const pair: any = await ctx.db.get(user.pairId);
    if (!pair || !pair.isActive) throw new Error("No active pairing");

    const trimmedText = args.text.trim();
    if (!trimmedText) throw new Error("Item text cannot be empty");

    return await ctx.db.insert("listItems", {
      pairId: pair._id,
      creatorId: user._id,
      type: args.type,
      text: trimmedText,
      isCompleted: false,
      createdAt: Date.now(),
    });
  },
});

// Toggle item completion
export const toggleItem = mutation({
  args: { 
    itemId: v.id("listItems"),
    devToken: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<any> => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user?.pairId) throw new Error("Not paired");

    const item: any = await ctx.db.get(args.itemId);
    if (!item) throw new Error("Item not found");
    if (item.pairId !== user.pairId) throw new Error("Unauthorized");

    if (item.isCompleted) {
      await ctx.db.patch(args.itemId, {
        isCompleted: false,
        completedAt: undefined,
        completedBy: undefined,
      });
    } else {
      await ctx.db.patch(args.itemId, {
        isCompleted: true,
        completedAt: Date.now(),
        completedBy: user._id,
      });
    }

    return { success: true };
  },
});

// Delete an item
export const deleteItem = mutation({
  args: { 
    itemId: v.id("listItems"),
    devToken: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<any> => {
    const user = await getAuthenticatedUser(ctx, args.devToken);
    if (!user?.pairId) throw new Error("Not paired");

    const item: any = await ctx.db.get(args.itemId);
    if (!item) throw new Error("Item not found");
    if (item.pairId !== user.pairId) throw new Error("Unauthorized");

    await ctx.db.delete(args.itemId);
    return { success: true };
  },
});

// Clean up old completed items
export const cleanupOldCompletedItems = mutation({
  args: {},
  handler: async (ctx): Promise<any> => {
    const twentyFourHoursAgo = Date.now() - 24 * 60 * 60 * 1000;

    const oldItems = await ctx.db
      .query("listItems")
      .withIndex("by_completed", (q: any) => q.eq("isCompleted", true))
      .filter((q: any) => q.lt(q.field("completedAt"), twentyFourHoursAgo))
      .collect();

    for (const item of oldItems) {
      await ctx.db.delete(item._id);
    }

    return { deleted: oldItems.length };
  },
});
