# Data model

Every table, column, constraint, index, security policy, trigger, database function, enum, storage
bucket and scheduled job, as it stands in the **local** database after all 56 migrations in
`supabase/migrations` (`20261130185310_foundation.sql` to `20261219100000_menu_category_availability.sql`). Branch `v2-milestones`, 2026-12-18.

## How this was built

- **Source of truth:** a read-only snapshot of the local Supabase database (container
  `supabase_db_Zuoyi`, session set to `default_transaction_read_only = on`), reading `pg_class`,
  `pg_attribute`, `pg_constraint`, `pg_index`, `pg_policy`, `pg_trigger`, `pg_proc`,
  `information_schema.role_table_grants`, `storage.buckets` and `cron.job`. Production was not
  queried.
- **Migrations:** each table and function is matched to the migration that creates it (first
  `create table` / every `create or replace function`, in file order). Every table found in the
  migrations exists locally.
- **Used in code:** `.from("<table>")` and `.rpc("<function>")` calls across `src` (the generated
  `src/types/database.ts` excluded). Engines reach their tables through their own module; other
  tables are only touched by database functions.
- Schemas: `public` (55 tables) and `app` (1 table, private helpers and 58 functions).
  Extensions installed: `citext`, `pg_cron`, `pg_net`, `pg_stat_statements`, `pg_trgm`, `pgcrypto`, `plpgsql`, `supabase_vault`, `uuid-ossp`.
- Scheduled-job commands are summarised (function or URL called); the full command text is in the
  migration named beside it. No secret values are recorded.

## Summary

- 56 tables; row-level security is enabled on all of them. 28 have no policy at all
  (only definer functions and the service role reach them): `public.analytics_customer_stats`, `public.analytics_daily`, `public.analytics_hourly`, `public.analytics_item_daily`, `public.broadcasts`, `public.consents`, `public.customer_devices`, `public.customers`, `public.event_subscriptions`, `public.loyalty_cards`, `public.loyalty_counter_codes`, `public.loyalty_rewards`, `public.loyalty_transactions`, `public.menu_import_runs`, `public.notification_rules`, `public.notification_templates`, `public.notification_user_prefs`, `public.notifications`, `public.order_items`, `public.order_status_history`, `public.order_tables`, `public.orders`, `public.push_subscriptions`, `app.rate_limits`, `public.staff_pins`, `public.staff_sessions`, `public.subscription_notifications`, `public.verification_requests`.
- 204 functions: 184 security definer, 20 invoker; 13 are trigger functions.
  Callable by `anon`: 10; by `authenticated`: 84. The API exposes only the `public` and
  `graphql_public` schemas (`supabase/config.jsonc:15`), so the `app` functions with an execute
  grant (`audit_row_change`, `events_immutable`, `is_public_restaurant`, `loyalty_ledger_guard`, `stamp_contact_handled`, `stamp_feedback_review`, `validate_timezone`) cannot be called through `/rest/v1/rpc`; the
  ones anon can call through the API are `restaurant_has_wifi`, `restaurant_public_rating`, `restaurant_wifi_ssid`.
  Security definer without a fixed `search_path`: none.
- 4 enums, 2 storage buckets, 3 scheduled jobs active locally.
- Money columns are `bigint` minor units with a currency column (no `numeric`/`real` money columns:
  none found).

## Index

