# /dashboard/orders/tables (legacy redirect)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/orders/tables` | owner | complete | 2026-12-19 | needs `V2_ORDERS` (off → 404) | local test owner; anonymous |

**Status:** complete

Evidence: **code** (`src/app/dashboard/orders/tables/page.tsx`) and **browser** (local build: request without following redirects, flags on port 3100 and off port 3101).

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/orders/tables/page.tsx`: `permanentRedirect("/dashboard/qr#tables")` after the flag check | code |
| Response | 308 Permanent Redirect, `Location: /dashboard/qr#tables` | browser (flags on) |

## 2. Purpose and journey

Keeps old bookmarks and printed instructions working after table management moved into QR & NFC ("UX audit Step 14" comment in the file). Arrives from: old links. Exits: `/dashboard/qr#tables`.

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
| flags on, signed in | 308 → `/dashboard/qr#tables` | browser |
| flags off | 404 | browser |
| anonymous | 307 → `/login?next=%2Fdashboard%2Forders%2Ftables` | browser |

## 9. Data in

not applicable

## 10. Data out and side effects

not applicable (writes nothing)

## 11. Roles

The dashboard layout requires a session first (anonymous: 307 → `/login?next=%2Fdashboard%2Forders%2Ftables`, browser). Any signed-in member is redirected; the target page applies its own role check.

## 12. Accessibility

not applicable

## 13. Performance

One request; the redirect is a real HTTP 308.

## 14. Tests

None found for this route.

## 15. Known issues and open questions

None found.
