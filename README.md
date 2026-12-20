# LendLoop

Borrow what you need. Lend what you don't.

A small neighbourhood tool lending board. People list tools they own (drill, ladder, tent...), neighbours request them for some dates, the owner approve or decline and later mark it returned. n8n handles the notifications and a daily overdue reminder

Stack: Next.js (App Router) + TypeScript, Clerk for auth, Convex for data and backend logic, n8n (docker) for automation

**Try it live:** https://lendloop.joyful-invite.com (sign in with Google)

## In plain words

Think of it like a shared shed for one street.

1. You sign in with your Google account
2. **My listings**: you add things you're ok to lend, for example a drill or a ladder
3. **Browse**: you see what neighbours have, pick the days you need it and send a request
4. **Incoming requests**: when someone asks for your stuff you get a little number on the tab (and a soft sound), you approve or decline
5. Once approved both of you see each other's email to arrange the pick up. Nobody sees your email before that
6. When the tool comes back the owner presses **Mark returned**. The borrower can press "I gave it back" so the owner gets a reminder to confirm
7. If something is late, the borrower gets a reminder once a day

Behind the scenes n8n (an automation tool) sends the messages. Every message between the app and n8n is signed with a secret, so nobody can fake one. If sending fails it tries again a few times, and if it still fails it shows up as failed for the admin instead of disappearing quietly

There is a **Quick guide** button at the bottom right of the app with short step by step tours, if you get lost

## Run it locally

You need Node 20+, Docker, and a free Clerk account. Convex can run fully local without an account

### 1. Clerk

1. Create an application in the Clerk dashboard
2. Go to **Configure > Integrations > Convex** and turn it on. This adds `aud: "convex"` to the session token (older dashboards: make a JWT template with the "Convex" preset, name it `convex`)
3. **Sessions > Customize session token**, add name + email next to the aud claim so convex knows who the user is:
   ```json
   {
     "aud": "convex",
     "name": "{{user.full_name}}",
     "email": "{{user.primary_email_address}}"
   }
   ```
   without this every user show up as "Neighbour" and gets no notification email
4. Copy the **Frontend API URL** from the convex integration page, it looks like `https://xxx.clerk.accounts.dev`
5. Copy the publishable + secret key from **API keys**

### 2. App + Convex

```bash
npm install
cp .env.example .env.local        # put the 2 clerk keys in here
npx convex dev                    # first run creates the deployment and fills CONVEX_* in .env.local
```

Leave `npx convex dev` running. In another terminal set the convex env vars (these live in convex, not in .env.local):

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://xxx.clerk.accounts.dev
npx convex env set N8N_WEBHOOK_URL http://localhost:5678/webhook/lendloop-loan-events
npx convex env set LENDLOOP_TO_N8N_SECRET "$(openssl rand -hex 32)"
npx convex env set N8N_TO_LENDLOOP_SECRET "$(openssl rand -hex 32)"
```

then

```bash
npm run dev       # http://localhost:3000
```

Make yourself admin after you signed in once:

```bash
npx convex run users:promoteToAdmin '{"email":"you@example.com"}'
```

### 3. n8n

```bash
cp n8n/.env.example n8n/.env
# fill the 2 secrets with the SAME values you gave convex (npx convex env get ...)
docker compose up -d
```

Import the 3 workflows and publish them (tested with n8n 3.6):

```bash
docker compose exec n8n n8n import:workflow --separate --input=/workflows
docker compose exec n8n n8n publish:workflow --id=lendloopNotify01
docker compose exec n8n n8n publish:workflow --id=lendloopOverdue1
docker compose exec n8n n8n publish:workflow --id=lendloopErrors01
docker compose restart n8n
```

The error handler has to be published too, otherwise n8n refuse to call it. Editor is at http://localhost:5678 (create the owner account the first time) if you want to look at the runs

To run the overdue reminder right now instead of waiting for 09:00 UTC:

```bash
docker compose run --rm --no-deps -e N8N_RUNNERS_BROKER_PORT=5690 n8n execute --id=lendloopOverdue1
```

(on windows git bash put `MSYS_NO_PATHCONV=1` in front of the docker commands, else it mangle `/workflows`)

If your convex is in the cloud instead of local, set `LENDLOOP_CONVEX_SITE_URL` in `n8n/.env` to `https://<deployment>.convex.site` (note: `.site`, not `.cloud`)

## Live demo

https://lendloop.joyful-invite.com (sign in with Google, Clerk is still on a development instance so you see a small "Development mode" label)

It runs on one small VPS (2 vCPU, 4 GB), files are in `deploy/`:

