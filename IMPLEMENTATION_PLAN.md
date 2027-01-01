# Mooko — Implementation Plan (V1)

Greenfield build. Phases follow the master prompt's dependency order with one change:
the **dashboard shell** (layout, sidebar, role-filtered nav) is built in Phase 2 so
each feature phase ships its owner-facing page together with its public page.
Phase 10 then covers the remaining dashboard pages (overview, customers, analytics,
settings) and polish.

Every phase ends with: `typecheck` + `lint` + `test` + `build` green, RLS tests
green, mobile check at 320/375/768/1440, docs + `PROJECT_STATUS.md` updated,
completion report.

---

## ⚠️ ACTIVE PLAN — revised 2026-12-01 (loyalty deferred to V2)

Owner moved loyalty to V2. The active V1 sequence is:

| # | Phase | Notes |
|---|---|---|
| 0 | Audit & architecture | ✅ |
| 1 | Foundation, DB, auth (restaurant users + super admin; email OTP) | ✅ |
| 2 | Onboarding, multi-tenant permissions, dashboard shell, team (owner/manager) | ✅ |
| 3 | Public restaurant profile (+ Wi-Fi, socials, Google Reviews link) | ✅ |
| 4 | Digital menu | ✅ |
| 5 | QR / NFC + `engagement_events` tracking | ✅ |
| 6 | Private feedback (public form + dashboard inbox) | ✅ |
| 7 | Dashboard completion: overview, analytics (engagement), settings | ✅ |
| 8 | Super Admin | ✅ |
| 9 | PWA & mobile optimisation | ✅ |
| 9b | UI/UX spec alignment (customer → dashboard → admin → auth → marketing) | see `docs/UI_UX_GAP_ANALYSIS.md` |
| 10 | Security, integration, E2E | ✅ 2026-12-07 — subscription hardening, RLS tenant matrix, advisors, billing E2E, chained V1 journey E2E, rate-limit review (see `PROJECT_STATUS.md`) |
| 11 | Performance & production | |
| 12 | **Subscriptions: 30-day trial + manual payments** | ✅ 2026-12-03 — see `docs/SUBSCRIPTION_SYSTEM_AUDIT_AND_PLAN.md` + `docs/WORKLOG_2026-12-02_to_03.md` |

## V2 milestones (owner decision 2026-12-15)

Design: `docs/v2/SPEC.md`. One milestone per session; stop after each and wait for the
owner's "next". Every feature behind `V2_<ENGINE>` (default off). Done = engine API contract
tests + an idempotency test per handler (Identity: also PIN lockout and device revocation) +
typecheck, lint, tests, build green + docs and `PROJECT_STATUS.md` updated.

