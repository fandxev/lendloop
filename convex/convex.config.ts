import { defineApp } from "convex/server";
import { v } from "convex/values";

// declared here so a deploy fails loudly if a secret is missing,
// instead of the webhook silently sending unsigned stuff
const app = defineApp({
  env: {
    // convex -> n8n, request notification webhook
    N8N_WEBHOOK_URL: v.string(),
    LENDLOOP_TO_N8N_SECRET: v.string(),
    // n8n -> convex, overdue endpoint + write backs
    N8N_TO_LENDLOOP_SECRET: v.string(),
  },
});

export default app;