- Convex is self hosted in docker (`deploy/docker-compose.yml`), the client api + websocket is behind nginx at `api.lendloop.joyful-invite.com`. The HTTP actions that n8n calls are not public at all, n8n reaches them over the docker network
- n8n runs in the same compose file and is not exposed either, I open the editor with an ssh tunnel (`ssh -L 5678:127.0.0.1:5678 <vps>`)
- Next.js is built with `output: "standalone"` and runs as a systemd service as its own user (`deploy/lendloop-web.service`), nginx + Let's Encrypt in front
- every service listens on 127.0.0.1 only, the HMAC secrets were generated on the server and only live in env files there (mode 600)

Things I found only after deploying, because the round trip to a real server is slower than localhost: a fast double click could create two listings (fixed with a ref guard, not only the disabled state), and the owner was not told when an admin removed their listing.

## Environment variables

| where | name | what |
|---|---|---|
| `.env.local` | `NEXT_PUBLIC_CONVEX_URL`, `CONVEX_DEPLOYMENT` | written by `npx convex dev` |
| `.env.local` | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | clerk dashboard |
| convex env | `CLERK_JWT_ISSUER_DOMAIN` | clerk frontend API url |
| convex env | `N8N_WEBHOOK_URL` | the n8n production webhook url |
| convex env | `LENDLOOP_TO_N8N_SECRET` | HMAC secret, convex → n8n |
| convex env | `N8N_TO_LENDLOOP_SECRET` | HMAC secret, n8n → convex |
| `n8n/.env` | `LENDLOOP_CONVEX_SITE_URL` | where n8n reach convex http actions |
| `n8n/.env` | the 2 secrets above | same values as in convex |

The convex ones are declared in `convex/convex.config.ts`, so a deploy fails right away if one is missing instead of failing later at runtime

## Architecture

```
 browser (Next.js + Clerk)
     │  useQuery / useMutation, Clerk JWT
     ▼
 Convex  ── queries / mutations (all the rules + RBAC live here)
     │
     │ loan status change ──► automationEvents row (pending) ──► scheduled action
     │                                                          │ POST signed webhook, retry w/ backoff
     │                                                          ▼
     │                                                     n8n "request notifications"
     │                                                          │ verify HMAC → message → notify (mock)
     │ ◄──────────── POST /n8n/events (signed write back) ──────┘
     │
     │ ◄── GET /n8n/overdue-loans (signed) ── n8n "overdue reminders" (daily 09:00 UTC)
     │ ◄── POST /n8n/events (signed) ───────────┘  reminder per borrower, then write back
     │
     └ ◄── POST /n8n/events ── n8n "error handler" (Error Trigger, for any failed run)
```

Folders

- `convex/` backend. `tools.ts`, `loans.ts`, `users.ts` are the app. `notifications.ts` the outgoing webhook, `http.ts` + `automation.ts` the endpoints n8n calls, `lib/` auth helpers, HMAC signing, dates
- `app/` pages. `/` is public, everything under `/dashboard` need sign in
- `components/` small UI pieces
- `n8n/workflows/` exported workflow JSON (no secrets inside, they read from env)

A borrow request and the loan are the same row in `loans`, status only goes forward: `pending → approved → returned`, or `pending → declined / cancelled`. Because of that `loanId + status` is a natural idempotency key for notifications

## Roles and access control

- **user**: create / edit / delete only their own listings. request to borrow other people tools, cancel their own pending requests. approve, decline and mark returned only for requests on their own tools
- **admin**: everything above, plus remove any listing, see all loans, give or remove the "Trusted Lender" badge, and see failed automations

All of this is checked inside the Convex functions (`convex/lib/auth.ts` → `requireUser` / `requireAdmin`, then an ownership check in each mutation). The UI hide buttons too but thats just for UX, calling a mutation directly from the console gets `FORBIDDEN`. The user id always come from the Clerk JWT on the server, never from the client args.

There is no button to become admin. It is an `internalMutation` you can only run from the CLI/dashboard, so nobody can promote themself from the browser

Some other rules enforced server side: cant borrow your own tool, no past start date, max 30 days, one pending request per tool per person, no overlapping approved loans (a tool can have several bookings as long as the days dont clash), owner cant delete a tool while it is lent out. If an admin removes a listing, the open requests and bookings get cancelled and those borrowers get a notification

Plans change, so: the borrower can cancel a request, or an approved booking as long as it hasnt started. The owner can cancel a booking that hasnt started too (the borrower gets told). Once it started, only "mark returned" is left.

