# Health check (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/api/health` | api | complete | 2026-12-29 | flag-independent | anonymous |

**Status:** complete

Evidence: **code** (`src/app/api/health/route.ts`) and **browser/HTTP** (local production builds, `next start` on port 3100 with all V2 flags on and 3101 with all off, local Supabase; requests sent with Node `fetch`, redirects not followed). Only requests that change nothing were sent: no valid cron secret, no webhook signature, no file upload, no event or Wi-Fi reveal for a real restaurant. The only rows written were rate-limit counters (`app.rate_limits`).

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/api/health/route.ts` (GET) | code |
| Who can call it | anyone | code |
| Responses | 200 `{status:"ok", database:"ok", latencyMs, version, time}`; 503 with `status:"degraded", database:"down"`; always `Cache-Control: no-store` | code `:24-34`, HTTP |
| Other methods | 405 (Next default) | code |

## 2. Purpose and journey

Uptime check for monitors and the post-deploy smoke test (`pnpm smoke <url>`). Arrives from: monitors. Exits: none.

## 3. Layout

not applicable (route handler, no UI)

## 4. Style

not applicable (route handler, no UI)

## 5. Copy

Response texts are listed under States. No page copy.

## 6. Controls

not applicable (route handler, no UI)

## 7. Forms

No input.

## 8. States

Checks run in this order; the first that fails answers.

| Check, in order | Result | Source |
|---|---|---|
| database answers within 3 s (one `count` read of `plans` as anon) | 200, `database: "ok"` | `:15-19`; HTTP |
| error or timeout | 503, `database: "down"` | `:20-22` |
| `version` | first 7 characters of `VERCEL_GIT_COMMIT_SHA`, else `"local"` | `:30`; HTTP |

Local probes (2026-12-29):

| Request | Context | Status | Body | Headers |
|---|---|---|---|---|
| GET /api/health | flags on, signed out, no Origin | 200 | `{"status":"ok","database":"ok","latencyMs":18,"version":"local","time":"2026-12-28T21:50:06.519Z"}` | cache-control: no-store |
| GET /api/health | flags off, signed out, no Origin | 200 | `{"status":"ok","database":"ok","latencyMs":23,"version":"local","time":"2026-12-28T21:50:06.558Z"}` | cache-control: no-store |

## 9. Data in

`plans` head count through the public (anon) client, 3 s abort.

## 10. Data out and side effects

None.

## 11. Roles

Anyone; returns no tenant data or secrets.

## 12. Accessibility

not applicable (route handler, no UI)

## 13. Performance

`connection()` forces a dynamic response; one indexed head request (18-23 ms locally).

## 14. Tests

`scripts/smoke.mjs` ("Health check: app and database up"), `tests/e2e/idor.spec.ts`.

## 15. Known issues and open questions

None found.
