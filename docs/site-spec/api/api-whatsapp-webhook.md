# WhatsApp webhook (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/api/whatsapp/webhook` | api | partial | 2026-12-29 | `V2_CUSTOMERS` (404 while off) | anonymous (stands in for Meta) |

**Status:** partial

Evidence: **code** (`src/app/api/whatsapp/webhook/route.ts`, `src/lib/engines/identity/customers-server.ts:284-299`) and **browser/HTTP** (local production builds, `next start` on port 3100 with all V2 flags on and 3101 with all off, local Supabase; requests sent with Node `fetch`, redirects not followed). Only requests that change nothing were sent: no valid cron secret, no webhook signature, no file upload, no event or Wi-Fi reveal for a real restaurant. The only rows written were rate-limit counters (`app.rate_limits`). Status note: WhatsApp is not configured locally, so the handshake success and signed POST branches are from code.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/api/whatsapp/webhook/route.ts` (GET, POST) | code |
| Who can call it | Meta's WhatsApp Cloud API | code |
| Responses | GET 200 challenge as text/plain, 403 `Forbidden`; POST 200 / 401 / 404 / 413 / 500 with empty bodies; 404 `Not found` with the flag off | code, HTTP |

## 2. Purpose and journey

Receive the guest's WhatsApp message that confirms their number (V2 customer identity). No reply is ever sent, so there is no outbound WhatsApp cost.

## 3. Layout

not applicable (route handler, no UI)

## 4. Style

not applicable (route handler, no UI)

## 5. Copy

Response texts are listed under States. No page copy.

## 6. Controls

not applicable (route handler, no UI)

## 7. Forms

| Request | Rule |
|---|---|
| GET | Meta's `hub.mode`, `hub.verify_token`, `hub.challenge`; the token must match the configured one |
| POST | raw JSON ≤ 256 KiB (checked on `content-length` and on the body), signed with `x-hub-signature-256` |

## 8. States

Checks run in this order; the first that fails answers.

| Check, in order | Result | Source |
|---|---|---|
| flag off | 404 `Not found` | `:13`, `:21`; HTTP (3101) |
| GET, provider not configured or wrong token | 403 `Forbidden` | `:14-16`, `customers-server.ts:284`; HTTP |
| GET, token matches | 200 with the challenge | `:17` |
| POST, body over 256 KiB | 413 `Too large` | `:22-25` |
| POST, provider not configured | 404 (empty) | `customers-server.ts:293`; HTTP |
| POST, bad signature | 401 | `customers-server.ts:295` |
| POST, valid | 200; pending confirmations completed; events drained after the response | `:27-33` |
| POST, handler throws | 500 | `:34-37` |

Local probes (2026-12-29):

| Request | Context | Status | Body | Headers |
|---|---|---|---|---|
| GET /api/whatsapp/webhook | flags on, signed out, no Origin | 403 | `Forbidden` | — |
| GET /api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=123 | flags on, signed out, no Origin | 403 | `Forbidden` | — |
| POST /api/whatsapp/webhook | flags on, signed out, no Origin | 404 | (empty) | — |
| POST /api/whatsapp/webhook | flags off, signed out, no Origin | 404 | `Not found` | — |

## 9. Data in

The signed webhook body; pending verification rows (identity engine).

## 10. Data out and side effects

Completes matching number confirmations (`customer.verified` / `customer.merged` events, delivered to loyalty right after the response). Message text is not stored. Rate limit 10 inbound per hour per sender (`customers-server.ts:268`).

## 11. Roles

Meta only (signature).

## 12. Accessibility

not applicable (route handler, no UI)

## 13. Performance

Body read once; drain runs after the response.

## 14. Tests

`tests/unit/customers.test.ts`.

## 15. Known issues and open questions

- 06-api-and-jobs.md lists 404 for "not configured" on both methods; in fact GET answers 403 when WhatsApp is not configured and only POST answers 404 (HTTP, code `:14-17`).
