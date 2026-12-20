import { v } from "convex/values";
import { env, internalAction, internalMutation, internalQuery, MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import type { LoanStatus } from "./lib/validators";
import { signRequest } from "./lib/signing";

const MAX_ATTEMPTS = 5;

// Record that a notification should go out for this loan status change, then
// hand it to a scheduled action (scheduled only if the mutation commits).
// Status only move forward so loanId + status is a natural idempotency key
// besides the statuses there is one extra event: the borrower reported it back (asks the owner to confirm)
export type LoanEvent = LoanStatus | "return_reported";

export async function queueLoanNotification(ctx: MutationCtx, loanId: Id<"loans">, status: LoanEvent) {
  const key = `request_notification:${loanId}:${status}`;
  const existing = await ctx.db
    .query("automationEvents")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();
  if (existing) return;

  const eventId = await ctx.db.insert("automationEvents", {
    key,
    loanId,
    kind: "request_notification",
    status: "pending",
    attempts: 0,
    updatedAt: Date.now(),
  });
  await ctx.scheduler.runAfter(0, internal.notifications.deliver, { eventId });
}

// who gets told about what
const RECIPIENT: Record<LoanEvent, "owner" | "borrower"> = {
  pending: "owner",
  return_reported: "owner",
  cancelled: "owner",
  approved: "borrower",
  declined: "borrower",
  returned: "borrower",
};

// Builds the payload for n8n. Data minimization: only what the message needs,
// no user ids, no notes (free text from users may contain anything), no other party email
export const buildPayload = internalQuery({
  args: { eventId: v.id("automationEvents") },
  handler: async (ctx, { eventId }) => {
    const event = await ctx.db.get("automationEvents", eventId);
    if (!event || !event.loanId || event.status !== "pending") return null;
    const loan = await ctx.db.get("loans", event.loanId);
    if (!loan) return null;

    const status = event.key.split(":")[2] as LoanEvent;
    // a cancel can come from either side (or an admin removing the listing), tell the other one
    const reason = status === "cancelled" ? loan.cancelReason : undefined;
    const to = reason === "listing_removed" || reason === "owner" ? "borrower" : RECIPIENT[status];
    const type =
      reason === "listing_removed" ? "loan.listing_removed" : reason === "owner" ? "loan.cancelled_by_owner" : `loan.${status}`;
    const [recipient, other] = await Promise.all([
      ctx.db.get("users", to === "owner" ? loan.ownerId : loan.borrowerId),
      ctx.db.get("users", to === "owner" ? loan.borrowerId : loan.ownerId),
    ]);
    if (!recipient) return null;

    return {
      eventKey: event.key,
      attempts: event.attempts,
      body: {
        eventKey: event.key,
        type,
        loanId: loan._id,
        toolName: loan.toolName,
        startDate: loan.startDate,
        endDate: loan.endDate,
        recipient: { name: recipient.name.split(" ")[0], email: recipient.email ?? null, role: to },
        otherPartyName: other ? other.name.split(" ")[0] : null,
      },
    };
  },
});

export const deliver = internalAction({
  args: { eventId: v.id("automationEvents") },
  handler: async (ctx, { eventId }) => {
    const data = await ctx.runQuery(internal.notifications.buildPayload, { eventId });
    if (!data) return; // already handled, or loan gone

    const url = new URL(env.N8N_WEBHOOK_URL);
    const body = JSON.stringify(data.body);
    const headers = await signRequest(env.LENDLOOP_TO_N8N_SECRET, "POST", url.pathname, body);

    let error: string | null = null;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", "idempotency-key": data.eventKey, ...headers },
        body,
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) error = `n8n answered ${res.status}`;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }

    await ctx.runMutation(internal.notifications.recordAttempt, { eventId, error });
  },
});

export const recordAttempt = internalMutation({
  args: { eventId: v.id("automationEvents"), error: v.union(v.string(), v.null()) },
  handler: async (ctx, { eventId, error }) => {
    const event = await ctx.db.get("automationEvents", eventId);
    if (!event) return;
    const attempts = event.attempts + 1;

    if (!error) {
      // n8n took it. it stays "pending" until n8n write back "sent" (or the error workflow says "failed")
      await ctx.db.patch("automationEvents", eventId, { attempts, detail: "delivered to n8n", updatedAt: Date.now() });
      return;
    }

    if (attempts >= MAX_ATTEMPTS) {
      // give up, but loudly: it shows as failed on the loan and in the admin view
      await ctx.db.patch("automationEvents", eventId, {
        attempts,
        status: "failed",
        detail: `webhook failed after ${attempts} tries: ${error}`.slice(0, 300),
        updatedAt: Date.now(),
      });
      console.error(`[notifications] giving up on ${event.key}: ${error}`);
      return;
    }

    await ctx.db.patch("automationEvents", eventId, { attempts, detail: error.slice(0, 300), updatedAt: Date.now() });
    // 10s, 20s, 40s, 80s
    const delay = 10_000 * 2 ** (attempts - 1);
    await ctx.scheduler.runAfter(delay, internal.notifications.deliver, { eventId });
  },
});
