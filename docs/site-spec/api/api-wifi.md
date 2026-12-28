# Wi-Fi reveal (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/api/wifi` | api | partial | 2026-12-29 | flag-independent | anonymous |

**Status:** partial

Evidence: **code** (`src/app/api/wifi/route.ts`, `src/lib/crypto`) and **browser/HTTP** (local production builds, `next start` on port 3100 with all V2 flags on and 3101 with all off, local Supabase; requests sent with Node `fetch`, redirects not followed). Only requests that change nothing were sent: no valid cron secret, no webhook signature, no file upload, no event or Wi-Fi reveal for a real restaurant. The only rows written were rate-limit counters (`app.rate_limits`). Status note: the success branch (decrypting a real password) was not called locally, so no `wifi_reveal` event was recorded; it is from code.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/api/wifi/route.ts` (POST) | code |
| Who can call it | a guest on the café page, same origin | code |
| Responses | 200 `{ssid, security, password}` (password `null` for open networks); 400, 403, 404, 429, 500, 503 as JSON `{error}`; every response `Cache-Control: no-store, private` and `X-Robots-Tag: noindex` | code `:13-71`, HTTP |
| Rate limit | 20 per hour per hashed visitor IP per restaurant | code `:34` |

## 2. Purpose and journey

Reveal the café's guest Wi-Fi password on tap. The password is never in page HTML or a public table: it is decrypted per request. Arrives from: `src/features/public-page/components/wifi-button.tsx`.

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

## 8. States

Checks run in this order; the first that fails answers.

| Check, in order | Result | Source |
|---|---|---|
| same-origin check: the `Origin` header must equal the app URL's origin or the request's own origin, a missing Origin fails (`src/lib/security/origin.ts`) | 403 `Forbidden` | `:21`; HTTP |
| body invalid | 400 `Invalid request` | `:24`; HTTP |
| no service-role client | 503 `Unavailable` | `:28` |
| over the rate limit | 429 `Too many requests. Try again later.` | `:44-46` |
| restaurant missing, not active, unpublished, or Wi-Fi section off | 404 `Not found` | `:47-54`; HTTP (unknown id) |
| subscription not active | 404 | `:56` |
| no main-location Wi-Fi row, or hidden | 404 | `:57` |
| decrypt fails | 500 `Unavailable` | `:61-66` |
| otherwise | 200 with the credentials; `wifi_reveal` recorded after the response | `:69-71` |

Local probes (2026-12-29):

| Request | Context | Status | Body | Headers |
|---|---|---|---|---|
| POST /api/wifi | flags on, signed out, no Origin | 403 | `{"error":"Forbidden"}` | cache-control: no-store, private; x-robots-tag: noindex |
| POST /api/wifi | flags on, signed out, same Origin | 400 | `{"error":"Invalid request"}` | cache-control: no-store, private; x-robots-tag: noindex |
| POST /api/wifi | flags on, signed out, same Origin | 404 | `{"error":"Not found"}` | cache-control: no-store, private; x-robots-tag: noindex |

## 9. Data in

Service-role reads of `restaurants` (status, published, sections), entitlement, `restaurant_wifi` (ssid, security, ciphertext, visible) where `branch_id is null`; all four in parallel.

## 10. Data out and side effects

`wifi_reveal` engagement event (after the response); rate-limit counter.

## 11. Roles

Anyone; denied requests reveal nothing beyond 404.

## 12. Accessibility

not applicable (route handler, no UI)

## 13. Performance

One parallel round trip of four queries before any decryption (`:30-43`).

## 14. Tests

`tests/e2e/public-page.spec.ts` (Wi-Fi button).

## 15. Known issues and open questions

- Only the main-location Wi-Fi (`branch_id is null`) can be revealed; Wi-Fi saved for another branch is never served by this handler (code `:41`). Open question: is branch Wi-Fi meant to be guest-facing?
- The rate-limit counter is spent even for unknown or closed restaurants, because the checks run in parallel (code `:33-46`). rate limits are fixed windows in Postgres (`rate_limit_hit`, service role); outside production, or without the service-role key in development, a limiter error lets the request through; in production it refuses (`src/lib/security/rate-limit.ts`).