| # | Milestone | Status |
|---|---|---|
| M0 | Audit: loyalty, booking, rate limiter, ledger, idempotency, table model, cron limits | ✅ 2026-12-16, `docs/v2/M0-audit.md` |
| M1 | Event engine: `events`, `event_deliveries`, publish/subscribe, `/api/cron/tick`, scheduler, dead-delivery admin page, flags | ✅ built 2026-12-16, local DB only; plan, decisions and go-live steps in `docs/v2/M1-events.md`. Not yet applied to production (owner: confirm linked project, backup, migration repair, cron secret, then push) |
| M2 | Mailer: provider interface, templates (login, staff alert, welcome, weekly digest) | ✅ 2026-12-16, `docs/v2/M2-mailer.md`. Owner: sign-in stays on Supabase SMTP (template from the shared layout), typed HTML shell instead of React Email. Owner pastes the Magic Link template into Supabase |
| M3 | Business identity: memberships, `access.can`, recent auth, devices, staff PIN login (session design approved first) | Plan approved 2026-12-16 (`docs/v2/M3-identity-plan.md`): hidden Supabase user per PIN staff, role `pin_staff`, HMAC + `STAFF_PIN_PEPPER`, 30 min idle / 12 h max, menu availability only. ✅ built 2026-12-16, local DB only, behind `V2_IDENTITY`; `docs/v2/M3-identity.md` |
| M4 | Customer identity: anonymous customers, profile stages, WhatsApp verification, merge, consents | Plan approved 2026-12-16 (`docs/v2/M4-customers-plan.md`): cookie only on opt-in, marketing consents per restaurant, self-service delete, privacy text shown while the flag is on. ✅ built 2026-12-16, local DB only, behind `V2_CUSTOMERS`; `docs/v2/M4-customers.md` |
| M5 | Loyalty (new build, not a refit; ledger = `loyalty_transactions`): handlers, anti-abuse, redemption, perks, owner templates | Plan approved 2026-12-16 (`docs/v2/M5-loyalty-plan.md`): counter + dashboard, QR scanned by camera (typed code fallback), visit and buy-X templates + birthday and welcome perks, all plans and the trial. ✅ built 2026-12-16, local DB only, behind `V2_LOYALTY`; `docs/v2/M5-loyalty.md` |
| M6 | Notifications: web push, rules, templates, consent checks, caps | Built 2026-12-16 behind `V2_NOTIFICATIONS` (`docs/v2/M6-notifications.md`): guest push for stamps and rewards, with engagement messages consented, capped at 2 a week and held over quiet hours; PIN-lock and welcome emails to owners (`owner.signed_up` added to `register_restaurant`); owner on/off switches with previews. Local DB only |
| M7 | Analytics: rollups, owner/manager dashboards, weekly digest | Built 2026-12-16 behind `V2_ANALYTICS` (`docs/v2/M7-analytics.md`): guest visits (profile page/menu/card open or stamp, once a day), daily and hourly rollups rebuilt per restaurant-day from the event log, "Guests & loyalty" on the Analytics page with branch filter and busiest times, managers limited to assigned branches, weekly summary email to owners (own on/off switch). Local DB only |
| M8 | Orders: tables and tags, order states, live view, alerts | Built 2026-12-17 behind `V2_ORDERS` (`docs/v2/M8-orders.md`): tables with QR/NFC tags and a `tables` plan limit, guest ordering from `/o/<tag>` (profile created on first order), live status page, counter and dashboard boards polled every 5 s with a chime and late highlight, new-order push to counter devices, guest status pushes, one stamp per paid order (reversed on void), order numbers and top items on Analytics. Local DB only |
| M9 | Broadcasts | Built 2026-12-17 behind `V2_BROADCASTS` (`docs/v2/M9-broadcasts.md`), approved for web push and email only: owners send to a segment (everyone who said yes, visited in 30 days, not visited in 30 days, reward waiting, birthday month) now or up to 14 days ahead; `email_marketing` opt-in; weekly cap per message; quiet hours; one-tap unsubscribe (RFC 8058 + push action); monthly plan quota `broadcasts_per_month`; local DB only |

The old V2 backlog line (terminal, points, wallet pre-claim) is superseded by the spec.

V1 critical E2E journey (replaces the 21-step loyalty journey): admin creates
restaurant → owner invited & signs in → completes profile → builds menu → downloads
QR → visitor scans QR → sees profile → browses menu → reveals Wi-Fi → opens Google
Reviews → submits private feedback → owner reviews feedback → analytics show the
scan, views and feedback.

The original phase details below remain as reference; phases 6–9 there (customer
identity, loyalty, rewards, terminal) are V2.

---

## Phase 0 — Audit & architecture ✅
Repository empty → greenfield. Docs created. Stack and key decisions fixed (below).

## Phase 1 — Foundation, database, authentication
**Scope:** project scaffold, design tokens, base UI kit, Supabase project, core schema
(identity, restaurants, branches, members, categories, audit, rate limits), auth flows.
**Checklist**
- [ ] `create-next-app` (TS, App Router, Tailwind, `src/`), pnpm, ESLint, Prettier
- [ ] Scripts: dev, build, start, lint, typecheck, test, test:e2e, db:types
- [ ] Tailwind theme tokens (brand colours, fonts via `next/font`)
- [ ] shadcn/ui init + base components (button, input, select, dialog, drawer, tabs,
      badge, table, skeleton, sonner toasts, form)
- [ ] Supabase project (staging) + Supabase CLI + `supabase/migrations`
- [ ] Migration 0001: extensions (`citext`, `pg_trgm`), schema `app`, enums,
      `profiles`, `user_roles`, helper functions, `audit_logs`, `rate_limits`,
      `business_categories`, `restaurants`, `restaurant_branches`,
      `restaurant_members`, `member_branches`, `restaurant_settings`
- [ ] Trigger: create `profiles` on `auth.users` insert
- [ ] `@supabase/ssr` clients (server, browser, middleware), `server-only` admin client
- [ ] Auth: `/login`, `/register`, `/auth/verify` (OTP), `/auth/callback`,
      `/forgot-password`, logout; route guards in middleware
