# Mooko — Database Design (V1)

> **Scope change 2026-12-01:** loyalty is V2. Sections *Customers*, *Loyalty*,
> *Rewards* and the loyalty RPCs below are the **V2 blueprint** — not created in V1.
> V1 adds `engagement_events` (below) for analytics. Feedback in V1 is anonymous
> (`customer_id` stays nullable, unused until V2).
>
> **engagement_events (V1)** — `id bigint identity`, `restaurant_id`, `branch_id`,
> `access_point_id`, `type text` (`profile_view|menu_view|scan|wifi_reveal|
> review_click|social_click|contact_click|directions_click`), `session_hash text`
> (daily-rotating salted hash, no raw IP), `created_at`. Insert only via rate-limited
> RPC `track_event`; owners/managers SELECT aggregates of their restaurant.
> Index `(restaurant_id, type, created_at)`.

Supabase PostgreSQL 17. All tables in `public` unless noted; private helpers in
schema `app` (not exposed via PostgREST). Migrations live in `supabase/migrations/`.
Types generated to `src/types/database.ts`.

## Conventions

- PK: `id uuid primary key default gen_random_uuid()`.
- Timestamps: `timestamptz`, stored UTC: `created_at default now()`, `updated_at`
  maintained by trigger `app.set_updated_at()`.
- Money: `bigint` minor units + `currency char(3)` + exponent from `app.currencies`
  (PKR exponent 2). Never floats.
- Enums as Postgres `enum` types (listed below).
- Soft state over deletes for anything referenced by history (`archived_at`, status).
- Every FK column indexed. Every table has RLS enabled (`alter table ... enable row
  level security`) — no exceptions, including lookup tables.
- `restaurant_id` is denormalised onto every tenant-owned table so RLS predicates are
  a single indexed check.

## Enums

```
platform_role        : super_admin
member_role          : owner | manager | staff
member_status        : invited | active | deactivated
restaurant_status    : pending | active | suspended | archived
program_type         : stamps | points
program_status       : draft | active | retired
txn_type             : earn | redeem | adjust | reverse
rounding_policy      : floor | round | ceil          -- default floor
reward_type          : free_item | discount | upgrade | custom
reward_status        : active | inactive | archived
redemption_status    : available | redeemed | expired | cancelled
feedback_status      : new | reviewed | archived
access_point_kind    : qr | nfc
subscription_status  : trialing | active | past_due | cancelled | expired
```

## Tables

### Identity

**profiles** — 1:1 with `auth.users` (created by trigger on signup).
`id uuid pk references auth.users on delete cascade`, `full_name text`,
`email citext not null unique`, `phone text`, `avatar_url text`, timestamps.

**user_roles** — platform roles only.
`id`, `user_id → profiles`, `role platform_role`, `granted_by → profiles`,
`created_at`, `revoked_at`. Unique `(user_id, role) where revoked_at is null`.
No INSERT policy for any client role — written only by service role / admin RPC.

### Restaurants

**business_categories** — `id`, `slug unique`, `name`, `default_settings jsonb`,
`starter_template jsonb` (menu categories, sample reward, programme defaults),
`sort_order`, `is_active`.

**restaurants** — `id`, `slug citext unique` (`^[a-z0-9](-?[a-z0-9])*$`, 3–48,
reserved-word check), `name`, `description`, `category_id → business_categories`,
`logo_url`, `cover_url`, `phone`, `email`, `website`, `address`, `city`,
`country char(2) default 'PK'`, `currency char(3) default 'PKR'`,
`timezone text default 'Asia/Karachi'`, `opening_hours jsonb` (weekly schedule,
validated by Zod + check `jsonb_typeof = 'object'`), `google_maps_url`,
`google_review_url`, `status restaurant_status default 'pending'`,
`is_published bool default false`, `section_visibility jsonb`,
`approved_at`, `suspended_at`, `archived_at`, `created_by`, timestamps.
Index: `(status)`, trigram on `name` for admin search.

**restaurant_branches** — `id`, `restaurant_id`, `name`, `address`, `city`,
`phone`, `opening_hours jsonb`, `is_default bool`, `is_active bool`, timestamps.
Partial unique `(restaurant_id) where is_default`.

