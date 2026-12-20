import { v } from "convex/values";
import { mutation, query, QueryCtx } from "./_generated/server";
import { Doc } from "./_generated/dataModel";
import { getViewer, requireUser } from "./lib/auth";
import { todayUTC } from "./lib/dates";

// in app notifications: the numbers on the tabs + a small feed the browser turns into toasts.
// everything is derived from loans / automationEvents, nothing extra to keep in sync

// things the borrower would want to hear about (the owner decided something)
function isNewsForBorrower(l: Doc<"loans">) {
  if (!l.decidedAt) return false;
  if (l.status === "approved" || l.status === "declined") return true;
  return l.status === "cancelled" && (l.cancelReason === "owner" || l.cancelReason === "listing_removed");
}

async function recentAsBorrower(ctx: QueryCtx, userId: Doc<"users">["_id"]) {
  return ctx.db
    .query("loans")
    .withIndex("by_borrower", (q) => q.eq("borrowerId", userId))
    .order("desc")
    .take(50);
}

async function recentAsOwner(ctx: QueryCtx, userId: Doc<"users">["_id"]) {
  return ctx.db
    .query("loans")
    .withIndex("by_owner", (q) => q.eq("ownerId", userId))
    .order("desc")
    .take(50);
}

export const badges = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return { incoming: 0, updates: 0, failures: 0 };
    const today = todayUTC();
    const [asOwner, asBorrower] = await Promise.all([recentAsOwner(ctx, viewer._id), recentAsBorrower(ctx, viewer._id)]);

    // incoming: requests that still need an answer
    // + loans the borrower says are back, the owner has to confirm those
    const incoming = asOwner.filter(
      (l) => (l.status === "pending" && l.endDate >= today) || (l.status === "approved" && l.returnReportedAt),
    ).length;
    // my requests: owner decided something since the last time i opened that page
    const seen = viewer.requestsSeenAt ?? 0;
    const updates = asBorrower.filter((l) => isNewsForBorrower(l) && l.decidedAt! > seen).length;

    // admin: automations that failed since the admin last opened the Automation tab
    let failures = 0;
    if (viewer.role === "admin") {
      const since = viewer.failuresSeenAt ?? 0;
      const events = await ctx.db.query("automationEvents").order("desc").take(300);
      failures = events.filter((e) => e.status === "failed" && e.updatedAt > since).length;
    }
    return { incoming, updates, failures };
  },
});

export const markSeen = mutation({
  args: { what: v.union(v.literal("requests"), v.literal("failures")) },
  handler: async (ctx, { what }) => {
    const viewer = await requireUser(ctx);
    if (what === "failures" && viewer.role !== "admin") return 0;
    const before = (what === "requests" ? viewer.requestsSeenAt : viewer.failuresSeenAt) ?? 0;
    await ctx.db.patch("users", viewer._id, what === "requests" ? { requestsSeenAt: Date.now() } : { failuresSeenAt: Date.now() });
    // the page uses this to mark the cards that changed since last visit
    return before;
  },
});

type Item = {
  key: string;
  type: "requested" | "cancelled_by_borrower" | "return_reported" | "removed_by_admin" | "approved" | "declined" | "cancelled_by_owner" | "listing_removed";
  toolName: string;
  who: string;
  at: number;
};

// latest things that happened to me, the client only toasts the ones newer than when the page opened
export const feed = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return [];
    const [asOwner, asBorrower] = await Promise.all([recentAsOwner(ctx, viewer._id), recentAsBorrower(ctx, viewer._id)]);
    const firstName = async (id: Doc<"users">["_id"]) => (await ctx.db.get("users", id))?.name.split(" ")[0] ?? "Someone";

    const items: Item[] = [];
    for (const l of asOwner.slice(0, 15)) {
      if (l.status === "pending") {
        items.push({ key: `${l._id}:requested`, type: "requested", toolName: l.toolName, who: await firstName(l.borrowerId), at: l._creationTime });
      } else if (l.status === "approved" && l.returnReportedAt) {
        items.push({ key: `${l._id}:return_reported`, type: "return_reported", toolName: l.toolName, who: await firstName(l.borrowerId), at: l.returnReportedAt });
      } else if (l.status === "cancelled" && l.cancelReason === "borrower" && l.decidedAt) {
        items.push({ key: `${l._id}:cancelled_by_borrower`, type: "cancelled_by_borrower", toolName: l.toolName, who: await firstName(l.borrowerId), at: l.decidedAt });
      }
    }
    const removed = await ctx.db
      .query("removedListings")
      .withIndex("by_owner", (q) => q.eq("ownerId", viewer._id))
      .order("desc")
      .take(5);
    for (const r of removed) {
      items.push({ key: `${r._id}:removed`, type: "removed_by_admin", toolName: r.toolName, who: "An admin", at: r.removedAt });
    }
    for (const l of asBorrower.slice(0, 15)) {
      if (!isNewsForBorrower(l)) continue;
      const type: Item["type"] =
        l.status === "cancelled" ? (l.cancelReason === "owner" ? "cancelled_by_owner" : "listing_removed") : (l.status as "approved" | "declined");
      items.push({ key: `${l._id}:${type}`, type, toolName: l.toolName, who: await firstName(l.ownerId), at: l.decidedAt! });
    }
    return items.sort((a, b) => b.at - a.at).slice(0, 10);
  },
});
