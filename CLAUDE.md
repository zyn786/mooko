CLAUDE.md — Mooko

Multi-tenant restaurant loyalty SaaS (Next.js App Router + Supabase). Market: Pakistan.

SCOPE: V1 is live, V2 is built behind flags
V1 (live pilot): no loyalty, rewards, redemptions, staff terminal, customer accounts, wallet or ordering. Owner decision 2026-12-01. Active phase list is at top of IMPLEMENTATION_PLAN.md.
V2 (owner decision 2026-12-15): table orders with a live view, loyalty, WhatsApp-verified customers, staff PIN login, web push, analytics dashboards, better email. Full design: docs/v2/SPEC.md (it calls the product TapKaro; same product). Build it only as milestones M0 to M8 from that spec's "Build order" section, one milestone per session. Stop after each summary and wait for the owner to say "next". M9 (broadcasts) was approved by the owner on 2026-12-17 for web push and email only: owner-composed messages to a guest segment, sent now or at a set time, behind V2_BROADCASTS (docs/v2/M9-broadcasts.md). Nothing beyond M9 without approval.
Every V2 feature ships behind an env flag (V2_<ENGINE>, default off). With all flags off, V1 behaves exactly as today. Do not render V2 UI or serve V2 routes when the flag is off.
V2 decisions (do not reopen)
Customer identity is a WhatsApp number, verified when the customer messages Mooko's WhatsApp number (Meta webhook with signature check, no reply sent, so no outbound WhatsApp cost).
Orders are in-app, tied to a table tag. Staff mark an order paid at the counter. No online payments.
Owners sign in with an email link or OTP. Staff use a name tile plus a 4-digit PIN on an owner-registered device, with no email. Supabase Auth needs an email or phone and RLS must still isolate tenants, so write the staff-session design in the M3 plan and get the owner's OK before coding it.
One stamp per paid order, not per item. Birthdays stored as month and day only. A visit alone never earns a stamp; walk-in stamps need a staff PIN confirmation.
Excluded from V1 only (V2 builds them): ordering (in-app, no payments), loyalty, wallet, customer accounts, staff terminal.
Excluded from V1 and V2: online payments, reservations, POS, native apps, App Clip, proximity alerts, WhatsApp outbound and broadcasts, marketing automation (rule-driven or automatic campaigns; M9 broadcasts are composed and sent by an owner), cross-restaurant balances (the wallet only lists per-restaurant cards).
Read first
MOOKO_V1_MASTER_SPEC.md — what to build (and what NOT to build in V1)
DATABASE_DESIGN.md — schema, RLS, RPCs
SECURITY_MODEL.md — auth, tenant isolation, secrets, PWA cache rules
IMPLEMENTATION_PLAN.md — phases, checklists, decision log (add the V2 milestones here)
PROJECT_STATUS.md — current phase; update at end of each phase and milestone
docs/v2/SPEC.md — V2 design: engines, event catalog, build order
docs/v2/M0-audit.md — gaps between the existing code and the V2 spec (written in M0)
Environment
Windows. Git Bash fork is broken on this machine → use PowerShell tool.
Package manager: pnpm. Supabase CLI via pnpm supabase ... (dev dependency).
Supabase DB = project PAYKARO (ref kriyplhzbsveafxbutew, Tokyo), repurposed for Mooko 2026-12-01. Owner decision 2026-12-11: it is also production; no separate staging or Mumbai project. Treat its data as live: no E2E runs or test data without asking, backup before migrations. Vercel functions stay in hnd1.
Scheduler for V2: a route /api/cron/tick guarded by a secret header. Whether Vercel Cron or Supabase pg_cron drives it is decided in the M1 plan, using what M0 finds about plan limits.
Commands

pnpm dev · pnpm build · pnpm start · pnpm lint · pnpm typecheck · pnpm test · pnpm test:e2e · pnpm test:db (SQL smoke tests in supabase/tests, local DB only) · pnpm email:auth-templates (rebuild supabase/templates/magic_link.html) · pnpm db:types (regenerate src/types/database.ts) · pnpm smoke <url> (post-deploy smoke test) · pnpm check:env (env vars; --production mode, see docs/deployment.md)

