# CLAUDE.md — Mooko

Multi-tenant restaurant loyalty SaaS (Next.js App Router + Supabase). Market: Pakistan.

## SCOPE: loyalty is V2
Owner decision 2026-12-01: no loyalty, rewards, redemptions, staff terminal, customer
accounts or wallet in V1. Don't build or show them. Active phase list is at top of
`IMPLEMENTATION_PLAN.md`.

## Read first
- `MOOKO_V1_MASTER_SPEC.md` — what to build (and what NOT to build in V1)
- `DATABASE_DESIGN.md` — schema, RLS, RPCs
- `SECURITY_MODEL.md` — auth, tenant isolation, secrets, PWA cache rules
- `IMPLEMENTATION_PLAN.md` — phases, checklists, decision log
- `PROJECT_STATUS.md` — current phase; update at end of each phase

## Environment
- Windows. Git Bash fork is broken on this machine → use PowerShell tool.
- Package manager: **pnpm**. Supabase CLI via `pnpm supabase ...` (dev dependency).
- Supabase DB = project **PAYKARO** (ref `kriyplhzbsveafxbutew`, Tokyo), repurposed for Mooko
  2026-12-01. Owner decision 2026-12-11: it is also **production**; no separate staging or
  Mumbai project. Treat its data as live: no E2E runs or test data without asking, backup
  before migrations. Vercel functions stay in `hnd1`.

## Commands
`pnpm dev` · `pnpm build` · `pnpm start` · `pnpm lint` · `pnpm typecheck` ·
`pnpm test` · `pnpm test:e2e` · `pnpm db:types` (regenerate `src/types/database.ts`) ·
`pnpm smoke <url>` (post-deploy smoke test) · `pnpm check:env` (env vars; `--production` mode, see `docs/deployment.md`)

## Hard rules
- Every table: RLS enabled. Every privileged mutation: SECURITY DEFINER RPC with
  `set search_path = ''` that re-checks caller role. Server Actions also re-check
  auth + role + Zod.
- Loyalty balances change only via RPCs that insert a `loyalty_transactions` row in
  the same transaction. Ledger is append-only. Idempotency key on every award/redeem.
- Money = `bigint` minor units + currency. Never floats.
- Service-role client only in `server-only` modules. Never `NEXT_PUBLIC_` a secret.
- Service worker never caches `/api`, `/wallet`, `/dashboard`, `/terminal`,
  `/super-admin`, `/auth`. No offline mutation queues.
- No mock data in UI, no fake success toasts, no dead buttons.
- Mobile-first; verify 320px with no horizontal overflow.
- Excluded from V1: ordering, payments, reservations, POS, native apps, App Clip,
  marketing automation, cross-restaurant balances.
- Phase done = typecheck + lint + tests + build green, docs + status updated.

## Layout
`src/app` routes · `src/features/<domain>/{components,actions,schemas,queries}` ·
`src/components/ui` (shadcn) · `src/lib/supabase/{server,client,middleware,admin}` ·
`src/config` · `supabase/migrations` · `supabase/tests` · `tests/{unit,integration,e2e}` ·
`docs/`

## UI guidance skill
`.claude/skills/ui-ux-pro-max` (MIT, reviewed 2026-12-01: local CSV search only, no
network). Use it for targeted UX/chart/accessibility checks:
`python -I .claude/skills/ui-ux-pro-max/scripts/search.py "<query>" --domain ux|chart`.
Mooko's brand tokens below override any palette/font it suggests. Don't run
`--persist`/`--force` without asking.
`.claude/skills/apple-design` (MIT, Emil Kowalski, reviewed 2026-12-01: Markdown only, no
scripts) — motion/material/typography guidance. Notable rules we follow: no slow idle
loops, respect reduced motion AND reduced transparency, size-specific heading tracking.

## Brand
Base design: `docs/DESIGN_BASE.md` (owner 2026-12-06; its loyalty parts are V2). Reference:
`docs/DESIGN_SYSTEM.md`.
Black #111111 · Lime #C7F36B · White #FFFFFF · Bg #F7F7F5 · Soft #F0F0ED · Border #E7E7E3 ·
Input #D4D4CE · Muted text #6B6B6B · Headings Plus Jakarta Sans · Body Inter · Mono JetBrains Mono.
Radii 12px controls / 16px cards / 24px sheets. No backdrop-blur; borders over shadows.
Phones: `text-xs` 13px, `text-sm` 15px; controls 44px, fields and primary 48px.
