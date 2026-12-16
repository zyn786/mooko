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

### V2 event engine (M1, `20261216120000_v2_event_engine.sql`)

Owned by the event engine; details and decisions in `docs/v2/M1-events.md`.
**events** — `id uuid` (v7, `app.uuid_v7()`), `type`, `restaurant_id` (FK, cascade),
`branch_id` (FK, set null), `actor_type` (system/user/staff/customer), `actor_id`, `subject_id`,
`payload jsonb` (object ≤ 8 KB, ids and numbers only), `schema_version`, `occurred_at`,
`recorded_at`, `idempotency_key unique`. Append-only (trigger), 13-month retention.
**event_subscriptions** — pk `(event_type, handler)`, `active`. Config rows per engine.
**event_deliveries** — `id uuid`, `event_id`, `handler`, unique `(event_id, handler)`, `status`
(pending/failed/done/dead), `attempts`, `next_attempt_at`, `locked_until`, `claim_token`,
`last_error`, `last_attempt_at`, `done_at`.
RPCs: `app.publish_event` (inside other RPCs, same transaction), `events_publish`,
`events_claim`, `events_complete`, `events_run_scheduler` (service role only),
`admin_replay_event_delivery` (Super Admin AAL2, audited), `app.purge_events`,
`app.set_event_tick` (owner, SQL editor).

### V2 business identity (M3, `20261216130000_v2_identity_role.sql`, `20261216130100_v2_identity.sql`)

Owned by the identity engine; design in `docs/v2/M3-identity-plan.md`, build notes in
`docs/v2/M3-identity.md`.
**restaurant_members** (additive) — role value `pin_staff` (counter staff, hidden auth user
`pin-<uuid>@staff.mooko.invalid`), `display_name` (required for `pin_staff`).
**role_permissions** — pk `(role, permission)`; M3 rows: `staff.manage`, `device.manage`
(owner, manager), `menu.availability` (owner, manager, staff, pin_staff). Readable by all
signed-in users.
**devices** — `restaurant_id`, `branch_id` (composite FK to the branch), `label`, `secret_hash`
(SHA-256 hex, unique; not granted to anyone), `registered_by`, `last_seen_at`, `revoked_at`,
`revoked_by`. Owners/managers read their devices.
**staff_pins** — pk `member_id`, `restaurant_id`, `pin_hmac` (HMAC-SHA256 hex, unique per
restaurant), `failed_attempts` 0–5, `locked_until`. No grants.
**staff_sessions** — `restaurant_id`, `member_id`, `device_id`, `auth_session_id` (JWT
`session_id`, unique), `started_at`, `last_seen_at`, `ended_at`, `end_reason`. No grants.
Helpers: `app.can(restaurant, permission)` (pin_staff only with a live session),
`app.pin_session_id()` (30 min idle, 12 h max, device not revoked, member active),
`app.recent_auth(seconds)` (JWT `amr`), `app.end_staff_sessions`.
RPCs (authenticated, re-check the caller): `my_permissions`, `identity_add_pin_staff`,
`identity_set_pin`, `identity_unlock_staff`, `identity_remove_pin_staff`,
`identity_counter_staff`, `identity_register_device`, `identity_revoke_device`,
`identity_bind_staff_session`, `identity_staff_session`, `identity_end_staff_session`,
`identity_staff_menu`, `identity_staff_set_availability`. Service role only:
`identity_device_tiles`, `identity_pin_login`. Events: `staff.invited`, `staff.pin_locked`,
`device.registered`, `device.revoked`.

### V2 customer identity (M4, `20261216140000_v2_customers.sql`)

