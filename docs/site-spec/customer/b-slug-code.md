# Scan link /b/[slug]/[code] (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/b/[slug]/[code]` | customer | partial | 2026-12-18 | flag-independent | anonymous |

**Status:** partial

Evidence: **code** (`src/app/b/[slug]/[code]/route.ts`, `src/features/access-points/scan.ts`) and **browser** (local build, port 3100: an unknown code answered 302 → `/t-not-found` with `Cache-Control: no-store` and `X-Robots-Tag: noindex`, 09-pwa-and-caching.md and `public/t-not-found.md` state via-unknown-scan). Status note: the valid-code, lapsed and rate-limit branches are from code only.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/b/[slug]/[code]/route.ts` (GET) → `handleScan(request.url, code)` | code |
| Who can call it | anyone (printed QR codes and NFC tags) | code |
| Flags | none | code |
| Input | path segments `slug` (ignored for the lookup) and `code` | code |
| Responses | 302 → `/b/<slug>` or `/b/<slug>/menu` (the code's `destination`); 302 → `/t-not-found`; 302 → `/unavailable`; 429 "Too many requests"; 503 "Unavailable" (no service-role key); all with `no-store` and `noindex` | code `scan.ts:10, 23-61` |
| Rate limit | 120 per 60 s per hashed IP, **fails open** (a limiter error lets the scan through) | code `scan.ts:36-37` |
| Note | The code alone identifies the café: a stale or wrong slug still lands on the code's own café, never another (`scan.ts:17-19`). `/b/<slug>/menu` is a page and wins over this segment; codes are always 10 characters. | code |

## 2. Purpose and journey

Turn a printed code into the café's live page and count the scan. Arrives from: a phone camera or NFC tap. Exits: the café page or menu, `/t-not-found`, `/unavailable`.

## 3. Layout

not applicable (redirect only)

## 4. Style

not applicable

## 5. Copy

not applicable (plain-text bodies "Too many requests" and "Unavailable" only)

## 6. Controls

not applicable

## 7. Forms

not applicable

## 8. States

| Check, in order | Result | Source |
|---|---|---|
| code not 10 valid characters (`isValidCode`) | 302 `/t-not-found` | `scan.ts:28` |
| rate limit exceeded | 429 | `scan.ts:44` |
| code unknown, inactive, or café not active and published | 302 `/t-not-found` | `scan.ts:46-48`; browser (unknown code) |
| subscription not active | 302 `/unavailable` (codes recover when reactivated) | `scan.ts:50` |
| otherwise | scan recorded after the response, 302 to the destination | `scan.ts:52-60` |

## 9. Data in

`access_points` (id, destination, is_active) joined to `restaurants` (slug, id, status, is_published) by `code`, with the service-role client; `has_active_subscription`.

## 10. Data out and side effects

RPC `record_scan(p_access_point, p_session_hash)` in `after()` (increments `scan_count`, `last_scanned_at`, engagement event; the session hash is anonymous). Rate-limit row.

## 11. Roles

Anyone.

## 12. Accessibility

not applicable

## 13. Performance

Rate limit and lookup run in parallel; the scan insert runs after the redirect is sent (`scan.ts:33-57`).

## 14. Tests

`tests/e2e/qr.spec.ts` (scan links, unknown codes).

## 15. Known issues and open questions

- The scan rate limit fails open by design (`scan.ts:36`), so a limiter outage removes the limit (06-api-and-jobs.md).
