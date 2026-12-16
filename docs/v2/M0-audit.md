# V2 milestone M0: audit of the existing code against `docs/v2/SPEC.md`

_2026-12-16. Read-only: no code, schema or data changed. Production checks were read-only SQL
(table list, migration history, cron jobs, extension versions)._

The spec calls the product TapKaro and the tenant a "business". In Mooko the tenant is a
**restaurant** (`public.restaurants`), a branch is `public.restaurant_branches`, and a
membership is `public.restaurant_members`. The milestones keep the Mooko names.

## 1. Headline findings

1. **There is no loyalty code and no booking code.** The spec says the existing loyalty,
   booking and rate-limiting engines are "kept and refitted". Only the rate limiter exists.
   Loyalty is a design on paper (`docs/loyalty-engine.md`, `DATABASE_DESIGN.md` §loyalty):
   no migration, no table, no RPC, no UI. Production has 25 tables, none of them loyalty,
   customer, reward, order or table. So M5 is a new build from the design, and M8 builds the
   table model new. Nothing needs migrating or backfilling.
2. **`loyalty_transactions` does not exist yet.** CLAUDE.md says "extend it, never add a
   second ledger"; the spec calls the ledger `loyalty_ledger`. Proposal: M5 creates it once,
   named `loyalty_transactions` (CLAUDE.md wins), with the spec's columns (entry type,
   amount, actor, unique `source_event_id`) plus the design doc's `balance_after`,
   `idempotency_key` and `reverses_txn_id`.
3. **No local database is possible on this machine right now.** Docker is not installed, so
   `pnpm supabase start` cannot run, and there is no `pg_dump`/`psql` either. CLAUDE.md
   requires DB tests on a local Supabase and a backup before every migration. M1 is the
   first milestone with a migration, so **M1 is blocked until this is solved** (see §9).
4. **Production has no automatic backups.** The Supabase organisation is on the **free**
   plan (checked 2026-12-16). `docs/deployment.md` §6 already says production must move to
   Pro before the first customer. `supabase db dump` also needs Docker.
5. **The existing hourly cron call is failing.** `subscriptions-emails` (pg_cron → pg_net →
   `https://www.mooko.app/api/cron/subscriptions`) gets **403** on every run (last 6 hours
   of `net._http_response`: 6 × 403, 0 × 200). The Vault secret `app-cron-secret` exists and
   the URL is right, so the Vault value does not match `CRON_SECRET` in Vercel (or the Vercel
   variable is unset there). Trial and renewal reminder emails are not going out. The V2 tick
   would use the same mechanism, so fix this first (owner task, §9).
6. **Migration history drift.** `20261212100000_fix_cron_secret_and_url` is in the repo but
   not in production's migration history, although its effects are live (secret name and
   URL are correct). It was probably run in the SQL editor. Mark it applied with
   `pnpm supabase migration repair --status applied 20261212100000` before the next
   `db push`, or the push will re-run it.

## 2. Rate limiter: reuse as is

| Item | Found | V2 use |
|---|---|---|
| Storage | `app.rate_limits (bucket, window_start, hits)`, fixed window, RLS on, purged hourly by `rate-limits-purge` | Same table |
| Entry point | `public.rate_limit_hit` (service role) and `app.check_rate_limit` (callable inside RPCs) | RPCs call `app.check_rate_limit` in the same transaction |
| TS API | `rateLimit(bucket, limit, windowSeconds, { failOpen })` in `src/lib/security/rate-limit.ts`, fails closed in production | Per-device buckets (`pin:device:<id>`, `order:device:<id>`), per-table buckets |
| Keys | IPs and emails are hashed (`hashIdentifier`) | Same for device ids and WhatsApp numbers |

Gaps: none blocking. A fixed window allows up to 2× the limit across a window boundary,
which is fine for abuse throttling. **PIN lockout must not use the rate limiter**: 5 failures
→ 15-minute lock is state on `staff_pins` (failed attempts, `locked_until`), as the spec
says, so it survives the purge and is exact.

## 3. Idempotency: pattern exists, needs the V2 keys

- `src/lib/idempotency.ts`: a client-generated UUID becomes the row's primary key; a repeat
  insert is detected by a primary-key clash on that table only (`isRepeatInsert`). Used by
  menu and other creates. Tested in `tests/unit/idempotency.test.ts`.
