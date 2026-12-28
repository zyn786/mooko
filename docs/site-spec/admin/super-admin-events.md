# Super Admin: Event deliveries

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/super-admin/events` | admin | complete | 2026-12-29 | all V2 flags on (port 3100); `V2_EVENTS`: with it off the page is a 404 and the tab is hidden (state flags-off) | local test Super Admin `admin.check@example.test` (authenticator enrolled on the local database for this step; every admin capture uses an AAL2 session); local test owner of Caffé Praha (non-admin check); signed out |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/super-admin/events/page.tsx`; `ReplayButton` `src/features/events/components/replay-button.tsx`; `listProblemDeliveries`, `replayEventDelivery` (`src/lib/engines/events/admin.ts`) | code |
| Who can open it | signed out → the proxy redirects to `/login?next=…`; signed in without the `super_admin` role → 404 (`getAdminGate`, `src/features/super-admin/guard.ts:15-19`); admin whose session is not AAL2 → the two-factor screen replaces the page at the same address (`src/app/super-admin/layout.tsx:164-173`); `V2_EVENTS` off → 404 before the gate | code, browser |
| Query string | `status` = dead (default) or failed; `page` | code |
| Title | "Event deliveries · Mooko Admin" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Background event deliveries that failed (emails, pushes, other handlers), to replay once the cause is fixed. Primary action: "Replay".

|  |  |
|---|---|
| Arrives from | the Security tabs |
| Exits | the Security tabs |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| ADMIN | /super-admin | other |  |
| Overview | /super-admin | other |  |
| Restaurants | /super-admin/restaurants | other |  |
| Billing | /super-admin/payments | other |  |
| Platform settings | /super-admin/brand-page | other |  |
| Security | /super-admin/users | other |  |
| Restaurant dashboard | /dashboard | other |  |
| Admins | /super-admin/users | main |  |
| Audit log | /super-admin/audit-logs | main |  |
| Event deliveries | /super-admin/events | main |  |
| Dead 0 | /super-admin/events | main |  |
| Retrying 0 | /super-admin/events?status=failed | main |  |
| Find a restaurant | /super-admin/restaurants | header |  |

## 3. Layout

1. h1 "Security", "Background deliveries that failed: retry or skip them. Payloads hold ids and numbers only."; tabs.
2. Pills "Dead N" and "Retrying N" (mono counts).
3. "N deliveries · times in Pakistan time", then one card per delivery: the event type (mono, bold), "to <handler>" and the restaurant, "Replay" on the right; the last error in a grey mono box; "Attempts", "Event", "Last try", and "Next try" (retrying only).
4. Empty: "No dead deliveries" / "Deliveries land here after their last retry fails. Replay one once its cause is fixed."; "Nothing is retrying" / "Failed deliveries wait here between retries (1 min, 5 min, 30 min, 2 h, 12 h)."
5. Pagination "Newer" / "Older".

