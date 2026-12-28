# Event engine tick (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/api/cron/tick` | api | partial | 2026-12-29 | `V2_EVENTS` (404 while off) | anonymous |

**Status:** partial

Evidence: **code** (`src/app/api/cron/tick/route.ts`, `src/lib/engines/events`, `src/lib/engines/notification`) and **browser/HTTP** (local production builds, `next start` on port 3100 with all V2 flags on and 3101 with all off, local Supabase; requests sent with Node `fetch`, redirects not followed). Only requests that change nothing were sent: no valid cron secret, no webhook signature, no file upload, no event or Wi-Fi reveal for a real restaurant. The only rows written were rate-limit counters (`app.rate_limits`). Status note: `CRON_SECRET` is not set locally and the tick job is not scheduled; the run branch is from code.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/api/cron/tick/route.ts` (POST), `maxDuration` 60 | code |
| Who can call it | pg_cron job `events-tick` (every minute, once `app.set_event_tick(true, …)` is run) with the bearer secret | code, 06-api-and-jobs.md |
| Responses | 200 `{ok:true, scheduled, delivery, notifications}`; 500 same shape with `ok:false` when any step failed; 403; 404 (flag off); 503 `Cron disabled`; GET 405 | code, HTTP |

## 2. Purpose and journey

Every minute: emit due schedule events, deliver pending events to handlers, start due broadcasts and send queued notifications within the time budget.

## 3. Layout

not applicable (route handler, no UI)

## 4. Style

not applicable (route handler, no UI)

## 5. Copy

Response texts are listed under States. No page copy.

## 6. Controls

not applicable (route handler, no UI)

## 7. Forms

No body. Header `Authorization: Bearer <CRON_SECRET>`, compared in constant time (SHA-256 of both, `timingSafeEqual`).

## 8. States

Checks run in this order; the first that fails answers.

| Check, in order | Result | Source |
|---|---|---|
| flag off | 404 `Not found` | `:25`; HTTP (3101) |
| `CRON_SECRET` unset | 503 `Cron disabled` | `:26-27`; HTTP |
| wrong bearer | 403 | `:28-30` |
| otherwise | handlers registered, `tick()`, then `sendDueNotifications()`; errors collected and logged; 200, or 500 when any error | `:32-49` |

Local probes (2026-12-29):

| Request | Context | Status | Body | Headers |
|---|---|---|---|---|
| POST /api/cron/tick | flags on, signed out, no Origin | 503 | `{"error":"Cron disabled"}` | — |
| GET /api/cron/tick | flags on, signed out, no Origin | 405 | (empty) | — |
| POST /api/cron/tick | flags off, signed out, no Origin | 404 | `{"error":"Not found"}` | — |

## 9. Data in

Pending `events` / `event_deliveries`, due schedules and broadcasts, queued notifications (service role inside the engines).

## 10. Data out and side effects

Delivery status updates with retries (1 min, 5 min, 30 min, 2 h, 12 h; then dead, see `admin/super-admin-events.md`), notification sends (email, web push), broadcast starts.

## 11. Roles

The scheduler only.

## 12. Accessibility

not applicable (route handler, no UI)

## 13. Performance

Time-boxed inside the 60 s function limit.

## 14. Tests

`tests/unit/cron-tick-route.test.ts`.

## 15. Known issues and open questions

- The production tick job is not switched on yet (PROJECT_STATUS; 06-api-and-jobs.md), so V2 events queue up until it is (local database: 140 pending deliveries).
