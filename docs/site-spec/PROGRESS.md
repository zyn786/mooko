# Site spec: progress

Resume file for the site-spec job. A new session reads this file and carries on from the first
unticked item, without redoing finished pages. No secrets, keys, PINs or cookies are kept here.

## Steps

- [x] Step 0: set up and safety check (2026-12-18)
- [x] Step 1: route inventory and coverage check (2026-12-18)
- [x] Step 2: design system and components (2026-12-18): `01-design-system.md`, `02-components.md`
- [x] Step 3: cross-cutting systems (2026-12-18): `03-auth-and-roles.md`, `04-navigation.md`, `05-data-model.md`,
  `06-api-and-jobs.md` (index; the per-handler `api/*.md` files are Step 10), `07-emails-and-notifications.md`
  (16 email screenshots under `screenshots/emails/`), `08-feature-flags.md`, `09-pwa-and-caching.md`
- [x] Step 4: public site and sign-in pages (2026-12-18): 12 pages complete, `auth-callback.md` partial (code only), plus `public/not-found.md` for the root 404
- [x] Step 5: customer pages (2026-12-18): 7 pages complete (flags on and off, sample, small, new, suspended and lapsed cafés), 2 scan handlers partial
- [x] Step 6: member pages (2026-12-19): both pages complete; no profile, no cards, one card, several cards, reward ready (unverified and verified), redeemed, paused, no offer, deleted
- [x] Step 7: counter staff console (2026-12-19): unregistered device, tiles, PIN pad, wrong PIN, lock, end shift; Orders (empty, 20 open, long name, slow connection), Loyalty and Menu tabs at 390, 768 and 1440; outbox handlers not delivered locally
- [x] Step 8: owner dashboard (2026-12-19 / 2026-12-29): 17 pages complete. 8a Home, Menu, QR, QR print, Orders, two tables redirects; 8b Feedback, Analytics, Loyalty, Loyalty scan, Broadcasts; 8c Restaurant profile, Settings, Account, Plan & billing, Team & devices (trial, paid up, overdue, expired, suspended, payment under review and rejected; recent sign-in for counter PINs). From 8c, full-page screenshots grow the window to the page height and wait 1.6 s before the shot: Playwright's own full-page resize restarted the `rise` entry animation, so lower cards looked faded in some earlier owner screenshots
- [x] Step 9: admin portal (2026-12-29): 15 pages complete, rendered with local two-factor switched on for this step only (see "Not available"). States use invented local rows (ids `5bec0000-…`) or recorded values, restored after each capture; error states send input the server refuses before any write. Found: soft 404s (HTTP 200) across the admin area, horizontal overflow on the Mooko page editor (320/390) and two restaurant tabs (390), a 16px-wide status button in the restaurant header, Zod's built-in English messages on Categories and Plans, the Plans page claiming limits are not enforced, and several `window.confirm` dialogs
- [x] Step 10: handlers and background jobs (2026-12-29): 15 `api/*.md` files (5 complete, 10 partial). Code read in full, plus 51 harmless HTTP probes against both local builds (no valid cron secret, webhook signature or upload; only rate-limit counters written). Partial where the success branch needs something not set up locally (Cloudinary, AI key, WhatsApp, `CRON_SECRET`, a broadcast message, an admin AAL2 session) or would write data (proof upload, Wi-Fi reveal). Found: the subscriptions cron compares its secret with `!==` (the tick uses constant time) and reports `ok` after a failed sweep; signed-out CSV exports and menu scans redirect to sign-in instead of 401; `/api/payments/proof` drops `no-store` after the rate-limit check; `/api/events` has no rate limit; `/api/wifi` serves main-location Wi-Fi only; the two upload signers share one rate-limit key
- [x] Step 11: journeys (2026-12-29): `10-journeys.md`, 18 end-to-end journeys (11 V1, 7 V2) built from the verified page, handler and email specs, every step linked to its spec (all links checked). Not re-run as one continuous session; steps that cross the event outbox are from code (no local tick job). Ends with the gaps that break a path rather than one page
- [x] Step 12: coverage and accuracy checks (2026-12-29). Coverage: `spec-coverage.mjs` 72/72 (56 complete, 16 partial, 0 not rendered); every one of the 114 inventory entries is named in a spec (added a Metadata routes table to `09-pwa-and-caching.md` and the `src/proxy.ts` entry to `03-auth-and-roles.md`). Links: 84 Markdown files, 0 broken links; 955 screenshots, every one referenced and none missing. Citations: every cited source file exists; one line range past the end of its file fixed (`07`, `team/emails.ts`). Code drift: none (`git diff cf0297f HEAD -- src supabase next.config.ts` is empty). Leaks: no keys, tokens, cookies or production refs; the local café's contact email and website were left unredacted in `admin/super-admin-restaurants-id.md` and are now `<email>` / `https://<website>/` (other hits are local test addresses and UI placeholders). Status sweep: all 54 pages fetched signed out on both builds; every answer matches its spec (V2 guest pages 404 with flags off; dashboard and admin 307 to sign-in), except that signed-out `/onboarding` answers 200 with a streamed redirect, not a 307: recorded in `public/onboarding.md`