The admin shell (black top bar and drawer on phones, icon rail at 768-1023px, black sidebar with search from 1024px) and the access gate are described in `admin/super-admin.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 844px | none | sticky header 320×56px top 0px z30 | [default-320.webp](../screenshots/admin/events/default-320.webp) |
| 390px | 844px | none | sticky header 390×56px top 0px z30 | [default-390.webp](../screenshots/admin/events/default-390.webp) |
| 768px | 1024px | none | sticky aside 72×1024px top 0px zauto | [default-768.webp](../screenshots/admin/events/default-768.webp) |
| 1440px | 900px | none | sticky aside 256×900px top 0px zauto | [default-1440.webp](../screenshots/admin/events/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/56 | aside @0/900 |
| main @56/521 | nav "Super Admin" @116/228 |
| nav "Security" @183/44 | main @0/544 |
| nav "Delivery status" @251/48 | nav "Security" @130/44 |
|  | nav "Delivery status" @198/48 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "Overview", "Restaurants", "Billing", "Platform settings", "Restaurant dashboard", "Sign out".

Header controls by width:

| Width | Items in order (w×h px) |
|---|---|
| 320px | ADMIN → /super-admin (157×24); Find a restaurant → /super-admin/restaurants (44×44); Open menu (44×44) |
| 390px | ADMIN → /super-admin (157×24); Find a restaurant → /super-admin/restaurants (44×44); Open menu (44×44) |
| 768px | none |
| 1440px | none |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | ADMIN Security Background deliveries tha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| main | Security Background deliveries that fail | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 16px | none | 390×521 |
| h1 | Security | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| bodyText | Background deliveries that failed: retry | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| mutedText | Background deliveries that failed: retry | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| primaryButton | Dead 0 | Inter 15px/22px 500 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 1px solid #111111 (brand black / --foreground) | 3.35544e+07px | 0px 16px | none | 89×44 |
| outlineButton | Retrying 0 | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 16px | none | 111×44 |
| card | No dead deliveries Deliveries land here | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px dashed #E7E7E3 (--border) | 16px | 48px 24px | none | 350×238 |
| headerBar | ADMIN | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 0px | 0px | none | 390×56 |

Icons (lucide, rendered size, count at 390): search 20px ×1, menu 20px ×1, circle-check 24px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /_next/image?url=%2Ficons%2Ficon-192.png&w=96&q=75 |  | 0x0 | "" (decorative) | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 0x0 | "Mooko" | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 84x24 | "Mooko" | lazy |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (2). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- ADMIN

**main**

- Security
- Background deliveries that failed: retry or skip them. Payloads hold ids and numbers only.
- Admins
- Audit log
- Event deliveries
- Dead
- 0
- Retrying
- 0
- No dead deliveries
- Deliveries land here after their last retry fails. Replay one once its cause is fixed.

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- delivery
- · times in Pakistan time
- owner.signed_up
- to
- notification.onOwnerSignedUp
- · Spec Test Cafe
- Replay
- Spec test: email provider timed out (local)
- Attempts
- Event
- 19 Dec, 03:49
- Last try
- 29 Dec, 01:30
- stamp.earned
- notification.onStampEarned
- · Caffé Praha
- Spec test: push endpoint returned 503 (local)
- 19 Dec, 01:25
- 29 Dec, 02:25
- Next try
- 29 Dec, 02:55
- Nothing is retrying
- Failed deliveries wait here between retries (1 min, 5 min, 30 min, 2 h, 12 h).
- Error 404
- Page not found
- This link doesn't go anywhere. It may have been mistyped, or the page has moved.
- Go to
- Owner dashboard

**aria-labels**: `a: Super Admin overview`, `a: Find a restaurant`, `nav: Super Admin`, `a: Overview`, `a: Restaurants`, `a: Billing`, `a: Platform settings`, `a: Security`, `a: Restaurant dashboard`, `input: Quick search: restaurants`, `nav: Super Admin`, `a: Find a restaurant`, `button: Open menu`, `nav: Security`, `nav: Delivery status`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko", "Mooko"

**Placeholders**: q: Find a restaurant

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| ADMIN | link | header | always | navigates to `/super-admin` | 157×24 | 224×24 |
| Find a restaurant | link | header | always | navigates to `/super-admin/restaurants` | 44×44 | hidden |
| Open menu | button | header | always |  | 44×44 | hidden |
| Admins | link | main | always | navigates to `/super-admin/users` | 79×44 | 83×44 |
| Audit log | link | main | always | navigates to `/super-admin/audit-logs` | 89×44 | 93×44 |
| Event deliveries | link | main | always | navigates to `/super-admin/events` | 139×44 | 140×44 |
| Dead 0 | link | main | always | → `?status=dead\|failed` | 89×44 | 85×44 |
| Retrying 0 | link | main | always | → `?status=dead\|failed` | 111×44 | 107×44 |
| Quick search: restaurants | input (search) | other | 1440 only |  | hidden | 224×44 |
| Overview | link | other | 1440 only | navigates to `/super-admin` | hidden | 232×44 |
| Restaurants | link | other | 1440 only | navigates to `/super-admin/restaurants` | hidden | 232×44 |
| Billing | link | other | 1440 only | navigates to `/super-admin/payments` | hidden | 232×44 |
| Platform settings | link | other | 1440 only | navigates to `/super-admin/brand-page` | hidden | 232×44 |
| Security | link | other | 1440 only | navigates to `/super-admin/users` | hidden | 232×44 |
| Restaurant dashboard | link | other | 1440 only | navigates to `/dashboard` | hidden | 232×44 |
| Sign out | button | other | 1440 only |  | hidden | 232×44 |

Role required: Super Admin (AAL2). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /super-admin/events | Security | [default-320.webp](../screenshots/admin/events/default-320.webp), [default-390.webp](../screenshots/admin/events/default-390.webp), [default-768.webp](../screenshots/admin/events/default-768.webp), [default-1440.webp](../screenshots/admin/events/default-1440.webp) |
| dead | 320, 390, 768, 1440 | 200 /super-admin/events | Security | [dead-320.webp](../screenshots/admin/events/dead-320.webp), [dead-390.webp](../screenshots/admin/events/dead-390.webp), [dead-768.webp](../screenshots/admin/events/dead-768.webp), [dead-1440.webp](../screenshots/admin/events/dead-1440.webp) |
| retrying | 390, 1440 | 200 /super-admin/events?status=failed | Security | [retrying-390.webp](../screenshots/admin/events/retrying-390.webp), [retrying-1440.webp](../screenshots/admin/events/retrying-1440.webp) |
| retrying-empty | 390, 1440 | 200 /super-admin/events?status=failed | Security | [retrying-empty-390.webp](../screenshots/admin/events/retrying-empty-390.webp), [retrying-empty-1440.webp](../screenshots/admin/events/retrying-empty-1440.webp) |
| flags-off | 390, 1440 | 200 /super-admin/events | Page not found | [flags-off-390.webp](../screenshots/admin/events/flags-off-390.webp), [flags-off-1440.webp](../screenshots/admin/events/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| no dead deliveries | default | browser |
| dead delivery | one card with the error and 6 attempts (state dead, local values changed and put back) | browser |
| retrying | one card with "Next try" (state retrying) | browser |
| nothing retrying | state retrying-empty | browser |
| flags off | 404 (state flags-off) | browser |

## 9. Data in

`listProblemDeliveries({ status, page })` (`event_deliveries` joined to `events`: type, handler, restaurant name, attempts, last error, times).

## 10. Data out and side effects

`replayEventDelivery` (AAL2 admin; the engine resets the delivery to pending).

## 11. Roles

Super Admin only.

## 12. Accessibility

Heading order (390): h1 "Security".

Landmarks: header, main, nav "Security", nav "Delivery status".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | ADMIN | outline 1px #111111 @0.5 |
| 2 | a | Find a restaurant | outline 1px #111111 @0.5 |
| 3 | button | Open menu | outline 1px #111111 @0.5 |
| 4 | a | Admins | outline 1px #111111 @0.5 |
| 5 | a | Audit log | outline 1px #111111 @0.5 |
| 6 | a | Event deliveries | outline 1px #111111 @0.5 |
| 7 | a | Dead 0 | outline 1px #111111 @0.5 |
| 8 | a | Retrying 0 | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Background deliveries that failed: retry or skip t | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 600 | Admins | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Deliveries land here after their last retry fails. | 1 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 700 | ADMIN | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Security | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 600 | Event deliveries | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 15px / 500 | Dead 0 | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 500 | Retrying 0 | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 600 | No dead deliveries | 1 |

Controls under 44px in either dimension at 390: "ADMIN" 157×24 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states (rows with ids starting `5bec0000-` and "Spec test" text, or recorded values changed and put back after each capture). Nothing was saved through the page: error states send input the server refuses before any write, menus and selects were opened and closed. Local two-factor was switched on in `supabase/config.jsonc` for this step only and switched off again afterwards.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 164 ms on p "Background deliveries that failed: retry or skip them. Paylo"; 1440px 124 ms on p "Deliveries land here after their last retry fails. Replay on".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 1qhkq9j_jo1ux.js 70, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 2nmk3uxedle-9.js 25, 3l7xyu20gtf0k.js 13.

## 14. Tests

`supabase/tests/events_smoke.sql`, `tests/unit/events-engine.test.ts`, `tests/unit/events-api.test.ts`.

## 15. Known issues and open questions

- The description promises "retry or skip them", but the page has only "Replay"; there is no skip (code `events/page.tsx`).
- Replay has no confirmation; a replayed email or push is sent again to the guest or owner (code `replay-button.tsx`).
- With `V2_EVENTS` off the page shows "Page not found" with HTTP status 200 (see `admin/super-admin.md`) (browser, state flags-off).
