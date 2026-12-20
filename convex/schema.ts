import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { categoryValidator, conditionValidator, loanStatusValidator } from "./lib/validators";

export default defineSchema({
  // one row per clerk user. we only keep what the app actually need:
  // display name for the UI and email for notifications (email never sent to other users)
  users: defineTable({
    tokenIdentifier: v.string(),
    name: v.string(),
    email: v.optional(v.string()),
    role: v.union(v.literal("user"), v.literal("admin")),
    trustedLender: v.boolean(),
    // when they last looked, for the little numbers on the tabs
    requestsSeenAt: v.optional(v.number()),
    failuresSeenAt: v.optional(v.number()),
  }).index("by_token", ["tokenIdentifier"]),

  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: categoryValidator,
    condition: conditionValidator,
    description: v.string(),
    // denormalized so the public list can use an index instead of scanning loans.
    // false while the tool has an approved loan that is not returned yet (lent out or booked)
    available: v.boolean(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_available", ["available", "category"])
    .index("by_category", ["category"]),

  // a borrow request and the loan are the same row, status moves forward
  // pending -> approved -> returned   (or pending -> declined / cancelled)
  loans: defineTable({
    toolId: v.id("tools"),
    // copy of the name, so history still reads ok if the tool get deleted later
    toolName: v.string(),
    ownerId: v.id("users"),
    borrowerId: v.id("users"),
    // plain YYYY-MM-DD, dates are whole days (UTC)
    startDate: v.string(),
    endDate: v.string(),
    note: v.optional(v.string()),
    status: loanStatusValidator,
    // who cancelled, so the right person gets told
    cancelReason: v.optional(v.union(v.literal("borrower"), v.literal("owner"), v.literal("listing_removed"))),
    decidedAt: v.optional(v.number()),
    returnedAt: v.optional(v.number()),
    // borrower says "i gave it back". does not close the loan, only the owner can do that,
    // but it pauses the overdue reminders and asks the owner to confirm
    returnReportedAt: v.optional(v.number()),
  })
    .index("by_tool", ["toolId", "status"])
    .index("by_owner", ["ownerId"])
    .index("by_borrower", ["borrowerId"])
    .index("by_status_end", ["status", "endDate"]),

  // when an admin takes down someone's listing the owner should know why it's gone.
  // only the name is kept, the tool itself is deleted
  removedListings: defineTable({
    ownerId: v.id("users"),
    toolName: v.string(),
    removedAt: v.number(),
  }).index("by_owner", ["ownerId", "removedAt"]),

  // what the automations did. written by convex (outgoing webhook) and by n8n (write backs).
  // `key` is the idempotency key, retries with the same key update the same row
  automationEvents: defineTable({
    key: v.string(),
    loanId: v.optional(v.id("loans")),
    kind: v.union(
      v.literal("request_notification"),
      v.literal("overdue_reminder"),
      v.literal("workflow_error"),
    ),
    status: v.union(v.literal("pending"), v.literal("sent"), v.literal("failed")),
    attempts: v.number(),
    detail: v.optional(v.string()),
    updatedAt: v.number(),
  })
    .index("by_key", ["key"])
    .index("by_loan", ["loanId"])
    .index("by_kind", ["kind"]),
});
