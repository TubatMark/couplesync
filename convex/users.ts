/* eslint-disable @typescript-eslint/no-explicit-any */
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Get user by dev token
export const getUserByDevToken = query({
  args: { devToken: v.string() },
  handler: async (ctx, args): Promise<any> => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q: any) => q.eq("tokenIdentifier", args.devToken))
      .unique();
    return user;
  },
});

// Get current user (for real auth)
export const getCurrentUser = query({
  args: {},
  handler: async (ctx): Promise<any> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q: any) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    return user;
  },
});

// Get user by ID
export const getUser = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args): Promise<any> => {
    return await ctx.db.get(args.userId);
  },
});

// Create or login user for development
export const devLogin = mutation({
  args: {
    email: v.string(),
    displayName: v.string(),
    devToken: v.string(),
    pushToken: v.optional(v.string()), // Add optional pushToken
  },
  handler: async (ctx, args): Promise<any> => {
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q: any) => q.eq("tokenIdentifier", args.devToken))
      .unique();

    if (existingUser) {
      await ctx.db.patch(existingUser._id, { 
        lastActiveAt: Date.now(),
        ...(args.pushToken ? { pushToken: args.pushToken } : {}), // Update token if provided
      });
      return existingUser;
    }

    const existingByEmail = await ctx.db
      .query("users")
      .withIndex("by_email", (q: any) => q.eq("email", args.email))
      .unique();

    if (existingByEmail) {
      await ctx.db.patch(existingByEmail._id, {
        tokenIdentifier: args.devToken,
        lastActiveAt: Date.now(),
        ...(args.pushToken ? { pushToken: args.pushToken } : {}),
      });
      return await ctx.db.get(existingByEmail._id);
    }

    const userId = await ctx.db.insert("users", {
      email: args.email,
      displayName: args.displayName,
      tokenIdentifier: args.devToken,
      lastActiveAt: Date.now(),
      pushToken: args.pushToken,
    });

    return await ctx.db.get(userId);
  },
});

// Save push token (standalone mutation)
export const savePushToken = mutation({
  args: {
    pushToken: v.string(),
    devToken: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<any> => {
    let user = null;

    if (args.devToken) {
      user = await ctx.db
        .query("users")
        .withIndex("by_token", (q: any) => q.eq("tokenIdentifier", args.devToken))
        .unique();
    } else {
      const identity = await ctx.auth.getUserIdentity();
      if (identity) {
        user = await ctx.db
          .query("users")
          .withIndex("by_token", (q: any) => q.eq("tokenIdentifier", identity.tokenIdentifier))
          .unique();
      }
    }

    if (user) {
      await ctx.db.patch(user._id, { pushToken: args.pushToken });
    }
  },
});

// Update user profile
export const updateProfile = mutation({
  args: {
    devToken: v.optional(v.string()),
    displayName: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<any> => {
    let user = null;

    if (args.devToken) {
      user = await ctx.db
        .query("users")
        .withIndex("by_token", (q: any) => q.eq("tokenIdentifier", args.devToken))
        .unique();
    }

    if (!user) {
      const identity = await ctx.auth.getUserIdentity();
      if (identity) {
        user = await ctx.db
          .query("users")
          .withIndex("by_token", (q: any) => q.eq("tokenIdentifier", identity.tokenIdentifier))
          .unique();
      }
    }

    if (!user) throw new Error("User not found");

    const updates: Record<string, unknown> = { lastActiveAt: Date.now() };
    if (args.displayName !== undefined) updates.displayName = args.displayName;
    if (args.avatarUrl !== undefined) updates.avatarUrl = args.avatarUrl;

    await ctx.db.patch(user._id, updates);
    return user._id;
  },
});