- Reuse for `orders.client_key` (unique column, same detection).
- Missing: `events.idempotency_key` (unique), `loyalty_transactions.source_event_id` and
  `idempotency_key` (unique), handler idempotency on event id in `event_deliveries`
  (unique `(event_id, handler)`). All new in M1 and M5.

## 4. Table model for orders (spec open question: "can the booking table model be reused?")

There is no booking engine, so no. The closest existing model is **`public.access_points`**:
10-character random `code` from a 31-letter alphabet (~49 bits, unique), `kind` qr/nfc,
`branch_id`, `label`, `is_active`, scan counter, resolver at `/t/<code>`, QR image route
`/api/qr/[id]`, delete RPC and plan limit (`access_points` key).

Proposal for M8: a new `tables` table owned by the Order engine (`branch_id`, `label`,
`tag_code` unique, `active`), reusing the code alphabet/generator, the QR route pattern and
the `/t/` resolver pattern, but not the `access_points` rows: the engine rule says an engine
owns its tables, and access points are V1 analytics. A table tag scan can still record a V1
`scan` engagement event through the access-points API so V1 analytics keep counting.
**Owner question (M8):** do table tags count against the plan's `access_points` limit, or
get their own `tables` limit key?

## 5. Identity (M3, M4)

| Spec | Mooko today | Gap |
|---|---|---|
| `users`, `sessions`, `login_tokens` | Supabase Auth (`auth.users`, its sessions and OTP tokens) + `public.profiles` | Do not build these three tables. Owner login is already email OTP **and** magic link (`signInWithOtp`, `/auth/callback` with `verifyOtp`), rate-limited per IP and email |
| `memberships` | `restaurant_members` (role enum `owner, manager, staff`) + `member_branches` (empty = all branches) | Exists. Staff role exists, but every member must have a `user_id` or `invited_email` (check constraint), i.e. an email. PIN-only staff need an additive change (name column, PIN-staff kind) and the session design CLAUDE.md asks for before coding |
| `auth.requireRecentAuth` (15 min) | None | Read the sign-in time from the JWT `amr` claim timestamps |
| `access.can(actor, action, resource)` | SQL helpers `app.has_role`, `app.my_restaurant_ids`, `app.can_access_branch`, `app.can_manage_role` | Build `access.can` on top of these; add a role-permission table only for the new actions |
| Team limit on invite | `team_members` plan limit enforced by a BEFORE INSERT trigger | PIN staff rows are members, so the trigger covers them |
| `devices`, `staff_pins` | None | New (M3) |
| `customers`, `verification_requests`, `consents` | None. Guests are anonymous; V1 analytics use a cookieless hash of IP + user agent + day | New (M4). A device cookie for anonymous customers is new personal data: update the privacy policy and Settings → Privacy & data in M4 |
| WhatsApp webhook | None | New (M4), Meta signature check, no outbound |

## 6. Events, scheduler, analytics (M1, M7)

- **No event log exists.** `public.audit_logs` is append-only (trigger) with dotted action
  names, written by V1 RPCs. Keep it for V1. The V2 `events` table is separate; V1 audit
  rows are not migrated into it.
- **Name clash to avoid:** `/api/events` is the V1 engagement beacon. The V2 events engine
  must not use that path.
- **Scheduler.** Production has pg_cron 1.6.4 and pg_net 0.20.4, already driving three hourly
  jobs (one via Vault secret + `net.http_post`). Vercel's plan is not recorded in the repo;
  Vercel Cron on Hobby runs at most once a day, which cannot do a one-minute tick.
  **Recommendation for the M1 plan:** pg_cron every minute → `net.http_post` to
  `/api/cron/tick` with the Vault secret, exactly like `subscriptions-emails`. Works on
  every Vercel plan; 1,440 calls a day. Depends on finding 5 being fixed.
- **Time zones.** `restaurants.timezone` exists (default `Asia/Karachi`) and V1 analytics
  already cut days with `at time zone r.timezone`. Reuse it; branches have no own time zone.
- **V1 analytics** read `engagement_events` live (scans, views, clicks). V2 rollups are new
  tables fed from `events`. V1 dashboards stay unchanged when the flags are off.
