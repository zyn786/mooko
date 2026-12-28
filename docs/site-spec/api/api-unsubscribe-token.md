# Broadcast unsubscribe (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/api/unsubscribe/[token]` | api | partial | 2026-12-29 | `V2_BROADCASTS` (POST answers 404 while off; GET always redirects) | anonymous |

**Status:** partial

Evidence: **code** (`src/app/api/unsubscribe/[token]/route.ts`, `src/lib/engines/notification`) and **browser/HTTP** (local production builds, `next start` on port 3100 with all V2 flags on and 3101 with all off, local Supabase; requests sent with Node `fetch`, redirects not followed). Only requests that change nothing were sent: no valid cron secret, no webhook signature, no file upload, no event or Wi-Fi reveal for a real restaurant. The only rows written were rate-limit counters (`app.rate_limits`). Status note: no broadcast message exists locally, so the successful POST is from code.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/api/unsubscribe/[token]/route.ts` (GET, POST) | code |
| Who can call it | anyone holding a broadcast message id (the token) | code |
| Responses | POST 200 `{ok:true, restaurant, channel}`; 404 `{error:"Not found"}`; 429; GET 303 to `/u/<token>` | code, HTTP |
| Rate limit | POST: 60 per hour per hashed IP | code `:17` |

## 2. Purpose and journey

One-click unsubscribe from a café's broadcasts: POST for mail apps (RFC 8058 List-Unsubscribe-Post) and the "Stop offers" push action; GET sends a person to the confirmation page, so link scanners never unsubscribe anyone.

## 3. Layout

not applicable (route handler, no UI)

## 4. Style

not applicable (route handler, no UI)

## 5. Copy

Response texts are listed under States. No page copy.

## 6. Controls

not applicable (route handler, no UI)

## 7. Forms

Path `token` = the broadcast message id (UUID). No body.

## 8. States

Checks run in this order; the first that fails answers.

| Check, in order | Result | Source |
|---|---|---|
| POST, broadcasts off | 404 | `:14`; HTTP (3101) |
| POST, token not a UUID | 404 | `:16`; HTTP |
| POST, over the rate limit | 429 `Too many requests` | `:17-19` |
| POST, message unknown | 404 | `:20-21`; HTTP |
| POST, otherwise | 200; consent revoked for that guest, café and channel | `:22` |
| GET (any) | 303 to `/u/<token>` | `:25-28`; HTTP |

Local probes (2026-12-29):

| Request | Context | Status | Body | Headers |
|---|---|---|---|---|
| GET /api/unsubscribe/<uuid> | flags on, signed out, no Origin | 303 | (empty) | location: http://localhost:3100/u/<uuid> |
| POST /api/unsubscribe/abc | flags on, signed out, no Origin | 404 | `{"error":"Not found"}` | — |
| POST /api/unsubscribe/<uuid> | flags on, signed out, no Origin | 404 | `{"error":"Not found"}` | — |
| POST /api/unsubscribe/<uuid> | flags off, signed out, no Origin | 404 | `{"error":"Not found"}` | — |

## 9. Data in

The message row (restaurant name, channel, guest) found by `unsubscribeFromBroadcast`.

## 10. Data out and side effects

Broadcast consent revoked (notification engine); rate-limit counter.

## 11. Roles

Anyone with the link; the token is unguessable (a UUID).

## 12. Accessibility

not applicable (route handler, no UI)

## 13. Performance

One engine call.

## 14. Tests

`tests/unit/broadcasts.test.ts`, `tests/unit/notification-engine.test.ts`.

## 15. Known issues and open questions

None found.