Owned by the identity engine; design in `docs/v2/M4-customers-plan.md`, build notes in
`docs/v2/M4-customers.md`. All four tables: RLS on, **no grants**; service-role RPCs only.
**customers** — UUID v7 id, `name` (1–60), `whatsapp_e164` (unique, set only together with
`verified_at`), `email` (lower case), `birth_month` + `birth_day` (both or neither, real day,
29 Feb allowed; no year), `merged_into`, `deleted_at` (deleted or merged rows hold no personal
data, enforced by a check). Stage is computed: anonymous / identified / verified / complete.
**customer_devices** — `customer_id`, `secret_hash` (SHA-256 of the cookie secret, unique),
`last_seen_at`.
**verification_requests** — `customer_id`, `code_hash` (unique), `status`
pending/verified/cancelled, `expires_at` (10 min), `message_id` (Meta id, unique: idempotency).
**consents** — `customer_id`, `restaurant_id` (null only for `profile_data`), `type`
push/whatsapp_marketing/profile_data, `source` profile/prompt/merge, `granted_at`, `revoked_at`;
one active row per (customer, type, restaurant).
RPCs (service role): `customer_create`, `customer_get`, `customer_update_profile`,
`customer_delete`, `customer_set_consent`, `customer_has_consent`,
`customer_start_verification`, `customer_verification_status`,
`customer_complete_verification` (verified / merged / already / duplicate / no_match /
expired). Events: `customer.created`, `customer.profile_updated`, `customer.verified`,
`customer.merged`, `consent.changed`.

### V2 loyalty (M5, `20261216150000_v2_identity_api.sql`, `20261216150100_v2_loyalty.sql`)

Owned by the loyalty engine; design in `docs/v2/M5-loyalty-plan.md`, build notes in
`docs/v2/M5-loyalty.md`. This replaces the V1-era loyalty sketch below (`join_loyalty`,
`award_stamps` …): none of that was built. Customer state comes only from the identity engine's
SQL API (`app.customer_is_verified`, `app.customer_is_live`, `app.counter_context`,
`app.my_member_id`). Permissions in `role_permissions`: `loyalty.manage` (owner, manager),
`loyalty.counter` (owner, manager, pin_staff).
**loyalty_programs** — one per (restaurant, kind): `stamp_card` / `perk_birthday` /
`perk_profile`; `template` visit/buy_x, `stamps_required` 2–30, `reward_label`, `item_label`
(buy_x), `cooldown_hours` 0–72, `daily_cap` 1–10, `stamp_expiry_days` 30–730 or null,
`reward_valid_days` 1–365, `branch_ids` (empty = all), `status` active/paused, `version`.
Owners and managers may select; writes only via `loyalty_save_program`.
**loyalty_cards** — one active card per (program, customer); `stamps` (cache of the ledger),
`completed_count`, `last_stamp_at`, `status` active/closed.
**loyalty_rewards** — `label`, `status` available/redeemed/expired, `redeem_by`, `perk_key`
(unique: once-only perks), who/where redeemed.
**loyalty_transactions** — the ledger: `kind` stamp_earned / reward_issued / reward_redeemed /
reward_expired / stamps_expired / merged_in / merged_out, `amount`, `stamps_after` (null iff no
card), `program_version`, `actor_type` staff/user/system, actor user, device, branch,
`source_event_id`, `idempotency_key` (unique, not null). Append-only trigger.
**loyalty_counter_codes** — `code_hash` (SHA-256), card, customer, `expires_at` (5 min),
`stamped_at` (one stamp per code).
Cards, rewards, ledger and codes: RLS on, no grants (RPCs only).
RPCs: authenticated `loyalty_save_program`, `loyalty_counter_open`, `loyalty_counter_stamp`,
`loyalty_counter_redeem`; service role `loyalty_public_offer`, `loyalty_card_view`,
`loyalty_join`, `loyalty_wallet`, `loyalty_issue_counter_code`, `loyalty_card_ledger_stamps`
and the handlers `loyalty_on_customer_verified`, `loyalty_on_customer_birthday`,
`loyalty_on_customer_merged`, `loyalty_on_daily`; identity's `customer_publish_birthdays`.
Events: `stamp.earned`, `card.completed`, `reward.issued`, `reward.redeemed`,
`customer.birthday`.

### Menu scan (`20261216160000_menu_import.sql`, see `docs/menu-import.md`)

