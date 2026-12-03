# Mooko — Subscription System: Audit Report & Implementation Plan

_Date: 2026-12-03 · Status: proposal, awaiting owner approval before implementation_

Source spec: owner message 2026-12-03 (30-day trial + manual payment + subscription enforcement).

---

## 1. AUDIT — WHAT EXISTS TODAY

### 1.1 Registration & trial
- Registration: email OTP → `register_restaurant` RPC (`supabase/migrations/20261201071840_self_signup.sql:4`).
  Inserts restaurant with `status='pending'`, `is_published=false` → **requires SUPER_ADMIN approval**
  (`admin_set_restaurant_status`, `20261130193221_onboarding_and_team.sql:68`).
- **Conflict with spec**: spec §1 says "No manual approval. Automatic restaurant creation. Automatic 30-day trial."
  Current marketing copy + admin flow says "We review every restaurant before it goes live."
  → Decision point D1 below.

### 1.2 Subscription schema (stubs already exist)
- `public.restaurant_subscriptions` (`20261130220917_super_admin.sql:76-102`):
  id, restaurant_id (cascade), plan_id (restrict), status text check
  `('trialing','active','past_due','cancelled','expired')`, `starts_at date`, `ends_at date`, notes,
  created_by, timestamps. Unique index: one *current* row per restaurant
  (`status in ('trialing','active','past_due')`). RLS: select = super_admin or owner;
  insert/update = super_admin only. No RPCs — writes are direct table ops through RLS.
- `public.plans` (`super_admin.sql:50-71`): slug, name, description, `price_minor bigint`, `currency char(3)`,
  `billing_period text ('monthly','yearly','one_time')`, `limits jsonb` (never enforced anywhere),
  is_active, sort_order. Seeded: `starter` (0 PKR), `growth` (0 PKR) — free stubs.
- Gaps: no price snapshot on subscription; `ends_at` is `date` not timestamptz; no trial timestamps;
  no payments / payment-method / notification tables; no storage buckets; **no cron**; no limits enforcement.

### 1.3 Public surface (customer-facing) — where an expired check must go
All fetched via `getPublicRestaurant` (`src/features/public-page/queries.ts:37`, anon client, RLS-gated,
Next 16 `"use cache"` + `cacheLife("hours")` + tags `restaurant:<id>` / `restaurant-slug:<slug>`):

| Surface | File | Today | Needed |
|---|---|---|---|
| `/b/[slug]` profile | `src/app/b/[slug]/page.tsx` | `notFound()` when RLS hides row | redirect to root when expired |
| `/b/[slug]/menu` | `src/app/b/[slug]/menu/page.tsx` | same | same |
| `/b/[slug]/play` | `src/app/b/[slug]/play/page.tsx` | same | same |
| `/feedback/[slug]` | `src/app/feedback/[restaurantSlug]/page.tsx` | same | same |
| QR/NFC short link | `src/app/t/[code]/route.ts:28-35` | admin query, checks `is_active/status/is_published`, 302 to page | + subscription check → 302 to root |
| Wi-Fi API | `src/app/api/wifi/route.ts:34-46` | admin query, returns SSID/password | + subscription check → 404/410 |
| Feedback submit | `src/features/feedback/public-actions.ts:46-53` | admin query, inserts feedback | + subscription check → reject |
| Events beacon | `src/features/engagement/record.ts:36-43` | re-checks status/published | + subscription check (consistency) |

Auth'd routes (`/api/qr/[id]`, `/api/uploads/sign`) = owner/manager only, no entitlement needed.
Middleware = `src/proxy.ts` (session refresh only; no data). Public RLS fn `app.is_public_restaurant`
checks only `status='active' AND is_published`.

Cache invalidation pattern exists: `invalidatePublicRestaurant()` (`src/features/public-page/invalidate.ts:10`)
/ `revalidateTag(restaurantTag(id))` — must fire on every subscription state change.

### 1.4 Super-admin area (patterns to reuse)
- Auth: `getAdminGate()` (`src/features/super-admin/guard.ts:15`) = session + `isPlatformAdmin` +
  MFA AAL2 gate; DB-side `app.is_super_admin()` requires `aal2` JWT. Pages 404 non-admins.
- Actions (`src/features/super-admin/actions.ts`): zod → `requireAdminAal2()` → mutate → `refresh()`;
  sensitive multi-step ops via security-definer RPCs (`set search_path = ''`, re-check caller,
  `perform app.audit(...)`). `friendlyDbError` for DB errors.
- Existing pages: overview (StatTile grid), restaurants (+detail tabs incl. Plan tab with
  AssignPlanForm/EndSubscriptionButton), categories, **plans** (full CRUD cards), **subscriptions**
  (read-only table + filters + pagination), inbox, users, audit-logs.