- [ ] `.env.example`, env validation with Zod (`src/config/env.ts`)
- [ ] Vitest + RTL + Playwright config; pgTAP or SQL-based RLS test harness
**Acceptance:** user can register with OTP, sign in, sign out on mobile and desktop;
session survives reload; RLS tests prove anon cannot read members/roles.

## Phase 2 — Restaurant onboarding & multi-tenant permissions
- Super-admin seed script (creates first admin, requires MFA enrolment on first login)
- Minimal `/super-admin/restaurants/create` (full admin UI in Phase 11)
- Owner invitation (Resend email) → accept → membership active
- Default branch + settings + category template copy on creation
- Dashboard shell: sidebar (role filtered), top bar, mobile drawer, restaurant switcher
- `/dashboard/profile`, `/dashboard/branches`, `/dashboard/staff` (invite, role,
  branch assignment, deactivate, last-owner protection)
- Cloudinary signed upload component
**Acceptance:** admin creates restaurant → owner invited → owner edits profile →
invites manager & staff; cross-restaurant access denied (tests).

## Phase 3 — Public restaurant profile
- `public_restaurants` view, socials, Wi-Fi (encrypted) + reveal route
- `/b/[slug]` page, ISR with on-demand revalidation on profile save
- Opening hours "open now" in restaurant TZ; hide empty sections; OG metadata
**Acceptance:** published profile renders <1s on 4G mid-range; unpublished/suspended
returns 404; Wi-Fi not readable via REST as anon.

## Phase 4 — Digital menu
- Schema: menus, categories, items; reorder RPC
- `/dashboard/menu`, `/categories`, `/items` (CRUD, images, availability, drag reorder)
- `/b/[slug]/menu` with sticky category nav, skeletons, unavailable badges
**Acceptance:** owner edits → public menu updates; prices exact (minor units).

## Phase 5 — QR / NFC infrastructure
- `access_points` table, `/t/[code]` redirect route + scan counting
- `/dashboard/qr`: QR preview, PNG + SVG download (`qrcode` lib), NFC URL copy,
  manage access points (label, branch, destination, active)
**Acceptance:** printed QR and NFC tag both open the profile on iOS + Android camera.

## Phase 6 — Customer identity & wallet
- `customer_profiles` (member code), `customer_restaurants`
- Registration completion (phone, birthday, consent) after OTP
- `join_loyalty` RPC, `/b/[slug]/loyalty` join flow (returns to profile after auth)
- `/wallet`, `/wallet/[restaurantSlug]` (member QR, balances, history)
**Acceptance:** one email → one identity across two restaurants; customer A cannot
read customer B data (tests).

## Phase 7 — Loyalty engine
- `loyalty_programs` (versioned), accounts, transactions + triggers
- RPCs: `award_stamps`, `award_points`, `adjust_balance`
- `/dashboard/loyalty`, `/settings`, `/transactions`
- Unit tests for points maths; DB tests for concurrency (parallel awards) and
  idempotency
**Acceptance:** 50 concurrent awards with 10 duplicate keys → exactly 40 txns,
correct balance; rule edit after txns → new version.

## Phase 8 — Rewards & redemption
- `rewards`, `reward_redemptions`, RPCs `redeem_reward`, `claim_reward`,
  `confirm_redemption`, `cancel_redemption`, expiry job (pg_cron)
- `/dashboard/rewards`, `/create`, `/dashboard/redemptions`, `/rewards/[rewardId]`
**Acceptance:** concurrent redemptions never produce negative balance or duplicate
redemption; cancel refunds via reverse txn.

## Phase 9 — Staff Speed Award Terminal
- `/terminal` home, search (debounced, server), camera QR scan of member code
  (`BarcodeDetector` with JS fallback), customer screen, award/redeem with
  confirmation, `/terminal/history`, `/terminal/rewards`
- Large-target UI, works one-handed on phones and on tablets in landscape
**Acceptance:** award stamp in ≤ 3 taps after customer identified; offline state
blocks actions with clear message.

## Phase 10 — Restaurant dashboard completion
- `/dashboard` overview metrics + charts (Recharts) with date filters
- `/dashboard/customers` (+ detail, export), `/dashboard/feedback`,
  `/dashboard/analytics`, `/dashboard/settings/*`
- Feedback schema + `/feedback/[restaurantSlug]` public form
- In-app notifications + Resend emails
**Acceptance:** all numbers reconcile with SQL ground truth in tests.

## Phase 11 — Super Admin
- Dashboard, restaurants (search/filter/approve/suspend/reactivate/archive), users,
  customers, categories + templates, plans, subscriptions, activity, audit logs,
  settings. MFA-gated.
