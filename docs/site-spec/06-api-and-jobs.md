# API and jobs

Every HTTP handler (`route.ts`), every scheduled job and every server-action module. Branch
`v2-milestones`, 2026-12-18. All facts are from the code (file and line); no handler was called against
production, and no job that sends messages was run. The deep per-handler files (`api/*.md`, with input
shapes, every error body, failure and re-run behaviour) are written in Step 10; this file is the index
and the shared rules.

## Shared rules

- **Same-origin check** on browser-called POST handlers: `isSameOrigin(request)` → 403
  (`src/lib/security/request.ts`); used by `/api/events`, `/api/wifi`, `/api/uploads/sign`,
  `/api/admin/uploads/sign`, `/api/payments/proof`, `/api/menu-import`.
- **Rate limits** use `rateLimit(key, max, windowSeconds)` (`src/lib/security/rate-limit.ts`) backed by
  `app.rate_limits` (purged hourly, `05-data-model.md`). Keys hash IPs and emails
  (`hashIdentifier`); none store them raw.
- **Caching:** handlers answer `Cache-Control: no-store` where they return data; the service worker never
  caches `/api` (`09-pwa-and-caching.md`).
- **Auth:** owner handlers use the Supabase session cookie (`getRestaurantAccess`, `getSessionUser`);
  admin handlers `requireAdminAal2`; cron handlers a bearer secret (`CRON_SECRET`); the WhatsApp webhook
  Meta's `x-hub-signature-256`.

## Route handlers

