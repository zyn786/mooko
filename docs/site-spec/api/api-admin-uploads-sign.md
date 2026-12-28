# Brand image upload signature (admin) (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/api/admin/uploads/sign` | api | partial | 2026-12-29 | flag-independent | signed out; local test owner (not an admin) |

**Status:** partial

Evidence: **code** (`src/app/api/admin/uploads/sign/route.ts`) and **browser/HTTP** (local production builds, `next start` on port 3100 with all V2 flags on and 3101 with all off, local Supabase; requests sent with Node `fetch`, redirects not followed). Only requests that change nothing were sent: no valid cron secret, no webhook signature, no file upload, no event or Wi-Fi reveal for a real restaurant. The only rows written were rate-limit counters (`app.rate_limits`). Status note: the admin success branch was not called (local two-factor was off again by Step 10 and Cloudinary is not configured); refusals were seen.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/api/admin/uploads/sign/route.ts` (POST) | code |
| Who can call it | Super Admin with an AAL2 session, same origin | code `:11-13` |
| Responses | 200 signed upload into `mooko/brand` plus `maxBytes`; 403; 429; 503; JSON with `no-store` | code, HTTP |
| Rate limit | 60 per hour per admin | code `:14` |

## 2. Purpose and journey

Sign the upload of the founder photo on Mooko's own page (`/b/mooko`). Arrives from: `src/features/brand-page/components/brand-page-editor.tsx`.

## 3. Layout

not applicable (route handler, no UI)

## 4. Style

not applicable (route handler, no UI)

## 5. Copy

Response texts are listed under States. No page copy.

## 6. Controls

not applicable (route handler, no UI)

## 7. Forms

No body.

## 8. States

Checks run in this order; the first that fails answers.

| Check, in order | Result | Source |
|---|---|---|
| same-origin check: the `Origin` header must equal the app URL's origin or the request's own origin, a missing Origin fails (`src/lib/security/origin.ts`) | 403 `Forbidden` | `:11` |
| not an AAL2 Super Admin (signed out included) | 403 `Admin verification required.` | `:12-13`; HTTP |
| over the rate limit | 429 `Too many uploads. Try again later.` | `:14-16` |
| Cloudinary not configured | 503 `Image uploads are not configured.` | `:18` |
| otherwise | 200 | `:19` |

Local probes (2026-12-29):

| Request | Context | Status | Body | Headers |
|---|---|---|---|---|
| POST /api/admin/uploads/sign | flags on, local test owner, same Origin | 403 | `{"error":"Admin verification required."}` | cache-control: no-store |
| POST /api/admin/uploads/sign | flags on, signed out, same Origin | 403 | `{"error":"Admin verification required."}` | cache-control: no-store |

## 9. Data in

Session (role and AAL via `requireAdminAal2`).

## 10. Data out and side effects

Rate-limit counter.

## 11. Roles

Super Admins with AAL2.

## 12. Accessibility

not applicable (route handler, no UI)

## 13. Performance

Role check and limiter only.

## 14. Tests

None found that call this handler.

## 15. Known issues and open questions

- Signed-out callers get 403 rather than 401, unlike `/api/uploads/sign` (code `:12-13`; HTTP).