**restaurant_members** — `id`, `restaurant_id`, `user_id → profiles` (nullable while
invited), `invited_email citext`, `role member_role`, `status member_status`,
`invited_by`, `invite_token_hash text`, `invite_expires_at`, `activated_at`,
`deactivated_at`, timestamps. Unique `(restaurant_id, user_id)`, unique
`(restaurant_id, invited_email) where status = 'invited'`.
Constraint trigger `app.ensure_active_owner()` — rejects any update/delete that would
leave a restaurant with zero active owners.

**member_branches** — `member_id`, `branch_id`, `restaurant_id`; pk
`(member_id, branch_id)`. Empty set for owner/manager = all branches.

**restaurant_settings** — 1:1 `restaurant_id pk`, `notification_prefs jsonb`,
`privacy_prefs jsonb`, `locale text default 'en'`, timestamps.

**restaurant_social_links** — `id`, `restaurant_id`, `platform text`
(`instagram|facebook|tiktok|whatsapp|website|other`), `url`, `sort_order`.
Unique `(restaurant_id, platform)`.

**restaurant_wifi** — `id`, `restaurant_id`, `branch_id` nullable, `ssid`,
`password_ciphertext bytea`, `password_nonce bytea`, `security text`
(`WPA|WEP|nopass`), `is_visible bool`. **No public SELECT policy.** Ciphertext is
AES-256-GCM with `APP_ENCRYPTION_KEY` (server-side only); decrypted by a rate-limited
server route when a customer taps "Connect to Wi-Fi". See `SECURITY_MODEL.md`.

### Customers

**customer_profiles** — 1:1 `user_id pk → profiles`, `phone text` (E.164,
unique where not null), `birthday date`, `member_code text unique`
(8 chars, Crockford base32, generated server-side), `marketing_consent bool`,
`terms_accepted_at timestamptz not null`, `privacy_version text`, timestamps.

**customer_restaurants** — membership of a customer at a restaurant.
`id`, `restaurant_id`, `customer_id → customer_profiles`, `joined_at`,
`joined_via` (`profile|terminal|access_point`), `access_point_id` nullable,
`last_activity_at`. Unique `(restaurant_id, customer_id)`.

### Menu

