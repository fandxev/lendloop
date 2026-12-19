import { ConvexError } from "convex/values";
import { QueryCtx } from "../_generated/server";
import { Doc } from "../_generated/dataModel";

// All access checks go through here. The UI hides buttons too, but that is only
// cosmetic, every mutation re-check the role / ownership on the server.

export async function getViewer(ctx: QueryCtx): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
}

export async function requireUser(ctx: QueryCtx): Promise<Doc<"users">> {
  const user = await getViewer(ctx);
  if (!user) {
    // either not signed in, or signed in but users.store has not run yet
    throw new ConvexError({ code: "UNAUTHENTICATED", message: "Please sign in first" });
  }
  return user;
}

export async function requireAdmin(ctx: QueryCtx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (user.role !== "admin") {
    throw new ConvexError({ code: "FORBIDDEN", message: "Admins only" });
  }
  return user;
}

export function forbidden(message = "You can't do that"): never {
  throw new ConvexError({ code: "FORBIDDEN", message });
}

export function notFound(what: string): never {
  throw new ConvexError({ code: "NOT_FOUND", message: `${what} not found` });
}

export function badInput(message: string): never {
  throw new ConvexError({ code: "BAD_INPUT", message });
}
