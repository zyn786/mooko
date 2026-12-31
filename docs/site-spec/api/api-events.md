# Engagement beacon (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/api/events` | api | complete | 2026-12-29 | flag-independent; with `V2_ANALYTICS` and `V2_CUSTOMERS` on it also records a guest visit | anonymous |

**Status:** complete

Evidence: **code** (`src/app/api/events/route.ts`, `src/features/engagement/record.ts`) and **browser/HTTP** (local production builds, `next start` on port 3100 with all V2 flags on and 3101 with all off, local Supabase; requests sent with Node `fetch`, redirects not followed). Only requests that change nothing were sent: no valid cron secret, no webhook signature, no file upload, no event or Wi-Fi reveal for a real restaurant. The only rows written were rate-limit counters (`app.rate_limits`).

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/api/events/route.ts` (POST) | code |
| Who can call it | any public page, same origin | code |
| Responses | 204 always (also for invalid bodies), `Cache-Control: no-store`; 403 without a same-site Origin; GET 405 | code `:14-29`, HTTP |

## 2. Purpose and journey

Anonymous engagement beacon from the public café page (profile, menu, review, directions, contact and social taps). Arrives from: `src/features/engagement/components/tracker.tsx`. Exits: none.

## 3. Layout

not applicable (route handler, no UI)

## 4. Style

not applicable (route handler, no UI)

## 5. Copy

Response texts are listed under States. No page copy.

## 6. Controls

not applicable (route handler, no UI)

## 7. Forms

| Field | Rule |
|---|---|
| restaurantId | UUID |
| type | one of `EVENT_TYPES` except `wifi_reveal` (recorded only by `/api/wifi`) |

## 8. States

Checks run in this order; the first that fails answers.

| Check, in order | Result | Source |
|---|---|---|
| same-origin check: the `Origin` header must equal the app URL's origin or the request's own origin, a missing Origin fails (`src/lib/security/origin.ts`) | 403, empty body | `:16`; HTTP |
| body not JSON or fails the schema | 204, nothing recorded | `:17-18`; HTTP |
| valid | 204; after the response: `recordEvent(restaurantId, type, visitorSessionHash)`; for profile_view/menu_view with analytics and customers on, `recordVisit(restaurantId, "page")` (only guests with a profile cookie count) | `:19-27` |

Local probes (2026-12-29):

| Request | Context | Status | Body | Headers |
|---|---|---|---|---|
| POST /api/events | flags on, signed out, no Origin | 403 | (empty) | — |
| POST /api/events | flags on, signed out, same Origin | 204 | (empty) | cache-control: no-store |
| POST /api/events | flags on, signed out, same Origin | 204 | (empty) | cache-control: no-store |
| GET /api/events | flags on, signed out, no Origin | 405 | (empty) | — |

## 9. Data in

The request body; the visitor's daily session hash (`visitorSessionHash`, no raw IP stored).

## 10. Data out and side effects

Engagement event row through `recordEvent` (RPC `track_event`); optionally a guest visit (identity engine). Both run in `after()`, so the reply never waits on the database.

## 11. Roles

Anyone on a same-origin page.

## 12. Accessibility

not applicable (route handler, no UI)

## 13. Performance

Reply sent before any database write.

## 14. Tests

`tests/unit/engagement-beacon.test.ts`.

## 15. Known issues and open questions

- Limits, checked after the reply: 1,500 events an hour per hashed address and 60 a minute per visitor hash, both per restaurant. Over the limit the event is dropped and the answer stays 204. A script on one address can still add up to 1,500 an hour.
- Guests with the same phone model on one Wi-Fi share a visitor hash, so **Visitors** can be lower than the real number of people. Page views are not affected.
