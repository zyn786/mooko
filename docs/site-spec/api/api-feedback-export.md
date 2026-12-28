# Feedback CSV export (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/api/feedback/export` | api | complete | 2026-12-29 | flag-independent | signed out; local test owner and manager of Caffé Praha |

**Status:** complete

Evidence: **code** (`src/app/api/feedback/export/route.ts`, `src/features/feedback/csv.ts`) and **browser/HTTP** (local production builds, `next start` on port 3100 with all V2 flags on and 3101 with all off, local Supabase; requests sent with Node `fetch`, redirects not followed). Only requests that change nothing were sent: no valid cron secret, no webhook signature, no file upload, no event or Wi-Fi reveal for a real restaurant. The only rows written were rate-limit counters (`app.rate_limits`).

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/api/feedback/export/route.ts` (GET) | code |
| Who can call it | owners and managers of the active restaurant | code `:15` |
| Responses | 200 CSV attachment `mooko-<slug>-feedback-<status>-<yyyy-mm-dd>.csv`, `private, no-store`, `X-Robots-Tag: noindex`; signed out → 307 `/login?next=%2Fdashboard`; 403 `Forbidden` (staff role); 404 `Not found` (no restaurant); 429 with `Retry-After: 3600` | code, HTTP |
| Rate limit | 20 per hour per user | code `:21` |

## 2. Purpose and journey

Download the feedback inbox with the same filters, including guest names, phones and emails (owner decision 2026-12-15). Arrives from: the export button on `/dashboard/feedback`.

## 3. Layout

not applicable (route handler, no UI)

## 4. Style

not applicable (route handler, no UI)

## 5. Copy

Response texts are listed under States. No page copy.

## 6. Controls

not applicable (route handler, no UI)

## 7. Forms

Query parsed with `feedbackFilterSchema` (`status`, `rating`, `sort`, `q`); invalid values fall back to the schema's defaults. The CSV columns: Received, Status, Overall, Food, Service, Atmosphere, What stood out, Comment, Name, Phone, Email, Photo, Reviewed (HTTP).

## 8. States

Checks run in this order; the first that fails answers.

| Check, in order | Result | Source |
|---|---|---|
| signed out | 307 to `/login?next=%2Fdashboard` (from `getRestaurantAccess`) | HTTP |
| no restaurant | 404 `Not found` | `:16-19` |
| role not owner/manager | 403 `Forbidden` | `:16-19` |
| over the rate limit | 429 `Too many downloads. Try again in an hour.` | `:21-26` |
| otherwise | 200 CSV of every matching row (all pages), times in the restaurant's time zone | `:28-40`; HTTP |

Local probes (2026-12-29):

| Request | Context | Status | Body | Headers |
|---|---|---|---|---|
| GET /api/feedback/export | flags on, signed out, no Origin | 307 | (empty) | location: /login?next=%2Fdashboard |
| GET /api/feedback/export | flags on, local test owner, no Origin | 200 | `Received,Status,Overall,Food,Service,Atmosphere,What stood out,Comment,Name,Phone,Email,Photo,Reviewed …` | cache-control: private, no-store; content-disposition: attachment; filename="mooko-cafe-praha-feedback-new-2026-12-29.csv"; x-robots-tag: noindex |
| GET /api/feedback/export?status=all&rating=5 | flags on, local test manager, no Origin | 200 | `Received,Status,Overall,Food,Service,Atmosphere,What stood out,Comment,Name,Phone,Email,Photo,Reviewed …` | cache-control: private, no-store; content-disposition: attachment; filename="mooko-cafe-praha-feedback-all-2026-12-29.csv"; x-robots-tag: noindex |

## 9. Data in

`getFeedbackForExport(restaurantId, filter)` through the user's RLS client.

## 10. Data out and side effects

Rate-limit counter.

## 11. Roles

Owners and managers. Staff-role members and Super Admins (who see feedback numbers only) never get this file.

## 12. Accessibility

not applicable (route handler, no UI)

## 13. Performance

Whole filtered inbox in one response.

## 14. Tests

`tests/unit/feedback-csv.test.ts` (CSV format).

## 15. Known issues and open questions

- Signed-out requests get a 307 to the dashboard sign-in page instead of a 401, so a script or an expired tab downloads an HTML page rather than an error (HTTP).
