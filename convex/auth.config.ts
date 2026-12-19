import type { AuthConfig } from "convex/server";

// Clerk issue the JWT (template name "convex"), convex only verify it.
// CLERK_JWT_ISSUER_DOMAIN is set in the convex dashboard / `npx convex env set`, not in .env.local
export default {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN!,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
