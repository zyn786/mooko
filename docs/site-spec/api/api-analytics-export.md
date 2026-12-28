# Analytics CSV export (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/api/analytics/export` | api | complete | 2026-12-29 | flag-independent (same file with flags off) | signed out; local test owner of Caffé Praha |

**Status:** complete

Evidence: **code** (`src/app/api/analytics/export/route.ts`, `src/features/analytics/csv.ts`) and **browser/HTTP** (local production builds, `next start` on port 3100 with all V2 flags on and 3101 with all off, local Supabase; requests sent with Node `fetch`, redirects not followed). Only requests that change nothing were sent: no valid cron secret, no webhook signature, no file upload, no event or Wi-Fi reveal for a real restaurant. The only rows written were rate-limit counters (`app.rate_limits`).

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/api/analytics/export/route.ts` (GET) | code |
| Who can call it | any role `getRestaurantAccess()` allows by default (owners, managers) | code `:13` |
| Responses | 200 CSV attachment `mooko-<slug>-analytics-<from>-to-<to>.csv`, `private, no-store`; signed out → 307 `/login?next=%2Fdashboard`; 403; 404 | code, HTTP |

## 2. Purpose and journey

Download the Analytics page's daily numbers for the chosen range. Aggregates only, never guest data. Arrives from: the export button on `/dashboard/analytics`.

## 3. Layout

not applicable (route handler, no UI)

## 4. Style

not applicable (route handler, no UI)

## 5. Copy

Response texts are listed under States. No page copy.

## 6. Controls

not applicable (route handler, no UI)

## 7. Forms

Query `range` (7/30/90…) or `from` + `to`, resolved in the restaurant's time zone (`resolveRange`). Columns: Date, Visitors, QR & NFC scans, Page views, Menu views, Wi-Fi shown, Google review taps, Directions taps, Contact taps, Social taps, Feedback received, then a Total row (HTTP, `csv.ts`).

## 8. States

Checks run in this order; the first that fails answers.

| Check, in order | Result | Source |
|---|---|---|
| signed out | 307 to sign-in | HTTP |
| no restaurant | 404 `Not found` | `:14-18` |
| role not allowed | 403 `Forbidden` | `:14-18` |
| otherwise | 200 CSV, oldest day first, with a BOM and CRLF | `:19-29`; HTTP |

Local probes (2026-12-29):

| Request | Context | Status | Body | Headers |
|---|---|---|---|---|
| GET /api/analytics/export | flags on, signed out, no Origin | 307 | (empty) | location: /login?next=%2Fdashboard |
| GET /api/analytics/export?range=7 | flags on, local test owner, no Origin | 200 | `Date,Visitors,QR & NFC scans,Page views,Menu views,Wi-Fi shown,Google review taps,Directions taps,Contact taps,Social taps,Feedback received` | cache-control: private, no-store; content-disposition: attachment; filename="mooko-cafe-praha-analytics-2026-12-23-to-2026-12-29.csv" |
| GET /api/analytics/export?range=7 | flags off, local test owner, no Origin | 200 | `Date,Visitors,QR & NFC scans,Page views,Menu views,Wi-Fi shown,Google review taps,Directions taps,Contact taps,Social taps,Feedback received` | cache-control: private, no-store; content-disposition: attachment; filename="mooko-cafe-praha-analytics-2026-12-23-to-2026-12-29.csv" |

## 9. Data in

`getAnalytics(restaurantId, range)` (aggregation RPCs, RLS).

## 10. Data out and side effects

None.

## 11. Roles

Owners and managers.

## 12. Accessibility

not applicable (route handler, no UI)

## 13. Performance

Same queries as the Analytics page.

## 14. Tests

`tests/unit/analytics-csv.test.ts`.

## 15. Known issues and open questions

- No rate limit, unlike the feedback export (06-api-and-jobs.md) (code).
- Signed-out requests get a 307 to sign-in instead of a 401 (HTTP).
