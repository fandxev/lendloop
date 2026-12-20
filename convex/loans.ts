import { v } from "convex/values";
import { mutation, query, QueryCtx, MutationCtx } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { badInput, forbidden, notFound, requireAdmin, requireUser } from "./lib/auth";
import { MAX_LOAN_DAYS, daysBetween, parseDay, rangesOverlap, todayUTC } from "./lib/dates";
import { queueLoanNotification } from "./notifications";
import { loanStatusValidator } from "./lib/validators";

export const request = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, { toolId, startDate, endDate, note }) => {
    const viewer = await requireUser(ctx);
    const tool = await ctx.db.get("tools", toolId);
    if (!tool) notFound("Tool");
    if (tool.ownerId === viewer._id) badInput("You can't borrow your own tool");

    parseDay(startDate, "Start date");
    parseDay(endDate, "End date");
    if (startDate < todayUTC()) badInput("Start date is in the past");
    if (endDate < startDate) badInput("End date must be after the start date");
    if (daysBetween(startDate, endDate) + 1 > MAX_LOAN_DAYS) {
      badInput(`Max ${MAX_LOAN_DAYS} days per loan`);
    }

    // one open request per tool per person, avoid spamming the owner.
    // an old request whose dates already passed doesnt count, it can never be approved anyway
    const myPending = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) => q.eq("toolId", toolId).eq("status", "pending"))
      .take(100);
    if (myPending.some((l) => l.borrowerId === viewer._id && l.endDate >= todayUTC())) {
      badInput("You already have a pending request for this tool");
    }

    const approved = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) => q.eq("toolId", toolId).eq("status", "approved"))
      .take(100);
    if (approved.some((l) => rangesOverlap(l.startDate, l.endDate, startDate, endDate))) {
      badInput("The tool is already booked for some of those days");
    }

    const loanId = await ctx.db.insert("loans", {
      toolId,
      toolName: tool.name,
      ownerId: tool.ownerId,
      borrowerId: viewer._id,
      startDate,
      endDate,
      note: note?.trim().slice(0, 300) || undefined,
      status: "pending",
    });
    await queueLoanNotification(ctx, loanId, "pending");
    return loanId;
  },
});

async function loadLoan(ctx: QueryCtx, loanId: Id<"loans">) {
  const loan = await ctx.db.get("loans", loanId);
  if (!loan) notFound("Request");
  return loan;
}

async function setStatus(
  ctx: MutationCtx,
  loan: Doc<"loans">,
  status: Doc<"loans">["status"],
  cancelReason?: Doc<"loans">["cancelReason"],
) {
  const now = Date.now();
  await ctx.db.patch("loans", loan._id, {
    status,
    ...(status === "returned" ? { returnedAt: now } : { decidedAt: now }),
    ...(status === "cancelled" ? { cancelReason } : {}),
  });
  await queueLoanNotification(ctx, loan._id, status);
}

// available = no approved loan left that is not returned yet
export async function refreshAvailability(ctx: MutationCtx, toolId: Id<"tools">) {
  const tool = await ctx.db.get("tools", toolId);
  if (!tool) return;
  const stillApproved = await ctx.db
    .query("loans")
    .withIndex("by_tool", (q) => q.eq("toolId", toolId).eq("status", "approved"))
    .first();
  const available = !stillApproved;
  if (tool.available !== available) await ctx.db.patch("tools", toolId, { available });
}

export const approve = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    const viewer = await requireUser(ctx);
    const loan = await loadLoan(ctx, loanId);
    if (loan.ownerId !== viewer._id) forbidden("Only the owner can approve");
    if (loan.status !== "pending") badInput(`Request is already ${loan.status}`);
    if (loan.endDate < todayUTC()) badInput("Those dates already passed, you can decline it");

    const tool = await ctx.db.get("tools", loan.toolId);
    if (!tool) notFound("Tool");

    // several bookings are fine as long as the days dont overlap.
    // checked again here, things could change between request and approve
    const approved = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) => q.eq("toolId", loan.toolId).eq("status", "approved"))
      .take(100);
    if (approved.some((l) => rangesOverlap(l.startDate, l.endDate, loan.startDate, loan.endDate))) {
      badInput("Those dates clash with a loan you already approved");
    }

    await setStatus(ctx, loan, "approved");
    await refreshAvailability(ctx, tool._id);
  },
});

export const decline = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    const viewer = await requireUser(ctx);
    const loan = await loadLoan(ctx, loanId);
    if (loan.ownerId !== viewer._id) forbidden("Only the owner can decline");
    if (loan.status !== "pending") badInput(`Request is already ${loan.status}`);
    await setStatus(ctx, loan, "declined");
  },
});

// plans change. the borrower can pull out while it's waiting, or after approval as long as
// the loan hasnt started yet (once they have the tool, the owner marks it returned)
export const cancel = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    const viewer = await requireUser(ctx);
    const loan = await loadLoan(ctx, loanId);
    if (loan.borrowerId !== viewer._id) forbidden("Only the borrower can cancel");
    const futureBooking = loan.status === "approved" && loan.startDate > todayUTC();
    if (loan.status !== "pending" && !futureBooking) {
      badInput(loan.status === "approved" ? "It already started, the owner marks it returned when you bring it back" : `Request is already ${loan.status}`);
    }
    await setStatus(ctx, loan, "cancelled", "borrower");
    if (futureBooking) await refreshAvailability(ctx, loan.toolId);
  },
});

