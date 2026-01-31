import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Users table
  users: defineTable({
    email: v.string(),
    displayName: v.string(),
    avatarUrl: v.optional(v.string()),
    pushToken: v.optional(v.string()),
    pairId: v.optional(v.id("pairs")),
    lastActiveAt: v.number(),
    // Clerk/Auth identity
    tokenIdentifier: v.string(),
  })
    .index("by_token", ["tokenIdentifier"])
    .index("by_email", ["email"])
    .index("by_pair", ["pairId"]),

  // Pairs table - links two users
  pairs: defineTable({
    user1Id: v.id("users"),
    user2Id: v.optional(v.id("users")), // null until partner joins
    pairCode: v.string(), // 6-character alphanumeric code
    codeExpiresAt: v.number(), // timestamp when code expires
    createdAt: v.number(),
    isActive: v.boolean(),
  })
    .index("by_code", ["pairCode"])
    .index("by_user1", ["user1Id"])
    .index("by_user2", ["user2Id"]),

  // Nudges table
  nudges: defineTable({
    senderId: v.id("users"),
    targetId: v.id("users"),
    pairId: v.id("pairs"),
    timestamp: v.number(),
    // For daily reset tracking
    dateKey: v.string(), // YYYY-MM-DD format in user's local timezone
  })
    .index("by_pair", ["pairId"])
    .index("by_sender_date", ["senderId", "dateKey"])
    .index("by_target_date", ["targetId", "dateKey"]),

  // List Items table (Groceries & Todos)
  listItems: defineTable({
    pairId: v.id("pairs"),
    creatorId: v.id("users"),
    type: v.union(v.literal("grocery"), v.literal("todo")),
    text: v.string(),
    isCompleted: v.boolean(),
    completedAt: v.optional(v.number()),
    completedBy: v.optional(v.id("users")),
    createdAt: v.number(),
  })
    .index("by_pair_type", ["pairId", "type"])
    .index("by_completed", ["isCompleted", "completedAt"]),

  // Presence table (heartbeats)
  presence: defineTable({
    userId: v.id("users"),
    pairId: v.id("pairs"),
    lastActive: v.number(),
    isDrawing: v.boolean(),
    // Current touch coordinates (normalized 0-1)
    currentX: v.optional(v.number()),
    currentY: v.optional(v.number()),
  })
    .index("by_pair", ["pairId"])
    .index("by_user", ["userId"])
    .index("by_pair_active", ["pairId", "lastActive"]),

  // Strokes table (drawing)
  strokes: defineTable({
    pairId: v.id("pairs"),
    userId: v.id("users"),
    points: v.array(v.number()), // [x1, y1, x2, y2, ...]
    color: v.string(),
    timestamp: v.number(),
  })
    .index("by_pair_time", ["pairId", "timestamp"]),

  // Moments table (photos)
  moments: defineTable({
    pairId: v.id("pairs"),
    userId: v.id("users"),
    storageId: v.string(), // Convex storage ID
    imageUrl: v.string(), // Signed URL
    caption: v.optional(v.string()),
    timestamp: v.number(),
  })
    .index("by_pair", ["pairId"]),
});
