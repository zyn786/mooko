# Payment proof upload (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/api/payments/proof` | api | partial | 2026-12-29 | flag-independent | local test owner and manager of Caffé Praha |

**Status:** partial

Evidence: **code** (`src/app/api/payments/proof/route.ts`, `src/lib/file-sniff`) and **browser/HTTP** (local production builds, `next start` on port 3100 with all V2 flags on and 3101 with all off, local Supabase; requests sent with Node `fetch`, redirects not followed). Only requests that change nothing were sent: no valid cron secret, no webhook signature, no file upload, no event or Wi-Fi reveal for a real restaurant. The only rows written were rate-limit counters (`app.rate_limits`). Status note: no file was uploaded locally (it would write to storage); size, type and content checks are from code.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/api/payments/proof/route.ts` (POST multipart) | code |
| Who can call it | the owner of the active restaurant, same origin | code `:23-27` |
| Responses | 200 `{path}`; 400, 403, 429, 500 JSON `{error}` | code, HTTP |
| Rate limit | 20 per hour per restaurant | code `:28` |

## 2. Purpose and journey

Store the owner's transfer receipt in the private `payment-proofs` bucket before they submit a payment for review. Arrives from: `src/features/subscriptions/components/billing-client.tsx`. Exits: the returned path goes into `submitPaymentAction`.

## 3. Layout

not applicable (route handler, no UI)

## 4. Style

not applicable (route handler, no UI)

## 5. Copy

Response texts are listed under States. No page copy.

## 6. Controls

not applicable (route handler, no UI)

## 7. Forms

| Field | Rule | Error |
|---|---|---|
| restaurantId | must equal the active restaurant | 403 `Forbidden` |
| file | present, non-empty | 400 `Attach a payment proof file.` |
| file type (declared) | image/jpeg, image/png, image/webp, application/pdf | 400 `Unsupported file type. Use JPG, PNG, WebP or PDF.` |
| file size | ≤ 5 MB (5,242,880 bytes) | 400 `File too large (max 5 MB).` |
| file content | first 16 bytes must match the declared type (`sniffFileType`) | 400 `That file doesn't look like a JPG, PNG, WebP or PDF.` |

## 8. States

Checks run in this order; the first that fails answers.

| Check, in order | Result | Source |
|---|---|---|
| same-origin check: the `Origin` header must equal the app URL's origin or the request's own origin, a missing Origin fails (`src/lib/security/origin.ts`) | 403 | `:23`; HTTP |
| not the owner of the active restaurant (managers included) | 403 | `:24-27`; HTTP (manager) |
| over the rate limit | 429 `Too many uploads. Try again later.` | `:28-30` |
| form checks (see Forms) | 403 / 400 | `:32-51`; HTTP (other restaurant, no file) |
| storage upload fails | 500 `Upload failed. Try again.` | `:59-62` |
| otherwise | 200 `{path: "<restaurantId>/<uuid>.<ext>"}` | `:63` |

Local probes (2026-12-29):

| Request | Context | Status | Body | Headers |
|---|---|---|---|---|
| POST /api/payments/proof | flags on, local test owner, no Origin | 403 | `{"error":"Forbidden"}` | cache-control: no-store |
| POST /api/payments/proof | flags on, local test manager, same Origin | 403 | `{"error":"Forbidden"}` | cache-control: no-store |
| POST /api/payments/proof | flags on, local test owner, same Origin | 403 | `{"error":"Forbidden"}` | — |
| POST /api/payments/proof | flags on, local test owner, same Origin | 400 | `{"error":"Attach a payment proof file."}` | — |

## 9. Data in

Session and active restaurant; the multipart form.

## 10. Data out and side effects

Object `payment-proofs/<restaurantId>/<uuid>.<ext>` (storage RLS: that restaurant's owner and Super Admins read it); rate-limit counter. No database row: the path is stored when the payment is submitted.

## 11. Roles

Owners only.

## 12. Accessibility

not applicable (route handler, no UI)

## 13. Performance

Reads only the first 16 bytes for the content check before the upload.

## 14. Tests

`tests/unit/subscriptions.test.ts` (payment flow); no test calls this handler directly.

## 15. Known issues and open questions

- Responses after the rate-limit check (403 wrong restaurant, every 400, 500, and the 200) are sent without `Cache-Control: no-store`, unlike the earlier ones (code `:36-63`; HTTP).
- The rate limit is counted before the form is read, so refused uploads also use the 20-per-hour budget (code `:28`).
- An upload whose payment is never submitted leaves an orphan file in the bucket; nothing cleans these up (code).