// owner side of the same thing: something came up, the tool cant be lent on those days after all
export const cancelBooking = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    const viewer = await requireUser(ctx);
    const loan = await loadLoan(ctx, loanId);
    if (loan.ownerId !== viewer._id) forbidden("Only the owner can cancel a booking");
    if (loan.status !== "approved") badInput(`Request is already ${loan.status}`);
    if (loan.startDate <= todayUTC()) badInput("It already started, mark it returned when you get it back");
    await setStatus(ctx, loan, "cancelled", "owner");
    await refreshAvailability(ctx, loan.toolId);
  },
});

export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    const viewer = await requireUser(ctx);
    const loan = await loadLoan(ctx, loanId);
    // the owner confirm it, they are the one who get the tool back
    if (loan.ownerId !== viewer._id) forbidden("Only the owner can mark it returned");
    if (loan.status !== "approved") badInput("Only an approved loan can be returned");
    if (loan.startDate > todayUTC()) badInput("This loan hasnt started yet, cancel the booking instead");

    await setStatus(ctx, loan, "returned");
    await refreshAvailability(ctx, loan.toolId);
  },
});

// ---- reads ----

// borrower side of giving it back. only a "please confirm" to the owner, the loan stays open
// until the owner marks it returned (they are the one who can see the tool is really back)
export const reportReturned = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    const viewer = await requireUser(ctx);
    const loan = await loadLoan(ctx, loanId);
    if (loan.borrowerId !== viewer._id) forbidden("Only the borrower can say they gave it back");
    if (loan.status !== "approved") badInput("This loan is not open anymore");
    if (loan.startDate > todayUTC()) badInput("This loan hasnt started yet, cancel the booking instead");
    // double click or two tabs, nothing more to do
    if (loan.returnReportedAt) return;

    await ctx.db.patch("loans", loan._id, { returnReportedAt: Date.now() });
    await queueLoanNotification(ctx, loan._id, "return_reported");
  },
});

async function lastActivity(ctx: QueryCtx, loanId: Id<"loans">) {
  const ev = await ctx.db
    .query("automationEvents")
    .withIndex("by_loan", (q) => q.eq("loanId", loanId))
    .order("desc")
    .first();
  if (!ev) return null;
  return { kind: ev.kind, status: ev.status, at: ev.updatedAt };
}

async function shape(ctx: QueryCtx, loan: Doc<"loans">, viewerId: Id<"users">) {
  const other = await ctx.db.get("users", viewerId === loan.ownerId ? loan.borrowerId : loan.ownerId);
  return {
    _id: loan._id,
    _creationTime: loan._creationTime,
    toolId: loan.toolId,
    toolName: loan.toolName,
    startDate: loan.startDate,
    endDate: loan.endDate,
    note: loan.note ?? null,
    status: loan.status,
    // overdue is computed on read, nothing stored
    otherPartyName: other ? other.name.split(" ")[0] : "Unknown",
    // contact only once both sides agreed (approved), they need it to arrange the hand over.
    // before that, and after it's done, nobody sees the other person's email
    otherPartyContact: loan.status === "approved" ? (other?.email ?? null) : null,
    decidedAt: loan.decidedAt ?? null,
    returnReportedAt: loan.status === "approved" ? (loan.returnReportedAt ?? null) : null,
    cancelReason: loan.cancelReason ?? null,
    lastActivity: await lastActivity(ctx, loan._id),
  };
}

export const myRequests = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", viewer._id))
      .order("desc")
      .take(100);
    return Promise.all(loans.map((l) => shape(ctx, l, viewer._id)));
  },
});

export const incoming = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_owner", (q) => q.eq("ownerId", viewer._id))
      .order("desc")
      .take(100);
    return Promise.all(loans.map((l) => shape(ctx, l, viewer._id)));
  },
});

// admin overview, this one does show both names because moderating need it
export const all = query({
  args: { status: v.optional(loanStatusValidator) },
  handler: async (ctx, { status }) => {
    await requireAdmin(ctx);
    const loans = await ctx.db.query("loans").order("desc").take(300);
    const filtered = status ? loans.filter((l) => l.status === status) : loans;
    return Promise.all(
      filtered.map(async (l) => {
        const [owner, borrower] = await Promise.all([
          ctx.db.get("users", l.ownerId),
          ctx.db.get("users", l.borrowerId),
        ]);
        return {
          _id: l._id,
          _creationTime: l._creationTime,
          toolName: l.toolName,
          ownerName: owner?.name ?? "Unknown",
          borrowerName: borrower?.name ?? "Unknown",
          startDate: l.startDate,
          endDate: l.endDate,
          status: l.status,
          lastActivity: await lastActivity(ctx, l._id),
        };
      }),
    );
  },
});