- Audit: `app.audit()` RPC + `app.audit_row_change()` trigger (attached to plans/subscriptions/categories).
- UI kit: PageHeader/PageSkeleton/EmptyState/StatTile/FormField/CopyButton/formatMoney.
- Missing for spec: payment settings CRUD, payment verification review, subscription stats,
  billing page for owners, nothing payment-related anywhere (0 hits in migrations).

### 1.5 Email & infra
- Resend via raw `fetch` in `src/lib/email.ts:11` (`sendEmail` → bool, no queue/retry, inline HTML
  templates in feature code). No React Email, no templates dir.
- Cron: **absent**. No pg_cron install in migrations, no edge functions. Extension must be enabled
  in Supabase dashboard. Spec §9 requires per-request checks regardless of cron — fine.
- Storage: no buckets/policies in migrations; images on Cloudinary. Private bucket + policies =
  new migration (or reuse Cloudinary signed uploads — spec asks Supabase private bucket).

---

## 2. DECISIONS NEEDED (owner)

- **D1 — Registration approval.** ~~Spec §1: no manual approval, auto-create + auto-trial. Current:
  approval gate before publish.~~ **DECIDED 2026-12-03: follow spec.** `register_restaurant` becomes
  status `active` + `is_published=true` + trial created; super-admin "Approve" step removed;
  marketing copy updated.
- **D2 — Trial plan.** `restaurant_subscriptions.plan_id` is NOT NULL. Use `starter` as the trial
  plan row (price 0), or make plan_id nullable for trials. Recommended: `starter` = trial plan. ✅ (default)
- **D3 — Plan pricing shape.** Spec wants monthly AND annual price per plan. Current schema has
  single `price_minor` + `billing_period`. Recommended: add `price_yearly_minor bigint` column
  (null = yearly not offered); keep `billing_period` for `one_time`.
- **D4 — pg_cron.** Needs "pg_cron" enabled in Supabase dashboard (Database → Extensions) +
  migration installing `pg_cron` + scheduled job. Owner action, not code.
- **D5 — Loyalty URLs.** Spec mentions loyalty wallet URLs. Loyalty is V2 (no such routes exist) —
  nothing to gate. No-op.

---

## 3. IMPLEMENTATION PLAN (11 phases)

### Phase 1 — Architecture & audit ✅ (this document)

### Phase 2 — Database migrations (`supabase/migrations/20261203_subscriptions.sql`)
1. `public.payment_methods`: id, name, provider, account_holder, bank_name, account_number, iban,
   wallet_number, instructions, currency char(3), is_active, sort_order, timestamps.
   RLS: select = authenticated (active only) + super_admin (all); write = super_admin via RPC
   `admin_save_payment_method` / `admin_delete_payment_method` (delete restrict by FK → no
   historical dependency requirement satisfied). `audit_row_change` trigger.
2. `public.subscription_payments`: id, restaurant_id (cascade), subscription_id (set null),
   plan_id (restrict), payment_method_id (restrict), amount_minor bigint > 0, currency char(3),
   transaction_reference text, payment_date date, proof_storage_path text, status text check
   `('pending','under_review','approved','rejected','cancelled')`, submitted_at, reviewed_at,
   reviewed_by (set null), rejection_reason, internal_note, timestamps. Partial unique index on
   `(payment_method_id, upper(transaction_reference))` where `status in ('pending','under_review','approved')`
   → duplicate detection. RLS: select = owner (own restaurant) / super_admin; insert = owner only
   (status forced 'pending' via RPC); update = super_admin only. `audit_row_change` trigger.
3. `public.subscription_notifications`: id, restaurant_id, kind text, dedupe_key text,
   sent_at, unique (restaurant_id, kind, dedupe_key) → reminder/payment email idempotency.
4. Extend `restaurant_subscriptions`: add `trial_started_at timestamptz`, `trial_ends_at timestamptz`,
   `current_period_start timestamptz`, `current_period_end timestamptz`, `price_snapshot_minor bigint`,
   `price_snapshot_currency char(3)`, `activated_by uuid`. Keep `starts_at/ends_at` (legacy UI reads).
5. Plans: add `price_yearly_minor bigint` (D3).
6. RPCs (security definer, `set search_path = ''`, caller re-check, `app.audit`):
   - `app.has_active_subscription(p_restaurant uuid) → boolean` — true when a current row exists and
     (trialing: `trial_ends_at > now()`) or (active: `current_period_end > now()`) or past_due grace.
     Used by public pages (admin-client checks) + API routes.
   - `public.register_restaurant` — extend: also insert trial subscription row
     (`status='trialing'`, trial timestamps now / now+30d, plan = starter). Atomic with restaurant insert.
   - `public.submit_payment(...)` — owner-only, validates plan/method/amount/currency/file path,
     inserts pending row, returns id. Duplicate ref → friendly error.
   - `public.admin_review_payment(p_id, p_approve, p_note)` — atomic: `select ... for update` on the
     payment row; only pending/under_review → approved/rejected; on approve: cancel current sub row,
     insert active row (period start = max(now, old end), end = start + plan billing interval;
     snapshot price), set reviewed_by/at, audit. Idempotent (double-approve no-op / second admin
     gets "already reviewed").
   - `public.admin_extend_trial(p_restaurant, p_days, p_reason)` — documented reason → notes + audit.
