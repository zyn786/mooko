# Menu scan (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/api/menu-import` | api | partial | 2026-12-29 | flag-independent | signed out; local test owner of Caffé Praha |

**Status:** partial

Evidence: **code** (`src/app/api/menu-import/route.ts`, `src/lib/menu-import/*`, `src/features/menu-import/schema.ts`) and **browser/HTTP** (local production builds, `next start` on port 3100 with all V2 flags on and 3101 with all off, local Supabase; requests sent with Node `fetch`, redirects not followed). Only requests that change nothing were sent: no valid cron secret, no webhook signature, no file upload, no event or Wi-Fi reveal for a real restaurant. The only rows written were rate-limit counters (`app.rate_limits`). Status note: the AI provider key is not set locally, so scanning stops at 503 "Menu scanning isn't set up yet."; file checks, limits and provider answers are from code.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/api/menu-import/route.ts` (POST multipart), `maxDuration` 60, 55 s deadline | code `:9-10` |
| Who can call it | owners and managers of the active restaurant, same origin | code `:24-26` |
| Responses | 200 `{ok:true, …draft, failed}` (`failed`: skipped files by their place in the upload); errors `{ok:false, error:<code>, message}` with 400, 403, 413, 415, 422, 429, 502, 503; all `no-store`; signed out → 303 to sign-in | code, HTTP |
| Limit | scans per restaurant per day: `MENU_IMPORT_DAILY_LIMIT` (default 10, 1-100), counted in the database by `menu_import_start` | code |

## 2. Purpose and journey

Read photos or a PDF of a menu with the AI provider into a draft the owner reviews; nothing is saved here (adding happens in `applyMenuImportAction`). Arrives from: `menu-scan-dialog.tsx` on `/dashboard/menu`.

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
| restaurantId | must equal the active restaurant | 403 `Switch to this restaurant and try again.` |
| files | up to 6; JPG, PNG, WebP or PDF; ≤ 4,000,000 bytes in total, a PDF ≤ 3,500,000 (`features/menu-import/schema.ts:12-30`) | 400 / 413 / 415 with the reader's message |

## 8. States

Checks run in this order; the first that fails answers.

| Check, in order | Result | Source |
|---|---|---|
| same-origin check: the `Origin` header must equal the app URL's origin or the request's own origin, a missing Origin fails (`src/lib/security/origin.ts`) | 403 `forbidden` / `Forbidden` | `:24`; HTTP |
| signed out | 303 to `/login?next=%2Fdashboard` | HTTP |
| not owner/manager | 403 `Only owners and managers can scan a menu.` | `:26` |
| provider not configured | 503 `Menu scanning isn't set up yet.` | `:27-28`; HTTP |
| form missing or another restaurant | 403 `Switch to this restaurant and try again.` | `:30-34` |
| file checks | 400 / 413 / 415 | `:36-42` |
| daily limit used | 429 `You've used today's menu scans. Try again tomorrow, or add items by hand.` | `:49-52` |
| run could not start | 503 `We couldn't start the scan. Please try again.` | `:53-54` |
| provider: not a menu / failed / timeout | 422 / 502 with the engine's message | `:76-81` |
| unexpected error | 502 `We couldn't read the menu. Please try again.` | `:82-84` |
| otherwise | 200 draft (categories, items, stats) | `:72-75` |

Local probes (2026-12-29):

| Request | Context | Status | Body | Headers |
|---|---|---|---|---|
| POST /api/menu-import | flags on, local test owner, no Origin | 403 | `{"ok":false,"error":"forbidden","message":"Forbidden"}` | cache-control: no-store |
| POST /api/menu-import | flags on, signed out, same Origin | 303 | (empty) | location: /login?next=%2Fdashboard |
| POST /api/menu-import | flags on, local test owner, same Origin | 503 | `{"ok":false,"error":"unavailable","message":"Menu scanning isn't set up yet."}` | cache-control: no-store |

## 9. Data in

Session and active restaurant; the uploaded files.

## 10. Data out and side effects

`menu_import_runs` row (started, then finished in `after()` with pages, items and an error code); the page images go to the DeepSeek API, PDFs by way of its file store (deleted after reading) (`lib/menu-import/provider.ts`). No menu rows.

## 11. Roles

Owners and managers.

## 12. Accessibility

not applicable (route handler, no UI)

## 13. Performance

10-40 s per scan; aborted at 55 s.

## 14. Tests

`tests/unit/menu-import.test.ts`, `tests/unit/menu-import-action.test.ts`.

## 15. Known issues and open questions

- Signed-out callers get a 303 redirect to the sign-in page instead of the JSON error shape the dialog expects (HTTP).
- The provider check (503) comes before the form is read, so a misconfigured server reports "isn't set up" even for bad input; harmless, but tests of the file checks need a key (code `:27-28`).
