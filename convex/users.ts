import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { getViewer, requireAdmin } from "./lib/auth";

// called by the client right after sign in. creates the row the first time,
// keeps name/email in sync after that. role is never taken from the client
export const store = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("store called without auth");

    const name = (identity.name || identity.givenName || identity.nickname || "Neighbour").slice(0, 80);
    const email = identity.email;

    const existing = await getViewer(ctx);
    if (existing) {
      if (existing.name !== name || existing.email !== email) {
        await ctx.db.patch("users", existing._id, { name, email });
      }
      return existing._id;
    }
    return await ctx.db.insert("users", {
      tokenIdentifier: identity.tokenIdentifier,
      name,
      email,
      role: "user",
      trustedLender: false,
    });
  },
});

export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    // no tokenIdentifier / email back to the browser, it doesnt need it
    return { _id: user._id, name: user.name, role: user.role, trustedLender: user.trustedLender };
  },
});

// admin: people who have listed at least one tool, so the admin can mark them trusted
export const listLenders = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").take(500);
    const result = [];
    for (const u of users) {
      const tool = await ctx.db
        .query("tools")
        .withIndex("by_owner", (q) => q.eq("ownerId", u._id))
        .first();
      if (!tool) continue;
      result.push({ _id: u._id, name: u.name, email: u.email ?? null, trustedLender: u.trustedLender, role: u.role });
    }
    return result;
  },
});

export const setTrustedLender = mutation({
  args: { userId: v.id("users"), trusted: v.boolean() },
  handler: async (ctx, { userId, trusted }) => {
    await requireAdmin(ctx);
    const target = await ctx.db.get("users", userId);
    if (!target) throw new Error("user not found");
    await ctx.db.patch("users", userId, { trustedLender: trusted });
  },
});

// there is no UI to make someone admin on purpose. run it from the CLI:
//   npx convex run users:promoteToAdmin '{"email":"you@example.com"}'
// internal = cant be called from the browser at all
export const promoteToAdmin = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const users = await ctx.db.query("users").take(1000);
    const target = users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (!target) throw new Error(`no user with email ${email}, sign in once first`);
    await ctx.db.patch("users", target._id, { role: "admin" });
    return target._id;
  },
});