- **Free plan size**: 500 MB database. 13 months of raw events is fine for the pilot (4
  restaurants); revisit retention before scaling.

## 7. Mailer and notifications (M2, M6)

- `src/lib/email.ts`: `sendEmail` over Resend's HTTP API, inline HTML templates, returns
  `{ sent: false }` when `RESEND_API_KEY` is unset. Used by invites, feedback alerts and
  subscription emails. No provider interface, no React Email (not installed).
- Supabase Auth emails (OTP, magic link, invites) go through **Supabase's own templates over
  Resend SMTP** (`docs/deployment.md` §1), not through `sendEmail`. The spec wants auth
  emails through the shared mailer. Options for M2: keep Supabase SMTP (no change, tokens
  never touch our code) or a Send Email Hook into the mailer. Recommend keeping SMTP and
  matching the template look.
- Sending domain: SPF/DKIM/DMARC for Resend is documented in `docs/deployment.md`; whether
  it is verified live is an owner check (M2 outside task).
- **No web push** anywhere: no `push` handler in `public/sw.js`, no VAPID keys. New in M6.
- `restaurant_settings.notification_prefs` (jsonb) exists for V1 owner email prefs.

## 8. Orders, menu, service worker, flags

- **Menu snapshot.** `menu_items.price_minor` is `bigint` + `currency char(3)`, with
  `variants jsonb` (up to 6 `{label, price_minor}`; when present `price_minor` = cheapest)
  and `is_available`. The spec's `order_items` lacks the chosen option: add `variant_label`
  to the name/price snapshot in M8.
- **Service worker** caches pages by allowlist only (`/b/<slug>` and `/b/<slug>/menu`
  without a query). `/wallet`, `/terminal`, `/o`, `/orders` are already never cached, but
  add them to `PRIVATE_PREFIXES` explicitly when those routes are added. The table menu must
  not be served at a cached path (use `/o/...` or keep a query string). No offline queues
  exist.
- **Live view (M8).** SSE on Vercel functions is bounded by function duration; the spec's
  5-second polling fallback covers it. Supabase Realtime (RLS-aware) is an alternative to
  weigh in the M8 plan.
- **Feature flags.** None exist. M1 adds `src/config/flags.ts` reading `V2_<ENGINE>`
  (default off), and each flag goes into `.env.example` and `scripts/check-env.mjs`.
- **Engines folder.** `src/lib/engines/` does not exist yet.

## 9. Owner decisions and tasks before M1

| # | Item | Why |
|---|---|---|
| 1 | **Local database:** install Docker Desktop on this machine (enables `pnpm supabase start` and `supabase db dump`), or say how DB tests should run | CLAUDE.md: DB tests never against PAYKARO; stop and ask if no local DB |
| 2 | **Backups:** move the Supabase org to Pro (daily backups), or accept a `db dump` per migration once Docker is in | Free plan has no backups; CLAUDE.md requires a backup before each migration |
| 3 | **Fix the cron secret:** set the Vault `app-cron-secret` to the same value as `CRON_SECRET` in Vercel (SQL in `20261212100000_fix_cron_secret_and_url.sql`) | Hourly subscription emails have been failing with 403; the V2 tick uses the same path |
| 4 | Confirm Vercel plan (Hobby or Pro) | Confirms pg_cron as the tick driver |
| 5 | Outside tasks from the spec: sending domain (M2), Meta Business + WhatsApp number (M4), counter devices (M3), table tags (M8) | Calendar time |

**Owner answers 2026-12-16:** (1) owner installs Docker Desktop; M1 starts after that.
(2) Stay on the free plan; take a manual `pnpm supabase db dump --linked` (schema and
`--data-only`) before every migration. (4) Vercel is on **Hobby**, so pg_cron drives the
one-minute `/api/cron/tick`. (3) still open.

## 10. Spec vs CLAUDE.md conflicts (CLAUDE.md wins)

- Ledger name: `loyalty_ledger` (spec) → `loyalty_transactions` (CLAUDE.md).
- Wallet "cross-business with the current café pinned first": allowed only as a list of
  per-restaurant cards; no shared balance.
- Reservations, App Clip, proximity alerts, WhatsApp outbound and broadcasts (M9): excluded.
- Spec identity tables `users`/`sessions`/`login_tokens`: replaced by Supabase Auth.
