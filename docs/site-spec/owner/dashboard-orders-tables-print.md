# /dashboard/orders/tables/print (legacy redirect)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/orders/tables/print` | owner | complete | 2026-12-19 | needs `V2_ORDERS` (off → 404) | local test owner; anonymous |

**Status:** complete

Evidence: **code** (`src/app/dashboard/orders/tables/print/page.tsx`) and **browser** (local build: request without following redirects, flags on port 3100 and off port 3101).

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/orders/tables/print/page.tsx`: reads `?branch`; a valid uuid is passed on, anything else becomes `all`; `permanentRedirect("/dashboard/qr/print?tables=<branch|all>")` | code |
| Response | **200** with `<meta http-equiv="refresh" content="0;url=/dashboard/qr/print?tables=all"/>` in a streamed page titled "Dashboard · Mooko" (the redirect is thrown after the dashboard layout started streaming, so it cannot be an HTTP status) | browser (flags on) |
| Browser result | ends on `/dashboard/qr/print?tables=all`, h1 "Print table tags", after about 1 s | browser |

## 2. Purpose and journey

Keeps old bookmarks and printed instructions working after table management moved into QR & NFC ("UX audit Step 14" comment in the file). Arrives from: old links. Exits: `/dashboard/qr/print?tables=<branch id|all>`.

## 3. Layout

not applicable (redirect only; nothing renders)

## 4. Style

not applicable

## 5. Copy

not applicable

## 6. Controls

not applicable

## 7. Forms

not applicable

## 8. States

| State | What happens | Source |
|---|---|---|
| flags on, signed in, no or bad `branch` | 200 + meta refresh → `/dashboard/qr/print?tables=all` | browser |
| flags on, valid `branch` uuid | → `/dashboard/qr/print?tables=<uuid>` | code |
| flags off | 404 | browser |
| anonymous | 307 → `/login?next=…` | browser |

## 9. Data in

`searchParams.branch` only.

## 10. Data out and side effects

not applicable (writes nothing)

## 11. Roles

The dashboard layout requires a session first (anonymous: 307 → `/login?next=%2Fdashboard%2Forders%2Ftables`, browser). Any signed-in member is redirected; the target page applies its own role check.

## 12. Accessibility

not applicable

## 13. Performance

One full dashboard shell is streamed before the client follows the meta refresh (about 1 s locally).

## 14. Tests

None found for this route.

## 15. Known issues and open questions

- Not a real 308: the route answers 200 and redirects with a meta refresh, so the "permanent" redirect is invisible to anything that does not run the page (browser).
- It sends `tables=all`, which the print page does not recognise; it falls back to the first branch (see `dashboard-qr-print.md`).
