# QR code download (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/api/qr/[id]` | api | complete | 2026-12-29 | flag-independent | signed out; local test owner of Caffé Praha |

**Status:** complete

Evidence: **code** (`src/app/api/qr/[id]/route.ts`, `src/lib/qr`) and **browser/HTTP** (local production builds, `next start` on port 3100 with all V2 flags on and 3101 with all off, local Supabase; requests sent with Node `fetch`, redirects not followed). Only requests that change nothing were sent: no valid cron secret, no webhook signature, no file upload, no event or Wi-Fi reveal for a real restaurant. The only rows written were rate-limit counters (`app.rate_limits`).

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/api/qr/[id]/route.ts` (GET) | code |
| Who can call it | a signed-in user who can read the access point under RLS (owners, managers; admins with AAL2) | code `:15-25` |
| Input | path `id` (UUID); `?format=png` for a 1,024 px PNG, anything else SVG | code `:12` |
| Responses | 200 attachment `mooko-<slug>-<label>.svg\|png`, `private, no-store`; 401 `Sign in required`; 404 `Not found` (bad id, unknown, or not readable) | code, HTTP |

## 2. Purpose and journey

Print-ready QR file for a code. Arrives from: the QR page's download buttons (`access-point-card.tsx`) and the admin QR & NFC tab (`codes-tab.tsx`).

## 3. Layout

not applicable (route handler, no UI)

## 4. Style

not applicable (route handler, no UI)

## 5. Copy

Response texts are listed under States. No page copy.

## 6. Controls

not applicable (route handler, no UI)

## 7. Forms

Path and query only (see Identity).

## 8. States

Checks run in this order; the first that fails answers.

| Check, in order | Result | Source |
|---|---|---|
| id not a UUID | 404 (before the session check) | `:13`; HTTP |
| signed out | 401 | `:15-16`; HTTP |
| access point not readable (other restaurant or unknown) | 404 | `:20-25`; HTTP |
| format=png | 200 `image/png` | `:33-35`; HTTP |
| otherwise | 200 `image/svg+xml` | `:37`; HTTP |

Local probes (2026-12-29):

| Request | Context | Status | Body | Headers |
|---|---|---|---|---|
| GET /api/qr/abc | flags on, signed out, no Origin | 404 | `Not found` | — |
| GET /api/qr/<uuid> | flags on, signed out, no Origin | 401 | `Sign in required` | — |
| GET /api/qr/<uuid> | flags on, local test owner, no Origin | 200 | `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 37 37"  …` | cache-control: private, no-store; content-disposition: attachment; filename="mooko-cafe-praha-main-qr.svg" |
| GET /api/qr/<uuid>?format=png | flags on, local test owner, no Origin | 200 | `<png bytes>` | cache-control: private, no-store; content-disposition: attachment; filename="mooko-cafe-praha-main-qr.png" |
| GET /api/qr/<uuid> | flags on, local test owner, no Origin | 404 | `Not found` | — |

## 9. Data in

`access_points` (code, label) with the restaurant's slug, through the user's RLS client.

## 10. Data out and side effects

None.

## 11. Roles

Owners and managers of that restaurant; Super Admins with AAL2. Everyone else gets 401 or 404.

## 12. Accessibility

not applicable (route handler, no UI)

## 13. Performance

PNG rendered per request (no cache: `no-store`).

## 14. Tests

`tests/e2e/idor.spec.ts` (other restaurants' codes), `tests/e2e/qr.spec.ts`.

## 15. Known issues and open questions

- No rate limit (06-api-and-jobs.md) (code).
