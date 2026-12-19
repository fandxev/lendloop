import { MutationCtx } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { LoanStatus } from "./lib/validators";

// Record that a notification should go out for this loan status change.
// Status only move forward so loanId + status is a natural idempotency key
export async function queueLoanNotification(ctx: MutationCtx, loanId: Id<"loans">, status: LoanStatus) {
  const key = `request_notification:${loanId}:${status}`;
  const existing = await ctx.db
    .query("automationEvents")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();
  if (existing) return;

  await ctx.db.insert("automationEvents", {
    key,
    loanId,
    kind: "request_notification",
    status: "pending",
    attempts: 0,
    updatedAt: Date.now(),
  });
  // TODO send to n8n
}