## Setup facts (Step 0)

### Source and builds

| Item | Value |
|---|---|
| Code documented | branch `v2-milestones` at `cf0297f` (local build; newer than production) |
| Flags-on build | production build (`next build` + `next start`) of the working tree, port 3100, every V2 flag `on` |
| Flags-off build | separate production build with every V2 flag `off`, port 3101. A separate build because prerendered pages can carry the flag state from build time |
| Database | local Supabase (Docker, API on port 54321, Postgres container `supabase_db_Zuoyi`). Production (PAYKARO, mooko.app) is never queried |
| Email | local Mailpit (port 54324) catches every auth email; sign-in codes are read from it. No real email is sent |
| Browser tool | Playwright Chromium (bundled with the repo's `@playwright/test`): viewport width, computed styles, screenshots |
| Screenshot format | PNG from Playwright, converted to WebP with `sharp` 0.35.6 (already in `node_modules` through Next) |

### How flags are read

`src/config/flags.ts:31` `isV2Enabled(flag)`: on only when `V2_<FLAG>` is exactly `on` (after
trim), and only when every flag it depends on is also on (`REQUIRES` in the same file; for example
`ORDERS` needs `EVENTS`, `IDENTITY` and `CUSTOMERS`). Read from `process.env` on the server.

Checked 2026-12-18 with no session: `/staff`, `/me` and `/o/<table code>` return 200 with flags on
and 404 with flags off; `/dashboard/orders` and `/dashboard/loyalty` return 307 (to sign-in) in
both.

### Environment variable names the app reads

From `.env.example` and `process.env` reads in `src` (names only, never values):

`NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CLOUDINARY_CLOUD_NAME`,
`CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`,
`TURNSTILE_SECRET_KEY`, `CRON_SECRET`, `STAFF_PIN_PEPPER`, `APP_ENCRYPTION_KEY`,
`WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`,
`WHATSAPP_BUSINESS_NUMBER`, `DEEPSEEK_API_KEY`, `V2_AI_PICKS`, `MENU_IMPORT_DAILY_LIMIT`,
`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `V2_EVENTS`, `V2_IDENTITY`,
`V2_CUSTOMERS`, `V2_LOYALTY`, `V2_NOTIFICATIONS`, `V2_ANALYTICS`, `V2_ORDERS`, `V2_BROADCASTS`,
plus `NODE_ENV` and `VERCEL_GIT_COMMIT_SHA` (platform).

Local runs set only the Supabase URL and keys, `NEXT_PUBLIC_APP_URL`, `APP_ENCRYPTION_KEY`,
`STAFF_PIN_PEPPER` and the V2 flags. Not set locally, so their features are documented from code
where they cannot render: Cloudinary (image upload), Resend (non-auth email), Turnstile (CAPTCHA),
`CRON_SECRET`, WhatsApp, `DEEPSEEK_API_KEY` (menu scan, Help me choose), VAPID (web push).

### Local test identities

All local, invented, created for this job (credentials kept in a scratchpad outside the repo).

| Role | Who | Café | How it signs in | Check (2026-12-18) |
|---|---|---|---|---|
| Owner | `praha.owner@example.test` | Caffé Praha (full) | email code (Mailpit) | lands on `/dashboard`, H1 "Home" |
| Manager | `praha.manager@example.test` | Caffé Praha | email code | lands on `/dashboard`, H1 "Home" |
| Owner, nearly empty café | a local test owner | Bc Cafe (0 items, 0 codes, 1 stamp card) | email code | lands on `/dashboard`, H1 "Home" |
| New account, nothing set up | `spec.new@example.test` | none | email code | lands on `/dashboard`, H1 "Welcome to Mooko" |
| Counter staff | tile "Ayesha" | Caffé Praha | registered device "Spec counter" + 4-digit PIN | `/staff` shows tabs Orders, Loyalty, Menu |
| Member | a guest profile (cookie) | Caffé Praha stamp card, 0 stamps | profile cookie on the device | `/me/card/cafe-praha` shows the card and "At the counter" |
| Super Admin | `admin.check@example.test` | – | email code, then authenticator (local TOTP, Step 9 only) | lands on `/super-admin`, H1 "Overview" |

### Sample data

| Café | Slug | Contents |
|---|---|---|
| Caffé Praha | `cafe-praha` | 17 categories, 106 items, 1 QR code, table tags (Table 1, Table 2, …), stamp card "After 8 visits: Free cappuccino" (added for this job through `loyalty_save_program` as the owner) |
| Bc Cafe | one of the `bc-cafe-…` slugs | nearly empty: no items, no codes |
| Chai Adda | `chai-adda-…` slugs | 7 items, stamp card (left from earlier local tests) |

Earlier local tests also left counter tiles "Perf Check" and "Score Check" and devices "Perf
check" and "Scoreboard check" on Caffé Praha. No guest, customer or order data was copied from
production.

### Not available

- **Super Admin (two-factor):** local TOTP is off in `supabase/config.jsonc` (`totp.enroll_enabled`
  and `verify_enabled` false). For Step 9 the owner approved (2026-12-29) switching both on locally,
  restarting local Supabase, enrolling an authenticator for the local test admin, capturing, then
  putting the file back with `git checkout` and restarting again. The config change was never
  committed and production is untouched. The local admin keeps its enrolled factor in the local
  database; with TOTP off again it cannot reach AAL2, so admin pages can be re-captured only by
  repeating that switch.
- **Uploads, web push, WhatsApp, menu scan, non-auth email:** provider keys are not set locally
  (see above); those controls are documented from code, with the "not configured" state as seen.

## Inventory facts (Step 1)

`routes.json` is built from the file system and the code (generator kept outside the repo; every
guard, flag and redirect field carries the `file:line` it was read from, and fields the code does
not state are `null`). 114 entries:

| Kind | Count | Documented in |
|---|---|---|
| page | 54 | one file each under `public/`, `customer/`, `member/`, `staff/`, `owner/`, `admin/` |
| handler (route.ts) | 18 | 15 under `api/`; `/auth/callback`, `/b/[slug]/[code]` and `/t/[code]` in their portal folder |
| redirect (`next.config.ts`) | 13 | `04-navigation.md` |
| headers (`next.config.ts`) | 5 | `09-pwa-and-caching.md` |
| metadata (sitemap, robots, manifest, icons, social images) | 7 | `04-navigation.md`, `09-pwa-and-caching.md` |
| layout, loading, error, global-error, not-found | 10 | the portal's shared section and each page's Identity |
| proxy, service worker | 2 | `03-auth-and-roles.md`, `09-pwa-and-caching.md` |
| scheduled job (pg_cron) | 5 | `06-api-and-jobs.md` |

72 spec files are required (54 pages + 18 handlers). `node scripts/spec-coverage.mjs` exits 1 and
lists all 72 as missing (2026-12-18).

Guards found: the proxy redirects signed-out requests for `/dashboard*` and `/super-admin*` to
`/login?next=…` (`src/lib/supabase/proxy.ts:36`, prefixes in `src/lib/navigation.ts:23`); dashboard
pages each call `getRestaurantAccess(roles)` (default owner and manager,
`src/features/restaurants/context.ts:26`); Super Admin pages sit behind `getAdminGate` in the layout
(non-admins get a 404, admins without AAL2 get the two-factor screen,
`src/features/super-admin/guard.ts:15`).

### Seen in Step 1 (for Known issues; not changed)

- **Local database calls production every hour.** The `subscriptions-emails` pg_cron job posts to
  the hard-coded `https://www.mooko.app/api/cron/subscriptions`
  (`supabase/migrations/20261212100000_fix_cron_secret_and_url.sql:33`). The local database runs it:
  16 succeeded runs; the 6 responses still on record are all HTTP 403 (production rejected the local
  secret). Any copy of the database (local, branch) does the same.
- **Camera header reads the flag differently.** `next.config.ts:59` widens the camera permission when
  `V2_LOYALTY === "on"`, without the trim and the dependency check that `isV2Enabled` applies
  (`src/config/flags.ts:31`).
- `/dashboard/orders/tables` and `/dashboard/broadcasts` are pages that only redirect (to
  `/dashboard/qr#tables` and `/dashboard/loyalty?tab=messages`); they still get a spec file each.

## Routes

One box per spec file (`routes.json` → `spec`). Ticked when the file is written; the status
(complete, partial, not rendered) is in the file and checked by `node scripts/spec-coverage.mjs`.

### Public site (Step 4, 13)

- [x] `/` (page) → `public/home.md`
- [x] `/auth/callback` (handler) → `public/auth-callback.md` (partial: code only)
- [x] `/auth/verify` (page) → `public/auth-verify.md`
- [x] `/install` (page) → `public/install.md`
- [x] `/login` (page) → `public/login.md`
- [x] `/offline` (page) → `public/offline.md`
- [x] `/onboarding` (page) → `public/onboarding.md`
- [x] `/pricing` (page) → `public/pricing.md`
- [x] `/privacy` (page) → `public/privacy.md`
- [x] `/register` (page) → `public/register.md`
- [x] `/t-not-found` (page) → `public/t-not-found.md`
- [x] `/terms` (page) → `public/terms.md`
- [x] `/unavailable` (page) → `public/unavailable.md`

### Customer (Step 5, 9)

- [x] `/b/[slug]` (page) → `customer/b-slug.md`
- [x] `/b/[slug]/[code]` (handler) → `customer/b-slug-code.md` (partial: valid-code branch from code)
- [x] `/b/[slug]/menu` (page) → `customer/b-slug-menu.md`
- [x] `/b/mooko` (page) → `customer/b-mooko.md`
- [x] `/feedback/[restaurantSlug]` (page) → `customer/feedback-restaurantSlug.md`
- [x] `/o/[code]` (page) → `customer/o-code.md`
- [x] `/orders/[id]` (page) → `customer/orders-id.md`
- [x] `/t/[code]` (handler) → `customer/t-code.md` (partial: valid-code branch from code)
- [x] `/u/[token]` (page) → `customer/u-token.md`

### Member (Step 6, 2)

- [x] `/me` (page) → `member/me.md`
- [x] `/me/card/[slug]` (page) → `member/me-card-slug.md`

### Staff (Step 7, 1)

- [x] `/staff` (page) → `staff/staff.md`

### Owner (Step 8, 17)

- [x] `/dashboard` (page) → `owner/dashboard.md`
- [x] `/dashboard/analytics` (page) → `owner/dashboard-analytics.md`
- [x] `/dashboard/broadcasts` (page) → `owner/dashboard-broadcasts.md`
- [x] `/dashboard/feedback` (page) → `owner/dashboard-feedback.md`
- [x] `/dashboard/loyalty` (page) → `owner/dashboard-loyalty.md`
- [x] `/dashboard/loyalty/scan` (page) → `owner/dashboard-loyalty-scan.md`
- [x] `/dashboard/menu` (page) → `owner/dashboard-menu.md`
- [x] `/dashboard/orders` (page) → `owner/dashboard-orders.md`
- [x] `/dashboard/orders/tables` (page) → `owner/dashboard-orders-tables.md`
- [x] `/dashboard/orders/tables/print` (page) → `owner/dashboard-orders-tables-print.md`
- [x] `/dashboard/profile` (page) → `owner/dashboard-profile.md`
- [x] `/dashboard/qr` (page) → `owner/dashboard-qr.md`
- [x] `/dashboard/qr/print` (page) → `owner/dashboard-qr-print.md`
- [x] `/dashboard/settings` (page) → `owner/dashboard-settings.md`
- [x] `/dashboard/settings/account` (page) → `owner/dashboard-settings-account.md`
- [x] `/dashboard/settings/billing` (page) → `owner/dashboard-settings-billing.md`
- [x] `/dashboard/staff` (page) → `owner/dashboard-staff.md`

### Admin (Step 9, 15)

- [x] `/super-admin` (page) → `admin/super-admin.md`
- [x] `/super-admin/audit-logs` (page) → `admin/super-admin-audit-logs.md`
- [x] `/super-admin/brand-page` (page) → `admin/super-admin-brand-page.md`
- [x] `/super-admin/categories` (page) → `admin/super-admin-categories.md`
- [x] `/super-admin/events` (page) → `admin/super-admin-events.md`
- [x] `/super-admin/inbox` (page) → `admin/super-admin-inbox.md`
- [x] `/super-admin/payment-settings` (page) → `admin/super-admin-payment-settings.md`
- [x] `/super-admin/payments` (page) → `admin/super-admin-payments.md`
- [x] `/super-admin/payments/[id]` (page) → `admin/super-admin-payments-id.md`
- [x] `/super-admin/plans` (page) → `admin/super-admin-plans.md`
- [x] `/super-admin/restaurants` (page) → `admin/super-admin-restaurants.md`
- [x] `/super-admin/restaurants/[id]` (page) → `admin/super-admin-restaurants-id.md`
- [x] `/super-admin/restaurants/create` (page) → `admin/super-admin-restaurants-create.md`
- [x] `/super-admin/subscriptions` (page) → `admin/super-admin-subscriptions.md`
- [x] `/super-admin/users` (page) → `admin/super-admin-users.md`

### System (route handlers) (Step 10, 15)

- [x] `/api/admin/payments/[id]/proof` (handler) → `api/api-admin-payments-id-proof.md`
- [x] `/api/admin/uploads/sign` (handler) → `api/api-admin-uploads-sign.md`
- [x] `/api/analytics/export` (handler) → `api/api-analytics-export.md`
- [x] `/api/cron/subscriptions` (handler) → `api/api-cron-subscriptions.md`
- [x] `/api/cron/tick` (handler) → `api/api-cron-tick.md`
- [x] `/api/events` (handler) → `api/api-events.md`
- [x] `/api/feedback/export` (handler) → `api/api-feedback-export.md`
- [x] `/api/health` (handler) → `api/api-health.md`
- [x] `/api/menu-import` (handler) → `api/api-menu-import.md`
- [x] `/api/payments/proof` (handler) → `api/api-payments-proof.md`
- [x] `/api/qr/[id]` (handler) → `api/api-qr-id.md`
- [x] `/api/unsubscribe/[token]` (handler) → `api/api-unsubscribe-token.md`
- [x] `/api/uploads/sign` (handler) → `api/api-uploads-sign.md`
- [x] `/api/whatsapp/webhook` (handler) → `api/api-whatsapp-webhook.md`
- [x] `/api/wifi` (handler) → `api/api-wifi.md`