Giving it back is two steps on purpose. The borrower can press "I gave it back", but that does not close the loan, it only asks the owner to confirm (toast, number on their tab, n8n message) and stops the overdue reminders for that loan. Only the owner can mark it returned, because they are the one who can see the tool is really back. Otherwise a borrower could close a loan while the tool is still in their garage. A request nobody answered before its dates passed shows as expired, cant be approved, and doesnt block asking again

A tool shows as not available (and is hidden from the public page) as long as it has an approved loan that is not returned yet, even if that loan starts next week. Signed in users still see it in Browse with "Booked from ..." and can ask for other days

## Security + data minimization notes

- **Contact details** of the other person (email) only show up while a loan is approved, because thats when they need to arrange the hand over. Not on a pending request, not after its returned
- **Public page** only gets `name` and `category` of available tools. No owner, no description, no ids of users. Its a separate query (`tools.listPublic`) so the shape can't accidentally grow
- **Signed in users** only see the first name of the other person and the Trusted badge. Emails are never sent to other users, only the admin tab shows email (needed for moderation)
- **users table** keeps name + email only, email is there just for notifications. Role is never taken from client input
- **Webhook payload to n8n** has only what the message needs: event type, tool name, dates, recipient first name + email, other party first name. No user ids, no free text notes (users can write anything in there)
- **HMAC both ways.** `x-lendloop-timestamp` + `x-lendloop-signature: sha256=hmac(secret, "ts.METHOD.path.body")`. Method and path are part of it so a signed call for one endpoint cant be reused on another, and requests older than 5 min are rejected. Compare is constant time. Two different secrets, one per direction, so leaking one side doesnt let you forge the other
- **Secrets** only in env (convex env, `n8n/.env`), the exported workflows read them with `$env`, so the JSON in the repo has nothing sensitive. `.env*` is gitignored except the examples
- **Idempotency.** Notifications are keyed `request_notification:<loanId>:<status>`, reminders `overdue_reminder:<loanId>:<YYYY-MM-DD>`. The write back endpoint upserts by key, so n8n retries never make duplicate rows, and a `sent` is never downgraded by a later retry. The overdue endpoint also skips loans already reminded that day, so running the workflow twice doesnt spam the borrower
- **Retries / failures.** Convex retries the webhook 5x with backoff (10s, 20s, 40s, 80s) and then marks the event `failed` with the reason. n8n HTTP nodes retry 3x. Any failed n8n run goes to the error workflow which logs it and reports it back to Convex. Failed stuff shows on the loan ("Notification failed 2 min ago") and in Admin → Automation. Nothing fails silent
- Request body size limit + zod validation on the http endpoints, invalid input gets 400 and never reaches the db

## Bonus

Each loan shows the latest automation activity, e.g. "Reminder sent 2 days ago" or "Notification failed 5 min ago"

## UX bits

- First time someone opens the dashboard they get a short welcome tour (6 steps, skippable, only once per browser, saved in localStorage)
- "Quick guide" button bottom right with step by step guides: how to borrow, how to lend, how to handle a request. A guide can jump between pages and if the thing it wants to point at isnt there yet (empty list) it explains that instead of breaking
- The tour is a small component in `components/tour/`, no extra library. Keys: arrows to move, Esc to close
- Illustrations are hand drawn inline SVG (`components/illustrations.tsx`), so no image assets and no license questions. Animations are CSS only and turned off when the OS has "reduce motion" on
- In app notifications, all live from Convex (no polling): numbers on the tabs for new incoming requests, for updates on my own requests (approved, declined, cancelled by the owner) and, for admins, for failed automations. A soft chime when a number goes up (can be muted with the bell, the sound file is generated, not downloaded), the count in the browser tab title, and small toasts for what just happened, including when a borrower cancels. Cards that changed since the last visit get a "New update" mark
- Loans close to the end date show "Due back tomorrow" / "Due back today" before they turn into "Overdue"
- Each loan shows a small timeline (requested, approved, with borrower, returned) so nobody has to guess what happens next

## What I would change for production

- real notification channel (email via Resend / SES) instead of the mock code node, with unsubscribe + per user preferences
- run n8n with Postgres instead of sqlite, queue mode, behind https, `N8N_SECURE_COOKIE` back on, basic auth / SSO on the editor, and lock `$env` access down (use n8n credentials + external secrets instead)
- put the HMAC secrets in a secret manager and support 2 active secrets at once so they can be rotated without downtime
- rate limit the mutations (e.g. `@convex-dev/rate-limiter`) so one account cant spam requests
- proper timezones per neighbourhood instead of UTC days
- an audit log table for admin actions (who removed what, who got trusted)
- tests: convex-test for the RBAC rules + an e2e happy path with Playwright
- monitoring / alert on Admin → Automation failures instead of only showing it in the UI
- soft delete for tools so history is kept cleanly