7. Private storage bucket `payment-proofs`: policies — owner inserts via signed upload route,
   admin reads via signed URL route; never public.
8. `pg_cron`: `create extension if not exists pg_cron` + hourly job `subscriptions_maintenance()`:
   expire elapsed trials/subs, send due reminders (dedup via notifications table), delete none.

### Phase 3 — Trial management
- `register_restaurant` + `admin_create_restaurant` create trial rows (atomic).
- Billing page reads subscription; trial banner "Your Mooko free trial is active" + days remaining.

### Phase 4 — Entitlement engine
- `src/lib/subscriptions/entitlement.ts`: server helpers `getEntitlement(restaurantId)`,
  `isRestaurantActive(...)`, using admin client + `app.has_active_subscription` (single source).
- `getPublicRestaurant` / `getPublicMenu`: switch to admin client, return
  `{ restaurant, expired: boolean }` so pages can distinguish 404 vs expired-redirect.
- Cache: entitlement result must be part of cached data; invalidate via existing
  `invalidatePublicRestaurant()` on every subscription transition (approve/expire/extend/suspend).

### Phase 5 — Expired-link redirects (critical path)
- `/b/[slug]`, `/b/[slug]/menu`, `/b/[slug]/play`, `/feedback/[slug]`: expired → `redirect("/")`
  (server-side; root = https://mooko.app). No slug/QR/NFC data deleted; works again immediately
  on re-activation (invalidate cache on approve).
- `/t/[code]`: expired → 302 root (instead of `/t-not-found`). `/api/wifi`: expired → 404, no data.
- `submitFeedback` + `recordEvent`: expired → reject/no-op.
- No client-side JS redirects. `no-store` on redirect responses where relevant.

### Phase 6 — Manual payment submission (owner)
- `/dashboard/settings/billing`: current subscription state machine (trial / pending / active /
  expired), active plans (D3 pricing), active payment methods with copy buttons
  (`CopyButton` exists), submit form (plan, method, amount, currency, ref, date, proof upload,
  notes). Proof upload: new authenticated route → private bucket; type/size validated
  (jpg/jpeg/png/webp/pdf, ≤ 5 MB). Submitting inserts `pending` only — never activates.

### Phase 7 — Admin payment verification
- `super-admin/payments` page (nav → Billing group): filter tabs (pending/under_review/approved/
  rejected/all) + pagination (copy subscriptions page pattern), columns per spec.
- Review panel: restaurant info, payment details, proof via signed URL, plan, approve / reject
  (reason required) / internal note. All via `admin_review_payment` RPC. Audit log prefix
  `payment_verification.*` added to audit-logs FILTERS.

### Phase 8 — Activation & renewal
- Approval → RPC atomically creates active subscription period, reactivates public pages
  (cache invalidation), emails owner. Rejected → row preserved + reason, owner may resubmit.
  Renewal = new payment → new period (`current_period_start = max(now, current_end)`).

### Phase 9 — Emails & cron
- `src/lib/email.ts` templates (brand: white bg, logo, lime accents, minimal): trial_reminder
  (10/5/2/0 days), payment_submitted, payment_approved, payment_rejected, subscription_activated,
  paid_reminder (7/3/0). Dedupe via `subscription_notifications` unique key. Cron drives sends;
  nothing auto-charges/renews.

### Phase 10 — Dashboards
- Owner billing page (§11 states) + payment history.
- Super-admin: overview stats (total/trialing/active/expired/pending/approved/rejected/monthly &
  annual approved revenue/trial conversion — pending & rejected never counted), payment settings
  CRUD (plans-page pattern), plans page gains yearly price + archive, subscriptions page gains
  stats + row actions, trial management on restaurant detail (extend trial w/ reason).

### Phase 11 — Security & tests
- `supabase/tests/` smoke: payment RLS isolation (A can't read B's payment/proof), approve requires
  super_admin, double-approve blocked, owner can't set status.
- Unit: zod schemas, money math, entitlement logic, notification dedupe.
- E2E: register → trial active → seed past trial → public links redirect to root, no data leak →
  submit payment → admin approves → links live again, QR/NFC unchanged. Dashboard states per §11.
- Phase done = typecheck + lint + tests + build green, docs + `PROJECT_STATUS.md` updated.

### Out of scope (explicit)
- Payment gateways, auto-charge, auto-renew (manual only).
- Loyalty URLs (V2 — no routes exist).
- Hardcoded payment info (config table only).

---

## 4. ACCEPTANCE MAPPING (spec §17)
Journey steps 1–20 map to: trial = P3, links redirect = P5, owner billing = P6/P10, admin verify =
P7/P10, activate = P8, emails = P9, preserved data = P2/P5 (no deletes anywhere).
