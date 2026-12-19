import { httpRouter } from "convex/server";
import { z } from "zod";
import { env, httpAction, ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { verifyRequest } from "./lib/signing";
import { todayUTC } from "./lib/dates";

// Endpoints for n8n only. Every request must be HMAC signed with N8N_TO_LENDLOOP_SECRET,
// unsigned / old / tampered requests get a 401 and nothing else (no hint which part was wrong)

const http = httpRouter();

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
}

async function authorize(request: Request, body: string) {
  const url = new URL(request.url);
  const result = await verifyRequest(env.N8N_TO_LENDLOOP_SECRET, {
    method: request.method,
    path: url.pathname,
    body,
    timestamp: request.headers.get("x-lendloop-timestamp"),
    signature: request.headers.get("x-lendloop-signature"),
  });
  if (!result.ok) console.warn(`[n8n] rejected ${request.method} ${url.pathname}: ${result.reason}`);
  return result.ok;
}

function signed(handler: (ctx: ActionCtx, request: Request, body: string) => Promise<Response>) {
  return httpAction(async (ctx, request) => {
    const body = await request.text();
    if (body.length > 10_000) return json({ error: "too large" }, 413);
    if (!(await authorize(request, body))) return json({ error: "unauthorized" }, 401);
    return handler(ctx, request, body);
  });
}

// daily reminder workflow reads this
http.route({
  path: "/n8n/overdue-loans",
  method: "GET",
  handler: signed(async (ctx) => {
    const asOf = todayUTC();
    const loans = await ctx.runQuery(internal.automation.overdueForReminder, { asOf });
    return json({ asOf, count: loans.length, loans });
  }),
});

const writeBack = z.object({
  key: z.string().min(1).max(200),
  kind: z.enum(["request_notification", "overdue_reminder", "workflow_error"]),
  status: z.enum(["sent", "failed"]),
  detail: z.string().max(1000).optional(),
});

// both workflows (and the error workflow) report back here
http.route({
  path: "/n8n/events",
  method: "POST",
  handler: signed(async (ctx, _request, body) => {
    let parsed;
    try {
      parsed = writeBack.safeParse(JSON.parse(body));
    } catch {
      return json({ error: "invalid json" }, 400);
    }
    if (!parsed.success) return json({ error: "invalid body" }, 400);

    const result = await ctx.runMutation(internal.automation.recordFromN8n, parsed.data);
    return json(result, result.ok ? 200 : 422);
  }),
});

export default http;