**menus** — `id`, `restaurant_id`, `name`, `is_active`, `sort_order`.
**menu_categories** — `id`, `restaurant_id`, `menu_id`, `name`, `description`,
`sort_order`, `is_visible`.
**menu_items** — `id`, `restaurant_id`, `category_id`, `name`, `description`,
`image_url`, `price_minor bigint check (>= 0)`, `currency char(3)`, `is_available`,
`is_visible`, `is_featured`, `sort_order`, timestamps.
Details (migration `menu_item_details`, 2026-12-05): `serving_size text (1–40)`,
`prep_minutes smallint (1–240)`, `calories_kcal int (0–10000)`, and
`variants jsonb` — size/price options `[{label, price_minor}]`, max 6, unique labels,
whole minor units. CHECK `app.menu_variants_ok(variants, price_minor)`: when options
exist, `price_minor` must equal the cheapest, so lists keep using it ("from PKR …").
Stored on the row so item + options save in one statement under the same RLS and
column grants (staff still can't update items).
Indexes: `(category_id, sort_order)`, `(restaurant_id)`.
Reordering via RPC `reorder_menu(restaurant_id, kind, ids uuid[])` in one statement.

### Loyalty

**loyalty_programs** — versioned; at most one `active` per restaurant.
`id`, `restaurant_id`, `version int`, `type program_type`, `name`, `description`,
`terms`, `status program_status`,
stamp rules: `stamps_required int`, `stamps_per_award int default 1`,
`award_cooldown_minutes int default 0`, `max_awards_per_day int`,
points rules: `points_per_unit int`, `unit_amount_minor bigint`,
`min_eligible_spend_minor bigint default 0`, `rounding rounding_policy default 'floor'`,
`min_redeem_balance int default 0`,
`activated_at`, `retired_at`, timestamps.
Partial unique `(restaurant_id) where status = 'active'`. Check constraints enforce
the right fields per `type`. Trigger forbids updating rule columns once any
transaction references the programme — rule changes = new version.

**customer_loyalty_accounts** — `id`, `restaurant_id`, `program_id`,
`customer_id`, `balance int not null default 0 check (balance >= 0)`,
`lifetime_earned int default 0`, `lifetime_redeemed int default 0`,
`last_txn_at`, timestamps. Unique `(program_id, customer_id)`.
Balance is written **only** by the loyalty RPCs (column privilege revoked from
`authenticated`).

**loyalty_transactions** — append-only ledger.
`id`, `restaurant_id`, `program_id`, `account_id`, `customer_id`, `branch_id`,
`type txn_type`, `delta int not null` (signed), `balance_after int not null`,
`amount_minor bigint` (points earn), `currency`, `reward_id`, `redemption_id`,
`reverses_txn_id` (unique), `reason text` (required for adjust/reverse),
`actor_id → profiles`, `idempotency_key text not null`, `request_id uuid`,
`created_at`. Unique `(restaurant_id, idempotency_key)`. No UPDATE/DELETE grants;
trigger raises on update/delete.
Indexes: `(account_id, created_at desc)`, `(restaurant_id, created_at desc)`,
`(restaurant_id, type, created_at)`.

### Rewards

**rewards** — `id`, `restaurant_id`, `program_id` nullable (null = any active
programme of matching type), `name`, `description`, `image_url`,
`reward_type reward_type`, `stamps_required int`, `points_required int`,
`valid_from`, `valid_until`, `max_per_customer int`, `status reward_status`,
timestamps. Check: exactly one of stamps/points required > 0.

**reward_redemptions** — `id`, `restaurant_id`, `reward_id`, `account_id`,
`customer_id`, `branch_id`, `reference text unique` (human code e.g. `MK-7F3K9Q`),
`status redemption_status`, `cost int`, `redeemed_by → profiles`, `redeemed_at`,
`cancelled_by`, `cancelled_at`, `cancel_reason`, `expires_at`, `idempotency_key`,
timestamps. Unique `(restaurant_id, idempotency_key)`.
V1 terminal flow creates rows directly in `redeemed` (instant redemption at counter).
`available` is used when a customer pre-claims a reward from the wallet
(`/rewards/[rewardId]` shows code) — stamps/points are deducted at claim, refunded on
cancel/expiry via `reverse` transaction.

### Feedback

**feedback** — `id`, `restaurant_id`, `branch_id`, `customer_id` nullable,
`overall_rating smallint check 1..5 not null`, `food_rating`, `service_rating`,
`atmosphere_rating` (1..5 nullable), `message text check (length <= 2000)`,
`contact_name`, `contact_email`, `contact_phone`, `status feedback_status`,
`reviewed_by`, `reviewed_at`, `ip_hash text`, `created_at`.
Insert via RPC `submit_feedback` (rate-limited by `ip_hash` + restaurant).

### QR / NFC

**access_points** — `id`, `restaurant_id`, `branch_id`, `code text unique`
(10 chars, random), `kind access_point_kind`, `label`, `destination text default
'profile'` (`profile|menu|loyalty|feedback`), `is_active`, `scan_count bigint`,
`last_scanned_at`, timestamps. Public URL: `https://mooko.app/b/{slug}/{code}` (D38; older `https://mooko.app/t/{code}` links keep working).

### Platform

**plans** — `id`, `name`, `slug unique`, `price_minor`, `currency`,
`billing_period text`, `limits jsonb` (branches, staff, menu items…), `features jsonb`,
`is_active`, `sort_order`.
**restaurant_subscriptions** — `id`, `restaurant_id`, `plan_id`,
`status subscription_status`, `starts_at`, `ends_at`, `notes`, `created_by`.
Partial unique `(restaurant_id) where status in ('trialing','active')`.
**audit_logs** — (no FKs: `actor_id` / `restaurant_id` are plain uuids so append-only
history never blocks deletion) `id bigint identity`, `actor_id`, `actor_role text`, `action text`
(dotted, e.g. `restaurant.suspend`), `target_type`, `target_id`, `restaurant_id`,
`request_id uuid`, `ip_hash`, `metadata jsonb`, `created_at`. Append-only.
Index `(restaurant_id, created_at desc)`, `(actor_id, created_at desc)`,
`(action, created_at desc)`.
**notifications** — `id`, `user_id`, `restaurant_id`, `type text`, `title`, `body`,
`data jsonb`, `read_at`, `created_at`. Index `(user_id, read_at, created_at desc)`.
**push_subscriptions** — `id`, `user_id`, `endpoint unique`, `p256dh`, `auth`,
`user_agent`, `created_at` (optional web push).
**rate_limits** (schema `app`) — `bucket text`, `window_start timestamptz`,
`count int`; pk `(bucket, window_start)`. Used by `app.check_rate_limit()`.

## Helper functions (schema `app`, SECURITY DEFINER, `search_path = ''`)

- `app.is_super_admin() → bool` — active `user_roles` row **and**
  `auth.jwt()->>'aal' = 'aal2'`.
- `app.member_role(restaurant_id) → member_role` — active membership of `auth.uid()`.
- `app.has_role(restaurant_id, roles member_role[]) → bool`.
- `app.can_access_branch(restaurant_id, branch_id) → bool`.
- `app.audit(action, target_type, target_id, restaurant_id, metadata)`.

All marked `stable`; RLS policies call them as `(select app.fn(...))` so they are
evaluated once per statement.

## Critical RPCs (`public`, SECURITY DEFINER, explicit grants to `authenticated`)

| RPC | Who | Behaviour |
|---|---|---|
| `join_loyalty(restaurant_id)` | customer | upsert membership + account for active programme |
| `award_stamps(restaurant_id, branch_id, customer_id, count, idem_key)` | staff+ | lock account, check programme active, cooldown, daily max; insert txn; update balance |
| `award_points(restaurant_id, branch_id, customer_id, amount_minor, idem_key)` | staff+ | compute points server-side; min spend; insert txn |
| `redeem_reward(restaurant_id, branch_id, customer_id, reward_id, idem_key)` | staff+ | `SELECT … FOR UPDATE` account; validate reward window/limits/balance; insert redemption + txn |
| `claim_reward(reward_id, idem_key)` | customer | creates `available` redemption with expiry |
| `confirm_redemption(reference, idem_key)` | staff+ | `available → redeemed` |
| `cancel_redemption(redemption_id, reason)` | manager+ | cancel + reverse txn |
| `adjust_balance(account_id, delta, reason, idem_key)` | manager+ | adjust txn, audited, cannot go negative |
| `submit_feedback(...)` | anyone | validated insert, rate-limited |
| `resolve_access_point(code)` | anyone | increments scan count, returns slug + destination |

Idempotency: on unique-violation of `(restaurant_id, idempotency_key)` the RPC returns
the original transaction result instead of an error, so client retries are safe.

## RLS summary

| Table | anon | customer | staff | manager | owner | super_admin |
|---|---|---|---|---|---|---|
| restaurants | SELECT active+published (public cols via view) | same | SELECT own | SELECT/UPDATE own | SELECT/UPDATE own | ALL |
| menus/categories/items | SELECT visible of public restaurants | same | SELECT own | CRUD own | CRUD own | ALL |
| restaurant_wifi | — | — | — | CRUD own | CRUD own | ALL |
| customer_profiles | — | own | members of own restaurant (limited cols via view) | same | same | SELECT |
| customer_loyalty_accounts | — | own | own restaurant | own restaurant | own restaurant | SELECT |
| loyalty_transactions | — | own | own restaurant (SELECT) | SELECT | SELECT | SELECT |
| rewards | SELECT active of public restaurants | same | SELECT | CRUD | CRUD | ALL |
| reward_redemptions | — | own | own restaurant | own restaurant | own restaurant | SELECT |
| feedback | — (insert via RPC) | own | — | SELECT/UPDATE | SELECT/UPDATE | SELECT |
| restaurant_members | — | own rows | own restaurant SELECT | manage staff | manage all | ALL |
| audit_logs | — | — | — | own restaurant SELECT | own restaurant SELECT | SELECT |
| user_roles, plans, subscriptions | — | — | — | — | own subscription SELECT | ALL |

Public restaurant data is served through view `public_restaurants`
(`security_invoker = true`) exposing only public columns.

## Customer identity rule

`auth.users` (one per verified email) → `profiles` → `customer_profiles` (once) →
many `customer_restaurants` → one `customer_loyalty_accounts` per active programme.
Joining a second restaurant never creates a new identity.

## Programme change rule

Changing type or rules of a programme that has transactions → create version N+1
(`draft`), activate it (old becomes `retired`). Old accounts keep their balances and
history and remain redeemable against rewards bound to the old programme until the
owner explicitly retires those rewards. No silent balance conversion in V1.
