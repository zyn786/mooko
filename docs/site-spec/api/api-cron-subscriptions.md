# Subscription emails job (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/api/cron/subscriptions` | api | partial | 2026-12-29 | flag-independent | anonymous |

**Status:** partial

Evidence: **code** (`src/app/api/cron/subscriptions/route.ts`, `src/features/subscriptions/notify.ts`) and **browser/HTTP** (local production builds, `next start` on port 3100 with all V2 flags on and 3101 with all off, local Supabase; requests sent with Node `fetch`, redirects not followed). Only requests that change nothing were sent: no valid cron secret, no webhook signature, no file upload, no event or Wi-Fi reveal for a real restaurant. The only rows written were rate-limit counters (`app.rate_limits`). Status note: `CRON_SECRET` is not set locally (503) and no email job was run; the sending branches are from code.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/api/cron/subscriptions/route.ts` (POST; GET answers `{ok:true}`) | code |
| Who can call it | pg_cron job `subscriptions-emails` (hourly, `0 * * * *`) through pg_net with `Authorization: Bearer <CRON_SECRET>` | code, 06-api-and-jobs.md |
| Responses | 200 `{ok:true, sent:{trial_reminder, trial_expired, paid_reminder, subscription_expired}}`; 403 `Forbidden`; 503 `Cron disabled` (no secret) or `Unavailable` (no service-role client) | code, HTTP |

## 2. Purpose and journey

Hourly expiry sweep plus owner reminder emails: trial reminders at 10, 5 and 2 days, trial-expired, paid reminders at 7 and 3 days, subscription-expired. Each email is de-duplicated by a key, so re-runs send nothing twice.

## 3. Layout

not applicable (route handler, no UI)

## 4. Style

not applicable (route handler, no UI)

## 5. Copy

Response texts are listed under States. No page copy.

## 6. Controls

not applicable (route handler, no UI)

## 7. Forms

No body. Header `Authorization: Bearer <CRON_SECRET>`.

## 8. States

Checks run in this order; the first that fails answers.

| Check, in order | Result | Source |
|---|---|---|
| GET | 200 `{ok:true}` (no auth, no work) | `:96-98`; HTTP |
| POST, `CRON_SECRET` unset | 503 `Cron disabled` | `:11-12`; HTTP |
| POST, wrong bearer | 403 | `:13-14` |
| POST, no service-role client | 503 `Unavailable` | `:16-17` |
| POST, otherwise | runs `subscriptions_maintenance` (errors only logged), then the trial and paid loops; 200 with counts | `:24-93` |

Local probes (2026-12-29):

| Request | Context | Status | Body | Headers |
|---|---|---|---|---|
| GET /api/cron/subscriptions | flags on, signed out, no Origin | 200 | `{"ok":true}` | — |
| POST /api/cron/subscriptions | flags on, signed out, no Origin | 503 | `{"error":"Cron disabled"}` | — |
| POST /api/cron/subscriptions | flags on, signed out, no Origin | 503 | `{"error":"Cron disabled"}` | — |

## 9. Data in

Service-role reads of `restaurant_subscriptions` (trialing/expired with trial end; active/expired with period end) and restaurant names.

## 10. Data out and side effects

RPC `subscriptions_maintenance` (expires elapsed trials and paid periods after grace); owner emails through `notifyRestaurantOwner` with de-duplication keys `<date>:<days>` or `<date>`; expired notices only within 2 days of the end.

## 11. Roles

The scheduler only.

## 12. Accessibility

not applicable (route handler, no UI)

## 13. Performance

Sequential awaits per subscription: one email call at a time.

## 14. Tests

`scripts/smoke.mjs` ("Cron endpoint refuses requests without the secret", expects 403 or 503).

## 15. Known issues and open questions

- The bearer is compared with `!==`, not in constant time like `/api/cron/tick` (`sameSecret`) (code `:14`).
- A failed maintenance sweep is only logged; the response still says `ok: true` (code `:24-25`, `:93`).
- The local database's `subscriptions-emails` job posts to the production URL every hour (Step 1; 06-api-and-jobs.md).