`menu_import_runs` (restaurant_id, user_id, status `started|ok|error`, pages, items_found,
error_code, created_at, finished_at): one row per scan, drives the daily limit. RLS on, no grants.
RPCs (authenticated, owner/manager re-checked): `menu_import_start(restaurant, daily_limit)`,
`menu_import_finish(run, status, pages, items, error)` (starter only, once) and
`menu_import_apply(restaurant, menu jsonb)`, which adds categories and items to the first menu in
one transaction (add only; same-named categories reused; caps 50/500; plan trigger applies;
audit `menu.imported`).

### V2 notifications (`20261216170000_v2_notifications.sql`, see `docs/v2/M6-notifications.md`)

Notification engine tables (RLS on, no grants):
- `notification_templates (key, channel, locale, title, body)`.
- `notification_rules`: `restaurant_id` null = platform default, otherwise an owner override of
  `enabled`. Columns: rule_key, event_type, template_key, channel, recipient
  customer|owners|actor, class transactional|engagement, conditions jsonb, priority,
  owner_can_toggle. Unique on (restaurant_id, rule_key), nulls not distinct.
- `push_subscriptions (customer_id, endpoint unique, p256dh, auth, platform, last_success_at,
  revoked_at)`.
- `notifications (event_id, restaurant_id, rule_key, template_key, channel, class,
  recipient_kind, recipient_id, status queued|sent|failed|suppressed, reason, payload, not_before,
  attempts, provider_message_id)`. Unique on (event_id, recipient_kind, recipient_id, channel).

Service-role RPCs:
- `notification_rules_for`, `notification_templates_for`.
- `notification_record`: idempotent, enforces the 7-day engagement cap under an advisory lock.
- `notification_finish`, `notification_claim_due` (a 10-minute lease).
- `push_subscribe`, `push_unsubscribe`, `push_subscriptions_for`, `push_mark`.
- `notification_on_customer_merged`, `notification_forget_customer`.

Owner RPCs (role re-checked): `notification_guest_rules`, `notification_set_rule` (audit
`notification_rule.set`).

Read helpers for the engine:
- Identity: `identity_customer_has_consent`, `identity_owner_contacts`,
  `identity_pin_lock_details`.
- Loyalty: `loyalty_card_progress`, `loyalty_reward_summary`.

`register_restaurant` is redefined with the same body and now also publishes `owner.signed_up`
(key `owner.signed_up:<restaurant>`).
### V2 analytics (`20261216180000_v2_analytics.sql`, see `docs/v2/M7-analytics.md`)

Analytics engine tables (RLS on, no grants):
- `analytics_daily (restaurant_id, branch_id null = restaurant total, day, visits,
  new_customers, returning_customers, stamps_earned, rewards_issued, rewards_redeemed,
  cards_completed)`, unique (restaurant_id, branch_id, day) nulls not distinct.
- `analytics_hourly (restaurant_id, branch_id, day, hour, visits)`.
- `analytics_customer_stats (customer_id, restaurant_id, first_seen, last_seen)`.
- `notification_user_prefs (user_id, restaurant_id, rule_key, enabled)` (notification engine).

RPCs:
- Identity: `identity_record_visit(secret_hash, restaurant, source)` publishes `visit.recorded`
  once per guest, restaurant and local day.
- Service role: `analytics_recompute_day`, `analytics_apply_event`, `analytics_weekly_digest`
  (publishes `analytics.weekly_digest_ready`), `notification_opted_out`.
- Owner/manager: `analytics_guest_summary(restaurant, from, to, branch)` (managers scoped to
  `member_branches`, max 366 days). Owners: `notification_my_prefs`, `notification_set_my_pref`.
- `set_member_branches` redefined to accept managers as well as staff.

Seed: rule `weekly_digest` (email, owners, transactional).

### V2 table orders (`20261217100000_v2_orders.sql`, see `docs/v2/M8-orders.md`)

Order engine tables (RLS on, no grants):
- `order_tables (restaurant_id, branch_id, label, tag_code unique, active)`; label unique per
  branch (case-insensitive). Trigger `app.order_tables_limit` enforces plan limit `tables`
  (active tables only; Starter 15, Growth 50, Chain unlimited).