| Method and path | Who may call | Input | Output | Errors | Rate limit | Side effects | Called from |
|---|---|---|---|---|---|---|---|
| GET `/api/health` | anyone | none | JSON, 200 when app and database answer | 503 | none | one read of `plans` as anon (`route.ts:5-35`) | monitors, `pnpm smoke` |
| POST `/api/events` | any page, same origin | JSON `{restaurantId, type, …}` (Zod, `route.ts:8-17`; `wifi_reveal` refused here) | always 204, also for invalid bodies (no state leaked) | 403 cross-origin | none in the handler (`track_event` RPC, Step 10) | after the response: records the event with a daily visitor hash; with ANALYTICS + CUSTOMERS also a guest visit (`route.ts:19-27`) | `features/engagement/components/tracker.tsx` |
| POST `/api/wifi` | guest, same origin | JSON `{restaurantId}` | JSON Wi-Fi name, security, password | 400, 403, 404 (not approved, unpublished, not entitled, hidden), 429, 500, 503 | 20 per hour per visitor per restaurant (`:34`) | decrypts the password per request; never in page HTML (`:1-11`) | `features/public-page/components/wifi-button.tsx` |
| GET `/t/[code]` | anyone (QR, NFC) | 10-character code | 302 to `/b/<slug>` or `/b/<slug>/menu`; 302 `/t-not-found`; 302 `/unavailable` | 429, 503 | 120 per minute per IP, fails open (`features/access-points/scan.ts:36-38`) | records the scan after the redirect (`record_scan`, `:52-56`) | printed codes and NFC tags (old format) |
| GET `/b/[slug]/[code]` | anyone | slug + code (the code alone decides) | same as `/t/[code]` | same | same | same | printed codes from 2026-12-08 (`scan.ts:14-20`) |
| GET `/auth/callback` | the emailed sign-in link | `code` or `token_hash` + `type` | 307 to `next` or `/login?error=link` | — | Supabase's | creates the session, activates invites | sign-in email (`03-auth-and-roles.md`) |
| GET `/api/qr/[id]` | signed-in user who can read the access point under RLS (owners, managers; admins with AAL2) | access-point id; `?format=png` else SVG | attachment `mooko-<slug>-<label>.svg` or `.png` (1,024 px), `private, no-store` | 401, 404 | none | none | `access-point-card.tsx`, admin `codes-tab.tsx` |
| GET `/api/qr/[id]/scans` | signed-in user who can read the access point under RLS | access-point id | JSON `{scans}`, no-store | 401, 404 | none | none | the setup's test scan |
| POST `/api/uploads/sign` | owner or manager of the restaurant | JSON `{restaurantId, kind: logo, cover or menu}` (`:9-12`) | Cloudinary signed-upload parameters | 400, 401, 403, 429, 503 not configured | 60 per hour per user (`:41`) | none (the browser uploads to Cloudinary) | `components/image-upload.tsx` |
| POST `/api/admin/uploads/sign` | Super Admin with AAL2 | none | signed upload into `mooko/brand` | 403, 429, 503 | 60 per hour per admin (`:14`) | none | `brand-page-editor.tsx` |
| POST `/api/payments/proof` | owner | multipart file (JPG, PNG, WebP or PDF, ≤ 5 MB, magic bytes checked) | JSON with the stored path | 400 (missing, type, size, content), 403, 429, 500 | 20 per hour per restaurant (`:28`) | writes `payment-proofs/<restaurant>/<uuid>.<ext>` | `features/subscriptions/components/billing-client.tsx` |
| GET `/api/admin/payments/[id]/proof` | Super Admin with AAL2 | payment id | 302 to a signed URL valid 60 s | 403, 404, 503 | none | none | admin payment review |
| GET `/api/feedback/export` | owner, manager | inbox filters `status, rating, sort, q` (Zod) | CSV with guest contact details, private, no-store | 403, 404 (no restaurant), 429 | 20 per hour per user (`:21`) | none | `app/dashboard/feedback/page.tsx` |
| GET `/api/analytics/export` | owner, manager | `range` or `from` + `to` | CSV of daily aggregates (no guest data) | 403, 404 | none | none | `app/dashboard/analytics/page.tsx` |
| POST `/api/menu-import` | owner, manager of the active restaurant | multipart: `restaurantId`, up to 6 files, JPG/PNG/WebP/PDF, ≤ 4,000,000 bytes total, PDF ≤ 3,500,000 (`features/menu-import/schema.ts:12-30`) | JSON draft menu (nothing saved) | 400, 403, 413, 415, 422 not a menu, 429 daily limit, 502 provider, 503 not set up (`lib/menu-import/errors.ts`) | scans per restaurant per day: `MENU_IMPORT_DAILY_LIMIT`, default 10, 1-100 (`lib/menu-import/index.ts:9-18`) | logs `menu_import_runs`; sends the pages to the DeepSeek API (`lib/menu-import/provider.ts`); 55 s deadline, `maxDuration` 60 | `menu-scan-dialog.tsx` |
| GET, POST `/api/unsubscribe/[token]` | anyone with the token (V2 broadcasts) | message id as token | POST: JSON `{ok, restaurant, channel}`; GET: 303 to `/u/[token]` | 404 (flag off, bad or unknown token), 429 | 60 per hour per IP (`:17`) | POST revokes the broadcast consent | List-Unsubscribe headers and links in emails (`lib/mailer/templates.ts`); push "Stop offers" |
| GET, POST `/api/whatsapp/webhook` | Meta (V2 customers) | GET: subscription handshake; POST: signed JSON ≤ 256 KiB | GET: the challenge text; POST: 200 once handled | 404 flag off; GET 403 bad verify token or not configured; POST 401 bad signature, 404 not configured, 413, 500 | 10 inbound per hour per sender (`customers-server.ts:268`) | completes a pending number confirmation; never replies; message text not stored | Meta WhatsApp Cloud API |
| GET, POST `/api/cron/subscriptions` | pg_cron with `Authorization: Bearer <CRON_SECRET>` | none | JSON counts of emails sent | 403 wrong secret, 503 no secret or no admin client | none | `subscriptions_maintenance`; trial reminders at 10, 5, 2 days, trial-expired, paid reminders at 7, 3 days, subscription-expired emails, deduplicated per period (`route.ts:16-98`) | job `subscriptions-emails` |
| POST `/api/cron/tick` | pg_cron with the bearer secret (V2 events) | none | JSON summary; 500 when any step failed | 404 flag off, 403, 503 | none | emits schedule events, delivers pending events, starts due broadcasts, sends queued notifications; constant-time secret compare (`route.ts:1-48`), `maxDuration` 60 | job `events-tick` |

