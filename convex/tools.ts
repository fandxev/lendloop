import { v } from "convex/values";
import { mutation, query, QueryCtx } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { badInput, forbidden, notFound, requireUser } from "./lib/auth";
import { categoryValidator, conditionValidator } from "./lib/validators";
import { todayUTC } from "./lib/dates";
import { queueLoanNotification } from "./notifications";

const LIMITS = { name: 60, description: 500 };

function cleanText(raw: string, max: number, field: string) {
  const s = raw.trim().replace(/\s+/g, " ");
  if (!s) badInput(`${field} is required`);
  if (s.length > max) badInput(`${field} is too long (max ${max})`);
  return s;
}

// Public landing page. no auth needed so it returns the bare minimum:
// name + category of available tools. no owner, no description, no ids of users
export const listPublic = query({
  args: { category: v.optional(categoryValidator) },
  handler: async (ctx, { category }) => {
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_available", (q) =>
        category ? q.eq("available", true).eq("category", category) : q.eq("available", true),
      )
      .order("desc")
      .take(100);
    return tools.map((t) => ({ _id: t._id, name: t.name, category: t.category }));
  },
});

// approved (not returned) loans as plain date ranges, earliest first. only dates, not who,
// so borrowers can see which days are taken. first one drives "On loan" vs "Booked from ..."
async function bookedRanges(ctx: QueryCtx, toolId: Id<"tools">) {
  const approved = await ctx.db
    .query("loans")
    .withIndex("by_tool", (q) => q.eq("toolId", toolId).eq("status", "approved"))
    .take(20);
  return approved
    .map((l) => ({ startDate: l.startDate, endDate: l.endDate }))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}

async function ownerSummary(ctx: QueryCtx, ownerId: Id<"users">) {
  const owner = await ctx.db.get("users", ownerId);
  // only first name for other people, no email
  return {
    name: owner ? owner.name.split(" ")[0] : "Unknown",
    trustedLender: owner?.trustedLender ?? false,
  };
}

// signed in browse list, every tool with availability
export const list = query({
  args: { category: v.optional(categoryValidator) },
  handler: async (ctx, { category }) => {
    const viewer = await requireUser(ctx);
    const tools = category
      ? await ctx.db.query("tools").withIndex("by_category", (q) => q.eq("category", category)).order("desc").take(200)
      : await ctx.db.query("tools").order("desc").take(200);

    const myPending = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", viewer._id))
      .order("desc")
      .take(200);
    const today = todayUTC();
    const requested = new Set(myPending.filter((l) => l.status === "pending" && l.endDate >= today).map((l) => l.toolId));

    return Promise.all(
      tools.map(async (t) => {
        const booked = t.available ? [] : await bookedRanges(ctx, t._id);
        return {
          _id: t._id,
          name: t.name,
          category: t.category,
          condition: t.condition,
          description: t.description,
          available: t.available,
          booking: booked[0] ?? null,
          booked,
          isMine: t.ownerId === viewer._id,
          iRequested: requested.has(t._id),
          owner: await ownerSummary(ctx, t.ownerId),
        };
      }),
    );
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await requireUser(ctx);
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", viewer._id))
      .order("desc")
      .take(200);
    return Promise.all(
      tools.map(async (t) => {
        const pending = await ctx.db
          .query("loans")
          .withIndex("by_tool", (q) => q.eq("toolId", t._id).eq("status", "pending"))
          .take(50);
        return {
          ...t,
          pendingCount: pending.length,
          booking: t.available ? null : ((await bookedRanges(ctx, t._id))[0] ?? null),
        };
      }),
    );
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    category: categoryValidator,
    condition: conditionValidator,
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const viewer = await requireUser(ctx);
    return await ctx.db.insert("tools", {
      ownerId: viewer._id,
      name: cleanText(args.name, LIMITS.name, "Name"),
      category: args.category,
      condition: args.condition,
      description: args.description.trim().slice(0, LIMITS.description),
      available: true,
    });
  },
});

async function loadOwnTool(ctx: QueryCtx, toolId: Id<"tools">, viewer: Doc<"users">) {
  const tool = await ctx.db.get("tools", toolId);
  if (!tool) notFound("Tool");
  if (tool.ownerId !== viewer._id) forbidden("You can only change your own listings");
  return tool;
}

export const update = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.string(),
    category: categoryValidator,
    condition: conditionValidator,
    description: v.string(),
  },
  handler: async (ctx, { toolId, ...args }) => {
    const viewer = await requireUser(ctx);
    // edit is owner only, admin can remove but not rewrite somebody else listing
    await loadOwnTool(ctx, toolId, viewer);
    await ctx.db.patch("tools", toolId, {
      name: cleanText(args.name, LIMITS.name, "Name"),
      category: args.category,
      condition: args.condition,
      description: args.description.trim().slice(0, LIMITS.description),
    });
  },
});

export const remove = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, { toolId }) => {
    const viewer = await requireUser(ctx);
    const tool = await ctx.db.get("tools", toolId);
    if (!tool) notFound("Tool");

    const isOwner = tool.ownerId === viewer._id;
    if (!isOwner && viewer.role !== "admin") forbidden("You can only delete your own listings");

    const approved = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) => q.eq("toolId", toolId).eq("status", "approved"))
      .take(100);
    // owner cant delete while a neighbour is holding the tool, admin can (moderation).
    // future bookings are ok, those borrowers just get told it was removed
    const today = todayUTC();
    if (isOwner && approved.some((l) => l.startDate <= today)) {
      badInput("This tool is lent out right now, mark it returned first");
    }

    // close open requests so they dont point to a deleted tool, and let the borrower know
    const pending = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) => q.eq("toolId", toolId).eq("status", "pending"))
      .take(100);
    for (const loan of [...pending, ...approved]) {
      await ctx.db.patch("loans", loan._id, {
        status: "cancelled",
        cancelReason: "listing_removed",
        decidedAt: Date.now(),
      });
      await queueLoanNotification(ctx, loan._id, "cancelled");
    }
    await ctx.db.delete("tools", toolId);
    if (!isOwner) {
      // admin moderation, tell the owner instead of the listing just vanishing
      await ctx.db.insert("removedListings", { ownerId: tool.ownerId, toolName: tool.name, removedAt: Date.now() });
    }
  },
});

// listings an admin removed lately, shown on My listings
export const removedByAdmin = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await requireUser(ctx);
    const since = Date.now() - 14 * 86_400_000;
    const rows = await ctx.db
      .query("removedListings")
      .withIndex("by_owner", (q) => q.eq("ownerId", viewer._id).gte("removedAt", since))
      .order("desc")
      .take(10);
    return rows.map((r) => ({ _id: r._id, toolName: r.toolName, removedAt: r.removedAt }));
  },
});
