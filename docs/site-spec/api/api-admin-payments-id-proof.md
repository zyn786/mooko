# Payment proof link (admin) (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/api/admin/payments/[id]/proof` | api | partial | 2026-12-29 | flag-independent | signed out; local test owner (not an admin) |

**Status:** partial

Evidence: **code** (`src/app/api/admin/payments/[id]/proof/route.ts`, `src/features/subscriptions/admin-queries.ts`) and **browser/HTTP** (local production builds, `next start` on port 3100 with all V2 flags on and 3101 with all off, local Supabase; requests sent with Node `fetch`, redirects not followed). Only requests that change nothing were sent: no valid cron secret, no webhook signature, no file upload, no event or Wi-Fi reveal for a real restaurant. The only rows written were rate-limit counters (`app.rate_limits`). Status note: no payment with a proof exists locally and admin two-factor was off by Step 10; the redirect branch is from code.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/api/admin/payments/[id]/proof/route.ts` (GET) | code |
| Who can call it | Super Admin with AAL2 | code `:10-11` |
| Responses | 302 to a signed storage URL valid 60 s; 403 `{error:"Forbidden"}`; 404 `{error:"Not found"}`; 503 `{error:"Unavailable"}` | code, HTTP |

## 2. Purpose and journey

Let the admin open a payment's private proof from the review page without ever making it public. Arrives from: "View payment proof ↗" on `/super-admin/payments/<id>`.

## 3. Layout

not applicable (route handler, no UI)

## 4. Style

not applicable (route handler, no UI)

## 5. Copy

Response texts are listed under States. No page copy.

## 6. Controls

not applicable (route handler, no UI)

## 7. Forms

Path `id` (payment id).

## 8. States

Checks run in this order; the first that fails answers.

| Check, in order | Result | Source |
|---|---|---|
| not an AAL2 Super Admin | 403 | `:10-11`; HTTP |
| payment unknown or without a proof | 404 | `:13-16` |
| signing fails | 503 | `:17-18` |
| otherwise | 302 to the signed URL | `:19` |

Local probes (2026-12-29):

| Request | Context | Status | Body | Headers |
|---|---|---|---|---|
| GET /api/admin/payments/<uuid>/proof | flags on, local test owner, no Origin | 403 | `{"error":"Forbidden"}` | — |
| GET /api/admin/payments/<uuid>/proof | flags on, signed out, no Origin | 403 | `{"error":"Forbidden"}` | — |

## 9. Data in

`getPaymentForAdmin(id)`; `getPaymentProofUrl(path)` (storage signed URL, 60 s).

## 10. Data out and side effects

None.

## 11. Roles

Super Admins with AAL2.

## 12. Accessibility

not applicable (route handler, no UI)

## 13. Performance

Two calls; nothing cached.

## 14. Tests

`tests/e2e/idor.spec.ts` (non-admins refused).

## 15. Known issues and open questions

- The 302 carries no `Cache-Control`; a signed URL is short-lived, but the redirect itself could be cached by an intermediary (code `:19`).