Metadata routes (`/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, icons, Open Graph images) and the
service worker `/sw.js` are listed in `routes.json` and described in `09-pwa-and-caching.md` and the page
files.

## Scheduled jobs

From the local database (`05-data-model.md`, Scheduled jobs) and the migrations:

| Job | Schedule (UTC) | Runs | Writes or sends | Scheduled in |
|---|---|---|---|---|
| `subscriptions-maintenance` | `0 * * * *` | SQL `public.subscriptions_maintenance()` | moves elapsed trials and paid periods to `expired` (after the 7-day grace for paid, `20261204090341_subscription_admin_grace.sql:26, 52`) | `20261203095627_subscriptions_cron.sql:34` |
| `subscriptions-emails` | `0 * * * *` | HTTP POST to `/api/cron/subscriptions` with the Vault secret | reminder and expiry emails through Resend | `20261212100000_fix_cron_secret_and_url.sql:33` |
| `rate-limits-purge` | `17 * * * *` | SQL `app.purge_rate_limits()` | deletes rate-limit windows older than a day (`20261206210043_rate_limits_purge.sql:16`) | same file |
| `events-tick` | `* * * * *` | HTTP POST to `/api/cron/tick` | V2 event delivery and notifications | `20261216120000_v2_event_engine.sql:478`, only after `app.set_event_tick(true, …)`; not scheduled locally |
| `events-purge` | `27 3 * * *` | SQL `app.purge_events()` (keeps 13 months, `:433`) | deletes old events | same file `:492`, same condition |

Event delivery retries: 1 min, 5 min, 30 min, 2 h, 12 h (`20261216120000_v2_event_engine.sql:292-293`);
notification sends stop after 5 attempts (`src/lib/engines/notification/pipeline.ts:27`).

## Server actions

Most writes are Next server actions (POST to the page with an action id), not route handlers. Each module
starts with `"use server"`, re-checks auth, role and Zod input (CLAUDE.md hard rules), and calls a
security-definer RPC. Each page file documents the actions its controls call.

| Module | Actions |
|---|---|
| `features/auth/actions.ts` | requestLoginCode, verifyLoginCode, signOut |
| `features/onboarding/actions.ts` | startRegistration |
| `features/onboarding/setup-actions.ts` | savePlace, ensureTestCode, makeTableCodes, saveReviewLink |
| `features/restaurants/actions.ts` | switchRestaurant, updateRestaurantProfile, setRestaurantPublished, saveBranch, setBranchActive, deleteBranch |
| `features/public-page/actions.ts` | saveOpeningHours, saveSections, saveSocialLinks, saveWifi, removeWifi |
| `features/menu/actions.ts` | saveCategory, deleteCategory, saveItem, duplicateItem, deleteItem, setItemAvailability, reorderItems, moveItemsToCategory, reorderCategories, setCategoryAvailability, setCategoryVisibility, moveCategory, moveItem |
| `features/menu-import/actions.ts` | applyMenuImportAction |
| `features/access-points/actions.ts` | createAccessPoint, updateAccessPoint, deleteAccessPoint |
| `features/feedback/actions.ts` | setFeedbackStatus, markAllFeedbackReviewed |
| `features/feedback/public-actions.ts` | submitFeedback (guest) |
| `features/team/actions.ts` | inviteMember, changeMemberRole, setMemberActive, setMemberBranches |
| `features/settings/actions.ts` | saveRestaurantSettings, saveFeedbackAlerts, saveAccount, signOutEverywhere |
| `features/subscriptions/actions.ts` | submitPaymentAction |
| `features/subscriptions/admin-actions.ts` | reviewPaymentAction, startReviewAction, notePaymentAction, savePaymentMethodAction, deletePaymentMethodAction |
| `features/super-admin/actions.ts` | saveCategory, setContactStatus, savePlan, setSubscription, endSubscription, extendTrial, addOwner, grantAdmin, revokeAdmin, createRestaurant, setRestaurantStatus |
| `features/brand-page/actions.ts` | saveBrandPage |
| `features/marketing/contact.ts` | sendContactRequest |
| `features/identity/actions.ts` (V2) | addCounterStaffAction, setCounterPinAction, unlockCounterStaffAction, removeCounterStaffAction, registerDeviceAction, revokeDeviceAction, confirmIdentityAction, pinSignInAction, endShiftAction, setCounterAvailabilityAction |
| `features/customers/actions.ts` (V2) | createCustomerProfileAction, updateCustomerProfileAction, startVerificationAction, verificationStatusAction, deleteCustomerProfileAction |
| `features/loyalty/actions.ts` (V2) | saveStampCardAction, savePerkAction, counterOpenAction, counterStampAction, counterRedeemAction, joinLoyaltyAction, counterCodeAction |
| `features/orders/actions.ts` (V2) | placeOrderAction, myOrderAction, cancelMyOrderAction, liveOrdersAction, advanceOrderAction, voidOrderAction, enableCounterAlertsAction, disableCounterAlertsAction, createTableAction, updateTableAction, deleteTableAction |
| `features/notifications/actions.ts` (V2) | enablePushAction, disablePushAction, setOffersConsentAction, setGuestRuleAction, setWeeklyDigestAction |
| `features/broadcasts/actions.ts` (V2) | createBroadcastAction, cancelBroadcastAction, setEmailOffersAction, unsubscribeAction |
| `features/events/actions.ts` (V2) | replayEventDelivery (admin) |

## Known issues

- **Local job posts to production.** `subscriptions-emails` calls the production URL hard-coded in
  `20261212100000_fix_cron_secret_and_url.sql:33`, also from the local database (Step 1: the recorded
  responses were 403).
- **`/api/qr/[id]` has no rate limit** and no same-origin check (GET download); access rests on RLS of
  the access-point read (`route.ts:15-25`, comment: "only owners/managers of the restaurant can read").
- **`/api/analytics/export` has no rate limit**, unlike the feedback export.
- **Scan limiter fails open** by design (`scan.ts:36-37`): a limiter error lets scans through.
