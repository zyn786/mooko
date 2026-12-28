# Image upload signature (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/api/uploads/sign` | api | partial | 2026-12-29 | flag-independent | signed out; local test owner of Caffé Praha |

**Status:** partial

Evidence: **code** (`src/app/api/uploads/sign/route.ts`, `src/lib/cloudinary`) and **browser/HTTP** (local production builds, `next start` on port 3100 with all V2 flags on and 3101 with all off, local Supabase; requests sent with Node `fetch`, redirects not followed). Only requests that change nothing were sent: no valid cron secret, no webhook signature, no file upload, no event or Wi-Fi reveal for a real restaurant. The only rows written were rate-limit counters (`app.rate_limits`). Status note: Cloudinary is not configured locally, so the signed-parameters answer is from code; every refusal was seen.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/api/uploads/sign/route.ts` (POST) | code |
| Who can call it | an active owner or manager of the restaurant named in the body, same origin | code `:29-39` |
| Responses | 200 Cloudinary signed-upload parameters plus `maxBytes`; 400, 401, 403, 429, 503; all JSON with `no-store` | code, HTTP |
| Rate limit | 60 per hour per user (shared with the admin signer's key pattern `upload:<user>`) | code `:41` |

## 2. Purpose and journey

Sign a direct browser upload to Cloudinary for a logo, cover or menu photo; the file never passes through Mooko. Arrives from: `src/components/image-upload.tsx`.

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
| kind | `logo`, `cover` or `menu` |

## 8. States

Checks run in this order; the first that fails answers.

| Check, in order | Result | Source |
|---|---|---|
| same-origin check: the `Origin` header must equal the app URL's origin or the request's own origin, a missing Origin fails (`src/lib/security/origin.ts`) | 403 `Forbidden` | `:17-19`; HTTP |
| signed out | 401 `Sign in required` | `:21`; HTTP |
| body invalid | 400 `Invalid request` | `:24-26`; HTTP |
| not an active owner/manager of that restaurant | 403 `Forbidden` | `:31-39`; HTTP |
| over the rate limit | 429 `Too many uploads. Try again later.` | `:41-43` |
| Cloudinary not configured | 503 `Image uploads are not configured.` | `:45-48`; HTTP |
| otherwise | 200 signature for the restaurant's folder and kind | `:49` |

Local probes (2026-12-29):

| Request | Context | Status | Body | Headers |
|---|---|---|---|---|
| POST /api/uploads/sign | flags on, signed out, no Origin | 403 | `{"error":"Forbidden"}` | cache-control: no-store |
| POST /api/uploads/sign | flags on, signed out, same Origin | 401 | `{"error":"Sign in required"}` | cache-control: no-store |
| POST /api/uploads/sign | flags on, local test owner, same Origin | 400 | `{"error":"Invalid request"}` | cache-control: no-store |
| POST /api/uploads/sign | flags on, local test owner, same Origin | 403 | `{"error":"Forbidden"}` | cache-control: no-store |
| POST /api/uploads/sign | flags on, local test owner, same Origin | 503 | `{"error":"Image uploads are not configured."}` | cache-control: no-store |

## 9. Data in

Session user; `restaurant_members` (RLS) for the role check.

## 10. Data out and side effects

Rate-limit counter only.

## 11. Roles

Owners and managers of the restaurant.

## 12. Accessibility

not applicable (route handler, no UI)

## 13. Performance

One membership read and the limiter.

## 14. Tests

`tests/e2e/dashboard.spec.ts`, `tests/e2e/idor.spec.ts`.

## 15. Known issues and open questions

- The rate-limit key `upload:<user id>` is the same as the admin signer's, so an admin who is also an owner shares one 60-per-hour budget across both (code `:41`, `admin/uploads/sign/route.ts:14`).