**Acceptance:** suspend → public profile 404 and terminal blocked; all actions audited.

## Phase 12 — PWA & mobile optimisation
- `app/manifest.ts`, icons (generated from brand mark), Serwist service worker,
  offline page, update toast, install guide (iOS/Android), safe-area CSS,
  logout cache purge, optional web push (VAPID)
**Acceptance:** Lighthouse installable; offline shows fallback; private routes never
in Cache Storage (Playwright check).

## Phase 13 — Security, integration, E2E
- Full RLS test matrix, security headers + CSP, rate limits, CAPTCHA, 21-step
  critical journey in Playwright against staging DB, mobile viewports.

## Phase 14 — Performance & production
- Lighthouse/CWV pass (local baseline recorded 2026-12-03, see PROJECT_STATUS), bundle analysis, indexes review (`get_advisors`),
  production Supabase project, Vercel prod env, domain, Resend domain, backups,
  monitoring, smoke tests. See `docs/deployment.md`.

---

## Stack decisions

| Area | Choice | Reason |
|---|---|---|
| Framework | Next.js (latest stable) App Router, React 19, TS strict | spec |
| Package manager | pnpm | installed, fast, strict |
| Styling | Tailwind CSS v4 + shadcn/ui + lucide-react | spec |
| Motion | `motion` (Framer Motion) — customer UI only, lazy | spec, keep bundle small |
| Forms | React Hook Form + Zod | spec |
| Auth/DB | Supabase + `@supabase/ssr` | spec |
| Images | Cloudinary (signed upload, `next/image` loader) | spec |
| Email | Resend + React Email templates | spec |
| Charts | Recharts (dashboard only, dynamic import) | mature, SSR-safe |
| QR | `qrcode` (generate), `BarcodeDetector` + `jsqr` fallback (scan) | small |
| PWA | Serwist (`@serwist/next`) | maintained Workbox successor for App Router |
| Tests | Vitest, RTL, Playwright, SQL tests via Supabase CLI (`supabase test db`, pgTAP) | spec |

## Decision log