- `orders (restaurant_id, branch_id, table_id, customer_id, ticket, local_day, status, total_minor
  bigint, currency, note, client_key unique, placed/accepted/served/paid/closed timestamps,
  close_reason)`. `ticket` counts per branch and business-local day.
- `order_items (order_id, position, menu_item_id, name, variant_label, unit_price_minor, qty,
  line_total_minor, note)`: snapshot at order time.
- `order_status_history (order_id, from_status, to_status, actor_type, actor_user, device_id, at)`.
- Analytics: `analytics_daily` gains `orders_placed`, `orders_paid`, `revenue_paid_minor`;
  new `analytics_item_daily (restaurant_id, branch_id, day, menu_item_id, qty, orders)`.
- Notifications: `push_subscriptions.customer_id` nullable plus `device_id` (exactly one set);
  rule recipient `devices`; notification `recipient_kind` `branch`.
- Loyalty: ledger kind `stamp_reversed`.

RPCs:
- Service role (guests via server): `order_table_lookup(tag)`, `order_place(tag, customer,
  client_key, items, note)`, `order_for_customer`, `order_cancel_by_customer`, `order_summary`,
  `order_on_customer_merged`; `loyalty_on_order_paid`, `loyalty_on_order_voided`;
  `push_subscribe_device`, `push_unsubscribe_device`, `push_device_targets`;
  `identity_branch_devices`, `identity_device_check`.
- Staff, managers, owners: `order_live(restaurant, branch)`, `order_advance(order, to, reason)`,
  `order_void(order, reason)` (owners, managers).
- Owners, managers: `order_tables_list`, `order_table_create`, `order_table_update`,
  `order_table_delete`, `analytics_order_summary(restaurant, from, to, branch)`.
- `app.usage_count` knows `tables`; `analytics_recompute_day` adds the order columns.

Seed: permissions `orders.handle` (owner, manager, pin_staff), `orders.void`, `orders.tables`
(owner, manager); plan limits `tables`; templates and rules `order_placed` (devices),
`order_preparing`, `order_served`, `order_cancelled` (guest push, transactional).

### V2 broadcasts (`20261218100000_v2_broadcasts.sql`, see `docs/v2/M9-broadcasts.md`)

Notification engine table (RLS on, no grants):
- `broadcasts (restaurant_id, segment jsonb {kind}, channels text[] push|email, template jsonb
  {title, body, url}, status scheduled|sending|sent|cancelled|failed, reason, scheduled_at,
  audience_count, capped_count, sent_count, failed_count, skipped_count, created_by,
  claimed/enqueued/finished/cancelled timestamps, cancelled_by)`.
- Each broadcast creates `notifications` rows: `rule_key = 'broadcast'`,
  `event_id = broadcasts.id`, one per guest and channel, class `engagement`. The weekly cap now
  counts distinct `event_id`s, so one message sent on two channels counts once.

Changed:
- `consents.type` adds `email_marketing` (per restaurant). `customer_set_consent` accepts it and
  raises `email_required` without an email address.
- `app.usage_count` knows `broadcasts_per_month`, using `app.broadcasts_in_month(restaurant, at)`:
  non-cancelled broadcasts by the month of their send time, in the restaurant's time zone.

RPCs:
- Owners: `broadcast_create(restaurant, segment, channels, title, body, scheduled_at)`,
  `broadcast_cancel(id)`.
- Owners and managers: `broadcast_list(restaurant)`.
- Service role:
  - broadcasts: `broadcast_claim_due`, `broadcast_enqueue(broadcast, recipients, not_before)`,
    `broadcast_settle`, `broadcast_fail`, `broadcast_unsubscribe_target(message)`;
  - push: `push_customers_with_device`;
  - Identity: `identity_marketing_audience`, `identity_broadcast_contact`,
    `identity_revoke_marketing_consent`;
  - Loyalty: `loyalty_reward_waiting_customers`;
  - Analytics: `analytics_customer_recency`.

Seed:
- Permissions: `broadcasts.send` (owner) and `broadcasts.view` (owner, manager).
- Plan limit `broadcasts_per_month`: Starter 2, Growth 8, Chain 30.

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
