import { v } from "convex/values";
import { internalMutation, internalQuery, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";

// Loans still out after their end date, and not reminded yet for `asOf` day.
// Only the fields the reminder message needs
export const overdueForReminder = internalQuery({
  args: { asOf: v.string() },
  handler: async (ctx, { asOf }) => {
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_status_end", (q) => q.eq("status", "approved").lt("endDate", asOf))
      .take(200);

    const out = [];
    for (const loan of loans) {
      // borrower said they gave it back, waiting on the owner to confirm. dont nag the borrower
      if (loan.returnReportedAt) continue;
      const reminderKey = `overdue_reminder:${loan._id}:${asOf}`;
      const done = await ctx.db
        .query("automationEvents")
        .withIndex("by_key", (q) => q.eq("key", reminderKey))
        .unique();
      if (done?.status === "sent") continue;

      const borrower = await ctx.db.get("users", loan.borrowerId);
      if (!borrower) continue;
      out.push({
        loanId: loan._id,
        reminderKey,
        toolName: loan.toolName,
        endDate: loan.endDate,
        borrower: { name: borrower.name.split(" ")[0], email: borrower.email ?? null },
      });
    }
    return out;
  },
});

// Write back from n8n. Idempotent on `key`: same key twice = same row, no duplicate.
// A "sent" is never downgraded, so a late retry that failed cant hide a success
export const recordFromN8n = internalMutation({
  args: {
    key: v.string(),
    kind: v.union(v.literal("request_notification"), v.literal("overdue_reminder"), v.literal("workflow_error")),
    status: v.union(v.literal("sent"), v.literal("failed")),
    detail: v.optional(v.string()),
  },
  handler: async (ctx, { key, kind, status, detail }) => {
    if (!key.startsWith(`${kind}:`)) return { ok: false as const, error: "key does not match kind" };

    const existing = await ctx.db
      .query("automationEvents")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();

    if (existing) {
      if (existing.status === "sent") return { ok: true as const, duplicate: true };
      await ctx.db.patch("automationEvents", existing._id, {
        status,
        detail: detail?.slice(0, 300),
        attempts: existing.attempts + 1,
        updatedAt: Date.now(),
      });
      return { ok: true as const, duplicate: false };
    }

    // request notifications are always created by convex first, n8n can only update them
    if (kind === "request_notification") return { ok: false as const, error: "unknown event" };

    let loanId = undefined;
    if (kind === "overdue_reminder") {
      const id = ctx.db.normalizeId("loans", key.split(":")[1] ?? "");
      if (!id || !(await ctx.db.get("loans", id))) return { ok: false as const, error: "unknown loan" };
      loanId = id;
    }

    await ctx.db.insert("automationEvents", {
      key,
      kind,
      loanId,
      status,
      attempts: 1,
      detail: detail?.slice(0, 300),
      updatedAt: Date.now(),
    });
    return { ok: true as const, duplicate: false };
  },
});

// admin: anything that failed lately, so failures are not silent
export const recentFailures = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const events = await ctx.db.query("automationEvents").order("desc").take(300);
    return events
      .filter((e) => e.status === "failed")
      .slice(0, 50)
      .map((e) => ({ _id: e._id, key: e.key, kind: e.kind, detail: e.detail ?? null, attempts: e.attempts, at: e.updatedAt }));
  },
});