| # | Decision | Rationale |
|---|---|---|
| D1 | Greenfield in `D:\Zuoyi` | Directory empty; confirmed by user 2026-12-01 |
| D2 | Staging DB = existing empty Supabase project "PAYKARO" (`kriyplhzbsveafxbutew`, Tokyo) | Free-tier project limit; owner instructed 2026-12-01. Prod = new Mumbai project |
| D3 | Customer auth = email OTP code, not magic link | Magic links open outside installed iOS PWA |
| D4 | Restaurants created by Super Admin only in V1; start `pending` | Matches critical journey; simplest secure onboarding |
| D5 | QR/NFC encode `/t/[code]` redirect, not `/b/[slug]` directly | Scan counting, re-pointing tags, slug changes don't break printed material |
| D6 | Loyalty programmes versioned; rule changes create new version | "Do not silently change accounting rules" |
| D7 | Member code (QR) in wallet for staff identification | Fast terminal lookup; identifier only, not credential |
| D8 | Wi-Fi password AES-GCM encrypted at app layer, revealed via rate-limited route | Spec §14 |
| D9 | Rate limiting in Postgres (no Redis) | No extra infra for V1 volume |
| D10 | Dashboard shell moved to Phase 2 | Each feature phase ships end-to-end |
| D12 | **Loyalty, rewards, terminal, customer accounts/wallet deferred to V2** | Owner instruction 2026-12-01 |
| D13 | V1 analytics from anonymous `engagement_events` (no raw IP) | Real metrics without loyalty data |
| D14 | V1 auth only for restaurant users + super admin; public `/register` hidden | No customer accounts in V1 |
| D15 | One menu editor page `/dashboard/menu` (covers spec's /categories and /items routes); one menu per restaurant in UI, schema supports many | Simpler for owners |
| D16 | Menu reordering with up/down buttons, not drag-and-drop | Works with touch, keyboard and screen readers; no extra library |
| D17 | After feedback, every guest sees the same optional Google review link | Google policy forbids review gating (only inviting happy guests) |
| D18 | Restaurants can self-register via `/register` + onboarding wizard; new restaurants start `pending` and go public only after Super Admin approval (supersedes D4) | Owner decision 2026-12-01 (UI/UX spec) |
| D19 | STAFF role in V1: toggle menu item availability + read feedback, limited to assigned branches; no profile/team/QR/analytics/settings | Owner decision 2026-12-01 |
| D20 | Super Admin "Customers" page and "Total customers" metric hidden until V2 (no customer accounts in V1) | Owner decision 2026-12-01 |
| D21 | Public profile shows Mooko guest rating (aggregate only: avg + count, 12 months, ≥5 ratings, owner can hide); not Google's | Owner request 2026-12-01 |
| D22 | X (Twitter) removed as a social platform; existing X links deleted | Owner decision 2026-12-01 |
| D23 | Guest swipe: left → menu, right → "Stack" original mini game (not a Tetris clone; owner toggle) | Owner request 2026-12-01 |
| D24 | Guest pages framable same-origin only, for the dashboard live preview | Owner request 2026-12-01 |
| D25 | **Subscription system in V1**: open registration, 30-day free trial, manual payments verified by SUPER_ADMIN, expired public links redirect to the Mooko homepage (spec owner pasted 2026-12-03) | Owner decision 2026-12-03 |
| D26 | **Registration auto-publishes** (no admin approval; supersedes D18's pending flow) + trial starts immediately; marketing copy updated | Owner decision 2026-12-03 (spec §1) |
| D27 | Trial plan = `starter` row (`plan_id` is NOT NULL); existing active restaurants backfilled with an indefinite subscription | Schema constraint; audit 2026-12-03 |
| D28 | Reminder emails via pg_cron → pg_net → app `/api/cron/subscriptions` (deduped in `subscription_notifications`); per-request entitlement checks never depend on cron | Spec §9/§10 |
| D29 | **Strict payment amount**: `submit_payment` derives the expected amount from the plan + chosen interval (base period or optional yearly price) and rejects any other amount/currency; free prices are never purchasable; one open (pending/under-review) request per restaurant | Owner decision 2026-12-03 (Phase 10) |
| D30 | Leaked-password protection stays **off**: sign-in is email OTP only, no passwords | Owner decision 2026-12-03 |
| D31 | Repo migrations mirror `supabase_migrations.schema_migrations` exactly (MCP assigns the version; rename the file to match). Stale RPC overloads are dropped explicitly | Phase 10 audit found drift + duplicate versions |
| D32 | Entitlement RPC `has_active_subscription` is service-role only; `restaurant_has_wifi` / `restaurant_public_rating` stay anon-callable by design (boolean / aggregate only, no secrets) | Advisor review 2026-12-03 |
| D33 | Outbound email is never sent to fixture domains (`@test.mooko.app`, `@t.mooko`) — protects Resend sender reputation during E2E | Phase 10 |
| D34 | QR/NFC codes and branches can be **removed for good** (owner/manager, confirm dialog) via `delete_access_point` / `delete_branch` SECURITY DEFINER RPCs that re-check role and write an audit row. Past scans stay in analytics; a removed code's link shows "code not active". "Turn off" remains the reversible option | Owner request 2026-12-03 |
| D35 | Form honeypot field has a meaningless name (`mk_trap_7f3`, shared `<Honeypot />`) plus password-manager opt-outs. A field named `website` was autofilled by browsers, silently treating real sign-ups as bots (fake "check your email", nothing sent) | Bug report 2026-12-03 |
| D36 | Dashboard trial banner shows only in the **last 3 days** of the trial; the billing page always shows trial status | Owner request 2026-12-03 |
| D38 | QR/NFC links printed as `/b/<slug>/<code>` (owner 2026-12-08); same checks and scan count as `/t/<code>`, then 302 to the page. The code alone picks the restaurant: a stale or wrong slug still lands on the code's own restaurant (owners can rename slugs; no slug history). `/t/<code>` stays valid forever for older prints/NFC tags. Supersedes the URL part of D5 | Restaurant name visible in the link; printed codes never break |
| D39 | Menu scan (owner 2026-12-16): AI reads a photographed or PDF menu into a draft the owner reviews; **add only** (no replace), merge by category name, one transaction, plan limits apply. Claude via the official SDK with structured output, default `claude-opus-5-5` (`MENU_IMPORT_MODEL`), 10 scans/restaurant/day (`MENU_IMPORT_DAILY_LIMIT`). Hidden without `ANTHROPIC_API_KEY` | Rebuilt from the owner's zip on Mooko's schema (minor-unit prices, `veg/spicy/new` tags, ≤6 sizes); see `docs/menu-import.md` |
| D47 | DeepSeek replaces Claude for the menu scan (supersedes the provider in D39) and answers a guest's typed wish in "Help me choose" behind `V2_AI_PICKS`. `deepseek-flash` over plain fetch (`src/lib/ai/deepseek.ts`), thinking off. Data goes to China, so the privacy page and the scan dialog say so; the picker's results say "Picked by AI" | Owner request 2027-01-01 |
| D40 | M6 notifications (owner 2026-12-16): web push through the `web-push` package (MPL-2.0); owners get an on/off switch and a preview per guest message (no text editing); English only; owner welcome email sent through the engine on a new `owner.signed_up` event. Birthday push rides on `reward.issued` (birthday perk) instead of a separate `customer.birthday` push. Engagement: 2 per guest per restaurant per 7 days, quiet 22:00–08:00 local | 2026-12-16 |
| D42 | M8 orders (owner 2026-12-17): placing an order creates a light guest profile so paid orders earn a stamp; own plan limit `tables` (Starter 15, Growth 50, Chain unlimited); boards and the guest page refresh every 5 s with a sound for new orders (no SSE or Realtime); PIN staff use the counter, owners and managers also get a dashboard board, and only they void. A void reverses the order's stamp but keeps rewards already issued | 2026-12-17 |
| D43 | M9 broadcasts (owner 2026-12-17): approved for web push and email only (no WhatsApp, nothing automatic); a new unticked `email_marketing` opt-in per restaurant; owners only send, managers view; monthly plan quota `broadcasts_per_month` (Starter 2, Growth 8, Chain 30); send now or scheduled up to 14 days ahead, cancellable; broadcasts belong to the Notification engine; recency from Analytics `last_seen`; the weekly cap counts messages, not channels | 2026-12-17 |
| D41 | M7 analytics (owner 2026-12-16): a visit is a profiled guest opening the page, menu or card, or getting a stamp (once per guest per restaurant per local day); guest numbers go on the existing Analytics page; owners can limit managers to branches (no branches = all); weekly summary email to owners, on by default, switchable per owner, skipped when both weeks are zero. Order metrics wait for M8 | 2026-12-16 |
| D46 | UX audit Step 15 (2026-12-18): Super Admin sidebar is 5 entries (Overview, Restaurants, Billing, Platform settings, Security); grouped pages are link tabs under the section's H1, addresses unchanged (no redirects). Overview shows only non-zero action cards (adds Not live yet) or one all-clear line. Restaurants gets Follow up chips (Not live yet, Never scanned, Trial ending, No plan). | Fewer sidebar items; each page keeps its own URL and bookmark. |
| D45 | Owner 2026-12-18 (after D44): a sixth profile tab, "Socials", right after Details (lifts the D44 cap of 5). Social links leave Page sections for it; it has the same save bar, dirty tracking and Discard as Details (shared `SaveBar`). `?tab=social` opens it. Details and Socials fill the content column; the other tabs keep a 768px width. TikTok stays a field: saving sends every platform and deletes missing ones | Profile layout request 2026-12-18 |
| D44 | UX audit Step 8 (owner 2026-12-18): Restaurant profile keeps 5 tabs (Details, Hours, Wi-Fi, Locations, Page sections); social links move onto Page sections, Branches becomes the Locations tab, the time zone sits on Hours. Team leaves the sidebar for Settings (supersedes 2026-12-16 "Team back in the sidebar"). Settings lists Restaurant profile, Team, Plan & billing, Account; Security, Privacy & data and the weekly summary move into Account, currency into Plan & billing, guest messages onto Loyalty. Old addresses 308 | 2026-12-18 |
| D48 | Owner setup follows the owner's prototype: six steps at `/onboarding` (place, menu, Wi-Fi and hours, test scan, table cards), then a checklist on the dashboard home. Type of business, phone, address and web address are no longer asked at sign-up. Staff are still invited by email; loyalty in the checklist makes a real stamp card (6 visits) | 2027-01-01 |
| D49 | With table orders on, Orders replaces QR & NFC in the phone tab bar and shows a live count. Open orders over 12 hours old are set apart and closed by staff, never automatically (stamps and revenue depend on "Paid"). The restaurant profile is in the navigation instead of Settings (owner request; supersedes that part of D44) | 2027-01-02 |
| D37 | Scroll-reveal animation is movement-only (no fade): muted text has ~4.7:1 contrast, so any opacity drop fails WCAG AA. Grey text never sits on lime (`Section onLime`) | Lighthouse a11y audit 2026-12-03 |
| D11 | Points formula (V2) `floor(amount_minor × points_per_unit / unit_amount_minor)` | Integer maths, matches "10 points per PKR 100" |