Every new env var goes into .env.example and into pnpm check:env in the same change.

Hard rules
Every table: RLS enabled. Every privileged mutation: SECURITY DEFINER RPC with set search_path = '' that re-checks caller role. Server Actions also re-check auth + role + Zod.
Loyalty balances change only via RPCs that insert a loyalty_transactions row in the same transaction. Ledger is append-only. Idempotency key on every award/redeem. loyalty_transactions is the V2 ledger: extend it, never add a second ledger.
Money = bigint minor units + currency. Never floats.
Service-role client only in server-only modules. Never NEXT_PUBLIC_ a secret.
Service worker never caches /api, /wallet, /dashboard, /terminal, /super-admin, /auth, and the V2 routes /o, /orders and /u. No offline mutation queues (so no offline order queue). Web push handlers live in the existing service worker.
No mock data in UI, no fake success toasts, no dead buttons. No placeholders, TODO stubs or empty functions: leave out anything that is out of scope for the current milestone.
Mobile-first; verify 320px with no horizontal overflow.
Excluded from V1: ordering, payments, reservations, POS, native apps, App Clip, marketing automation, cross-restaurant balances. (V2 builds ordering; see SCOPE.)
Phase or milestone done = typecheck + lint + tests + build green, docs + status updated.
V2 engine rules
Engines live in src/lib/engines/<name>/ (events, identity, loyalty, order, notification, analytics). Each exposes one small public API in index.ts, marked server-only. Server Actions and UI import only that index.ts.
An engine owns its tables and never reads or writes another engine's tables. It changes another engine's state only by publishing an event. Read-only cross-engine queries go through the other engine's public API.
Events: tables events and event_deliveries. Publish through one RPC inside the same database transaction as the state change (transactional outbox). Every handler is idempotent on the event id. Payloads carry ids and numbers, never secrets. Auth emails use the shared mailer directly, never events.
Behaviour is data: loyalty rules, notification rules and templates are config rows, not code.
Providers (email, web push, WhatsApp) sit behind interfaces.
Staff actions made under a PIN session re-check role and registered device on the server and inside the RPC.
Times are stored in UTC. Day boundaries use the business time zone (default Asia/Karachi).
V2 changes to the production database
Migrations are additive (new tables, columns, RPCs). Never drop or rewrite existing data without asking. Backup before every migration. Data migrations (for example backfilling the ledger) must be reversible and run only after the owner approves.
Run DB and integration tests against a local Supabase (pnpm supabase start), never against PAYKARO. If a local database is not possible, stop and ask.
Layout

src/app routes · src/features/<domain>/{components,actions,schemas,queries} · src/lib/engines/<name> (V2 engines) · src/components/ui (shadcn) · src/lib/supabase/{server,client,middleware,admin} · src/config · supabase/migrations · supabase/tests · tests/{unit,integration,e2e} · docs/ · docs/v2/

UI guidance skill

.claude/skills/ui-ux-pro-max (MIT, reviewed 2026-12-01: local CSV search only, no network). Use it for targeted UX/chart/accessibility checks: python -I .claude/skills/ui-ux-pro-max/scripts/search.py "<query>" --domain ux|chart. Mooko's brand tokens below override any palette/font it suggests. Don't run --persist/--force without asking. .claude/skills/apple-design (MIT, Emil Kowalski, reviewed 2026-12-01: Markdown only, no scripts) — motion/material/typography guidance. Notable rules we follow: no slow idle loops, respect reduced motion AND reduced transparency, size-specific heading tracking.

Brand

Base design: docs/DESIGN_BASE.md (owner 2026-12-06; its loyalty parts are V2). Reference: docs/DESIGN_SYSTEM.md. Black #111111 · Lime #C7F36B · White #FFFFFF · Bg #F7F7F5 · Soft #F0F0ED · Border #E7E7E3 · Input #D4D4CE · Muted text #6B6B6B · Headings Plus Jakarta Sans · Body Inter · Mono JetBrains Mono. Radii 12px controls / 16px cards / 24px sheets. No backdrop-blur; borders over shadows. Phones: text-xs 13px, text-sm 15px; controls 44px, fields and primary 48px.