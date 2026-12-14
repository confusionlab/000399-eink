import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  posts: defineTable({
    storageId: v.id("_storage"),
    width: v.number(),
    height: v.number(),
  }),
});