| Table | Area | Columns | RLS | Policies | Created in |
|---|---|---|---|---|---|
| [`public.access_points`](#publicaccess_points) | core (V1) | 13 | on | 3 | 20261130205817 |
| [`public.analytics_customer_stats`](#publicanalytics_customer_stats) | analytics engine | 4 | on | 0 | 20261216180000 |
| [`public.analytics_daily`](#publicanalytics_daily) | analytics engine | 14 | on | 0 | 20261216180000 |
| [`public.analytics_hourly`](#publicanalytics_hourly) | analytics engine | 5 | on | 0 | 20261216180000 |
| [`public.analytics_item_daily`](#publicanalytics_item_daily) | analytics engine | 6 | on | 0 | 20261217100000 |
| [`public.audit_logs`](#publicaudit_logs) | core (V1) | 11 | on | 1 | 20261130185310 |
| [`public.brand_page`](#publicbrand_page) | core (V1) | 16 | on | 2 | 20261204093443 |
| [`public.broadcasts`](#publicbroadcasts) | notification engine | 20 | on | 0 | 20261218100000 |
| [`public.business_categories`](#publicbusiness_categories) | core (V1) | 9 | on | 4 | 20261130185310 |
| [`public.consents`](#publicconsents) | identity engine | 7 | on | 0 | 20261216140000 |
| [`public.contact_requests`](#publiccontact_requests) | core (V1) | 11 | on | 2 | 20261201074318 |
| [`public.customer_devices`](#publiccustomer_devices) | identity engine | 5 | on | 0 | 20261216140000 |
| [`public.customers`](#publiccustomers) | identity engine | 11 | on | 0 | 20261216140000 |
| [`public.devices`](#publicdevices) | identity engine | 10 | on | 1 | 20261216130100 |
| [`public.engagement_events`](#publicengagement_events) | core (V1) | 6 | on | 1 | 20261130205817 |
| [`public.event_deliveries`](#publicevent_deliveries) | events engine | 12 | on | 1 | 20261216120000 |
| [`public.event_subscriptions`](#publicevent_subscriptions) | events engine | 4 | on | 0 | 20261216120000 |
| [`public.events`](#publicevents) | events engine | 12 | on | 1 | 20261216120000 |
| [`public.feedback`](#publicfeedback) | core (V1) | 18 | on | 2 | 20261130211907 |
| [`public.loyalty_cards`](#publicloyalty_cards) | loyalty engine | 11 | on | 0 | 20261216150100 |
| [`public.loyalty_counter_codes`](#publicloyalty_counter_codes) | loyalty engine | 7 | on | 0 | 20261216150100 |
| [`public.loyalty_programs`](#publicloyalty_programs) | loyalty engine | 17 | on | 1 | 20261216150100 |
| [`public.loyalty_rewards`](#publicloyalty_rewards) | loyalty engine | 14 | on | 0 | 20261216150100 |
| [`public.loyalty_transactions`](#publicloyalty_transactions) | loyalty engine | 17 | on | 0 | 20261216150100 |
| [`public.member_branches`](#publicmember_branches) | core (V1) | 4 | on | 1 | 20261130185310 |
| [`public.menu_categories`](#publicmenu_categories) | menu (V1) | 9 | on | 5 | 20261130203257 |
| [`public.menu_import_runs`](#publicmenu_import_runs) | menu (V1) | 9 | on | 0 | 20261216160000 |
| [`public.menu_items`](#publicmenu_items) | menu (V1) | 21 | on | 5 | 20261130203257 |
| [`public.menus`](#publicmenus) | menu (V1) | 7 | on | 5 | 20261130203257 |
| [`public.notification_rules`](#publicnotification_rules) | notification engine | 14 | on | 0 | 20261216170000 |
| [`public.notification_templates`](#publicnotification_templates) | notification engine | 6 | on | 0 | 20261216170000 |
| [`public.notification_user_prefs`](#publicnotification_user_prefs) | notification engine | 5 | on | 0 | 20261216180000 |
| [`public.notifications`](#publicnotifications) | notification engine | 17 | on | 0 | 20261216170000 |
| [`public.order_items`](#publicorder_items) | order engine | 10 | on | 0 | 20261217100000 |
| [`public.order_status_history`](#publicorder_status_history) | order engine | 8 | on | 0 | 20261217100000 |
| [`public.order_tables`](#publicorder_tables) | order engine | 8 | on | 0 | 20261217100000 |
| [`public.orders`](#publicorders) | order engine | 19 | on | 0 | 20261217100000 |
| [`public.payment_methods`](#publicpayment_methods) | subscriptions (V1) | 14 | on | 1 | 20261203095618 |
| [`public.plans`](#publicplans) | subscriptions (V1) | 16 | on | 4 | 20261130220917 |
| [`public.profiles`](#publicprofiles) | core (V1) | 7 | on | 2 | 20261130185310 |
| [`public.push_subscriptions`](#publicpush_subscriptions) | notification engine | 10 | on | 0 | 20261216170000 |
| [`app.rate_limits`](#apprate_limits) | platform (private schema) | 3 | on | 0 | 20261130185310 |
| [`public.restaurant_branches`](#publicrestaurant_branches) | core (V1) | 11 | on | 4 | 20261130185310 |
| [`public.restaurant_members`](#publicrestaurant_members) | core (V1) | 14 | on | 1 | 20261130185310 |
| [`public.restaurant_settings`](#publicrestaurant_settings) | core (V1) | 6 | on | 2 | 20261130185310 |
| [`public.restaurant_social_links`](#publicrestaurant_social_links) | core (V1) | 7 | on | 5 | 20261130201207 |
| [`public.restaurant_subscriptions`](#publicrestaurant_subscriptions) | subscriptions (V1) | 18 | on | 3 | 20261130220917 |
| [`public.restaurant_wifi`](#publicrestaurant_wifi) | core (V1) | 9 | on | 4 | 20261130201207 |
| [`public.restaurants`](#publicrestaurants) | core (V1) | 27 | on | 3 | 20261130185310 |
| [`public.role_permissions`](#publicrole_permissions) | core (V1) | 2 | on | 1 | 20261216130100 |
| [`public.staff_pins`](#publicstaff_pins) | identity engine | 6 | on | 0 | 20261216130100 |
| [`public.staff_sessions`](#publicstaff_sessions) | identity engine | 9 | on | 0 | 20261216130100 |
| [`public.subscription_notifications`](#publicsubscription_notifications) | subscriptions (V1) | 5 | on | 0 | 20261203095618 |
| [`public.subscription_payments`](#publicsubscription_payments) | subscriptions (V1) | 20 | on | 1 | 20261203095618 |
| [`public.user_roles`](#publicuser_roles) | core (V1) | 6 | on | 1 | 20261130185310 |
| [`public.verification_requests`](#publicverification_requests) | identity engine | 8 | on | 0 | 20261216140000 |

## Enums

| Enum | Values | Created in |
|---|---|---|
| `member_role` | `owner`, `manager`, `staff`, `pin_staff` | 20261130185310_foundation.sql:23 |
| `member_status` | `invited`, `active`, `deactivated` | 20261130185310_foundation.sql:24 |
| `platform_role` | `super_admin` | 20261130185310_foundation.sql:22 |
| `restaurant_status` | `pending`, `active`, `suspended`, `archived` | 20261130185310_foundation.sql:25 |

## Tables

### public.access_points
<a id="publicaccess_points"></a>

Area: core (V1). Created: `supabase/migrations/20261130205817_access_points_events.sql:7`; altered in `20261130205817`. RLS: enabled. Grants: authenticated: insert, select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("access_points")` in: `app/api/qr/[id]/route.ts`, `features/access-points/actions.ts`, `features/access-points/queries.ts`, `features/access-points/scan.ts`, `features/analytics/queries.ts`, `features/super-admin/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` | yes |  |
| `branch_id` | `uuid` |  |  |
| `code` | `text` | yes |  |
| `kind` | `text` | yes | `'qr'::text` |
| `label` | `text` | yes |  |
| `destination` | `text` | yes | `'profile'::text` |
| `is_active` | `boolean` | yes | `true` |
| `scan_count` | `bigint` | yes | `0` |
| `last_scanned_at` | `timestamp with time zone` |  |  |
| `created_by` | `uuid` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `access_points_code_check`: `CHECK ((code ~ '^[a-hj-km-np-z2-9]{10}$'::text))`
- check `access_points_destination_check`: `CHECK ((destination = ANY (ARRAY['profile'::text, 'menu'::text])))`
- check `access_points_kind_check`: `CHECK ((kind = ANY (ARRAY['qr'::text, 'nfc'::text])))`
- check `access_points_label_check`: `CHECK (((char_length(label) >= 1) AND (char_length(label) <= 60)))`
- foreign key `access_points_branch_id_restaurant_id_fkey`: `FOREIGN KEY (branch_id, restaurant_id) REFERENCES restaurant_branches(id, restaurant_id) ON DELETE SET NULL (branch_id)`
- foreign key `access_points_created_by_fkey`: `FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL`
- foreign key `access_points_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `access_points_pkey`: `PRIMARY KEY (id)`
- unique `access_points_code_key`: `UNIQUE (code)`

Indexes:
- `access_points_branch_restaurant_idx`: `btree (branch_id, restaurant_id)`
- `access_points_created_by_idx`: `btree (created_by)`
- `access_points_restaurant_idx`: `btree (restaurant_id, created_at)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `access_points_insert` | INSERT | authenticated | permissive | – | `((restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids)) AND (scan_count = 0))` |
| `access_points_select` | SELECT | authenticated | permissive | `((restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin))` | – |
| `access_points_update` | UPDATE | authenticated | permissive | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` |

Triggers:
- `access_points_updated_at`: `BEFORE UPDATE ON public.access_points FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`
- `enforce_plan_limit`: `BEFORE INSERT ON public.access_points FOR EACH ROW EXECUTE FUNCTION app.enforce_plan_limit('access_points')`

### public.analytics_customer_stats
<a id="publicanalytics_customer_stats"></a>

Area: analytics engine. Created: `supabase/migrations/20261216180000_v2_analytics.sql:80`; altered in `20261216180000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("analytics_customer_stats")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `customer_id` | `uuid` | yes |  |
| `restaurant_id` | `uuid` | yes |  |
| `first_seen` | `timestamp with time zone` | yes |  |
| `last_seen` | `timestamp with time zone` | yes |  |

Constraints:
- foreign key `analytics_customer_stats_customer_id_fkey`: `FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE`
- foreign key `analytics_customer_stats_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `analytics_customer_stats_pkey`: `PRIMARY KEY (customer_id, restaurant_id)`

Indexes:
- `analytics_customer_stats_restaurant_idx`: `btree (restaurant_id, first_seen)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.analytics_daily
<a id="publicanalytics_daily"></a>

Area: analytics engine. Created: `supabase/migrations/20261216180000_v2_analytics.sql:53`; altered in `20261216180000`, `20261217100000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("analytics_daily")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `restaurant_id` | `uuid` | yes |  |
| `branch_id` | `uuid` |  |  |
| `day` | `date` | yes |  |
| `visits` | `integer` | yes | `0` |
| `new_customers` | `integer` | yes | `0` |
| `returning_customers` | `integer` | yes | `0` |
| `stamps_earned` | `integer` | yes | `0` |
| `rewards_issued` | `integer` | yes | `0` |
| `rewards_redeemed` | `integer` | yes | `0` |
| `cards_completed` | `integer` | yes | `0` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |
| `orders_placed` | `integer` | yes | `0` |
| `orders_paid` | `integer` | yes | `0` |
| `revenue_paid_minor` | `bigint` | yes | `0` |

Constraints:
- check `analytics_daily_cards_completed_check`: `CHECK ((cards_completed >= 0))`
- check `analytics_daily_new_customers_check`: `CHECK ((new_customers >= 0))`
- check `analytics_daily_orders_placed_check`: `CHECK ((orders_placed >= 0))`
- check `analytics_daily_returning_customers_check`: `CHECK ((returning_customers >= 0))`
- check `analytics_daily_rewards_issued_check`: `CHECK ((rewards_issued >= 0))`
- check `analytics_daily_rewards_redeemed_check`: `CHECK ((rewards_redeemed >= 0))`
- check `analytics_daily_stamps_earned_check`: `CHECK ((stamps_earned >= 0))`
- check `analytics_daily_visits_check`: `CHECK ((visits >= 0))`
- foreign key `analytics_daily_branch_id_fkey`: `FOREIGN KEY (branch_id) REFERENCES restaurant_branches(id) ON DELETE CASCADE`
- foreign key `analytics_daily_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`

Indexes:
- `analytics_daily_day_idx`: `btree (restaurant_id, day)`
- `analytics_daily_uidx`: `unique btree (restaurant_id, branch_id, day) NULLS NOT DISTINCT`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.analytics_hourly
<a id="publicanalytics_hourly"></a>

Area: analytics engine. Created: `supabase/migrations/20261216180000_v2_analytics.sql:69`; altered in `20261216180000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("analytics_hourly")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `restaurant_id` | `uuid` | yes |  |
| `branch_id` | `uuid` |  |  |
| `day` | `date` | yes |  |
| `hour` | `smallint` | yes |  |
| `visits` | `integer` | yes |  |

Constraints:
- check `analytics_hourly_hour_check`: `CHECK (((hour >= 0) AND (hour <= 23)))`
- check `analytics_hourly_visits_check`: `CHECK ((visits > 0))`
- foreign key `analytics_hourly_branch_id_fkey`: `FOREIGN KEY (branch_id) REFERENCES restaurant_branches(id) ON DELETE CASCADE`
- foreign key `analytics_hourly_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`

Indexes:
- `analytics_hourly_day_idx`: `btree (restaurant_id, day)`
- `analytics_hourly_uidx`: `unique btree (restaurant_id, branch_id, day, hour) NULLS NOT DISTINCT`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.analytics_item_daily
<a id="publicanalytics_item_daily"></a>

Area: analytics engine. Created: `supabase/migrations/20261217100000_v2_orders.sql:1012`; altered in `20261217100000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("analytics_item_daily")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `restaurant_id` | `uuid` | yes |  |
| `branch_id` | `uuid` |  |  |
| `day` | `date` | yes |  |
| `menu_item_id` | `uuid` | yes |  |
| `qty` | `integer` | yes |  |
| `orders` | `integer` | yes |  |

Constraints:
- foreign key `analytics_item_daily_branch_id_fkey`: `FOREIGN KEY (branch_id) REFERENCES restaurant_branches(id) ON DELETE CASCADE`
- foreign key `analytics_item_daily_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`

Indexes:
- `analytics_item_daily_day_idx`: `btree (restaurant_id, day)`
- `analytics_item_daily_uidx`: `unique btree (restaurant_id, branch_id, day, menu_item_id) NULLS NOT DISTINCT`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.audit_logs
<a id="publicaudit_logs"></a>

Area: core (V1). Created: `supabase/migrations/20261130185310_foundation.sql:280`; altered in `20261130185310`, `20261130194417`. RLS: enabled. Grants: authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("audit_logs")` in: `features/super-admin/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `bigint` | yes | identity (always) |
| `actor_id` | `uuid` |  |  |
| `actor_role` | `text` |  |  |
| `action` | `text` | yes |  |
| `target_type` | `text` |  |  |
| `target_id` | `uuid` |  |  |
| `restaurant_id` | `uuid` |  |  |
| `request_id` | `uuid` |  |  |
| `ip_hash` | `text` |  |  |
| `metadata` | `jsonb` | yes | `'{}'::jsonb` |
| `created_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `audit_logs_action_check`: `CHECK ((action ~ '^[a-z_]+(\.[a-z_]+)+$'::text))`
- check `audit_logs_metadata_check`: `CHECK ((jsonb_typeof(metadata) = 'object'::text))`
- primary key `audit_logs_pkey`: `PRIMARY KEY (id)`

Indexes:
- `audit_logs_action_idx`: `btree (action, created_at DESC)`
- `audit_logs_actor_idx`: `btree (actor_id, created_at DESC)`
- `audit_logs_request_idx`: `btree (request_id) WHERE (request_id IS NOT NULL)`
- `audit_logs_restaurant_idx`: `btree (restaurant_id, created_at DESC)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `audit_select` | SELECT | authenticated | permissive | `((restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin))` | – |

Triggers:
- `audit_logs_append_only`: `BEFORE DELETE OR UPDATE ON public.audit_logs FOR EACH ROW EXECUTE FUNCTION app.forbid_mutation()`

### public.brand_page
<a id="publicbrand_page"></a>

Area: core (V1). Created: `supabase/migrations/20261204093443_brand_page.sql:2`; altered in `20261204093443`, `20261204094102`. RLS: enabled. Grants: anon: select; authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("brand_page")` in: `features/brand-page/actions.ts`, `features/brand-page/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `boolean` | yes | `true` |
| `subtitle` | `text` | yes | `''::text` |
| `intro` | `text` | yes | `''::text` |
| `cta_label` | `text` | yes | `'Start your free trial'::text` |
| `cta_note` | `text` | yes | `''::text` |
| `show_whatsapp` | `boolean` | yes | `true` |
| `show_email` | `boolean` | yes | `true` |
| `links` | `jsonb` | yes | `'[]'::jsonb` |
| `features_title` | `text` | yes | `''::text` |
| `features` | `jsonb` | yes | `'[]'::jsonb` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |
| `founder_name` | `text` | yes | `''::text` |
| `founder_role` | `text` | yes | `''::text` |
| `founder_bio` | `text` | yes | `''::text` |
| `founder_photo_url` | `text` |  |  |
| `founder_link_url` | `text` |  |  |

Constraints:
- check `brand_page_cta_label_check`: `CHECK (((char_length(cta_label) >= 2) AND (char_length(cta_label) <= 40)))`
- check `brand_page_cta_note_check`: `CHECK ((char_length(cta_note) <= 80))`
- check `brand_page_features_check`: `CHECK (((jsonb_typeof(features) = 'array'::text) AND (jsonb_array_length(features) <= 6)))`
- check `brand_page_features_title_check`: `CHECK ((char_length(features_title) <= 60))`
- check `brand_page_founder_bio_check`: `CHECK ((char_length(founder_bio) <= 400))`
- check `brand_page_founder_link_url_check`: `CHECK (((founder_link_url IS NULL) OR ((founder_link_url ~ '^https://'::text) AND (char_length(founder_link_url) <= 300))))`
- check `brand_page_founder_name_check`: `CHECK ((char_length(founder_name) <= 60))`
- check `brand_page_founder_photo_url_check`: `CHECK (((founder_photo_url IS NULL) OR ((founder_photo_url ~ '^https://res\.cloudinary\.com/'::text) AND (char_length(founder_photo_url) <= 500))))`
- check `brand_page_founder_role_check`: `CHECK ((char_length(founder_role) <= 60))`
- check `brand_page_id_check`: `CHECK (id)`
- check `brand_page_intro_check`: `CHECK ((char_length(intro) <= 300))`
- check `brand_page_links_check`: `CHECK (((jsonb_typeof(links) = 'array'::text) AND (jsonb_array_length(links) <= 8)))`
- check `brand_page_subtitle_check`: `CHECK ((char_length(subtitle) <= 80))`
- primary key `brand_page_pkey`: `PRIMARY KEY (id)`

Indexes:
- only the constraint indexes above

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `brand_page_select` | SELECT | anon, authenticated | permissive | `true` | – |
| `brand_page_update_admin` | UPDATE | authenticated | permissive | `( SELECT app.is_super_admin() AS is_super_admin)` | `( SELECT app.is_super_admin() AS is_super_admin)` |

Triggers:
- `brand_page_audit`: `AFTER UPDATE ON public.brand_page FOR EACH ROW EXECUTE FUNCTION app.audit_row_change('brand_page')`
- `brand_page_updated_at`: `BEFORE UPDATE ON public.brand_page FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.broadcasts
<a id="publicbroadcasts"></a>

Area: notification engine. Created: `supabase/migrations/20261218100000_v2_broadcasts.sql:187`; altered in `20261218100000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("broadcasts")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` | yes |  |
| `segment` | `jsonb` | yes |  |
| `channels` | `text[]` | yes |  |
| `template` | `jsonb` | yes |  |
| `status` | `text` | yes | `'scheduled'::text` |
| `reason` | `text` |  |  |
| `scheduled_at` | `timestamp with time zone` | yes |  |
| `audience_count` | `integer` |  |  |
| `capped_count` | `integer` | yes | `0` |
| `sent_count` | `integer` | yes | `0` |
| `failed_count` | `integer` | yes | `0` |
| `skipped_count` | `integer` | yes | `0` |
| `created_by` | `uuid` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `claimed_at` | `timestamp with time zone` |  |  |
| `enqueued_at` | `timestamp with time zone` |  |  |
| `finished_at` | `timestamp with time zone` |  |  |
| `cancelled_at` | `timestamp with time zone` |  |  |
| `cancelled_by` | `uuid` |  |  |

Constraints:
- check `broadcasts_audience_count_check`: `CHECK ((audience_count >= 0))`
- check `broadcasts_capped_count_check`: `CHECK ((capped_count >= 0))`
- check `broadcasts_channels_check`: `CHECK ((((cardinality(channels) >= 1) AND (cardinality(channels) <= 2)) AND (channels <@ ARRAY['push'::text, 'email'::text])))`
- check `broadcasts_failed_count_check`: `CHECK ((failed_count >= 0))`
- check `broadcasts_reason_check`: `CHECK ((char_length(reason) <= 60))`
- check `broadcasts_segment_check`: `CHECK ((jsonb_typeof(segment) = 'object'::text))`
- check `broadcasts_sent_count_check`: `CHECK ((sent_count >= 0))`
- check `broadcasts_skipped_count_check`: `CHECK ((skipped_count >= 0))`
- check `broadcasts_status_check`: `CHECK ((status = ANY (ARRAY['scheduled'::text, 'sending'::text, 'sent'::text, 'cancelled'::text, 'failed'::text])))`
- check `broadcasts_template_check`: `CHECK ((jsonb_typeof(template) = 'object'::text))`
- foreign key `broadcasts_cancelled_by_fkey`: `FOREIGN KEY (cancelled_by) REFERENCES profiles(id) ON DELETE SET NULL`
- foreign key `broadcasts_created_by_fkey`: `FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL`
- foreign key `broadcasts_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `broadcasts_pkey`: `PRIMARY KEY (id)`

Indexes:
- `broadcasts_cancelled_by_idx`: `btree (cancelled_by)`
- `broadcasts_created_by_idx`: `btree (created_by)`
- `broadcasts_due_idx`: `btree (scheduled_at) WHERE (status = ANY (ARRAY['scheduled'::text, 'sending'::text]))`
- `broadcasts_restaurant_idx`: `btree (restaurant_id, scheduled_at DESC)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.business_categories
<a id="publicbusiness_categories"></a>

Area: core (V1). Created: `supabase/migrations/20261130185310_foundation.sql:110`; altered in `20261130185310`. RLS: enabled. Grants: anon: select; authenticated: insert, select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("business_categories")` in: `app/onboarding/page.tsx`, `features/restaurants/queries.ts`, `features/super-admin/actions.ts`, `features/super-admin/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `slug` | `text` | yes |  |
| `name` | `text` | yes |  |
| `default_settings` | `jsonb` | yes | `'{}'::jsonb` |
| `starter_template` | `jsonb` | yes | `'{}'::jsonb` |
| `sort_order` | `integer` | yes | `0` |
| `is_active` | `boolean` | yes | `true` |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `business_categories_default_settings_check`: `CHECK ((jsonb_typeof(default_settings) = 'object'::text))`
- check `business_categories_name_check`: `CHECK (((char_length(name) >= 2) AND (char_length(name) <= 60)))`
- check `business_categories_slug_check`: `CHECK ((slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text))`
- check `business_categories_starter_template_check`: `CHECK ((jsonb_typeof(starter_template) = 'object'::text))`
- primary key `business_categories_pkey`: `PRIMARY KEY (id)`
- unique `business_categories_slug_key`: `UNIQUE (slug)`

Indexes:
- only the constraint indexes above

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `business_categories_insert_admin` | INSERT | authenticated | permissive | – | `( SELECT app.is_super_admin() AS is_super_admin)` |
| `business_categories_select` | SELECT | authenticated | permissive | `(is_active OR ( SELECT app.is_super_admin() AS is_super_admin))` | – |
| `business_categories_select_anon` | SELECT | anon | permissive | `is_active` | – |
| `business_categories_update_admin` | UPDATE | authenticated | permissive | `( SELECT app.is_super_admin() AS is_super_admin)` | `( SELECT app.is_super_admin() AS is_super_admin)` |

Triggers:
- `business_categories_audit`: `AFTER INSERT OR UPDATE ON public.business_categories FOR EACH ROW EXECUTE FUNCTION app.audit_row_change('business_category')`
- `business_categories_updated_at`: `BEFORE UPDATE ON public.business_categories FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.consents
<a id="publicconsents"></a>

Area: identity engine. Created: `supabase/migrations/20261216140000_v2_customers.sql:56`; altered in `20261216140000`, `20261218100000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("consents")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `customer_id` | `uuid` | yes |  |
| `restaurant_id` | `uuid` |  |  |
| `type` | `text` | yes |  |
| `source` | `text` | yes |  |
| `granted_at` | `timestamp with time zone` | yes | `now()` |
| `revoked_at` | `timestamp with time zone` |  |  |

Constraints:
- check `consents_check`: `CHECK (((type = 'profile_data'::text) = (restaurant_id IS NULL)))`
- check `consents_source_check`: `CHECK ((source = ANY (ARRAY['profile'::text, 'prompt'::text, 'merge'::text])))`
- check `consents_type_check`: `CHECK ((type = ANY (ARRAY['push'::text, 'whatsapp_marketing'::text, 'profile_data'::text, 'email_marketing'::text])))`
- foreign key `consents_customer_id_fkey`: `FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE`
- foreign key `consents_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `consents_pkey`: `PRIMARY KEY (id)`

Indexes:
- `consents_active_uidx`: `unique btree (customer_id, type, restaurant_id) NULLS NOT DISTINCT WHERE (revoked_at IS NULL)`
- `consents_restaurant_idx`: `btree (restaurant_id) WHERE (restaurant_id IS NOT NULL)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.contact_requests
<a id="publiccontact_requests"></a>

Area: core (V1). Created: `supabase/migrations/20261201074318_marketing_site.sql:17`; altered in `20261201074318`. RLS: enabled. Grants: authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("contact_requests")` in: `features/marketing/contact.ts`, `features/super-admin/actions.ts`, `features/super-admin/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `name` | `text` | yes |  |
| `email` | `text` | yes |  |
| `phone` | `text` |  |  |
| `restaurant_name` | `text` |  |  |
| `city` | `text` |  |  |
| `message` | `text` | yes |  |
| `status` | `text` | yes | `'new'::text` |
| `handled_by` | `uuid` |  |  |
| `handled_at` | `timestamp with time zone` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `contact_requests_city_check`: `CHECK ((char_length(city) <= 80))`
- check `contact_requests_email_check`: `CHECK ((char_length(email) <= 254))`
- check `contact_requests_message_check`: `CHECK (((char_length(message) >= 10) AND (char_length(message) <= 2000)))`
- check `contact_requests_name_check`: `CHECK (((char_length(name) >= 2) AND (char_length(name) <= 120)))`
- check `contact_requests_phone_check`: `CHECK ((phone ~ '^\+[1-9][0-9]{7,14}$'::text))`
- check `contact_requests_restaurant_name_check`: `CHECK ((char_length(restaurant_name) <= 120))`
- check `contact_requests_status_check`: `CHECK ((status = ANY (ARRAY['new'::text, 'handled'::text])))`
- foreign key `contact_requests_handled_by_fkey`: `FOREIGN KEY (handled_by) REFERENCES profiles(id) ON DELETE SET NULL`
- primary key `contact_requests_pkey`: `PRIMARY KEY (id)`

Indexes:
- `contact_requests_created_idx`: `btree (created_at DESC)`
- `contact_requests_handled_by_idx`: `btree (handled_by)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `contact_requests_select` | SELECT | authenticated | permissive | `( SELECT app.is_super_admin() AS is_super_admin)` | – |
| `contact_requests_update` | UPDATE | authenticated | permissive | `( SELECT app.is_super_admin() AS is_super_admin)` | `( SELECT app.is_super_admin() AS is_super_admin)` |

Triggers:
- `contact_requests_handled`: `BEFORE UPDATE ON public.contact_requests FOR EACH ROW EXECUTE FUNCTION app.stamp_contact_handled()`

### public.customer_devices
<a id="publiccustomer_devices"></a>

Area: identity engine. Created: `supabase/migrations/20261216140000_v2_customers.sql:35`; altered in `20261216140000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("customer_devices")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `customer_id` | `uuid` | yes |  |
| `secret_hash` | `text` | yes |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `last_seen_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `customer_devices_secret_hash_check`: `CHECK ((secret_hash ~ '^[0-9a-f]{64}$'::text))`
- foreign key `customer_devices_customer_id_fkey`: `FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE`
- primary key `customer_devices_pkey`: `PRIMARY KEY (id)`
- unique `customer_devices_secret_hash_key`: `UNIQUE (secret_hash)`

Indexes:
- `customer_devices_customer_idx`: `btree (customer_id)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.customers
<a id="publiccustomers"></a>

Area: identity engine. Created: `supabase/migrations/20261216140000_v2_customers.sql:11`; altered in `20261216140000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update. Comment: "V2 identity: guests who opted in. Birthday is month + day only.".
Read or written with `.from("customers")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `app.uuid_v7()` |
| `name` | `text` |  |  |
| `whatsapp_e164` | `text` |  |  |
| `verified_at` | `timestamp with time zone` |  |  |
| `email` | `text` |  |  |
| `birth_month` | `smallint` |  |  |
| `birth_day` | `smallint` |  |  |
| `merged_into` | `uuid` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |
| `deleted_at` | `timestamp with time zone` |  |  |

Constraints:
- check `customers_birth_day_check`: `CHECK (((birth_day >= 1) AND (birth_day <= 31)))`
- check `customers_birth_month_check`: `CHECK (((birth_month >= 1) AND (birth_month <= 12)))`
- check `customers_check`: `CHECK (((whatsapp_e164 IS NULL) = (verified_at IS NULL)))`
- check `customers_check1`: `CHECK (((birth_month IS NULL) = (birth_day IS NULL)))`
- check `customers_check2`: `CHECK ((birth_day <= CASE WHEN (birth_month = 2) THEN 29 WHEN (birth_month = ANY (ARRAY[4, 6, 9, 11])) THEN 30 ELSE 31 END))`
- check `customers_check3`: `CHECK (((deleted_at IS NULL) OR ((name IS NULL) AND (whatsapp_e164 IS NULL) AND (email IS NULL) AND (birth_month IS NULL))))`
- check `customers_email_check`: `CHECK (((char_length(email) <= 254) AND (email = lower(email)) AND (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text)))`
- check `customers_name_check`: `CHECK (((char_length(name) >= 1) AND (char_length(name) <= 60)))`
- check `customers_whatsapp_e164_check`: `CHECK ((whatsapp_e164 ~ '^\+[1-9][0-9]{7,14}$'::text))`
- foreign key `customers_merged_into_fkey`: `FOREIGN KEY (merged_into) REFERENCES customers(id) ON DELETE SET NULL`
- primary key `customers_pkey`: `PRIMARY KEY (id)`
- unique `customers_whatsapp_e164_key`: `UNIQUE (whatsapp_e164)`

Indexes:
- `customers_merged_into_idx`: `btree (merged_into) WHERE (merged_into IS NOT NULL)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- `customers_updated_at`: `BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.devices
<a id="publicdevices"></a>

Area: identity engine. Created: `supabase/migrations/20261216130100_v2_identity.sql:39`; altered in `20261216130100`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("devices")` in: `lib/engines/identity/index.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` | yes |  |
| `branch_id` | `uuid` | yes |  |
| `label` | `text` | yes |  |
| `secret_hash` | `text` | yes |  |
| `registered_by` | `uuid` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `last_seen_at` | `timestamp with time zone` |  |  |
| `revoked_at` | `timestamp with time zone` |  |  |
| `revoked_by` | `uuid` |  |  |

Constraints:
- check `devices_label_check`: `CHECK (((char_length(label) >= 1) AND (char_length(label) <= 40)))`
- check `devices_secret_hash_check`: `CHECK ((secret_hash ~ '^[0-9a-f]{64}$'::text))`
- foreign key `devices_branch_id_restaurant_id_fkey`: `FOREIGN KEY (branch_id, restaurant_id) REFERENCES restaurant_branches(id, restaurant_id) ON DELETE CASCADE`
- foreign key `devices_registered_by_fkey`: `FOREIGN KEY (registered_by) REFERENCES profiles(id) ON DELETE SET NULL`
- foreign key `devices_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- foreign key `devices_revoked_by_fkey`: `FOREIGN KEY (revoked_by) REFERENCES profiles(id) ON DELETE SET NULL`
- primary key `devices_pkey`: `PRIMARY KEY (id)`
- unique `devices_secret_hash_key`: `UNIQUE (secret_hash)`

Indexes:
- `devices_branch_idx`: `btree (branch_id, restaurant_id)`
- `devices_registered_by_idx`: `btree (registered_by)`
- `devices_restaurant_idx`: `btree (restaurant_id, created_at DESC)`
- `devices_revoked_by_idx`: `btree (revoked_by)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `devices_select` | SELECT | authenticated | permissive | `((restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin))` | – |

Triggers:
- none

### public.engagement_events
<a id="publicengagement_events"></a>

Area: core (V1). Created: `supabase/migrations/20261130205817_access_points_events.sql:45`; altered in `20261130205817`. RLS: enabled. Grants: authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("engagement_events")` in: `features/engagement/record.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `bigint` | yes | identity (always) |
| `restaurant_id` | `uuid` | yes |  |
| `access_point_id` | `uuid` |  |  |
| `type` | `text` | yes |  |
| `session_hash` | `text` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `engagement_events_session_hash_check`: `CHECK ((char_length(session_hash) <= 64))`
- check `engagement_events_type_check`: `CHECK ((type = ANY (ARRAY['scan'::text, 'profile_view'::text, 'menu_view'::text, 'wifi_reveal'::text, 'review_click'::text, 'social_click'::text, 'contact_click'::text, 'directions_click'::text])))`
- foreign key `engagement_events_access_point_id_fkey`: `FOREIGN KEY (access_point_id) REFERENCES access_points(id) ON DELETE SET NULL`
- foreign key `engagement_events_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `engagement_events_pkey`: `PRIMARY KEY (id)`

Indexes:
- `engagement_events_access_point_idx`: `btree (access_point_id)`
- `engagement_events_restaurant_type_idx`: `btree (restaurant_id, type, created_at)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `engagement_events_select` | SELECT | authenticated | permissive | `((restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin))` | – |

Triggers:
- none

### public.event_deliveries
<a id="publicevent_deliveries"></a>

Area: events engine. Created: `supabase/migrations/20261216120000_v2_event_engine.sql:103`; altered in `20261216120000`. RLS: enabled. Grants: authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update. Comment: "V2 event engine: delivery of one event to one handler, with retries (1m, 5m, 30m, 2h, 12h) and a claim lease.".
Read or written with `.from("event_deliveries")` in: `lib/engines/events/admin.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `app.uuid_v7()` |
| `event_id` | `uuid` | yes |  |
| `handler` | `text` | yes |  |
| `status` | `text` | yes | `'pending'::text` |
| `attempts` | `integer` | yes | `0` |
| `next_attempt_at` | `timestamp with time zone` | yes | `now()` |
| `locked_until` | `timestamp with time zone` |  |  |
| `claim_token` | `uuid` |  |  |
| `last_error` | `text` |  |  |
| `last_attempt_at` | `timestamp with time zone` |  |  |
| `done_at` | `timestamp with time zone` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `event_deliveries_attempts_check`: `CHECK ((attempts >= 0))`
- check `event_deliveries_last_error_check`: `CHECK ((char_length(last_error) <= 1000))`
- check `event_deliveries_status_check`: `CHECK ((status = ANY (ARRAY['pending'::text, 'failed'::text, 'done'::text, 'dead'::text])))`
- foreign key `event_deliveries_event_id_fkey`: `FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE`
- primary key `event_deliveries_pkey`: `PRIMARY KEY (id)`
- unique `event_deliveries_event_id_handler_key`: `UNIQUE (event_id, handler)`

Indexes:
- `event_deliveries_dead_idx`: `btree (last_attempt_at DESC) WHERE (status = 'dead'::text)`
- `event_deliveries_due_idx`: `btree (next_attempt_at) WHERE (status = ANY (ARRAY['pending'::text, 'failed'::text]))`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `event_deliveries_select_admin` | SELECT | authenticated | permissive | `( SELECT app.is_super_admin() AS is_super_admin)` | – |

Triggers:
- none

### public.event_subscriptions
<a id="publicevent_subscriptions"></a>

Area: events engine. Created: `supabase/migrations/20261216120000_v2_event_engine.sql:86`; altered in `20261216120000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update. Comment: "V2 event engine: which handler receives which event type. One delivery row per active subscription is created when an event is published.".
Read or written with `.from("event_subscriptions")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `event_type` | `text` | yes |  |
| `handler` | `text` | yes |  |
| `active` | `boolean` | yes | `true` |
| `created_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `event_subscriptions_event_type_check`: `CHECK ((event_type ~ '^[a-z][a-z_]*(\.[a-z][a-z_]*)+$'::text))`
- check `event_subscriptions_handler_check`: `CHECK (((handler ~ '^[a-z][a-z_]*\.[A-Za-z][A-Za-z0-9_]*$'::text) AND (char_length(handler) <= 80)))`
- primary key `event_subscriptions_pkey`: `PRIMARY KEY (event_type, handler)`

Indexes:
- only the constraint indexes above

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.events
<a id="publicevents"></a>

Area: events engine. Created: `supabase/migrations/20261216120000_v2_event_engine.sql:40`; altered in `20261216120000`. RLS: enabled. Grants: authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update. Comment: "V2 event log (event engine). Append-only. Payloads carry ids and numbers, never secrets. Kept 13 months.".
Read or written with `.from("events")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `app.uuid_v7()` |
| `type` | `text` | yes |  |
| `restaurant_id` | `uuid` |  |  |
| `branch_id` | `uuid` |  |  |
| `actor_type` | `text` | yes | `'system'::text` |
| `actor_id` | `uuid` |  |  |
| `subject_id` | `uuid` |  |  |
| `payload` | `jsonb` | yes | `'{}'::jsonb` |
| `schema_version` | `smallint` | yes | `1` |
| `occurred_at` | `timestamp with time zone` | yes | `now()` |
| `recorded_at` | `timestamp with time zone` | yes | `now()` |
| `idempotency_key` | `text` | yes |  |

Constraints:
- check `events_actor_type_check`: `CHECK ((actor_type = ANY (ARRAY['system'::text, 'user'::text, 'staff'::text, 'customer'::text])))`
- check `events_check`: `CHECK (((actor_type = 'system'::text) OR (actor_id IS NOT NULL)))`
- check `events_idempotency_key_check`: `CHECK (((char_length(idempotency_key) >= 1) AND (char_length(idempotency_key) <= 200)))`
- check `events_payload_check`: `CHECK (((jsonb_typeof(payload) = 'object'::text) AND (pg_column_size(payload) <= 8192)))`
- check `events_schema_version_check`: `CHECK ((schema_version >= 1))`
- check `events_type_check`: `CHECK (((type ~ '^[a-z][a-z_]*(\.[a-z][a-z_]*)+$'::text) AND (char_length(type) <= 80)))`
- foreign key `events_branch_id_fkey`: `FOREIGN KEY (branch_id) REFERENCES restaurant_branches(id) ON DELETE SET NULL`
- foreign key `events_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `events_pkey`: `PRIMARY KEY (id)`
- unique `events_idempotency_key_key`: `UNIQUE (idempotency_key)`

Indexes:
- `events_branch_idx`: `btree (branch_id) WHERE (branch_id IS NOT NULL)`
- `events_occurred_idx`: `btree (occurred_at)`
- `events_restaurant_occurred_idx`: `btree (restaurant_id, occurred_at DESC)`
- `events_type_occurred_idx`: `btree (type, occurred_at DESC)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `events_select_admin` | SELECT | authenticated | permissive | `( SELECT app.is_super_admin() AS is_super_admin)` | – |

Triggers:
- `events_no_update`: `BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION app.events_immutable()`

### public.feedback
<a id="publicfeedback"></a>

Area: core (V1). Created: `supabase/migrations/20261130211907_feedback.sql:8`; altered in `20261130211907`, `20261205155437`. RLS: enabled. Grants: authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("feedback")` in: `components/dashboard/nav-badges.ts`, `components/dashboard/top-bar.tsx`, `features/feedback/actions.ts`, `features/feedback/public-actions.ts`, `features/feedback/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` | yes |  |
| `overall_rating` | `smallint` | yes |  |
| `food_rating` | `smallint` |  |  |
| `service_rating` | `smallint` |  |  |
| `atmosphere_rating` | `smallint` |  |  |
| `message` | `text` |  |  |
| `contact_name` | `text` |  |  |
| `contact_email` | `citext` |  |  |
| `contact_phone` | `text` |  |  |
| `status` | `text` | yes | `'new'::text` |
| `reviewed_by` | `uuid` |  |  |
| `reviewed_at` | `timestamp with time zone` |  |  |
| `session_hash` | `text` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |
| `highlights` | `text[]` | yes | `'{}'::text[]` |
| `photo_path` | `text` |  |  |

Constraints:
- check `feedback_atmosphere_rating_check`: `CHECK (((atmosphere_rating >= 1) AND (atmosphere_rating <= 5)))`
- check `feedback_contact_email_check`: `CHECK ((char_length((contact_email)::text) <= 254))`
- check `feedback_contact_name_check`: `CHECK ((char_length(contact_name) <= 80))`
- check `feedback_contact_phone_check`: `CHECK ((contact_phone ~ '^\+[1-9][0-9]{7,14}$'::text))`
- check `feedback_food_rating_check`: `CHECK (((food_rating >= 1) AND (food_rating <= 5)))`
- check `feedback_highlights_check`: `CHECK (((highlights <@ ARRAY['food'::text, 'service'::text, 'vibe'::text, 'space'::text]) AND (cardinality(highlights) <= 4)))`
- check `feedback_message_check`: `CHECK ((char_length(message) <= 2000))`
- check `feedback_overall_rating_check`: `CHECK (((overall_rating >= 1) AND (overall_rating <= 5)))`
- check `feedback_photo_path_check`: `CHECK ((char_length(photo_path) <= 200))`
- check `feedback_service_rating_check`: `CHECK (((service_rating >= 1) AND (service_rating <= 5)))`
- check `feedback_session_hash_check`: `CHECK ((char_length(session_hash) <= 64))`
- check `feedback_status_check`: `CHECK ((status = ANY (ARRAY['new'::text, 'reviewed'::text, 'archived'::text])))`
- foreign key `feedback_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- foreign key `feedback_reviewed_by_fkey`: `FOREIGN KEY (reviewed_by) REFERENCES profiles(id) ON DELETE SET NULL`
- primary key `feedback_pkey`: `PRIMARY KEY (id)`

Indexes:
- `feedback_restaurant_created_idx`: `btree (restaurant_id, created_at DESC)`
- `feedback_restaurant_status_idx`: `btree (restaurant_id, status, created_at DESC)`
- `feedback_reviewed_by_idx`: `btree (reviewed_by)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `feedback_select` | SELECT | authenticated | permissive | `((restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager,staff}'::member_role[]) AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin))` | – |
| `feedback_update` | UPDATE | authenticated | permissive | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` |

Triggers:
- `feedback_stamp_review`: `BEFORE UPDATE ON public.feedback FOR EACH ROW EXECUTE FUNCTION app.stamp_feedback_review()`
- `feedback_updated_at`: `BEFORE UPDATE ON public.feedback FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.loyalty_cards
<a id="publicloyalty_cards"></a>

Area: loyalty engine. Created: `supabase/migrations/20261216150100_v2_loyalty.sql:48`; altered in `20261216150100`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("loyalty_cards")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `app.uuid_v7()` |
| `restaurant_id` | `uuid` | yes |  |
| `program_id` | `uuid` | yes |  |
| `customer_id` | `uuid` | yes |  |
| `stamps` | `smallint` | yes | `0` |
| `completed_count` | `integer` | yes | `0` |
| `last_stamp_at` | `timestamp with time zone` |  |  |
| `status` | `text` | yes | `'active'::text` |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |
| `closed_at` | `timestamp with time zone` |  |  |

Constraints:
- check `loyalty_cards_check`: `CHECK (((status = 'closed'::text) = (closed_at IS NOT NULL)))`
- check `loyalty_cards_completed_count_check`: `CHECK ((completed_count >= 0))`
- check `loyalty_cards_stamps_check`: `CHECK ((stamps >= 0))`
- check `loyalty_cards_status_check`: `CHECK ((status = ANY (ARRAY['active'::text, 'closed'::text])))`
- foreign key `loyalty_cards_customer_id_fkey`: `FOREIGN KEY (customer_id) REFERENCES customers(id)`
- foreign key `loyalty_cards_program_id_fkey`: `FOREIGN KEY (program_id) REFERENCES loyalty_programs(id) ON DELETE CASCADE`
- foreign key `loyalty_cards_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `loyalty_cards_pkey`: `PRIMARY KEY (id)`

Indexes:
- `loyalty_cards_active_uidx`: `unique btree (program_id, customer_id) WHERE (status = 'active'::text)`
- `loyalty_cards_customer_idx`: `btree (customer_id)`
- `loyalty_cards_restaurant_idx`: `btree (restaurant_id)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- `loyalty_cards_updated_at`: `BEFORE UPDATE ON public.loyalty_cards FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.loyalty_counter_codes
<a id="publicloyalty_counter_codes"></a>

Area: loyalty engine. Created: `supabase/migrations/20261216150100_v2_loyalty.sql:156`; altered in `20261216150100`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("loyalty_counter_codes")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `code_hash` | `text` | yes |  |
| `restaurant_id` | `uuid` | yes |  |
| `card_id` | `uuid` | yes |  |
| `customer_id` | `uuid` | yes |  |
| `expires_at` | `timestamp with time zone` | yes |  |
| `stamped_at` | `timestamp with time zone` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `loyalty_counter_codes_code_hash_check`: `CHECK ((code_hash ~ '^[0-9a-f]{64}$'::text))`
- foreign key `loyalty_counter_codes_card_id_fkey`: `FOREIGN KEY (card_id) REFERENCES loyalty_cards(id) ON DELETE CASCADE`
- foreign key `loyalty_counter_codes_customer_id_fkey`: `FOREIGN KEY (customer_id) REFERENCES customers(id)`
- foreign key `loyalty_counter_codes_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `loyalty_counter_codes_pkey`: `PRIMARY KEY (code_hash)`

Indexes:
- `loyalty_counter_codes_card_idx`: `btree (card_id)`
- `loyalty_counter_codes_customer_idx`: `btree (customer_id)`
- `loyalty_counter_codes_restaurant_idx`: `btree (restaurant_id)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.loyalty_programs
<a id="publicloyalty_programs"></a>

Area: loyalty engine. Created: `supabase/migrations/20261216150100_v2_loyalty.sql:20`; altered in `20261216150100`. RLS: enabled. Grants: authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("loyalty_programs")` in: `lib/engines/loyalty/index.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `app.uuid_v7()` |
| `restaurant_id` | `uuid` | yes |  |
| `kind` | `text` | yes |  |
| `template` | `text` |  |  |
| `status` | `text` | yes | `'active'::text` |
| `stamps_required` | `smallint` |  |  |
| `reward_label` | `text` | yes |  |
| `item_label` | `text` |  |  |
| `cooldown_hours` | `smallint` | yes | `4` |
| `daily_cap` | `smallint` | yes | `1` |
| `stamp_expiry_days` | `smallint` |  |  |
| `reward_valid_days` | `smallint` | yes | `30` |
| `branch_ids` | `uuid[]` | yes | `'{}'::uuid[]` |
| `version` | `integer` | yes | `1` |
| `created_by` | `uuid` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `loyalty_programs_branch_ids_check`: `CHECK (((cardinality(branch_ids) <= 100) AND (array_position(branch_ids, NULL::uuid) IS NULL)))`
- check `loyalty_programs_check`: `CHECK (((kind = 'stamp_card'::text) = (template IS NOT NULL)))`
- check `loyalty_programs_check1`: `CHECK (((kind = 'stamp_card'::text) = (stamps_required IS NOT NULL)))`
- check `loyalty_programs_check2`: `CHECK (((template = 'buy_x'::text) = (item_label IS NOT NULL)))`
- check `loyalty_programs_cooldown_hours_check`: `CHECK (((cooldown_hours >= 0) AND (cooldown_hours <= 72)))`
- check `loyalty_programs_daily_cap_check`: `CHECK (((daily_cap >= 1) AND (daily_cap <= 10)))`
- check `loyalty_programs_item_label_check`: `CHECK ((((char_length(item_label) >= 1) AND (char_length(item_label) <= 40)) AND (item_label = btrim(item_label))))`
- check `loyalty_programs_kind_check`: `CHECK ((kind = ANY (ARRAY['stamp_card'::text, 'perk_birthday'::text, 'perk_profile'::text])))`
- check `loyalty_programs_reward_label_check`: `CHECK ((((char_length(reward_label) >= 1) AND (char_length(reward_label) <= 60)) AND (reward_label = btrim(reward_label))))`
- check `loyalty_programs_reward_valid_days_check`: `CHECK (((reward_valid_days >= 1) AND (reward_valid_days <= 365)))`
- check `loyalty_programs_stamp_expiry_days_check`: `CHECK (((stamp_expiry_days >= 30) AND (stamp_expiry_days <= 730)))`
- check `loyalty_programs_stamps_required_check`: `CHECK (((stamps_required >= 2) AND (stamps_required <= 30)))`
- check `loyalty_programs_status_check`: `CHECK ((status = ANY (ARRAY['active'::text, 'paused'::text])))`
- check `loyalty_programs_template_check`: `CHECK ((template = ANY (ARRAY['visit'::text, 'buy_x'::text])))`
- foreign key `loyalty_programs_created_by_fkey`: `FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL`
- foreign key `loyalty_programs_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `loyalty_programs_pkey`: `PRIMARY KEY (id)`
- unique `loyalty_programs_restaurant_id_kind_key`: `UNIQUE (restaurant_id, kind)`

Indexes:
- `loyalty_programs_created_by_idx`: `btree (created_by)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `loyalty_programs_select` | SELECT | authenticated | permissive | `((restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin))` | – |

Triggers:
- `loyalty_programs_updated_at`: `BEFORE UPDATE ON public.loyalty_programs FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.loyalty_rewards
<a id="publicloyalty_rewards"></a>

Area: loyalty engine. Created: `supabase/migrations/20261216150100_v2_loyalty.sql:68`; altered in `20261216150100`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("loyalty_rewards")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `app.uuid_v7()` |
| `restaurant_id` | `uuid` | yes |  |
| `program_id` | `uuid` | yes |  |
| `customer_id` | `uuid` | yes |  |
| `card_id` | `uuid` |  |  |
| `label` | `text` | yes |  |
| `status` | `text` | yes | `'available'::text` |
| `redeem_by` | `timestamp with time zone` | yes |  |
| `perk_key` | `text` |  |  |
| `issued_at` | `timestamp with time zone` | yes | `now()` |
| `redeemed_at` | `timestamp with time zone` |  |  |
| `redeemed_by` | `uuid` |  |  |
| `redeemed_device` | `uuid` |  |  |
| `redeemed_branch` | `uuid` |  |  |

Constraints:
- check `loyalty_rewards_check`: `CHECK (((status = 'redeemed'::text) = (redeemed_at IS NOT NULL)))`
- check `loyalty_rewards_label_check`: `CHECK (((char_length(label) >= 1) AND (char_length(label) <= 60)))`
- check `loyalty_rewards_perk_key_check`: `CHECK ((char_length(perk_key) <= 200))`
- check `loyalty_rewards_status_check`: `CHECK ((status = ANY (ARRAY['available'::text, 'redeemed'::text, 'expired'::text])))`
- foreign key `loyalty_rewards_card_id_fkey`: `FOREIGN KEY (card_id) REFERENCES loyalty_cards(id) ON DELETE CASCADE`
- foreign key `loyalty_rewards_customer_id_fkey`: `FOREIGN KEY (customer_id) REFERENCES customers(id)`
- foreign key `loyalty_rewards_program_id_fkey`: `FOREIGN KEY (program_id) REFERENCES loyalty_programs(id) ON DELETE CASCADE`
- foreign key `loyalty_rewards_redeemed_branch_fkey`: `FOREIGN KEY (redeemed_branch) REFERENCES restaurant_branches(id) ON DELETE SET NULL`
- foreign key `loyalty_rewards_redeemed_by_fkey`: `FOREIGN KEY (redeemed_by) REFERENCES profiles(id) ON DELETE SET NULL`
- foreign key `loyalty_rewards_redeemed_device_fkey`: `FOREIGN KEY (redeemed_device) REFERENCES devices(id) ON DELETE SET NULL`
- foreign key `loyalty_rewards_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `loyalty_rewards_pkey`: `PRIMARY KEY (id)`
- unique `loyalty_rewards_perk_key_key`: `UNIQUE (perk_key)`

Indexes:
- `loyalty_rewards_card_idx`: `btree (card_id)`
- `loyalty_rewards_customer_idx`: `btree (customer_id, restaurant_id)`
- `loyalty_rewards_program_idx`: `btree (program_id)`
- `loyalty_rewards_redeemed_branch_idx`: `btree (redeemed_branch)`
- `loyalty_rewards_redeemed_by_idx`: `btree (redeemed_by)`
- `loyalty_rewards_redeemed_device_idx`: `btree (redeemed_device)`
- `loyalty_rewards_restaurant_idx`: `btree (restaurant_id, status)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.loyalty_transactions
<a id="publicloyalty_transactions"></a>

Area: loyalty engine. Created: `supabase/migrations/20261216150100_v2_loyalty.sql:95`; altered in `20261216150100`, `20261217100000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("loyalty_transactions")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `app.uuid_v7()` |
| `restaurant_id` | `uuid` | yes |  |
| `program_id` | `uuid` | yes |  |
| `program_version` | `integer` | yes |  |
| `customer_id` | `uuid` | yes |  |
| `card_id` | `uuid` |  |  |
| `reward_id` | `uuid` |  |  |
| `kind` | `text` | yes |  |
| `amount` | `integer` | yes |  |
| `stamps_after` | `integer` |  |  |
| `actor_type` | `text` | yes |  |
| `actor_user` | `uuid` |  |  |
| `device_id` | `uuid` |  |  |
| `branch_id` | `uuid` |  |  |
| `source_event_id` | `uuid` |  |  |
| `idempotency_key` | `text` | yes |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `loyalty_transactions_actor_type_check`: `CHECK ((actor_type = ANY (ARRAY['staff'::text, 'user'::text, 'system'::text])))`
- check `loyalty_transactions_check`: `CHECK (((card_id IS NULL) = (stamps_after IS NULL)))`
- check `loyalty_transactions_check1`: `CHECK (((kind <> ALL (ARRAY['reward_issued'::text, 'reward_redeemed'::text, 'reward_expired'::text])) OR (reward_id IS NOT NULL)))`
- check `loyalty_transactions_idempotency_key_check`: `CHECK (((char_length(idempotency_key) >= 1) AND (char_length(idempotency_key) <= 200)))`
- check `loyalty_transactions_kind_check`: `CHECK ((kind = ANY (ARRAY['stamp_earned'::text, 'reward_issued'::text, 'reward_redeemed'::text, 'reward_expired'::text, 'stamps_expired'::text, 'merged_in'::text, 'merged_out'::text, 'stamp_reversed'::text])))`
- check `loyalty_transactions_stamps_after_check`: `CHECK ((stamps_after >= 0))`
- foreign key `loyalty_transactions_actor_user_fkey`: `FOREIGN KEY (actor_user) REFERENCES profiles(id) ON DELETE SET NULL`
- foreign key `loyalty_transactions_branch_id_fkey`: `FOREIGN KEY (branch_id) REFERENCES restaurant_branches(id) ON DELETE SET NULL`
- foreign key `loyalty_transactions_card_id_fkey`: `FOREIGN KEY (card_id) REFERENCES loyalty_cards(id) ON DELETE CASCADE`
- foreign key `loyalty_transactions_customer_id_fkey`: `FOREIGN KEY (customer_id) REFERENCES customers(id)`
- foreign key `loyalty_transactions_device_id_fkey`: `FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE SET NULL`
- foreign key `loyalty_transactions_program_id_fkey`: `FOREIGN KEY (program_id) REFERENCES loyalty_programs(id) ON DELETE CASCADE`
- foreign key `loyalty_transactions_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- foreign key `loyalty_transactions_reward_id_fkey`: `FOREIGN KEY (reward_id) REFERENCES loyalty_rewards(id) ON DELETE CASCADE`
- primary key `loyalty_transactions_pkey`: `PRIMARY KEY (id)`
- unique `loyalty_transactions_idempotency_key_key`: `UNIQUE (idempotency_key)`

Indexes:
- `loyalty_transactions_actor_idx`: `btree (actor_user)`
- `loyalty_transactions_branch_idx`: `btree (branch_id)`
- `loyalty_transactions_card_idx`: `btree (card_id, created_at)`
- `loyalty_transactions_customer_idx`: `btree (customer_id)`
- `loyalty_transactions_device_idx`: `btree (device_id)`
- `loyalty_transactions_event_idx`: `btree (source_event_id) WHERE (source_event_id IS NOT NULL)`
- `loyalty_transactions_program_idx`: `btree (program_id)`
- `loyalty_transactions_restaurant_idx`: `btree (restaurant_id, created_at DESC)`
- `loyalty_transactions_reward_idx`: `btree (reward_id)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- `loyalty_transactions_append_only`: `BEFORE DELETE OR UPDATE ON public.loyalty_transactions FOR EACH ROW EXECUTE FUNCTION app.loyalty_ledger_guard()`

### public.member_branches
<a id="publicmember_branches"></a>

Area: core (V1). Created: `supabase/migrations/20261130185310_foundation.sql:252`; altered in `20261130185310`. RLS: enabled. Grants: authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("member_branches")` in: `features/branches/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `member_id` | `uuid` | yes |  |
| `branch_id` | `uuid` | yes |  |
| `restaurant_id` | `uuid` | yes |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- foreign key `member_branches_branch_id_restaurant_id_fkey`: `FOREIGN KEY (branch_id, restaurant_id) REFERENCES restaurant_branches(id, restaurant_id) ON DELETE CASCADE`
- foreign key `member_branches_member_id_restaurant_id_fkey`: `FOREIGN KEY (member_id, restaurant_id) REFERENCES restaurant_members(id, restaurant_id) ON DELETE CASCADE`
- primary key `member_branches_pkey`: `PRIMARY KEY (member_id, branch_id)`

Indexes:
- `member_branches_branch_idx`: `btree (branch_id, restaurant_id)`
- `member_branches_member_restaurant_idx`: `btree (member_id, restaurant_id)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `member_branches_select` | SELECT | authenticated | permissive | `((restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids)) OR (member_id IN ( SELECT m.id FROM restaurant_members m WHERE (m.user_id = ( SELECT auth.uid() AS uid)))) OR ( SELECT app.is_super_admin() AS is_su …` | – |

Triggers:
- none

### public.menu_categories
<a id="publicmenu_categories"></a>

Area: menu (V1). Created: `supabase/migrations/20261130203257_menu.sql:21`; altered in `20261130203257`. RLS: enabled. Grants: anon: select; authenticated: delete, insert, select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("menu_categories")` in: `features/menu/actions.ts`, `features/menu/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` | yes |  |
| `menu_id` | `uuid` | yes |  |
| `name` | `text` | yes |  |
| `description` | `text` |  |  |
| `sort_order` | `integer` | yes | `0` |
| `is_visible` | `boolean` | yes | `true` |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `menu_categories_description_check`: `CHECK ((char_length(description) <= 300))`
- check `menu_categories_name_check`: `CHECK (((char_length(name) >= 1) AND (char_length(name) <= 60)))`
- foreign key `menu_categories_menu_id_restaurant_id_fkey`: `FOREIGN KEY (menu_id, restaurant_id) REFERENCES menus(id, restaurant_id) ON DELETE CASCADE`
- foreign key `menu_categories_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `menu_categories_pkey`: `PRIMARY KEY (id)`
- unique `menu_categories_id_restaurant_id_key`: `UNIQUE (id, restaurant_id)`

Indexes:
- `menu_categories_menu_idx`: `btree (menu_id, sort_order)`
- `menu_categories_menu_restaurant_idx`: `btree (menu_id, restaurant_id)`
- `menu_categories_restaurant_idx`: `btree (restaurant_id)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `menu_categories_delete` | DELETE | authenticated | permissive | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` | – |
| `menu_categories_insert` | INSERT | authenticated | permissive | – | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` |
| `menu_categories_select` | SELECT | authenticated | permissive | `((restaurant_id IN ( SELECT app.my_restaurant_ids() AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin) OR (is_visible AND app.is_public_restaurant(restaurant_id)))` | – |
| `menu_categories_select_anon` | SELECT | anon | permissive | `(is_visible AND ( SELECT app.is_public_restaurant(menu_categories.restaurant_id) AS is_public_restaurant))` | – |
| `menu_categories_update` | UPDATE | authenticated | permissive | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` |

Triggers:
- `menu_categories_updated_at`: `BEFORE UPDATE ON public.menu_categories FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.menu_import_runs
<a id="publicmenu_import_runs"></a>

Area: menu (V1). Created: `supabase/migrations/20261216160000_menu_import.sql:10`; altered in `20261216160000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("menu_import_runs")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` | yes |  |
| `user_id` | `uuid` |  |  |
| `status` | `text` | yes | `'started'::text` |
| `pages` | `smallint` | yes | `0` |
| `items_found` | `integer` | yes | `0` |
| `error_code` | `text` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `finished_at` | `timestamp with time zone` |  |  |

Constraints:
- check `menu_import_runs_error_code_check`: `CHECK ((char_length(error_code) <= 40))`
- check `menu_import_runs_items_found_check`: `CHECK (((items_found >= 0) AND (items_found <= 10000)))`
- check `menu_import_runs_pages_check`: `CHECK (((pages >= 0) AND (pages <= 20)))`
- check `menu_import_runs_status_check`: `CHECK ((status = ANY (ARRAY['started'::text, 'ok'::text, 'error'::text])))`
- foreign key `menu_import_runs_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- foreign key `menu_import_runs_user_id_fkey`: `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL`
- primary key `menu_import_runs_pkey`: `PRIMARY KEY (id)`

Indexes:
- `menu_import_runs_restaurant_created_idx`: `btree (restaurant_id, created_at DESC)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.menu_items
<a id="publicmenu_items"></a>

Area: menu (V1). Created: `supabase/migrations/20261130203257_menu.sql:40`; altered in `20261130203257`, `20261130224445`, `20261205095524`, `20261209070935`, `20261209073410`, `20261209164409`. RLS: enabled. Grants: anon: select; authenticated: delete, insert, select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("menu_items")` in: `features/menu/actions.ts`, `features/super-admin/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` | yes |  |
| `category_id` | `uuid` | yes |  |
| `name` | `text` | yes |  |
| `description` | `text` |  |  |
| `image_url` | `text` |  |  |
| `price_minor` | `bigint` | yes |  |
| `currency` | `character(3)` | yes | `'PKR'::bpchar` |
| `is_available` | `boolean` | yes | `true` |
| `is_visible` | `boolean` | yes | `true` |
| `sort_order` | `integer` | yes | `0` |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |
| `is_featured` | `boolean` | yes | `false` |
| `serving_size` | `text` |  |  |
| `prep_minutes` | `smallint` |  |  |
| `calories_kcal` | `integer` |  |  |
| `variants` | `jsonb` | yes | `'[]'::jsonb` |
| `tags` | `text[]` | yes | `'{}'::text[]` |
| `compare_at_price_minor` | `bigint` |  |  |
| `featured_badge` | `text` |  |  |

Constraints:
- check `menu_items_calories_kcal_check`: `CHECK (((calories_kcal >= 0) AND (calories_kcal <= 10000)))`
- check `menu_items_compare_at_price_check`: `CHECK (((compare_at_price_minor IS NULL) OR ((compare_at_price_minor > price_minor) AND (compare_at_price_minor <= '100000000000'::bigint) AND (jsonb_array_length(variants) = 0))))`
- check `menu_items_description_check`: `CHECK ((char_length(description) <= 500))`
- check `menu_items_featured_badge_check`: `CHECK (((featured_badge IS NULL) OR (featured_badge = ANY (ARRAY['signature'::text, 'chefs_pick'::text, 'popular'::text]))))`
- check `menu_items_image_url_check`: `CHECK ((image_url ~ '^https://'::text))`
- check `menu_items_name_check`: `CHECK (((char_length(name) >= 1) AND (char_length(name) <= 80)))`
- check `menu_items_prep_minutes_check`: `CHECK (((prep_minutes >= 1) AND (prep_minutes <= 240)))`
- check `menu_items_price_minor_check`: `CHECK (((price_minor >= 0) AND (price_minor <= '100000000000'::bigint)))`
- check `menu_items_serving_size_check`: `CHECK (((char_length(serving_size) >= 1) AND (char_length(serving_size) <= 40)))`
- check `menu_items_tags_check`: `CHECK (((tags <@ ARRAY['spicy'::text, 'veg'::text, 'new'::text]) AND (cardinality(tags) <= 3) AND (array_position(tags, NULL::text) IS NULL)))`
- check `menu_items_variants_check`: `CHECK (app.menu_variants_ok(variants, price_minor))`
- foreign key `menu_items_category_id_restaurant_id_fkey`: `FOREIGN KEY (category_id, restaurant_id) REFERENCES menu_categories(id, restaurant_id) ON DELETE CASCADE`
- foreign key `menu_items_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `menu_items_pkey`: `PRIMARY KEY (id)`

Indexes:
- `menu_items_category_idx`: `btree (category_id, sort_order)`
- `menu_items_category_restaurant_idx`: `btree (category_id, restaurant_id)`
- `menu_items_featured_idx`: `btree (restaurant_id) WHERE (is_featured AND is_visible)`
- `menu_items_restaurant_idx`: `btree (restaurant_id)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `menu_items_delete` | DELETE | authenticated | permissive | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` | – |
| `menu_items_insert` | INSERT | authenticated | permissive | – | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` |
| `menu_items_select` | SELECT | authenticated | permissive | `((restaurant_id IN ( SELECT app.my_restaurant_ids() AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin) OR (is_visible AND app.is_public_restaurant(restaurant_id)))` | – |
| `menu_items_select_anon` | SELECT | anon | permissive | `(is_visible AND ( SELECT app.is_public_restaurant(menu_items.restaurant_id) AS is_public_restaurant))` | – |
| `menu_items_update` | UPDATE | authenticated | permissive | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` |

Triggers:
- `enforce_featured_limit`: `BEFORE INSERT OR UPDATE OF is_featured ON public.menu_items FOR EACH ROW EXECUTE FUNCTION enforce_featured_limit()`
- `enforce_plan_limit`: `BEFORE INSERT ON public.menu_items FOR EACH ROW EXECUTE FUNCTION app.enforce_plan_limit('menu_items')`
- `menu_items_updated_at`: `BEFORE UPDATE ON public.menu_items FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.menus
<a id="publicmenus"></a>

Area: menu (V1). Created: `supabase/migrations/20261130203257_menu.sql:7`; altered in `20261130203257`. RLS: enabled. Grants: anon: select; authenticated: delete, insert, select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("menus")` in: `features/menu/actions.ts`, `features/menu/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` | yes |  |
| `name` | `text` | yes | `'Menu'::text` |
| `is_active` | `boolean` | yes | `true` |
| `sort_order` | `integer` | yes | `0` |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `menus_name_check`: `CHECK (((char_length(name) >= 1) AND (char_length(name) <= 60)))`
- foreign key `menus_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `menus_pkey`: `PRIMARY KEY (id)`
- unique `menus_id_restaurant_id_key`: `UNIQUE (id, restaurant_id)`

Indexes:
- `menus_restaurant_idx`: `btree (restaurant_id, sort_order)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `menus_delete` | DELETE | authenticated | permissive | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` | – |
| `menus_insert` | INSERT | authenticated | permissive | – | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` |
| `menus_select` | SELECT | authenticated | permissive | `((restaurant_id IN ( SELECT app.my_restaurant_ids() AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin) OR (is_active AND app.is_public_restaurant(restaurant_id)))` | – |
| `menus_select_anon` | SELECT | anon | permissive | `(is_active AND ( SELECT app.is_public_restaurant(menus.restaurant_id) AS is_public_restaurant))` | – |
| `menus_update` | UPDATE | authenticated | permissive | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` |

Triggers:
- `menus_updated_at`: `BEFORE UPDATE ON public.menus FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.notification_rules
<a id="publicnotification_rules"></a>

Area: notification engine. Created: `supabase/migrations/20261216170000_v2_notifications.sql:24`; altered in `20261216170000`, `20261217100000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("notification_rules")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` |  |  |
| `rule_key` | `text` | yes |  |
| `event_type` | `text` | yes |  |
| `template_key` | `text` | yes |  |
| `channel` | `text` | yes |  |
| `recipient` | `text` | yes |  |
| `class` | `text` | yes |  |
| `conditions` | `jsonb` | yes | `'{}'::jsonb` |
| `priority` | `smallint` | yes | `100` |
| `owner_can_toggle` | `boolean` | yes | `false` |
| `enabled` | `boolean` | yes | `true` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |
| `updated_by` | `uuid` |  |  |

Constraints:
- check `notification_rules_channel_check`: `CHECK ((channel = ANY (ARRAY['push'::text, 'email'::text])))`
- check `notification_rules_class_check`: `CHECK ((class = ANY (ARRAY['transactional'::text, 'engagement'::text])))`
- check `notification_rules_conditions_check`: `CHECK ((jsonb_typeof(conditions) = 'object'::text))`
- check `notification_rules_event_type_check`: `CHECK ((event_type ~ '^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$'::text))`
- check `notification_rules_recipient_check`: `CHECK ((recipient = ANY (ARRAY['customer'::text, 'owners'::text, 'actor'::text, 'devices'::text])))`
- check `notification_rules_rule_key_check`: `CHECK ((rule_key ~ '^[a-z][a-z0-9_]{1,40}$'::text))`
- foreign key `notification_rules_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- foreign key `notification_rules_updated_by_fkey`: `FOREIGN KEY (updated_by) REFERENCES profiles(id) ON DELETE SET NULL`
- primary key `notification_rules_pkey`: `PRIMARY KEY (id)`

Indexes:
- `notification_rules_event_idx`: `btree (event_type) WHERE (restaurant_id IS NULL)`
- `notification_rules_key_uidx`: `unique btree (restaurant_id, rule_key) NULLS NOT DISTINCT`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.notification_templates
<a id="publicnotification_templates"></a>

Area: notification engine. Created: `supabase/migrations/20261216170000_v2_notifications.sql:12`; altered in `20261216170000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("notification_templates")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `key` | `text` | yes |  |
| `channel` | `text` | yes |  |
| `locale` | `text` | yes | `'en'::text` |
| `title` | `text` | yes |  |
| `body` | `text` | yes |  |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `notification_templates_body_check`: `CHECK (((char_length(body) >= 1) AND (char_length(body) <= 300)))`
- check `notification_templates_channel_check`: `CHECK ((channel = ANY (ARRAY['push'::text, 'email'::text])))`
- check `notification_templates_key_check`: `CHECK ((key ~ '^[a-z][a-z0-9_]{1,40}$'::text))`
- check `notification_templates_locale_check`: `CHECK ((locale ~ '^[a-z]{2}$'::text))`
- check `notification_templates_title_check`: `CHECK (((char_length(title) >= 1) AND (char_length(title) <= 120)))`
- primary key `notification_templates_pkey`: `PRIMARY KEY (key, channel, locale)`

Indexes:
- only the constraint indexes above

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.notification_user_prefs
<a id="publicnotification_user_prefs"></a>

Area: notification engine. Created: `supabase/migrations/20261216180000_v2_analytics.sql:376`; altered in `20261216180000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("notification_user_prefs")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `user_id` | `uuid` | yes |  |
| `restaurant_id` | `uuid` | yes |  |
| `rule_key` | `text` | yes |  |
| `enabled` | `boolean` | yes |  |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `notification_user_prefs_rule_key_check`: `CHECK ((rule_key = 'weekly_digest'::text))`
- foreign key `notification_user_prefs_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- foreign key `notification_user_prefs_user_id_fkey`: `FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE`
- primary key `notification_user_prefs_pkey`: `PRIMARY KEY (user_id, restaurant_id, rule_key)`

Indexes:
- `notification_user_prefs_restaurant_idx`: `btree (restaurant_id, rule_key)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.notifications
<a id="publicnotifications"></a>

Area: notification engine. Created: `supabase/migrations/20261216170000_v2_notifications.sql:57`; altered in `20261216170000`, `20261217100000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("notifications")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `event_id` | `uuid` | yes |  |
| `restaurant_id` | `uuid` |  |  |
| `rule_key` | `text` | yes |  |
| `template_key` | `text` | yes |  |
| `channel` | `text` | yes |  |
| `class` | `text` | yes |  |
| `recipient_kind` | `text` | yes |  |
| `recipient_id` | `uuid` | yes |  |
| `status` | `text` | yes | `'queued'::text` |
| `reason` | `text` |  |  |
| `payload` | `jsonb` | yes | `'{}'::jsonb` |
| `not_before` | `timestamp with time zone` |  |  |
| `attempts` | `smallint` | yes | `0` |
| `provider_message_id` | `text` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `sent_at` | `timestamp with time zone` |  |  |

Constraints:
- check `notifications_channel_check`: `CHECK ((channel = ANY (ARRAY['push'::text, 'email'::text])))`
- check `notifications_class_check`: `CHECK ((class = ANY (ARRAY['transactional'::text, 'engagement'::text])))`
- check `notifications_provider_message_id_check`: `CHECK ((char_length(provider_message_id) <= 200))`
- check `notifications_reason_check`: `CHECK ((char_length(reason) <= 60))`
- check `notifications_recipient_kind_check`: `CHECK ((recipient_kind = ANY (ARRAY['customer'::text, 'user'::text, 'branch'::text])))`
- check `notifications_status_check`: `CHECK ((status = ANY (ARRAY['queued'::text, 'sent'::text, 'failed'::text, 'suppressed'::text])))`
- foreign key `notifications_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `notifications_pkey`: `PRIMARY KEY (id)`

Indexes:
- `notifications_cap_idx`: `btree (recipient_id, restaurant_id, created_at DESC) WHERE (class = 'engagement'::text)`
- `notifications_due_idx`: `btree (not_before) WHERE ((status = 'queued'::text) AND (not_before IS NOT NULL))`
- `notifications_event_recipient_uidx`: `unique btree (event_id, recipient_kind, recipient_id, channel)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.order_items
<a id="publicorder_items"></a>

Area: order engine. Created: `supabase/migrations/20261217100000_v2_orders.sql:69`; altered in `20261217100000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("order_items")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `app.uuid_v7()` |
| `order_id` | `uuid` | yes |  |
| `menu_item_id` | `uuid` |  |  |
| `name` | `text` | yes |  |
| `variant_label` | `text` |  |  |
| `unit_price_minor` | `bigint` | yes |  |
| `qty` | `smallint` | yes |  |
| `line_total_minor` | `bigint` | yes |  |
| `note` | `text` |  |  |
| `position` | `smallint` | yes |  |

Constraints:
- check `order_items_line_total_minor_check`: `CHECK ((line_total_minor >= 0))`
- check `order_items_name_check`: `CHECK (((char_length(name) >= 1) AND (char_length(name) <= 200)))`
- check `order_items_note_check`: `CHECK (((char_length(note) >= 1) AND (char_length(note) <= 140)))`
- check `order_items_position_check`: `CHECK ((("position" >= 1) AND ("position" <= 20)))`
- check `order_items_qty_check`: `CHECK (((qty >= 1) AND (qty <= 20)))`
- check `order_items_unit_price_minor_check`: `CHECK ((unit_price_minor >= 0))`
- check `order_items_variant_label_check`: `CHECK (((char_length(variant_label) >= 1) AND (char_length(variant_label) <= 60)))`
- foreign key `order_items_menu_item_id_fkey`: `FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE SET NULL`
- foreign key `order_items_order_id_fkey`: `FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE`
- primary key `order_items_pkey`: `PRIMARY KEY (id)`
- unique `order_items_order_id_position_key`: `UNIQUE (order_id, "position")`

Indexes:
- `order_items_menu_item_idx`: `btree (menu_item_id)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.order_status_history
<a id="publicorder_status_history"></a>

Area: order engine. Created: `supabase/migrations/20261217100000_v2_orders.sql:84`; altered in `20261217100000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("order_status_history")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `app.uuid_v7()` |
| `order_id` | `uuid` | yes |  |
| `from_status` | `text` |  |  |
| `to_status` | `text` | yes |  |
| `actor_type` | `text` | yes |  |
| `actor_user` | `uuid` |  |  |
| `device_id` | `uuid` |  |  |
| `at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `order_status_history_actor_type_check`: `CHECK ((actor_type = ANY (ARRAY['customer'::text, 'staff'::text, 'user'::text, 'system'::text])))`
- foreign key `order_status_history_actor_user_fkey`: `FOREIGN KEY (actor_user) REFERENCES profiles(id) ON DELETE SET NULL`
- foreign key `order_status_history_device_id_fkey`: `FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE SET NULL`
- foreign key `order_status_history_order_id_fkey`: `FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE`
- primary key `order_status_history_pkey`: `PRIMARY KEY (id)`

Indexes:
- `order_status_history_actor_idx`: `btree (actor_user)`
- `order_status_history_device_idx`: `btree (device_id)`
- `order_status_history_order_idx`: `btree (order_id, at)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.order_tables
<a id="publicorder_tables"></a>

Area: order engine. Created: `supabase/migrations/20261217100000_v2_orders.sql:21`; altered in `20261217100000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("order_tables")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `app.uuid_v7()` |
| `restaurant_id` | `uuid` | yes |  |
| `branch_id` | `uuid` | yes |  |
| `label` | `text` | yes |  |
| `tag_code` | `text` | yes |  |
| `active` | `boolean` | yes | `true` |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `order_tables_label_check`: `CHECK ((((char_length(label) >= 1) AND (char_length(label) <= 40)) AND (label = btrim(label))))`
- check `order_tables_tag_code_check`: `CHECK ((tag_code ~ '^[abcdefghjkmnpqrstuvwxyz23456789]{10}$'::text))`
- foreign key `order_tables_branch_id_fkey`: `FOREIGN KEY (branch_id) REFERENCES restaurant_branches(id) ON DELETE CASCADE`
- foreign key `order_tables_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `order_tables_pkey`: `PRIMARY KEY (id)`
- unique `order_tables_tag_code_key`: `UNIQUE (tag_code)`

Indexes:
- `order_tables_label_uidx`: `unique btree (branch_id, lower(label))`
- `order_tables_restaurant_idx`: `btree (restaurant_id)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- `order_tables_plan_limit`: `BEFORE INSERT OR UPDATE OF active ON public.order_tables FOR EACH ROW EXECUTE FUNCTION app.order_tables_limit()`
- `order_tables_updated_at`: `BEFORE UPDATE ON public.order_tables FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.orders
<a id="publicorders"></a>

Area: order engine. Created: `supabase/migrations/20261217100000_v2_orders.sql:37`; altered in `20261217100000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("orders")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `app.uuid_v7()` |
| `restaurant_id` | `uuid` | yes |  |
| `branch_id` | `uuid` | yes |  |
| `table_id` | `uuid` | yes |  |
| `customer_id` | `uuid` | yes |  |
| `ticket` | `integer` | yes |  |
| `local_day` | `date` | yes |  |
| `status` | `text` | yes | `'new'::text` |
| `total_minor` | `bigint` | yes |  |
| `currency` | `character(3)` | yes |  |
| `note` | `text` |  |  |
| `client_key` | `uuid` | yes |  |
| `placed_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |
| `accepted_at` | `timestamp with time zone` |  |  |
| `served_at` | `timestamp with time zone` |  |  |
| `paid_at` | `timestamp with time zone` |  |  |
| `closed_at` | `timestamp with time zone` |  |  |
| `close_reason` | `text` |  |  |

Constraints:
- check `orders_close_reason_check`: `CHECK (((char_length(close_reason) >= 1) AND (char_length(close_reason) <= 140)))`
- check `orders_note_check`: `CHECK (((char_length(note) >= 1) AND (char_length(note) <= 140)))`
- check `orders_status_check`: `CHECK ((status = ANY (ARRAY['new'::text, 'preparing'::text, 'served'::text, 'paid'::text, 'cancelled'::text, 'voided'::text])))`
- check `orders_ticket_check`: `CHECK ((ticket > 0))`
- check `orders_total_minor_check`: `CHECK ((total_minor >= 0))`
- foreign key `orders_branch_id_fkey`: `FOREIGN KEY (branch_id) REFERENCES restaurant_branches(id) ON DELETE CASCADE`
- foreign key `orders_customer_id_fkey`: `FOREIGN KEY (customer_id) REFERENCES customers(id)`
- foreign key `orders_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- foreign key `orders_table_id_fkey`: `FOREIGN KEY (table_id) REFERENCES order_tables(id) ON DELETE CASCADE`
- primary key `orders_pkey`: `PRIMARY KEY (id)`
- unique `orders_branch_id_local_day_ticket_key`: `UNIQUE (branch_id, local_day, ticket)`
- unique `orders_client_key_key`: `UNIQUE (client_key)`

Indexes:
- `orders_branch_day_idx`: `btree (branch_id, local_day)`
- `orders_customer_idx`: `btree (customer_id, placed_at DESC)`
- `orders_open_idx`: `btree (branch_id, placed_at) WHERE (status = ANY (ARRAY['new'::text, 'preparing'::text, 'served'::text]))`
- `orders_restaurant_idx`: `btree (restaurant_id, placed_at DESC)`
- `orders_table_idx`: `btree (table_id, status)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- `orders_updated_at`: `BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.payment_methods
<a id="publicpayment_methods"></a>

Area: subscriptions (V1). Created: `supabase/migrations/20261203095618_subscriptions.sql:5`; altered in `20261203095618`. RLS: enabled. Grants: authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("payment_methods")` in: `features/subscriptions/admin-queries.ts`, `features/subscriptions/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `name` | `text` | yes |  |
| `provider` | `text` |  |  |
| `account_holder` | `text` |  |  |
| `bank_name` | `text` |  |  |
| `account_number` | `text` |  |  |
| `iban` | `text` |  |  |
| `wallet_number` | `text` |  |  |
| `instructions` | `text` |  |  |
| `currency` | `character(3)` | yes | `'PKR'::bpchar` |
| `is_active` | `boolean` | yes | `true` |
| `sort_order` | `integer` | yes | `0` |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `payment_methods_account_holder_check`: `CHECK ((char_length(account_holder) <= 120))`
- check `payment_methods_account_number_check`: `CHECK ((char_length(account_number) <= 80))`
- check `payment_methods_bank_name_check`: `CHECK ((char_length(bank_name) <= 120))`
- check `payment_methods_check`: `CHECK (((account_number IS NOT NULL) OR (iban IS NOT NULL) OR (wallet_number IS NOT NULL)))`
- check `payment_methods_iban_check`: `CHECK ((char_length(iban) <= 80))`
- check `payment_methods_instructions_check`: `CHECK ((char_length(instructions) <= 1000))`
- check `payment_methods_name_check`: `CHECK (((char_length(name) >= 2) AND (char_length(name) <= 80)))`
- check `payment_methods_provider_check`: `CHECK ((char_length(provider) <= 60))`
- check `payment_methods_wallet_number_check`: `CHECK ((char_length(wallet_number) <= 80))`
- primary key `payment_methods_pkey`: `PRIMARY KEY (id)`

Indexes:
- `payment_methods_active_idx`: `btree (is_active, sort_order)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `payment_methods_select` | SELECT | public | permissive | `(is_active OR ( SELECT app.is_super_admin() AS is_super_admin))` | – |

Triggers:
- `payment_methods_audit`: `AFTER INSERT OR UPDATE ON public.payment_methods FOR EACH ROW EXECUTE FUNCTION app.audit_row_change('payment_method')`
- `payment_methods_updated_at`: `BEFORE UPDATE ON public.payment_methods FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.plans
<a id="publicplans"></a>

Area: subscriptions (V1). Created: `supabase/migrations/20261130220917_super_admin.sql:50`; altered in `20261130220917`, `20261203095618`, `20261203132124`, `20261204081145`. RLS: enabled. Grants: authenticated: insert, select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("plans")` in: `app/api/health/route.ts`, `features/marketing/queries.ts`, `features/subscriptions/actions.ts`, `features/subscriptions/queries.ts`, `features/super-admin/actions.ts`, `features/super-admin/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `slug` | `text` | yes |  |
| `name` | `text` | yes |  |
| `description` | `text` |  |  |
| `price_minor` | `bigint` | yes | `0` |
| `currency` | `character(3)` | yes | `'PKR'::bpchar` |
| `billing_period` | `text` | yes | `'monthly'::text` |
| `limits` | `jsonb` | yes | `'{}'::jsonb` |
| `is_active` | `boolean` | yes | `true` |
| `sort_order` | `integer` | yes | `0` |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |
| `price_yearly_minor` | `bigint` |  |  |
| `features` | `text[]` | yes | `'{}'::text[]` |
| `contact_sales` | `boolean` | yes | `false` |
| `is_featured` | `boolean` | yes | `false` |

Constraints:
- check `plans_billing_period_check`: `CHECK ((billing_period = ANY (ARRAY['monthly'::text, 'yearly'::text, 'one_time'::text])))`
- check `plans_description_check`: `CHECK ((char_length(description) <= 300))`
- check `plans_features_check`: `CHECK (((cardinality(features) <= 20) AND (array_position(features, NULL::text) IS NULL)))`
- check `plans_limits_check`: `CHECK ((jsonb_typeof(limits) = 'object'::text))`
- check `plans_name_check`: `CHECK (((char_length(name) >= 2) AND (char_length(name) <= 60)))`
- check `plans_price_minor_check`: `CHECK ((price_minor >= 0))`
- check `plans_price_yearly_minor_check`: `CHECK ((price_yearly_minor >= 0))`
- check `plans_slug_check`: `CHECK (((slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text) AND (char_length(slug) <= 40)))`
- primary key `plans_pkey`: `PRIMARY KEY (id)`
- unique `plans_slug_key`: `UNIQUE (slug)`

Indexes:
- only the constraint indexes above

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `plans_insert` | INSERT | authenticated | permissive | – | `( SELECT app.is_super_admin() AS is_super_admin)` |
| `plans_select` | SELECT | authenticated | permissive | `(is_active OR ( SELECT app.is_super_admin() AS is_super_admin) OR (id IN ( SELECT s.plan_id FROM restaurant_subscriptions s WHERE (s.restaurant_id IN ( SELECT app.my_restaurant_ids('{owner}'::member_role[]) AS my_restaurant_ids)))))` | – |
| `plans_select_public` | SELECT | anon | permissive | `is_active` | – |
| `plans_update` | UPDATE | authenticated | permissive | `( SELECT app.is_super_admin() AS is_super_admin)` | `( SELECT app.is_super_admin() AS is_super_admin)` |

Triggers:
- `plans_audit`: `AFTER INSERT OR UPDATE ON public.plans FOR EACH ROW EXECUTE FUNCTION app.audit_row_change('plan')`
- `plans_updated_at`: `BEFORE UPDATE ON public.plans FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.profiles
<a id="publicprofiles"></a>

Area: core (V1). Created: `supabase/migrations/20261130185310_foundation.sql:55`; altered in `20261130185310`. RLS: enabled. Grants: authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("profiles")` in: `app/dashboard/settings/account/page.tsx`, `components/dashboard/top-bar.tsx`, `features/settings/actions.ts`, `features/subscriptions/notify.ts`, `features/super-admin/queries.ts`, `features/team/accounts.ts`, `features/team/actions.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes |  |
| `full_name` | `text` |  |  |
| `email` | `citext` | yes |  |
| `phone` | `text` |  |  |
| `avatar_url` | `text` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `profiles_avatar_url_check`: `CHECK ((avatar_url ~ '^https://'::text))`
- check `profiles_full_name_check`: `CHECK ((char_length(full_name) <= 120))`
- check `profiles_phone_check`: `CHECK ((phone ~ '^\+[1-9][0-9]{7,14}$'::text))`
- foreign key `profiles_id_fkey`: `FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE`
- primary key `profiles_pkey`: `PRIMARY KEY (id)`
- unique `profiles_email_key`: `UNIQUE (email)`

Indexes:
- only the constraint indexes above

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `profiles_select` | SELECT | authenticated | permissive | `((id = ( SELECT auth.uid() AS uid)) OR ( SELECT app.is_super_admin() AS is_super_admin) OR app.can_view_member_profile(id))` | – |
| `profiles_update_self` | UPDATE | authenticated | permissive | `(id = ( SELECT auth.uid() AS uid))` | `(id = ( SELECT auth.uid() AS uid))` |

Triggers:
- `profiles_updated_at`: `BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.push_subscriptions
<a id="publicpush_subscriptions"></a>

Area: notification engine. Created: `supabase/migrations/20261216170000_v2_notifications.sql:43`; altered in `20261216170000`, `20261217100000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("push_subscriptions")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `customer_id` | `uuid` |  |  |
| `endpoint` | `text` | yes |  |
| `p256dh` | `text` | yes |  |
| `auth` | `text` | yes |  |
| `platform` | `text` | yes | `'other'::text` |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `last_success_at` | `timestamp with time zone` |  |  |
| `revoked_at` | `timestamp with time zone` |  |  |
| `device_id` | `uuid` |  |  |

Constraints:
- check `push_subscriptions_auth_check`: `CHECK ((auth ~ '^[A-Za-z0-9_-]{16,50}={0,2}$'::text))`
- check `push_subscriptions_endpoint_check`: `CHECK (((endpoint ~ '^https://'::text) AND (char_length(endpoint) <= 1000)))`
- check `push_subscriptions_owner_check`: `CHECK (((customer_id IS NULL) <> (device_id IS NULL)))`
- check `push_subscriptions_p256dh_check`: `CHECK ((p256dh ~ '^[A-Za-z0-9_-]{40,200}={0,2}$'::text))`
- check `push_subscriptions_platform_check`: `CHECK ((platform = ANY (ARRAY['android'::text, 'ios'::text, 'desktop'::text, 'other'::text])))`
- foreign key `push_subscriptions_customer_id_fkey`: `FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE`
- foreign key `push_subscriptions_device_id_fkey`: `FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE`
- primary key `push_subscriptions_pkey`: `PRIMARY KEY (id)`
- unique `push_subscriptions_endpoint_key`: `UNIQUE (endpoint)`

Indexes:
- `push_subscriptions_customer_idx`: `btree (customer_id) WHERE (revoked_at IS NULL)`
- `push_subscriptions_device_idx`: `btree (device_id) WHERE (revoked_at IS NULL)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### app.rate_limits
<a id="apprate_limits"></a>

Area: platform (private schema). Created: `supabase/migrations/20261130185310_foundation.sql:302`; altered in `20261130185310`. RLS: enabled. Grants: no table privileges for anon, authenticated or service_role.
Read or written with `.from("rate_limits")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `bucket` | `text` | yes |  |
| `window_start` | `timestamp with time zone` | yes |  |
| `hits` | `integer` | yes | `0` |

Constraints:
- primary key `rate_limits_pkey`: `PRIMARY KEY (bucket, window_start)`

Indexes:
- `rate_limits_window_start_idx`: `btree (window_start)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.restaurant_branches
<a id="publicrestaurant_branches"></a>

Area: core (V1). Created: `supabase/migrations/20261130185310_foundation.sql:178`; altered in `20261130185310`. RLS: enabled. Grants: anon: select; authenticated: insert, select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("restaurant_branches")` in: `features/branches/queries.ts`, `features/restaurants/actions.ts`, `features/super-admin/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` | yes |  |
| `name` | `text` | yes |  |
| `address` | `text` |  |  |
| `city` | `text` |  |  |
| `phone` | `text` |  |  |
| `opening_hours` | `jsonb` | yes | `'{}'::jsonb` |
| `is_default` | `boolean` | yes | `false` |
| `is_active` | `boolean` | yes | `true` |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `restaurant_branches_address_check`: `CHECK ((char_length(address) <= 300))`
- check `restaurant_branches_city_check`: `CHECK ((char_length(city) <= 80))`
- check `restaurant_branches_name_check`: `CHECK (((char_length(name) >= 1) AND (char_length(name) <= 80)))`
- check `restaurant_branches_opening_hours_check`: `CHECK ((jsonb_typeof(opening_hours) = 'object'::text))`
- check `restaurant_branches_phone_check`: `CHECK ((phone ~ '^\+[1-9][0-9]{7,14}$'::text))`
- foreign key `restaurant_branches_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `restaurant_branches_pkey`: `PRIMARY KEY (id)`
- unique `restaurant_branches_id_restaurant_id_key`: `UNIQUE (id, restaurant_id)`

Indexes:
- `restaurant_branches_one_default_uq`: `unique btree (restaurant_id) WHERE is_default`
- `restaurant_branches_restaurant_idx`: `btree (restaurant_id)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `branches_insert_manager` | INSERT | authenticated | permissive | – | `((restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids)) AND (NOT is_default))` |
| `branches_select` | SELECT | authenticated | permissive | `((restaurant_id IN ( SELECT app.my_restaurant_ids() AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin) OR (is_active AND (EXISTS ( SELECT 1 FROM restaurants r WHERE ((r.id = restaurant_branches.restaurant_id) AND (r.status = 'activ …` | – |
| `branches_select_anon` | SELECT | anon | permissive | `(is_active AND (EXISTS ( SELECT 1 FROM restaurants r WHERE ((r.id = restaurant_branches.restaurant_id) AND (r.status = 'active'::restaurant_status) AND r.is_published))))` | – |
| `branches_update_manager` | UPDATE | authenticated | permissive | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` |

Triggers:
- `enforce_plan_limit`: `BEFORE INSERT ON public.restaurant_branches FOR EACH ROW EXECUTE FUNCTION app.enforce_plan_limit('branches')`
- `restaurant_branches_updated_at`: `BEFORE UPDATE ON public.restaurant_branches FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.restaurant_members
<a id="publicrestaurant_members"></a>

Area: core (V1). Created: `supabase/migrations/20261130185310_foundation.sql:197`; altered in `20261130185310`, `20261216130100`. RLS: enabled. Grants: authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("restaurant_members")` in: `app/api/uploads/sign/route.ts`, `features/feedback/notify.ts`, `features/restaurants/queries.ts`, `features/subscriptions/admin-queries.ts`, `features/subscriptions/notify.ts`, `features/super-admin/queries.ts`, `features/team/queries.ts`, `lib/engines/identity/index.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` | yes |  |
| `user_id` | `uuid` |  |  |
| `invited_email` | `citext` |  |  |
| `role` | `member_role` | yes |  |
| `status` | `member_status` | yes | `'invited'::member_status` |
| `invited_by` | `uuid` |  |  |
| `invite_token_hash` | `text` |  |  |
| `invite_expires_at` | `timestamp with time zone` |  |  |
| `activated_at` | `timestamp with time zone` |  |  |
| `deactivated_at` | `timestamp with time zone` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |
| `display_name` | `text` |  |  |

Constraints:
- check `restaurant_members_check`: `CHECK (((user_id IS NOT NULL) OR (invited_email IS NOT NULL)))`
- check `restaurant_members_check1`: `CHECK (((status <> 'active'::member_status) OR (user_id IS NOT NULL)))`
- check `restaurant_members_display_name_check`: `CHECK (((char_length(display_name) >= 1) AND (char_length(display_name) <= 40)))`
- check `restaurant_members_pin_staff_name`: `CHECK (((role <> 'pin_staff'::member_role) OR (display_name IS NOT NULL)))`
- foreign key `restaurant_members_invited_by_fkey`: `FOREIGN KEY (invited_by) REFERENCES profiles(id) ON DELETE SET NULL`
- foreign key `restaurant_members_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- foreign key `restaurant_members_user_id_fkey`: `FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE`
- primary key `restaurant_members_pkey`: `PRIMARY KEY (id)`
- trigger `restaurant_members_keep_owner`: `TRIGGER DEFERRABLE INITIALLY DEFERRED`
- unique `restaurant_members_id_restaurant_id_key`: `UNIQUE (id, restaurant_id)`
- unique `restaurant_members_invite_token_hash_key`: `UNIQUE (invite_token_hash)`
- unique `restaurant_members_restaurant_id_user_id_key`: `UNIQUE (restaurant_id, user_id)`

Indexes:
- `restaurant_members_invited_by_idx`: `btree (invited_by)`
- `restaurant_members_pending_invite_uq`: `unique btree (restaurant_id, invited_email) WHERE (status = 'invited'::member_status)`
- `restaurant_members_user_idx`: `btree (user_id) WHERE (status = 'active'::member_status)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `members_select` | SELECT | authenticated | permissive | `((user_id = ( SELECT auth.uid() AS uid)) OR (restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin))` | – |

Triggers:
- `enforce_plan_limit`: `BEFORE INSERT OR UPDATE OF status ON public.restaurant_members FOR EACH ROW EXECUTE FUNCTION app.enforce_plan_limit('team_members')`
- `restaurant_members_keep_owner`: `AFTER DELETE OR UPDATE ON public.restaurant_members DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION app.ensure_active_owner()`
- `restaurant_members_updated_at`: `BEFORE UPDATE ON public.restaurant_members FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.restaurant_settings
<a id="publicrestaurant_settings"></a>

Area: core (V1). Created: `supabase/migrations/20261130185310_foundation.sql:266`; altered in `20261130185310`. RLS: enabled. Grants: authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("restaurant_settings")` in: `app/dashboard/feedback/page.tsx`, `features/feedback/notify.ts`, `features/settings/actions.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `restaurant_id` | `uuid` | yes |  |
| `notification_prefs` | `jsonb` | yes | `'{}'::jsonb` |
| `privacy_prefs` | `jsonb` | yes | `'{}'::jsonb` |
| `locale` | `text` | yes | `'en'::text` |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `restaurant_settings_notification_prefs_check`: `CHECK ((jsonb_typeof(notification_prefs) = 'object'::text))`
- check `restaurant_settings_privacy_prefs_check`: `CHECK ((jsonb_typeof(privacy_prefs) = 'object'::text))`
- foreign key `restaurant_settings_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `restaurant_settings_pkey`: `PRIMARY KEY (restaurant_id)`

Indexes:
- only the constraint indexes above

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `settings_select` | SELECT | authenticated | permissive | `((restaurant_id IN ( SELECT app.my_restaurant_ids() AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin))` | – |
| `settings_update_manager` | UPDATE | authenticated | permissive | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` |

Triggers:
- `restaurant_settings_updated_at`: `BEFORE UPDATE ON public.restaurant_settings FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.restaurant_social_links
<a id="publicrestaurant_social_links"></a>

Area: core (V1). Created: `supabase/migrations/20261130201207_public_profile.sql:24`; altered in `20261130201207`, `20261201003444`. RLS: enabled. Grants: anon: select; authenticated: delete, insert, select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("restaurant_social_links")` in: `features/public-page/dashboard-queries.ts`, `features/super-admin/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` | yes |  |
| `platform` | `text` | yes |  |
| `url` | `text` | yes |  |
| `sort_order` | `integer` | yes | `0` |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `restaurant_social_links_platform_check`: `CHECK ((platform = ANY (ARRAY['instagram'::text, 'facebook'::text, 'tiktok'::text, 'whatsapp'::text, 'youtube'::text])))`
- check `restaurant_social_links_url_check`: `CHECK (((url ~ '^https://'::text) AND (char_length(url) <= 2048)))`
- foreign key `restaurant_social_links_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `restaurant_social_links_pkey`: `PRIMARY KEY (id)`
- unique `restaurant_social_links_restaurant_id_platform_key`: `UNIQUE (restaurant_id, platform)`

Indexes:
- only the constraint indexes above

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `social_delete` | DELETE | authenticated | permissive | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` | – |
| `social_insert` | INSERT | authenticated | permissive | – | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` |
| `social_select` | SELECT | authenticated | permissive | `((restaurant_id IN ( SELECT app.my_restaurant_ids() AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin) OR app.is_public_restaurant(restaurant_id))` | – |
| `social_select_anon` | SELECT | anon | permissive | `( SELECT app.is_public_restaurant(restaurant_social_links.restaurant_id) AS is_public_restaurant)` | – |
| `social_update` | UPDATE | authenticated | permissive | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` |

Triggers:
- `restaurant_social_links_updated_at`: `BEFORE UPDATE ON public.restaurant_social_links FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.restaurant_subscriptions
<a id="publicrestaurant_subscriptions"></a>

Area: subscriptions (V1). Created: `supabase/migrations/20261130220917_super_admin.sql:76`; altered in `20261130220917`, `20261203095618`, `20261204081145`, `20261204090341`. RLS: enabled. Grants: authenticated: insert, select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("restaurant_subscriptions")` in: `app/api/cron/subscriptions/route.ts`, `features/subscriptions/admin-actions.ts`, `features/subscriptions/queries.ts`, `features/super-admin/actions.ts`, `features/super-admin/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` | yes |  |
| `plan_id` | `uuid` | yes |  |
| `status` | `text` | yes | `'active'::text` |
| `starts_at` | `date` | yes | `CURRENT_DATE` |
| `ends_at` | `date` |  |  |
| `notes` | `text` |  |  |
| `created_by` | `uuid` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |
| `trial_started_at` | `timestamp with time zone` |  |  |
| `trial_ends_at` | `timestamp with time zone` |  |  |
| `current_period_start` | `timestamp with time zone` |  |  |
| `current_period_end` | `timestamp with time zone` |  |  |
| `price_snapshot_minor` | `bigint` |  |  |
| `price_snapshot_currency` | `character(3)` |  |  |
| `activated_by` | `uuid` |  |  |
| `custom_limits` | `jsonb` |  |  |

Constraints:
- check `restaurant_subscriptions_check`: `CHECK (((ends_at IS NULL) OR (ends_at >= starts_at)))`
- check `restaurant_subscriptions_custom_limits_object`: `CHECK (((custom_limits IS NULL) OR (jsonb_typeof(custom_limits) = 'object'::text)))`
- check `restaurant_subscriptions_notes_check`: `CHECK ((char_length(notes) <= 500))`
- check `restaurant_subscriptions_price_snapshot_minor_check`: `CHECK ((price_snapshot_minor >= 0))`
- check `restaurant_subscriptions_status_check`: `CHECK ((status = ANY (ARRAY['trialing'::text, 'active'::text, 'past_due'::text, 'suspended'::text, 'cancelled'::text, 'expired'::text])))`
- foreign key `restaurant_subscriptions_activated_by_fkey`: `FOREIGN KEY (activated_by) REFERENCES profiles(id) ON DELETE SET NULL`
- foreign key `restaurant_subscriptions_created_by_fkey`: `FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL`
- foreign key `restaurant_subscriptions_plan_id_fkey`: `FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE RESTRICT`
- foreign key `restaurant_subscriptions_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `restaurant_subscriptions_pkey`: `PRIMARY KEY (id)`

Indexes:
- `restaurant_subscriptions_activated_by_idx`: `btree (activated_by)`
- `restaurant_subscriptions_created_by_idx`: `btree (created_by)`
- `restaurant_subscriptions_current_uq`: `unique btree (restaurant_id) WHERE (status = ANY (ARRAY['trialing'::text, 'active'::text, 'past_due'::text]))`
- `restaurant_subscriptions_plan_idx`: `btree (plan_id)`
- `restaurant_subscriptions_restaurant_idx`: `btree (restaurant_id, created_at DESC)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `subscriptions_insert` | INSERT | authenticated | permissive | – | `( SELECT app.is_super_admin() AS is_super_admin)` |
| `subscriptions_select` | SELECT | authenticated | permissive | `(( SELECT app.is_super_admin() AS is_super_admin) OR (restaurant_id IN ( SELECT app.my_restaurant_ids('{owner}'::member_role[]) AS my_restaurant_ids)))` | – |
| `subscriptions_update` | UPDATE | authenticated | permissive | `( SELECT app.is_super_admin() AS is_super_admin)` | `( SELECT app.is_super_admin() AS is_super_admin)` |

Triggers:
- `restaurant_subscriptions_audit`: `AFTER INSERT OR UPDATE ON public.restaurant_subscriptions FOR EACH ROW EXECUTE FUNCTION app.audit_row_change('subscription')`
- `restaurant_subscriptions_updated_at`: `BEFORE UPDATE ON public.restaurant_subscriptions FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.restaurant_wifi
<a id="publicrestaurant_wifi"></a>

Area: core (V1). Created: `supabase/migrations/20261130201207_public_profile.sql:64`; altered in `20261130201207`. RLS: enabled. Grants: authenticated: delete, insert, select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("restaurant_wifi")` in: `app/api/wifi/route.ts`, `features/public-page/actions.ts`, `features/public-page/dashboard-queries.ts`, `features/super-admin/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` | yes |  |
| `branch_id` | `uuid` |  |  |
| `ssid` | `text` | yes |  |
| `password_ciphertext` | `text` |  |  |
| `security` | `text` | yes | `'WPA'::text` |
| `is_visible` | `boolean` | yes | `true` |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `restaurant_wifi_check`: `CHECK (((security = 'nopass'::text) OR (password_ciphertext IS NOT NULL)))`
- check `restaurant_wifi_password_ciphertext_check`: `CHECK ((password_ciphertext ~ '^v1:[A-Za-z0-9_-]+$'::text))`
- check `restaurant_wifi_security_check`: `CHECK ((security = ANY (ARRAY['WPA'::text, 'WEP'::text, 'nopass'::text])))`
- check `restaurant_wifi_ssid_check`: `CHECK (((char_length(ssid) >= 1) AND (char_length(ssid) <= 32)))`
- foreign key `restaurant_wifi_branch_id_restaurant_id_fkey`: `FOREIGN KEY (branch_id, restaurant_id) REFERENCES restaurant_branches(id, restaurant_id) ON DELETE CASCADE`
- foreign key `restaurant_wifi_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `restaurant_wifi_pkey`: `PRIMARY KEY (id)`

Indexes:
- `restaurant_wifi_branch_restaurant_idx`: `btree (branch_id, restaurant_id)`
- `restaurant_wifi_branch_uq`: `unique btree (branch_id) WHERE (branch_id IS NOT NULL)`
- `restaurant_wifi_restaurant_uq`: `unique btree (restaurant_id) WHERE (branch_id IS NULL)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `wifi_delete` | DELETE | authenticated | permissive | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` | – |
| `wifi_insert` | INSERT | authenticated | permissive | – | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` |
| `wifi_select` | SELECT | authenticated | permissive | `((restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin))` | – |
| `wifi_update` | UPDATE | authenticated | permissive | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` | `(restaurant_id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` |

Triggers:
- `restaurant_wifi_updated_at`: `BEFORE UPDATE ON public.restaurant_wifi FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.restaurants
<a id="publicrestaurants"></a>

Area: core (V1). Created: `supabase/migrations/20261130185310_foundation.sql:136`; altered in `20261130185310`. RLS: enabled. Grants: anon: select; authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("restaurants")` in: `app/api/wifi/route.ts`, `app/onboarding/page.tsx`, `features/engagement/record.ts`, `features/feedback/notify.ts`, `features/feedback/public-actions.ts`, `features/menu/actions.ts`, `features/menu-import/actions.ts`, `features/public-page/actions.ts`, `features/public-page/queries.ts`, `features/restaurants/actions.ts`, `features/restaurants/queries.ts`, `features/settings/actions.ts`, `features/subscriptions/actions.ts`, `features/subscriptions/admin-actions.ts`, `features/super-admin/actions.ts`, `features/super-admin/platform-analytics.ts`, `features/super-admin/queries.ts`, `features/team/actions.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `slug` | `text` | yes |  |
| `name` | `text` | yes |  |
| `description` | `text` |  |  |
| `category_id` | `uuid` |  |  |
| `logo_url` | `text` |  |  |
| `cover_url` | `text` |  |  |
| `phone` | `text` |  |  |
| `email` | `citext` |  |  |
| `website` | `text` |  |  |
| `address` | `text` |  |  |
| `city` | `text` |  |  |
| `country` | `character(2)` | yes | `'PK'::bpchar` |
| `currency` | `character(3)` | yes | `'PKR'::bpchar` |
| `timezone` | `text` | yes | `'Asia/Karachi'::text` |
| `opening_hours` | `jsonb` | yes | `'{}'::jsonb` |
| `google_maps_url` | `text` |  |  |
| `google_review_url` | `text` |  |  |
| `section_visibility` | `jsonb` | yes | `'{}'::jsonb` |
| `status` | `restaurant_status` | yes | `'pending'::restaurant_status` |
| `is_published` | `boolean` | yes | `false` |
| `approved_at` | `timestamp with time zone` |  |  |
| `suspended_at` | `timestamp with time zone` |  |  |
| `archived_at` | `timestamp with time zone` |  |  |
| `created_by` | `uuid` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `restaurants_address_check`: `CHECK ((char_length(address) <= 300))`
- check `restaurants_city_check`: `CHECK ((char_length(city) <= 80))`
- check `restaurants_cover_url_check`: `CHECK ((cover_url ~ '^https://'::text))`
- check `restaurants_description_check`: `CHECK ((char_length(description) <= 1000))`
- check `restaurants_google_maps_url_check`: `CHECK ((google_maps_url ~ '^https://'::text))`
- check `restaurants_google_review_url_check`: `CHECK ((google_review_url ~ '^https://'::text))`
- check `restaurants_logo_url_check`: `CHECK ((logo_url ~ '^https://'::text))`
- check `restaurants_name_check`: `CHECK (((char_length(name) >= 2) AND (char_length(name) <= 80)))`
- check `restaurants_opening_hours_check`: `CHECK ((jsonb_typeof(opening_hours) = 'object'::text))`
- check `restaurants_phone_check`: `CHECK ((phone ~ '^\+[1-9][0-9]{7,14}$'::text))`
- check `restaurants_section_visibility_check`: `CHECK ((jsonb_typeof(section_visibility) = 'object'::text))`
- check `restaurants_slug_check`: `CHECK (((slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text) AND ((char_length(slug) >= 3) AND (char_length(slug) <= 48)) AND (slug <> ALL (ARRAY['admin'::text, 'api'::text, 'app'::text, 'auth'::text, 'b'::text, 'dashboard'::text, 'login'::text, 'logout'::text, 'register'::text, 'super-admin'::text, 'terminal' …`
- check `restaurants_website_check`: `CHECK ((website ~ '^https://'::text))`
- foreign key `restaurants_category_id_fkey`: `FOREIGN KEY (category_id) REFERENCES business_categories(id) ON DELETE SET NULL`
- foreign key `restaurants_created_by_fkey`: `FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL`
- primary key `restaurants_pkey`: `PRIMARY KEY (id)`
- unique `restaurants_slug_key`: `UNIQUE (slug)`

Indexes:
- `restaurants_category_idx`: `btree (category_id)`
- `restaurants_created_by_idx`: `btree (created_by)`
- `restaurants_name_trgm_idx`: `gin (name gin_trgm_ops)`
- `restaurants_status_idx`: `btree (status)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `restaurants_select` | SELECT | authenticated | permissive | `(((status = 'active'::restaurant_status) AND is_published) OR (id IN ( SELECT app.my_restaurant_ids() AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin))` | – |
| `restaurants_select_anon` | SELECT | anon | permissive | `((status = 'active'::restaurant_status) AND is_published)` | – |
| `restaurants_update_manager` | UPDATE | authenticated | permissive | `((id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids)) AND (status = ANY (ARRAY['pending'::restaurant_status, 'active'::restaurant_status])))` | `(id IN ( SELECT app.my_restaurant_ids('{owner,manager}'::member_role[]) AS my_restaurant_ids))` |

Triggers:
- `restaurants_updated_at`: `BEFORE UPDATE ON public.restaurants FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`
- `restaurants_validate_timezone`: `BEFORE UPDATE OF timezone ON public.restaurants FOR EACH ROW EXECUTE FUNCTION app.validate_timezone()`

### public.role_permissions
<a id="publicrole_permissions"></a>

Area: core (V1). Created: `supabase/migrations/20261216130100_v2_identity.sql:24`; altered in `20261216130100`. RLS: enabled. Grants: authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update. Comment: "V2 identity: which member role may do what (app.can).".
Read or written with `.from("role_permissions")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `role` | `member_role` | yes |  |
| `permission` | `text` | yes |  |

Constraints:
- check `role_permissions_permission_check`: `CHECK ((permission ~ '^[a-z_]+\.[a-z_]+$'::text))`
- primary key `role_permissions_pkey`: `PRIMARY KEY (role, permission)`

Indexes:
- only the constraint indexes above

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `role_permissions_select` | SELECT | authenticated | permissive | `true` | – |

Triggers:
- none

### public.staff_pins
<a id="publicstaff_pins"></a>

Area: identity engine. Created: `supabase/migrations/20261216130100_v2_identity.sql:62`; altered in `20261216130100`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("staff_pins")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `member_id` | `uuid` | yes |  |
| `restaurant_id` | `uuid` | yes |  |
| `pin_hmac` | `text` | yes |  |
| `failed_attempts` | `integer` | yes | `0` |
| `locked_until` | `timestamp with time zone` |  |  |
| `updated_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `staff_pins_failed_attempts_check`: `CHECK (((failed_attempts >= 0) AND (failed_attempts <= 5)))`
- check `staff_pins_pin_hmac_check`: `CHECK ((pin_hmac ~ '^[0-9a-f]{64}$'::text))`
- foreign key `staff_pins_member_id_restaurant_id_fkey`: `FOREIGN KEY (member_id, restaurant_id) REFERENCES restaurant_members(id, restaurant_id) ON DELETE CASCADE`
- primary key `staff_pins_pkey`: `PRIMARY KEY (member_id)`
- unique `staff_pins_restaurant_id_pin_hmac_key`: `UNIQUE (restaurant_id, pin_hmac)`

Indexes:
- only the constraint indexes above

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.staff_sessions
<a id="publicstaff_sessions"></a>

Area: identity engine. Created: `supabase/migrations/20261216130100_v2_identity.sql:76`; altered in `20261216130100`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("staff_sessions")` in: `lib/engines/identity/index.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` | yes |  |
| `member_id` | `uuid` | yes |  |
| `device_id` | `uuid` | yes |  |
| `auth_session_id` | `uuid` |  |  |
| `started_at` | `timestamp with time zone` | yes | `now()` |
| `last_seen_at` | `timestamp with time zone` | yes | `now()` |
| `ended_at` | `timestamp with time zone` |  |  |
| `end_reason` | `text` |  |  |

Constraints:
- check `staff_sessions_check`: `CHECK (((ended_at IS NULL) = (end_reason IS NULL)))`
- check `staff_sessions_end_reason_check`: `CHECK ((end_reason = ANY (ARRAY['signed_out'::text, 'idle'::text, 'shift_limit'::text, 'device_revoked'::text, 'member_removed'::text, 'pin_reset'::text, 'replaced'::text, 'not_bound'::text])))`
- foreign key `staff_sessions_device_id_fkey`: `FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE`
- foreign key `staff_sessions_member_id_restaurant_id_fkey`: `FOREIGN KEY (member_id, restaurant_id) REFERENCES restaurant_members(id, restaurant_id) ON DELETE CASCADE`
- primary key `staff_sessions_pkey`: `PRIMARY KEY (id)`
- unique `staff_sessions_auth_session_id_key`: `UNIQUE (auth_session_id)`

Indexes:
- `staff_sessions_device_open_idx`: `btree (device_id) WHERE (ended_at IS NULL)`
- `staff_sessions_member_open_idx`: `btree (member_id) WHERE (ended_at IS NULL)`
- `staff_sessions_member_restaurant_idx`: `btree (member_id, restaurant_id)`
- `staff_sessions_restaurant_idx`: `btree (restaurant_id, started_at DESC)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.subscription_notifications
<a id="publicsubscription_notifications"></a>

Area: subscriptions (V1). Created: `supabase/migrations/20261203095618_subscriptions.sql:74`; altered in `20261203095618`, `20261203132124`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("subscription_notifications")` in: `features/subscriptions/notify.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `bigint` | yes | identity (always) |
| `restaurant_id` | `uuid` | yes |  |
| `kind` | `text` | yes |  |
| `dedupe_key` | `text` | yes |  |
| `sent_at` | `timestamp with time zone` | yes | `now()` |

Constraints:
- check `subscription_notifications_kind_check`: `CHECK ((kind = ANY (ARRAY['trial_reminder'::text, 'trial_expired'::text, 'paid_reminder'::text, 'subscription_expired'::text, 'payment_submitted'::text, 'payment_approved'::text, 'payment_rejected'::text, 'subscription_activated'::text, 'subscription_renewed'::text, 'admin_payment_submitted'::text]) …`
- foreign key `subscription_notifications_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- primary key `subscription_notifications_pkey`: `PRIMARY KEY (id)`
- unique `subscription_notifications_restaurant_id_kind_dedupe_key_key`: `UNIQUE (restaurant_id, kind, dedupe_key)`

Indexes:
- only the constraint indexes above

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

### public.subscription_payments
<a id="publicsubscription_payments"></a>

Area: subscriptions (V1). Created: `supabase/migrations/20261203095618_subscriptions.sql:34`; altered in `20261203095618`, `20261203102308`, `20261203132124`. RLS: enabled. Grants: authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("subscription_payments")` in: `features/subscriptions/admin-actions.ts`, `features/subscriptions/admin-queries.ts`, `features/subscriptions/queries.ts`, `features/super-admin/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `restaurant_id` | `uuid` | yes |  |
| `subscription_id` | `uuid` |  |  |
| `plan_id` | `uuid` | yes |  |
| `payment_method_id` | `uuid` | yes |  |
| `amount_minor` | `bigint` | yes |  |
| `currency` | `character(3)` | yes | `'PKR'::bpchar` |
| `transaction_reference` | `text` | yes |  |
| `payment_date` | `date` |  |  |
| `proof_storage_path` | `text` |  |  |
| `status` | `text` | yes | `'pending'::text` |
| `submitted_at` | `timestamp with time zone` | yes | `now()` |
| `reviewed_at` | `timestamp with time zone` |  |  |
| `reviewed_by` | `uuid` |  |  |
| `rejection_reason` | `text` |  |  |
| `internal_note` | `text` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `updated_at` | `timestamp with time zone` | yes | `now()` |
| `submitter_note` | `text` |  |  |
| `billing_interval` | `text` | yes | `'monthly'::text` |

Constraints:
- check `subscription_payments_amount_minor_check`: `CHECK ((amount_minor > 0))`
- check `subscription_payments_billing_interval_check`: `CHECK ((billing_interval = ANY (ARRAY['monthly'::text, 'yearly'::text, 'one_time'::text])))`
- check `subscription_payments_internal_note_check`: `CHECK ((char_length(internal_note) <= 1000))`
- check `subscription_payments_proof_storage_path_check`: `CHECK ((char_length(proof_storage_path) <= 500))`
- check `subscription_payments_rejection_reason_check`: `CHECK ((char_length(rejection_reason) <= 500))`
- check `subscription_payments_status_check`: `CHECK ((status = ANY (ARRAY['pending'::text, 'under_review'::text, 'approved'::text, 'rejected'::text, 'cancelled'::text])))`
- check `subscription_payments_submitter_note_check`: `CHECK ((char_length(submitter_note) <= 1000))`
- check `subscription_payments_transaction_reference_check`: `CHECK (((char_length(transaction_reference) >= 3) AND (char_length(transaction_reference) <= 120)))`
- foreign key `subscription_payments_payment_method_id_fkey`: `FOREIGN KEY (payment_method_id) REFERENCES payment_methods(id) ON DELETE RESTRICT`
- foreign key `subscription_payments_plan_id_fkey`: `FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE RESTRICT`
- foreign key `subscription_payments_restaurant_id_fkey`: `FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE`
- foreign key `subscription_payments_reviewed_by_fkey`: `FOREIGN KEY (reviewed_by) REFERENCES profiles(id) ON DELETE SET NULL`
- foreign key `subscription_payments_subscription_id_fkey`: `FOREIGN KEY (subscription_id) REFERENCES restaurant_subscriptions(id) ON DELETE SET NULL`
- primary key `subscription_payments_pkey`: `PRIMARY KEY (id)`

Indexes:
- `subscription_payments_active_ref_uq`: `unique btree (payment_method_id, upper(transaction_reference)) WHERE (status = ANY (ARRAY['pending'::text, 'under_review'::text, 'approved'::text]))`
- `subscription_payments_one_open_uq`: `unique btree (restaurant_id) WHERE (status = ANY (ARRAY['pending'::text, 'under_review'::text]))`
- `subscription_payments_plan_idx`: `btree (plan_id)`
- `subscription_payments_restaurant_idx`: `btree (restaurant_id, created_at DESC)`
- `subscription_payments_reviewed_by_idx`: `btree (reviewed_by)`
- `subscription_payments_status_idx`: `btree (status, created_at DESC)`
- `subscription_payments_subscription_idx`: `btree (subscription_id)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `subscription_payments_select` | SELECT | public | permissive | `((restaurant_id IN ( SELECT app.my_restaurant_ids('{owner}'::member_role[]) AS my_restaurant_ids)) OR ( SELECT app.is_super_admin() AS is_super_admin))` | – |

Triggers:
- `subscription_payments_audit`: `AFTER INSERT OR UPDATE ON public.subscription_payments FOR EACH ROW EXECUTE FUNCTION app.audit_row_change('payment')`
- `subscription_payments_updated_at`: `BEFORE UPDATE ON public.subscription_payments FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()`

### public.user_roles
<a id="publicuser_roles"></a>

Area: core (V1). Created: `supabase/migrations/20261130185310_foundation.sql:96`; altered in `20261130185310`. RLS: enabled. Grants: authenticated: select; service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("user_roles")` in: `features/restaurants/queries.ts`, `features/subscriptions/notify.ts`, `features/super-admin/queries.ts`.

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `user_id` | `uuid` | yes |  |
| `role` | `platform_role` | yes |  |
| `granted_by` | `uuid` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `revoked_at` | `timestamp with time zone` |  |  |

Constraints:
- foreign key `user_roles_granted_by_fkey`: `FOREIGN KEY (granted_by) REFERENCES profiles(id) ON DELETE SET NULL`
- foreign key `user_roles_user_id_fkey`: `FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE`
- primary key `user_roles_pkey`: `PRIMARY KEY (id)`

Indexes:
- `user_roles_active_uq`: `unique btree (user_id, role) WHERE (revoked_at IS NULL)`
- `user_roles_granted_by_idx`: `btree (granted_by)`

Policies: 

| Policy | Command | Roles | Kind | Using | With check |
|---|---|---|---|---|---|
| `user_roles_select` | SELECT | authenticated | permissive | `((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT app.is_super_admin() AS is_super_admin))` | – |

Triggers:
- none

### public.verification_requests
<a id="publicverification_requests"></a>

Area: identity engine. Created: `supabase/migrations/20261216140000_v2_customers.sql:44`; altered in `20261216140000`. RLS: enabled. Grants: service_role: delete, insert, references, select, trigger, truncate, update.
Read or written with `.from("verification_requests")` in: no file (only through database functions).

| Column | Type | Not null | Default |
|---|---|---|---|
| `id` | `uuid` | yes | `gen_random_uuid()` |
| `customer_id` | `uuid` | yes |  |
| `code_hash` | `text` | yes |  |
| `status` | `text` | yes | `'pending'::text` |
| `expires_at` | `timestamp with time zone` | yes |  |
| `message_id` | `text` |  |  |
| `created_at` | `timestamp with time zone` | yes | `now()` |
| `completed_at` | `timestamp with time zone` |  |  |

Constraints:
- check `verification_requests_code_hash_check`: `CHECK ((code_hash ~ '^[0-9a-f]{64}$'::text))`
- check `verification_requests_message_id_check`: `CHECK ((char_length(message_id) <= 200))`
- check `verification_requests_status_check`: `CHECK ((status = ANY (ARRAY['pending'::text, 'verified'::text, 'cancelled'::text])))`
- foreign key `verification_requests_customer_id_fkey`: `FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE`
- primary key `verification_requests_pkey`: `PRIMARY KEY (id)`
- unique `verification_requests_code_hash_key`: `UNIQUE (code_hash)`
- unique `verification_requests_message_id_key`: `UNIQUE (message_id)`

Indexes:
- `verification_requests_customer_idx`: `btree (customer_id, created_at DESC)`

Policies: none. With RLS on and no policy, the anon and authenticated roles can read or write no row; only database functions running as their owner (security definer) and the service role reach it.

Triggers:
- none

## Functions

"Callable by" is `has_function_privilege` for the three API roles. A function callable by
`authenticated` can be called by any signed-in user through `/rest/v1/rpc`; definer functions
re-check the caller's role inside (see each migration). Internal functions (no API role) run from
triggers, other functions or scheduled jobs.

| Function | Returns | Security | Callable by | Defined in (migrations) | Called from `src` |
|---|---|---|---|---|---|
| `public.accept_pending_invites()` | `integer` | definer, `search_path=""`, volatile | authenticated, service_role | `20261130193221` | `features/auth/invites.ts` |
| `public.add_member(p_restaurant uuid, p_user uuid, p_role member_role)` | `uuid` | definer, `search_path=""`, volatile | authenticated, service_role | `20261130193221` | `features/team/actions.ts` |
| `public.admin_add_owner(p_restaurant uuid, p_user uuid)` | `uuid` | definer, `search_path=""`, volatile | authenticated, service_role | `20261130220917` | `features/super-admin/actions.ts` |
| `public.admin_create_restaurant(p_name text, p_slug text, p_category uuid, p_owner uuid, p_phone text, p_city text, p_address text, p_approve boolean)` | `uuid` | definer, `search_path=""`, volatile | authenticated, service_role | `20261130193221`, `20261203095618`, `20261203132124`, `20261207165428` | `features/super-admin/actions.ts` |
| `public.admin_delete_payment_method(p_id uuid)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261203095618` | `features/subscriptions/admin-actions.ts` |
| `public.admin_extend_trial(p_restaurant uuid, p_days integer, p_reason text)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261203095618` | `features/super-admin/actions.ts` |
| `public.admin_note_payment(p_id uuid, p_note text)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261203103502` | `features/subscriptions/admin-actions.ts` |
| `public.admin_replay_event_delivery(p_id uuid)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216120000` | `lib/engines/events/admin.ts` |
| `public.admin_review_payment(p_id uuid, p_approve boolean, p_reason text)` | `text` | definer, `search_path=""`, volatile | authenticated, service_role | `20261203095618`, `20261203132124`, `20261204090341` | `features/subscriptions/admin-actions.ts` |
| `public.admin_save_payment_method(p_name text, p_provider text, p_account_holder text, p_bank_name text, p_account_number text, p_iban text, p_wallet_number text, p_instructions text, p_currency …)` | `uuid` | definer, `search_path=""`, volatile | authenticated, service_role | `20261203095618`, `20261203104207` | `features/subscriptions/admin-actions.ts` |
| `public.admin_set_platform_admin(p_user uuid, p_grant boolean)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261130220917` | `features/super-admin/actions.ts` |
| `public.admin_set_restaurant_status(p_restaurant uuid, p_status restaurant_status, p_reason text)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261130193221` | `features/super-admin/actions.ts` |
| `public.admin_set_subscription(p_restaurant uuid, p_plan uuid, p_status text, p_renews_at timestamp with time zone, p_custom_limits jsonb, p_clear_custom_limits boolean, p_note text)` | `uuid` | definer, `search_path=""`, volatile | authenticated, service_role | `20261204090341` | `features/super-admin/actions.ts` |
| `public.admin_start_payment_review(p_id uuid)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261203103502` | `features/subscriptions/admin-actions.ts` |
| `public.analytics_apply_event(p_event uuid)` | `void` | definer, `search_path=""`, volatile | service_role | `20261216180000` | `lib/engines/analytics/index.ts` |
| `public.analytics_customer_recency(p_restaurant uuid, p_since timestamp with time zone)` | `TABLE(customer_id uuid, recent boolean)` | definer, `search_path=""`, stable | service_role | `20261218100000` | `lib/engines/analytics/index.ts` |
| `public.analytics_guest_summary(p_restaurant uuid, p_from date, p_to date, p_branch uuid)` | `jsonb` | definer, `search_path=""`, stable | authenticated, service_role | `20261216180000` | `lib/engines/analytics/index.ts` |
| `public.analytics_order_summary(p_restaurant uuid, p_from date, p_to date, p_branch uuid)` | `jsonb` | definer, `search_path=""`, stable | authenticated, service_role | `20261217100000` | `lib/engines/analytics/index.ts` |
| `public.analytics_recompute_day(p_restaurant uuid, p_day date)` | `void` | definer, `search_path=""`, volatile | service_role | `20261216180000`, `20261217100000` | `lib/engines/analytics/index.ts` |
| `public.analytics_weekly_digest(p_restaurant uuid, p_monday date)` | `uuid` | definer, `search_path=""`, volatile | service_role | `20261216180000` | `lib/engines/analytics/index.ts` |
| `public.broadcast_cancel(p_id uuid)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261218100000` | `lib/engines/notification/broadcasts.ts` |
| `public.broadcast_claim_due(p_limit integer)` | `jsonb` | definer, `search_path=""`, volatile | service_role | `20261218100000` | `lib/engines/notification/store.ts` |
| `public.broadcast_create(p_restaurant uuid, p_segment text, p_channels text[], p_title text, p_body text, p_scheduled_at timestamp with time zone)` | `jsonb` | definer, `search_path=""`, volatile | authenticated, service_role | `20261218100000` | `lib/engines/notification/broadcasts.ts` |
| `public.broadcast_enqueue(p_broadcast uuid, p_recipients jsonb, p_not_before timestamp with time zone)` | `jsonb` | definer, `search_path=""`, volatile | service_role | `20261218100000` | `lib/engines/notification/store.ts` |
| `public.broadcast_fail(p_broadcast uuid, p_reason text)` | `void` | definer, `search_path=""`, volatile | service_role | `20261218100000` | `lib/engines/notification/store.ts` |
| `public.broadcast_list(p_restaurant uuid)` | `jsonb` | definer, `search_path=""`, stable | authenticated, service_role | `20261218100000` | `lib/engines/notification/broadcasts.ts` |
| `public.broadcast_settle()` | `integer` | definer, `search_path=""`, volatile | service_role | `20261218100000` | `lib/engines/notification/store.ts` |
| `public.broadcast_unsubscribe_target(p_notification uuid)` | `jsonb` | definer, `search_path=""`, stable | service_role | `20261218100000` | `lib/engines/notification/store.ts` |
| `public.can_manage_team(p_restaurant uuid, p_role member_role)` | `boolean` | definer, `search_path=""`, stable | authenticated, service_role | `20261130193221` | `features/team/actions.ts` |
| `public.customer_complete_verification(p_code_hash text, p_whatsapp text, p_message_id text)` | `text` | definer, `search_path=""`, volatile | service_role | `20261216140000` | `lib/engines/identity/customers-server.ts` |
| `public.customer_create(p_secret_hash text)` | `jsonb` | definer, `search_path=""`, volatile | service_role | `20261216140000` | `lib/engines/identity/customers-server.ts` |
| `public.customer_delete(p_secret_hash text)` | `boolean` | definer, `search_path=""`, volatile | service_role | `20261216140000` | `lib/engines/identity/customers-server.ts` |
| `public.customer_get(p_secret_hash text)` | `jsonb` | definer, `search_path=""`, volatile | service_role | `20261216140000` | `lib/engines/identity/customers-server.ts` |
| `public.customer_has_consent(p_customer uuid, p_restaurant uuid, p_type text)` | `boolean` | definer, `search_path=""`, stable | service_role | `20261216140000` | – |
| `public.customer_publish_birthdays(p_date date)` | `integer` | definer, `search_path=""`, volatile | service_role | `20261216150000` | `lib/engines/identity/customers-server.ts` |
| `public.customer_set_consent(p_secret_hash text, p_restaurant uuid, p_type text, p_granted boolean, p_source text)` | `jsonb` | definer, `search_path=""`, volatile | service_role | `20261216140000`, `20261218100000` | `lib/engines/identity/customers-server.ts` |
| `public.customer_start_verification(p_secret_hash text, p_code_hash text)` | `jsonb` | definer, `search_path=""`, volatile | service_role | `20261216140000` | `lib/engines/identity/customers-server.ts` |
| `public.customer_update_profile(p_secret_hash text, p_name text, p_email text, p_birth_month integer, p_birth_day integer)` | `jsonb` | definer, `search_path=""`, volatile | service_role | `20261216140000` | `lib/engines/identity/customers-server.ts` |
| `public.customer_verification_status(p_secret_hash text, p_request uuid)` | `text` | definer, `search_path=""`, volatile | service_role | `20261216140000` | `lib/engines/identity/customers-server.ts` |
| `public.delete_access_point(p_restaurant uuid, p_id uuid)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261203192019` | `features/access-points/actions.ts` |
| `public.delete_branch(p_restaurant uuid, p_branch uuid)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261203163737` | `features/restaurants/actions.ts` |
| `public.enforce_featured_limit()` | `trigger` | definer, `search_path=""`, volatile | service_role | `20261209164409` | – |
| `public.events_claim(p_limit integer, p_lease_seconds integer)` | `TABLE(delivery_id uuid, claim_token uuid, handler text, attempt integer, event_i …` | definer, `search_path=""`, volatile | service_role | `20261216120000` | `lib/engines/events/store.ts` |
| `public.events_complete(p_delivery uuid, p_claim_token uuid, p_error text)` | `text` | definer, `search_path=""`, volatile | service_role | `20261216120000` | `lib/engines/events/store.ts` |
| `public.events_publish(p_type text, p_idempotency_key text, p_payload jsonb, p_restaurant uuid, p_branch uuid, p_actor_type text, p_actor_id uuid, p_subject_id uuid, p_occurred_at tim …)` | `uuid` | definer, `search_path=""`, volatile | service_role | `20261216120000` | `lib/engines/events/store.ts` |
| `public.events_run_scheduler(p_now timestamp with time zone)` | `integer` | definer, `search_path=""`, volatile | service_role | `20261216120000` | `lib/engines/events/store.ts` |
| `public.has_active_subscription(p_restaurant uuid)` | `boolean` | definer, `search_path=""`, stable | service_role | `20261203095618`, `20261204090341` | `lib/subscriptions/entitlement.ts` |
| `public.identity_add_pin_staff(p_restaurant uuid, p_user uuid, p_name text, p_branches uuid[], p_pin_hmac text)` | `uuid` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216130100` | `lib/engines/identity/index.ts` |
| `public.identity_bind_staff_session(p_staff_session uuid)` | `boolean` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216130100` | `lib/engines/identity/index.ts` |
| `public.identity_branch_devices(p_branch uuid)` | `uuid[]` | definer, `search_path=""`, stable | service_role | `20261217100000` | `lib/engines/identity/index.ts` |
| `public.identity_broadcast_contact(p_customer uuid, p_restaurant uuid, p_channel text)` | `jsonb` | definer, `search_path=""`, stable | service_role | `20261218100000` | `lib/engines/identity/contacts.ts` |
| `public.identity_counter_staff(p_restaurant uuid)` | `jsonb` | definer, `search_path=""`, stable | authenticated, service_role | `20261216130100` | `lib/engines/identity/index.ts` |
| `public.identity_customer_has_consent(p_customer uuid, p_type text, p_restaurant uuid)` | `boolean` | definer, `search_path=""`, stable | service_role | `20261216170000` | `lib/engines/identity/contacts.ts` |
| `public.identity_device_check(p_device uuid, p_secret_hash text)` | `uuid` | definer, `search_path=""`, stable | service_role | `20261217100000` | `lib/engines/identity/index.ts` |
| `public.identity_device_tiles(p_device uuid, p_secret_hash text)` | `jsonb` | definer, `search_path=""`, volatile | service_role | `20261216130100` | `lib/engines/identity/index.ts` |
| `public.identity_end_staff_session()` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216130100` | `lib/engines/identity/index.ts` |
| `public.identity_marketing_audience(p_restaurant uuid)` | `TABLE(customer_id uuid, push boolean, email boolean, birth_month smallint)` | definer, `search_path=""`, stable | service_role | `20261218100000` | `lib/engines/identity/contacts.ts` |
| `public.identity_owner_contacts(p_restaurant uuid)` | `jsonb` | definer, `search_path=""`, stable | service_role | `20261216170000` | `lib/engines/identity/contacts.ts` |
| `public.identity_pin_lock_details(p_member uuid, p_device uuid)` | `jsonb` | definer, `search_path=""`, stable | service_role | `20261216170000` | `lib/engines/identity/contacts.ts` |
| `public.identity_pin_login(p_device uuid, p_secret_hash text, p_member uuid, p_pin_hmac text)` | `jsonb` | definer, `search_path=""`, volatile | service_role | `20261216130100` | `lib/engines/identity/index.ts` |
| `public.identity_record_visit(p_secret_hash text, p_restaurant uuid, p_source text)` | `boolean` | definer, `search_path=""`, volatile | service_role | `20261216180000` | `lib/engines/identity/customers-server.ts` |
| `public.identity_register_device(p_restaurant uuid, p_branch uuid, p_label text, p_secret_hash text)` | `uuid` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216130100` | `lib/engines/identity/index.ts` |
| `public.identity_remove_pin_staff(p_member uuid)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216130100` | `lib/engines/identity/index.ts` |
| `public.identity_revoke_device(p_device uuid)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216130100` | `lib/engines/identity/index.ts` |
| `public.identity_revoke_marketing_consent(p_customer uuid, p_restaurant uuid, p_type text)` | `boolean` | definer, `search_path=""`, volatile | service_role | `20261218100000` | `lib/engines/identity/contacts.ts` |
| `public.identity_set_pin(p_member uuid, p_pin_hmac text)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216130100` | `lib/engines/identity/index.ts` |
| `public.identity_staff_menu()` | `jsonb` | definer, `search_path=""`, stable | authenticated, service_role | `20261216130100` | `lib/engines/identity/index.ts` |
| `public.identity_staff_session()` | `jsonb` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216130100` | `lib/engines/identity/index.ts` |
| `public.identity_staff_set_availability(p_item uuid, p_available boolean)` | `text` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216130100` | `lib/engines/identity/index.ts` |
| `public.identity_unlock_staff(p_member uuid)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216130100` | `lib/engines/identity/index.ts` |
| `public.loyalty_card_ledger_stamps(p_card uuid)` | `integer` | definer, `search_path=""`, stable | service_role | `20261216150100`, `20261217100000` | – |
| `public.loyalty_card_progress(p_card uuid)` | `jsonb` | definer, `search_path=""`, stable | service_role | `20261216170000` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_card_view(p_customer uuid, p_restaurant uuid)` | `jsonb` | definer, `search_path=""`, stable | service_role | `20261216150100` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_counter_open(p_code_hash text, p_branch uuid)` | `jsonb` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216150100` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_counter_redeem(p_code_hash text, p_reward uuid, p_branch uuid)` | `text` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216150100` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_counter_stamp(p_code_hash text, p_branch uuid, p_key uuid)` | `jsonb` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216150100` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_issue_counter_code(p_customer uuid, p_restaurant uuid, p_code_hash text)` | `timestamp with time zone` | definer, `search_path=""`, volatile | service_role | `20261216150100` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_join(p_customer uuid, p_restaurant uuid)` | `uuid` | definer, `search_path=""`, volatile | service_role | `20261216150100` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_on_customer_birthday(p_customer uuid, p_month text, p_event uuid)` | `integer` | definer, `search_path=""`, volatile | service_role | `20261216150100` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_on_customer_merged(p_from uuid, p_into uuid, p_event uuid)` | `integer` | definer, `search_path=""`, volatile | service_role | `20261216150100` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_on_customer_verified(p_customer uuid, p_event uuid)` | `integer` | definer, `search_path=""`, volatile | service_role | `20261216150100` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_on_daily(p_restaurant uuid, p_date date, p_event uuid)` | `integer` | definer, `search_path=""`, volatile | service_role | `20261216150100` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_on_order_paid(p_customer uuid, p_restaurant uuid, p_branch uuid, p_order uuid, p_actor uuid, p_event uuid)` | `text` | definer, `search_path=""`, volatile | service_role | `20261217100000` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_on_order_voided(p_order uuid, p_event uuid)` | `text` | definer, `search_path=""`, volatile | service_role | `20261217100000` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_public_offer(p_restaurant uuid)` | `jsonb` | definer, `search_path=""`, stable | service_role | `20261216150100` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_reward_summary(p_reward uuid)` | `jsonb` | definer, `search_path=""`, stable | service_role | `20261216170000` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_reward_waiting_customers(p_restaurant uuid)` | `SETOF uuid` | definer, `search_path=""`, stable | service_role | `20261218100000` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_save_program(p_restaurant uuid, p_kind text, p_template text, p_stamps_required integer, p_reward_label text, p_item_label text, p_cooldown_hours integer, p_daily_cap intege …)` | `uuid` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216150100` | `lib/engines/loyalty/index.ts` |
| `public.loyalty_wallet(p_customer uuid)` | `jsonb` | definer, `search_path=""`, stable | service_role | `20261216150100` | `lib/engines/loyalty/index.ts` |
| `public.menu_import_apply(p_restaurant uuid, p_menu jsonb)` | `jsonb` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216160000` | `features/menu-import/actions.ts` |
| `public.menu_import_finish(p_run uuid, p_status text, p_pages integer, p_items integer, p_error text)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216160000` | `app/api/menu-import/route.ts` |
| `public.menu_import_start(p_restaurant uuid, p_daily_limit integer)` | `uuid` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216160000` | `app/api/menu-import/route.ts` |
| `public.my_permissions(p_restaurant uuid)` | `text[]` | definer, `search_path=""`, stable | authenticated, service_role | `20261216130100` | `lib/engines/identity/index.ts` |
| `public.notification_claim_due(p_limit integer)` | `SETOF notifications` | definer, `search_path=""`, volatile | service_role | `20261216170000` | `lib/engines/notification/store.ts` |
| `public.notification_finish(p_id uuid, p_status text, p_reason text, p_provider_id text)` | `void` | definer, `search_path=""`, volatile | service_role | `20261216170000` | `lib/engines/notification/store.ts` |
| `public.notification_forget_customer(p_customer uuid)` | `void` | definer, `search_path=""`, volatile | service_role | `20261216170000` | `lib/engines/notification/store.ts` |
| `public.notification_guest_rules(p_restaurant uuid)` | `jsonb` | definer, `search_path=""`, stable | authenticated, service_role | `20261216170000` | `lib/engines/notification/index.ts` |
| `public.notification_my_prefs(p_restaurant uuid)` | `jsonb` | definer, `search_path=""`, stable | authenticated, service_role | `20261216180000` | `lib/engines/notification/index.ts` |
| `public.notification_on_customer_merged(p_from uuid, p_into uuid)` | `void` | definer, `search_path=""`, volatile | service_role | `20261216170000` | `lib/engines/notification/store.ts` |
| `public.notification_opted_out(p_restaurant uuid, p_rule_key text)` | `SETOF uuid` | definer, `search_path=""`, stable | service_role | `20261216180000` | `lib/engines/notification/store.ts` |
| `public.notification_record(p_event uuid, p_rule text, p_template text, p_restaurant uuid, p_recipient_kind text, p_recipient uuid, p_channel text, p_class text, p_week_cap integer, p_payl …)` | `jsonb` | definer, `search_path=""`, volatile | service_role | `20261216170000`, `20261218100000` | `lib/engines/notification/store.ts` |
| `public.notification_rules_for(p_restaurant uuid, p_event_type text)` | `TABLE(rule_key text, template_key text, channel text, recipient text, class text …` | definer, `search_path=""`, stable | service_role | `20261216170000` | `lib/engines/notification/store.ts` |
| `public.notification_set_my_pref(p_restaurant uuid, p_rule_key text, p_enabled boolean)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216180000` | `lib/engines/notification/index.ts` |
| `public.notification_set_rule(p_restaurant uuid, p_rule_key text, p_enabled boolean)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261216170000` | `lib/engines/notification/index.ts` |
| `public.notification_templates_for(p_keys text[])` | `TABLE(key text, title text, body text)` | definer, `search_path=""`, stable | service_role | `20261216170000` | `lib/engines/notification/store.ts` |
| `public.order_advance(p_order uuid, p_to text, p_reason text)` | `text` | definer, `search_path=""`, volatile | authenticated, service_role | `20261217100000` | `lib/engines/order/index.ts` |
| `public.order_cancel_by_customer(p_order uuid, p_customer uuid)` | `text` | definer, `search_path=""`, volatile | service_role | `20261217100000` | `lib/engines/order/index.ts` |
| `public.order_for_customer(p_order uuid, p_customer uuid)` | `jsonb` | definer, `search_path=""`, stable | service_role | `20261217100000` | `lib/engines/order/index.ts` |
| `public.order_live(p_restaurant uuid, p_branch uuid)` | `jsonb` | definer, `search_path=""`, volatile | authenticated, service_role | `20261217100000` | `lib/engines/order/index.ts` |
| `public.order_on_customer_merged(p_from uuid, p_into uuid)` | `integer` | definer, `search_path=""`, volatile | service_role | `20261217100000` | `lib/engines/order/index.ts` |
| `public.order_place(p_tag text, p_customer uuid, p_client_key uuid, p_items jsonb, p_note text)` | `jsonb` | definer, `search_path=""`, volatile | service_role | `20261217100000` | `lib/engines/order/index.ts` |
| `public.order_summary(p_order uuid)` | `jsonb` | definer, `search_path=""`, stable | service_role | `20261217100000` | `lib/engines/order/index.ts` |
| `public.order_table_create(p_restaurant uuid, p_branch uuid, p_label text, p_tag text)` | `uuid` | definer, `search_path=""`, volatile | authenticated, service_role | `20261217100000` | `lib/engines/order/index.ts` |
| `public.order_table_delete(p_table uuid)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261217100000` | `lib/engines/order/index.ts` |
| `public.order_table_lookup(p_tag text)` | `jsonb` | definer, `search_path=""`, stable | service_role | `20261217100000` | `lib/engines/order/index.ts` |
| `public.order_table_update(p_table uuid, p_label text, p_active boolean, p_new_tag text)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261217100000` | `lib/engines/order/index.ts` |
| `public.order_tables_list(p_restaurant uuid)` | `jsonb` | definer, `search_path=""`, stable | authenticated, service_role | `20261217100000` | `lib/engines/order/index.ts` |
| `public.order_void(p_order uuid, p_reason text)` | `text` | definer, `search_path=""`, volatile | authenticated, service_role | `20261217100000` | `lib/engines/order/index.ts` |
| `public.plan_usage(p_restaurant uuid)` | `jsonb` | definer, `search_path=""`, stable | authenticated, service_role | `20261204081145` | `features/subscriptions/queries.ts`, `features/super-admin/queries.ts` |
| `public.push_customers_with_device(p_customers uuid[])` | `SETOF uuid` | definer, `search_path=""`, stable | service_role | `20261218100000` | `lib/engines/notification/store.ts` |
| `public.push_device_targets(p_devices uuid[])` | `TABLE(id uuid, endpoint text, p256dh text, auth text)` | definer, `search_path=""`, stable | service_role | `20261217100000` | `lib/engines/notification/store.ts` |
| `public.push_mark(p_id uuid, p_ok boolean)` | `void` | definer, `search_path=""`, volatile | service_role | `20261216170000` | `lib/engines/notification/store.ts` |
| `public.push_subscribe(p_customer uuid, p_endpoint text, p_p256dh text, p_auth text, p_platform text)` | `uuid` | definer, `search_path=""`, volatile | service_role | `20261216170000`, `20261217100000` | `lib/engines/notification/store.ts` |
| `public.push_subscribe_device(p_device uuid, p_endpoint text, p_p256dh text, p_auth text, p_platform text)` | `uuid` | definer, `search_path=""`, volatile | service_role | `20261217100000` | `lib/engines/notification/store.ts` |
| `public.push_subscriptions_for(p_customer uuid)` | `TABLE(id uuid, endpoint text, p256dh text, auth text)` | definer, `search_path=""`, stable | service_role | `20261216170000` | `lib/engines/notification/store.ts` |
| `public.push_unsubscribe(p_customer uuid, p_endpoint text)` | `void` | definer, `search_path=""`, volatile | service_role | `20261216170000` | `lib/engines/notification/store.ts` |
| `public.push_unsubscribe_device(p_device uuid)` | `void` | definer, `search_path=""`, volatile | service_role | `20261217100000` | `lib/engines/notification/store.ts` |
| `public.rate_limit_hit(p_bucket text, p_limit integer, p_window_seconds integer)` | `boolean` | definer, `search_path=""`, volatile | service_role | `20261130185310` | `lib/security/rate-limit.ts` |
| `public.record_scan(p_access_point uuid, p_session_hash text)` | `void` | invoker, `search_path=""`, volatile | service_role | `20261130205817` | `features/access-points/scan.ts` |
| `public.register_restaurant(p_name text, p_slug text, p_city text, p_phone text, p_address text, p_category uuid)` | `uuid` | definer, `search_path=""`, volatile | authenticated, service_role | `20261201071840`, `20261203095618`, `20261203101105`, `20261216170000` | `features/onboarding/actions.ts` |
| `public.reorder_menu_categories(p_menu uuid, p_ids uuid[])` | `integer` | invoker, `search_path=""`, volatile | authenticated, service_role | `20261130203257` | `features/menu/actions.ts` |
| `public.reorder_menu_items(p_category uuid, p_ids uuid[])` | `integer` | invoker, `search_path=""`, volatile | authenticated, service_role | `20261130203257` | `features/menu/actions.ts` |
| `public.restaurant_engagement_daily(p_restaurant uuid, p_from date, p_to date)` | `TABLE(day date, type text, events bigint, visitors bigint)` | invoker, `search_path=""`, stable | authenticated, service_role | `20261130213333` | `features/analytics/queries.ts`, `features/super-admin/platform-analytics.ts` |
| `public.restaurant_feedback_daily(p_restaurant uuid, p_from date, p_to date)` | `TABLE(day date, rating smallint, responses bigint)` | invoker, `search_path=""`, stable | authenticated, service_role | `20261130213333` | `features/analytics/queries.ts`, `features/super-admin/platform-analytics.ts` |
| `public.restaurant_has_wifi(p_restaurant uuid)` | `boolean` | definer, `search_path=""`, stable | anon, authenticated, service_role | `20261130201207` | – |
| `public.restaurant_public_rating(p_restaurant uuid)` | `TABLE(average numeric, total integer)` | definer, `search_path=""`, stable | anon, authenticated, service_role | `20261130234959` | `features/public-page/queries.ts` |
| `public.restaurant_scans_by_access_point(p_restaurant uuid, p_from date, p_to date)` | `TABLE(access_point_id uuid, scans bigint)` | invoker, `search_path=""`, stable | authenticated, service_role | `20261130213333` | `features/access-points/queries.ts`, `features/analytics/queries.ts` |
| `public.restaurant_wifi_ssid(p_restaurant uuid)` | `text` | definer, `search_path=""`, stable | anon, authenticated, service_role | `20261206095232` | `features/public-page/queries.ts` |
| `public.save_social_links(p_restaurant uuid, p_links jsonb, p_remove text[])` | `integer` | invoker, `search_path=""`, volatile | authenticated, service_role | `20261204120054` | `features/public-page/actions.ts` |
| `public.set_member_active(p_member uuid, p_active boolean)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261130193221` | `features/team/actions.ts` |
| `public.set_member_branches(p_member uuid, p_branches uuid[])` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261201004717`, `20261216180000` | `features/team/actions.ts` |
| `public.set_menu_category_availability(p_restaurant uuid, p_category uuid, p_available boolean, p_items uuid[])` | `uuid[]` | definer, `search_path=""`, volatile | authenticated, service_role | `20261219100000` | `features/menu/actions.ts` |
| `public.set_menu_item_availability(p_item uuid, p_available boolean)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261201004717` | `features/menu/actions.ts` |
| `public.submit_payment(p_restaurant uuid, p_plan uuid, p_method uuid, p_amount bigint, p_currency character, p_reference text, p_payment_date date, p_proof_path text, p_note text, p_i …)` | `uuid` | definer, `search_path=""`, volatile | authenticated, service_role | `20261203095618`, `20261203102308`, `20261203102709`, `20261203132124` | `features/subscriptions/actions.ts` |
| `public.subscriptions_maintenance()` | `void` | definer, `search_path=""`, volatile | service_role | `20261203095627`, `20261204090341` | `app/api/cron/subscriptions/route.ts` |
| `public.update_member_role(p_member uuid, p_role member_role)` | `void` | definer, `search_path=""`, volatile | authenticated, service_role | `20261130193221` | `features/team/actions.ts` |
| `app.audit(p_action text, p_target_type text, p_target_id uuid, p_restaurant uuid, p_metadata jsonb)` | `void` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261130185310`, `20261207165428` | – |
| `app.audit_row_change()` | `trigger` | definer, `search_path=""`, volatile | anon, authenticated, service_role | `20261130220917`, `20261204095216`, `20261207165428` | – |
| `app.broadcasts_in_month(p_restaurant uuid, p_at timestamp with time zone)` | `integer` | definer, `search_path=""`, stable | none of the API roles (internal) | `20261218100000` | – |
| `app.can(p_restaurant uuid, p_permission text)` | `boolean` | definer, `search_path=""`, stable | none of the API roles (internal) | `20261216130100` | – |
| `app.can_access_branch(p_restaurant uuid, p_branch uuid)` | `boolean` | definer, `search_path=""`, stable | authenticated | `20261130185310` | – |
| `app.can_manage_role(p_restaurant uuid, p_role member_role)` | `boolean` | definer, `search_path=""`, stable | authenticated | `20261130193221` | – |
| `app.can_view_member_profile(p_profile uuid)` | `boolean` | definer, `search_path=""`, stable | authenticated | `20261130185310` | – |
| `app.check_rate_limit(p_bucket text, p_limit integer, p_window_seconds integer)` | `boolean` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261130185310` | – |
| `app.counter_context()` | `jsonb` | definer, `search_path=""`, stable | none of the API roles (internal) | `20261216150000` | – |
| `app.current_limits(p_restaurant uuid)` | `jsonb` | definer, `search_path=""`, stable | none of the API roles (internal) | `20261204081145` | – |
| `app.customer_for_device(p_secret_hash text)` | `customers` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261216140000` | – |
| `app.customer_is_live(p_customer uuid)` | `boolean` | definer, `search_path=""`, stable | none of the API roles (internal) | `20261216150000` | – |
| `app.customer_is_verified(p_customer uuid)` | `boolean` | definer, `search_path=""`, stable | none of the API roles (internal) | `20261216150000` | – |
| `app.customer_json(c customers)` | `jsonb` | definer, `search_path=""`, stable | none of the API roles (internal) | `20261216140000` | – |
| `app.customer_stage(c customers)` | `text` | invoker, `search_path=""`, immutable | none of the API roles (internal) | `20261216140000` | – |
| `app.end_staff_sessions(p_member uuid, p_device uuid, p_reason text)` | `integer` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261216130100` | – |
| `app.enforce_plan_limit()` | `trigger` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261204081145` | – |
| `app.ensure_active_owner()` | `trigger` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261130185310` | – |
| `app.event_retry_delay(p_attempt integer)` | `interval` | invoker, `search_path=""`, immutable | none of the API roles (internal) | `20261216120000` | – |
| `app.events_immutable()` | `trigger` | invoker, `search_path=""`, volatile | anon, authenticated, service_role | `20261216120000` | – |
| `app.forbid_mutation()` | `trigger` | invoker, `search_path=""`, volatile | none of the API roles (internal) | `20261130185310` | – |
| `app.handle_auth_user()` | `trigger` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261130185310` | – |
| `app.has_role(p_restaurant uuid, p_roles member_role[])` | `boolean` | definer, `search_path=""`, stable | authenticated | `20261130185310` | – |
| `app.is_public_restaurant(p_restaurant uuid)` | `boolean` | definer, `search_path=""`, stable | anon, authenticated | `20261130201207` | – |
| `app.is_super_admin()` | `boolean` | definer, `search_path=""`, stable | authenticated | `20261130185310` | – |
| `app.jwt_session_id()` | `uuid` | invoker, `search_path=""`, stable | none of the API roles (internal) | `20261216130100` | – |
| `app.loyalty_code_card(p_code_hash text)` | `loyalty_counter_codes` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261216150100` | – |
| `app.loyalty_counter_actor(p_restaurant uuid, p_branch uuid)` | `jsonb` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261216150100` | – |
| `app.loyalty_grant_profile_perk(p_customer uuid, p_restaurant uuid, p_event uuid)` | `uuid` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261216150100` | – |
| `app.loyalty_issue_reward(p_program loyalty_programs, p_customer uuid, p_card uuid, p_amount integer, p_stamps_after integer, p_redeem_by timestamp with time zone, p_perk_key text, p_key …)` | `uuid` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261216150100` | – |
| `app.loyalty_ledger_guard()` | `trigger` | invoker, `search_path=""`, volatile | anon, authenticated, service_role | `20261216150100` | – |
| `app.loyalty_local_day_start(p_restaurant uuid)` | `timestamp with time zone` | definer, `search_path=""`, stable | none of the API roles (internal) | `20261216150100` | – |
| `app.loyalty_settle_card(p_card uuid, p_key text, p_actor_type text, p_actor_user uuid, p_device uuid, p_branch uuid, p_event uuid)` | `integer` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261216150100` | – |
| `app.loyalty_stamp_block(p_card loyalty_cards, p_program loyalty_programs, p_branch uuid)` | `text` | definer, `search_path=""`, stable | none of the API roles (internal) | `20261216150100` | – |
| `app.managed_pin_staff(p_member uuid)` | `restaurant_members` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261216130100` | – |
| `app.menu_variants_ok(variants jsonb, price_minor bigint)` | `boolean` | invoker, `search_path=""`, immutable | authenticated, service_role | `20261205095524` | – |
| `app.my_member_id(p_restaurant uuid)` | `uuid` | definer, `search_path=""`, stable | none of the API roles (internal) | `20261216150000` | – |
| `app.my_restaurant_ids(p_roles member_role[])` | `SETOF uuid` | definer, `search_path=""`, stable | authenticated | `20261130185310` | – |
| `app.order_actor(p_restaurant uuid, p_branch uuid, p_permission text)` | `jsonb` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261217100000` | – |
| `app.order_item_counts(p_order uuid)` | `jsonb` | definer, `search_path=""`, stable | none of the API roles (internal) | `20261217100000` | – |
| `app.order_json(p_order orders)` | `jsonb` | definer, `search_path=""`, stable | none of the API roles (internal) | `20261217100000` | – |
| `app.order_table_for_manager(p_table uuid)` | `order_tables` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261217100000` | – |
| `app.order_tables_limit()` | `trigger` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261217100000` | – |
| `app.order_transition(p_order orders, p_to text, p_actor jsonb, p_reason text)` | `orders` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261217100000` | – |
| `app.pin_session_id()` | `uuid` | definer, `search_path=""`, stable | none of the API roles (internal) | `20261216130100` | – |
| `app.publish_event(p_type text, p_idempotency_key text, p_payload jsonb, p_restaurant uuid, p_branch uuid, p_actor_type text, p_actor_id uuid, p_subject_id uuid, p_occurred_at tim …)` | `uuid` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261216120000` | – |
| `app.purge_events(p_keep interval)` | `integer` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261216120000` | – |
| `app.purge_rate_limits()` | `integer` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261206210043` | – |
| `app.recent_auth(p_seconds integer)` | `boolean` | invoker, `search_path=""`, stable | none of the API roles (internal) | `20261216130100` | – |
| `app.request_id()` | `uuid` | invoker, `search_path=""`, stable | none of the API roles (internal) | `20261207165428` | – |
| `app.set_event_tick(p_enabled boolean, p_base_url text)` | `text` | definer, `search_path=""`, volatile | none of the API roles (internal) | `20261216120000` | – |
| `app.set_updated_at()` | `trigger` | invoker, `search_path=""`, volatile | none of the API roles (internal) | `20261130185310` | – |
| `app.stamp_contact_handled()` | `trigger` | definer, `search_path=""`, volatile | anon, authenticated, service_role | `20261201074318` | – |
| `app.stamp_feedback_review()` | `trigger` | invoker, `search_path=""`, volatile | anon, authenticated, service_role | `20261130211907` | – |
| `app.usage_count(p_restaurant uuid, p_kind text)` | `integer` | definer, `search_path=""`, stable | none of the API roles (internal) | `20261204081145`, `20261217100000`, `20261218100000` | – |
| `app.uuid_v7()` | `uuid` | invoker, `search_path=""`, volatile | none of the API roles (internal) | `20261216120000` | – |
| `app.valid_device(p_device uuid, p_secret_hash text)` | `devices` | definer, `search_path=""`, stable | none of the API roles (internal) | `20261216130100` | – |
| `app.validate_timezone()` | `trigger` | invoker, `search_path=""`, volatile | anon, authenticated, service_role | `20261130213333` | – |

## Storage

| Bucket | Access | Size limit | Allowed types |
|---|---|---|---|
| `feedback-photos` | private | 2 MiB (2097152 bytes) | `image/jpeg`, `image/png`, `image/webp` |
| `payment-proofs` | private | 5 MiB (5242880 bytes) | `image/jpeg`, `image/png`, `image/webp`, `application/pdf` |

Policies on `storage.objects`:

| Policy | Command | Roles | Using | With check |
|---|---|---|---|---|
| `feedback_photos_select` | SELECT | authenticated | `((bucket_id = 'feedback-photos'::text) AND (((storage.foldername(name))[1] IN ( SELECT (r.r)::text AS r FROM app.my_restaurant_ids('{owner,manager}'::member_role[]) r(r))) OR ( SELECT app.is_super_admin() AS is_super_admin)))` | – |
| `payment_proofs_insert` | INSERT | authenticated | – | `((bucket_id = 'payment-proofs'::text) AND (((storage.foldername(name))[1])::uuid IN ( SELECT restaurant_members.restaurant_id FROM restaurant_members WHERE ((restaurant_members.user_id = ( SELECT auth.uid() AS uid)) AND (restaurant_members.role = 'owner': …` |
| `payment_proofs_select` | SELECT | authenticated | `((bucket_id = 'payment-proofs'::text) AND ((((storage.foldername(name))[1])::uuid IN ( SELECT restaurant_members.restaurant_id FROM restaurant_members WHERE ((restaurant_members.user_id = ( SELECT auth.uid() AS uid)) AND (restaurant_members.role = 'owner' …` | – |

Images (logos, covers, menu photos, brand page) are not in Supabase Storage: they upload to Cloudinary
through `/api/uploads/sign` and `/api/admin/uploads/sign` (see `06-api-and-jobs.md`).

## Scheduled jobs (pg_cron)

| Job | Schedule (UTC) | State | Runs | Scheduled in |
|---|---|---|---|---|
| `rate-limits-purge` | `17 * * * *` | active | SQL: `?` | `20261206210043_rate_limits_purge.sql:27` |
| `subscriptions-emails` | `0 * * * *` | active | HTTP POST to `https://www.mooko.app/api/cron/subscriptions` | `20261203104906_subscription_emails.sql:24` |
| `subscriptions-maintenance` | `0 * * * *` | active | SQL: `public.subscriptions_maintenance` | `20261203095627_subscriptions_cron.sql:34` |
| `events-tick` | see migration | not scheduled locally | scheduled only when `app.set_event_tick` is called | `20261216120000_v2_event_engine.sql:478` |
| `events-purge` | see migration | not scheduled locally | scheduled only when `app.set_event_tick` is called | `20261216120000_v2_event_engine.sql:492` |

## Known issues

- **Local job calls production.** `subscriptions-emails` posts every hour to the production URL
  written into the migration, from the local database too (recorded in Step 1: 16 runs, the 6 recorded
  responses were 403). The URL is not taken from configuration.
- **Tables with RLS but no policy** (28) rely entirely on definer functions and the service role. This is
  the design for the V2 engine tables, but it means a direct `select` from the client returns no rows
  rather than an error.
