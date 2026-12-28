# Super Admin: Audit log

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/super-admin/audit-logs` | admin | complete | 2026-12-29 | all V2 flags on (port 3100); no flag | local test Super Admin `admin.check@example.test` (authenticator enrolled on the local database for this step; every admin capture uses an AAL2 session); local test owner of Caffé Praha (non-admin check); signed out |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/super-admin/audit-logs/page.tsx`; table `src/features/super-admin/components/audit-table.tsx`; labels `src/features/super-admin/audit-labels.ts` | code |
| Who can open it | signed out → the proxy redirects to `/login?next=…`; signed in without the `super_admin` role → 404 (`getAdminGate`, `src/features/super-admin/guard.ts:15-19`); admin whose session is not AAL2 → the two-factor screen replaces the page at the same address (`src/app/super-admin/layout.tsx:164-173`) | code |
| Query string | `action` = "" (all), restaurant., member., menu, payment, subscription., plan., business_category., admin.; `auto=hide`; `restaurant=<uuid>`; `request=<uuid>`; `page` | code |
| Title | "Audit log · Mooko Admin" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

The append-only record of sensitive actions, to answer "who changed what, when". Primary action: filter.

|  |  |
|---|---|
| Arrives from | the Security tabs, "Full audit log" on the Overview, "Full audit log for <name>" on a restaurant |
| Exits | "Show all restaurants" / "Show all entries", an entry's restaurant → `/super-admin/restaurants/<id>`, its "ref <8 chars>" link → `?request=<id>` (every entry from that one action) |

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
| All | /super-admin/audit-logs | main |  |
| Restaurants | /super-admin/audit-logs?action=restaurant. | main |  |
| Team | /super-admin/audit-logs?action=member. | main |  |
| Menu | /super-admin/audit-logs?action=menu | main |  |
| Payments | /super-admin/audit-logs?action=payment | main |  |
| Subscriptions | /super-admin/audit-logs?action=subscription. | main |  |
| Plans | /super-admin/audit-logs?action=plan. | main |  |
| Categories | /super-admin/audit-logs?action=business_category. | main |  |
| Admins | /super-admin/audit-logs?action=admin. | main |  |
| Hide automatic | /super-admin/audit-logs?auto=hide | main |  |
| Bc Cafe | /super-admin/restaurants/<uuid> | main |  |
| Chai Adda | /super-admin/restaurants/<uuid> | main |  |
| Bc Cafe | /super-admin/restaurants/<uuid> | main |  |
| Bc Cafe | /super-admin/restaurants/<uuid> | main |  |
| Caffé Praha | /super-admin/restaurants/<uuid> | main |  |
| Older | /super-admin/audit-logs?page=2 | main |  |
| Find a restaurant | /super-admin/restaurants | header |  |

## 3. Layout

1. h1 "Security", "Append-only record of sensitive actions. Entries can't be edited or deleted."; tabs.
2. With `restaurant` or `request`: a lime pill "One restaurant: <name>" / "One request: <8 chars>" and "Show all …".
3. Area pills: All, Restaurants, Team, Menu, Payments, Subscriptions, Plans, Categories, Admins; a divider; dashed "Hide automatic" (title: "Entries recorded by the database or a scheduled job, with no person behind them").
4. "N entries · times in Pakistan time".
5. Entries grouped by day ("TODAY · TUE, 29 DEC 2026 · N entries"): label (e.g. "Subscription updated"), restaurant, time, what changed ("Changed custom limits"), the actor or "Automatic", and the raw action code.
6. Pagination "Newer" / "Older".

The admin shell (black top bar and drawer on phones, icon rail at 768-1023px, black sidebar with search from 1024px) and the access gate are described in `admin/super-admin.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 7646px | none | sticky header 320×56px top 0px z30 | [default-320.webp](../screenshots/admin/audit-logs/default-320.webp) |
| 390px | 6428px | none | sticky header 390×56px top 0px z30 | [default-390.webp](../screenshots/admin/audit-logs/default-390.webp) |
| 768px | 4510px | none | sticky aside 72×1024px top 0px zauto | [default-768.webp](../screenshots/admin/audit-logs/default-768.webp) |
| 1440px | 4525px | none | sticky aside 256×900px top 0px zauto | [default-1440.webp](../screenshots/admin/audit-logs/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/56 | aside @0/900 |
| main @56/6372 | nav "Super Admin" @116/228 |
| nav "Security" @183/44 | main @0/4525 |
| nav "Filter by area" @251/48 | nav "Security" @130/44 |
| section "Today · Tue, 29 Dec 2026" @357/5987 | nav "Filter by area" @198/48 |
| nav "Pagination" @6368/44 | section "Today · Tue, 29 Dec 2026" @302/4115 |
|  | nav "Pagination" @4441/44 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "Overview", "Billing", "Platform settings", "Restaurant dashboard", "Sign out".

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
| body | ADMIN Security Append-only record of sen | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×6428 |
| main | Security Append-only record of sensitive | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 16px | none | 390×6372 |
| h1 | Security | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | Today · Tue, 29 Dec 2026 50 entries | Plus Jakarta Sans 13px/19.5px 600 ls -0.325px | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×20 |
| bodyText | Append-only record of sensitive actions. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| mutedText | Append-only record of sensitive actions. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| primaryButton | All | Inter 15px/22px 500 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 1px solid #111111 (brand black / --foreground) | 3.35544e+07px | 0px 16px | none | 52×44 |
| outlineButton | Restaurants | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 16px | none | 119×44 |
| textLink | Bc Cafe | Inter 13px/18px 500 (1440: 12px/16px) | #111111 (brand black / --foreground) | #F0F0ED (soft / --muted) | none | 3.35544e+07px | 2px 8px | none | 81×22 |
| headerBar | ADMIN | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 0px | 0px | none | 390×56 |

Icons (lucide, rendered size, count at 390): search 20px ×1, menu 20px ×1, receipt-text 16px ×30, store 12px ×41, credit-card 16px ×20, chevron-right 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /_next/image?url=%2Ficons%2Ficon-192.png&w=96&q=75 |  | 0x0 | "" (decorative) | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 0x0 | "Mooko" | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 84x24 | "Mooko" | lazy |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (3). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- ADMIN

**main**

- Security
- Append-only record of sensitive actions. Entries can't be edited or deleted.
- Admins
- Audit log
- Event deliveries
- All
- Restaurants
- Team
- Menu
- Payments
- Subscriptions
- Plans
- Categories
- Admins
- Hide automatic
- 185 entries · times in Pakistan time
- Today · Tue, 29 Dec 2026
- 50 entries
- Payment record created
- Bc Cafe
- 02:25
- Automatic
- ·
- payment.insert
- Payment record created
- Chai Adda
- 02:25
- Automatic
- ·
- payment.insert
- Payment record created
- Bc Cafe
- 02:25
- Automatic
- ·
- payment.insert
- Payment method added
- 02:25
- Automatic
- ·
- payment_method.insert
- Payment method added
- 02:23
- Automatic
- ·
- payment_method.insert
- Payment record created
- Bc Cafe
- 02:22
- Automatic
- ·
- payment.insert
- Payment record created
- Chai Adda
- 02:22
- Automatic
- ·
- payment.insert
- Payment record created
- Bc Cafe
- 02:22
- Automatic
- ·
- payment.insert
- Payment method added
- 02:22
- Automatic
- ·
- payment_method.insert
- Payment record created
- Bc Cafe
- 02:22
- Automatic
- ·
- payment.insert
- Payment record created
- Chai Adda
- 02:22
- Automatic
- ·
- payment.insert
- Payment record created
- Bc Cafe
- 02:22
- Automatic
- ·
- payment.insert
- Payment method added
- 02:22
- Automatic
- ·
- payment_method.insert
- Payment record created
- Bc Cafe
- 02:22
- Automatic
- ·
- payment.insert
- Payment record created
- Chai Adda
- 02:22
- Automatic
- ·
- payment.insert
- Payment record created
- Bc Cafe
- 02:22
- Automatic
- ·
- payment.insert
- Payment method added
- 02:22
- Automatic
- ·
- payment_method.insert
- Payment record created
- Bc Cafe
- 02:22
- Automatic
- ·
- payment.insert
- Payment record created
- Chai Adda
- 02:22
- Automatic
- ·
- payment.insert
- Payment record created
- Bc Cafe
- 02:22
- Automatic
- ·
- payment.insert
- Payment method added
- 02:22
- Automatic
- ·
- payment_method.insert
- Payment record created
- Bc Cafe
- 02:20
- Automatic
- ·
- payment.insert
- Payment record created
- Chai Adda
- 02:20
- Automatic
- ·
- payment.insert
- Payment record created
- Bc Cafe
- 02:20
- Automatic
- ·
- payment.insert
- Payment method added
- 02:20
- Automatic
- ·
- payment_method.insert
- Subscription updated
- Bc Cafe
- 02:17
- Changed status
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 02:17
- Changed trial end
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 02:17
- Changed status
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 02:17
- Changed trial end
- Automatic
- ·
- subscription.update
- Payment record created
- Bc Cafe
- 02:17
- Automatic
- ·
- payment.insert
- Payment method added
- 02:17
- Automatic
- ·
- payment_method.insert
- Subscription updated
- Bc Cafe
- 02:15
- Changed status
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 02:15
- Changed trial end
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 02:14
- Changed status
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 02:14
- Changed trial end
- Automatic
- ·
- subscription.update
- Payment record created
- Bc Cafe
- 02:14
- Automatic
- ·
- payment.insert
- Payment method added
- 02:14
- Automatic
- ·
- payment_method.insert
- Subscription updated
- Caffé Praha
- 01:25
- Changed custom limits
- Automatic
- ·
- subscription.update
- Subscription updated
- Caffé Praha
- 01:25
- Changed custom limits
- Automatic
- ·
- subscription.update
- Subscription updated
- Caffé Praha
- 01:22
- Changed custom limits
- Automatic
- ·
- subscription.update
- Subscription updated
- Caffé Praha
- 01:22
- Changed custom limits
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 01:18
- Changed status
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 01:18
- Changed status
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 01:18
- Changed status
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 01:17
- Changed status
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 01:17
- Changed status, paid until, price snapshot minor, price snapshot currency
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 01:17
- Changed status, paid until, price snapshot minor, price snapshot currency
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 01:17
- Changed status, paid until, price snapshot minor, price snapshot currency
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 01:17
- Changed status, paid until, price snapshot minor, price snapshot currency
- Automatic
- ·
- subscription.update
- Payment record created
- Bc Cafe
- 01:17
- Automatic
- ·
- payment.insert
- Page 1 of 4
- Older

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- 43
- 01:16
- 00:58
- 62
- Sat, 19 Dec 2026
- 14
- Restaurant registered
- Spec Test Cafe
- 03:49
- /spec-test-cafe
- spec.reg@example.test
- restaurant.register
- Request reference
- ref
- d6766d80
- Subscription added
- subscription.insert
- Order table removed
- 03:12
- praha.owner@example.test
- order_table.delete
- 7fd1c714
- Order table created
- 03:11
- order_table.create
- 4a9291de
- Menu item availability changed
- 01:26
- pin-<uuid>@staff.mooko.invalid
- menu_item.availability
- 3a322d57
- e4caf4f9
- 00:53
- 95165884
- 8ff9440c
- c52b4044
- 1b29d309
- 782cdfa1
- 13ba7a24
- 3be1643c
- 2dfb2a3a
- Fri, 18 Dec 2026
- 12
- Counter staff added
- 04:07
- member.pin_staff_add
- 9b8b5b0a
- Counter device registered
- device.register
- 84d9e0f3
- Loyalty program saved
- 04:06
- loyalty_program.save
- 02:57
- 2718e1b0
- b1b2d137
- 02:39
- pin-<uuid>@staff.mooko.invalid
- 1d748e42
- 0a44dd1c
- a65ce2ec
- 2059cd60
- 02:36
- 573c634c
- 02:33
- 413d91f6
- 18aa8611
- Thu, 17 Dec 2026
- 24
- 22:23
- ea759202
- 22:22
- 34e5a7d4
- 17:00
- pin-<uuid>@staff.mooko.invalid
- 7eebae05
- 935587a4
- 28d72b18
- 44e61989
- 1f75f07b

**aria-labels**: `a: Super Admin overview`, `a: Find a restaurant`, `nav: Super Admin`, `a: Overview`, `a: Restaurants`, `a: Billing`, `a: Platform settings`, `a: Security`, `a: Restaurant dashboard`, `input: Quick search: restaurants`, `nav: Super Admin`, `a: Find a restaurant`, `button: Open menu`, `nav: Security`, `nav: Filter by area`, `section: Today · Tue, 29 Dec 2026`, `nav: Pagination`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko", "Mooko"

**Placeholders**: q: Find a restaurant

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| ADMIN | link | header | always | navigates to `/super-admin` | 157×24 | 224×24 |
| Find a restaurant | link | header | always | navigates to `/super-admin/restaurants` | 44×44 | hidden |
| Open menu | button | header | always |  | 44×44 | hidden |
| Admins | link | main | always | area filter → `?action=…` | 79×44 | 83×44 |
| Audit log | link | main | always | navigates to `/super-admin/audit-logs` | 89×44 | 93×44 |
| Event deliveries | link | main | always | navigates to `/super-admin/events` | 139×44 | 140×44 |
| All | link | main | always | area filter → `?action=…` | 52×44 | 51×44 |
| Restaurants | link | main | always | area filter → `?action=…` | 119×44 | 114×44 |
| Team | link | main | always | area filter → `?action=…` | 73×44 | 71×44 |
| Menu | link | main | always | area filter → `?action=…` | 75×44 | 72×44 |
| Payments | link | main | always | area filter → `?action=…` | 105×44 | 100×44 |
| Subscriptions | link | main | always | area filter → `?action=…` | 133×44 | 126×44 |
| Plans | link | main | always | area filter → `?action=…` | 73×44 | 70×44 |
| Categories | link | main | always | area filter → `?action=…` | 112×44 | 107×44 |
| Admins | link | main | always | area filter → `?action=…` | 88×44 | 84×44 |
| Hide automatic | link | main | always | toggles `?auto=hide` | 142×44 | 135×44 |
| Bc Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 81×22 | 77×20 |
| Chai Adda | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 96×22 | 91×20 |
| Bc Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 81×22 | 77×20 |
| Bc Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 81×22 | 77×20 |
| Caffé Praha | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 105×22 | 99×20 |
| Older | link | main | always | pagination | 92×44 | 87×44 |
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
| default | 320, 390, 768, 1440 | /super-admin/audit-logs | Security | [default-320.webp](../screenshots/admin/audit-logs/default-320.webp), [default-390.webp](../screenshots/admin/audit-logs/default-390.webp), [default-768.webp](../screenshots/admin/audit-logs/default-768.webp), [default-1440.webp](../screenshots/admin/audit-logs/default-1440.webp) |
| payments | 390, 1440 | 200 /super-admin/audit-logs?action=payment | Security | [payments-390.webp](../screenshots/admin/audit-logs/payments-390.webp), [payments-1440.webp](../screenshots/admin/audit-logs/payments-1440.webp) |
| hide-automatic | 390, 1440 | 200 /super-admin/audit-logs?auto=hide | Security | [hide-automatic-390.webp](../screenshots/admin/audit-logs/hide-automatic-390.webp), [hide-automatic-1440.webp](../screenshots/admin/audit-logs/hide-automatic-1440.webp) |
| one-restaurant | 390, 1440 | 200 /super-admin/audit-logs?restaurant=<uuid> | Security | [one-restaurant-390.webp](../screenshots/admin/audit-logs/one-restaurant-390.webp), [one-restaurant-1440.webp](../screenshots/admin/audit-logs/one-restaurant-1440.webp) |
| page-2 | 390, 1440 | 200 /super-admin/audit-logs?page=2 | Security | [page-2-390.webp](../screenshots/admin/audit-logs/page-2-390.webp), [page-2-1440.webp](../screenshots/admin/audit-logs/page-2-1440.webp) |

| State | What shows | Source |
|---|---|---|
| default | 148 local entries, newest first (most are automatic entries from earlier local spec states) | browser |
| payments area | state payments | browser |
| hide automatic | state hide-automatic | browser |
| one restaurant | lime pill "One restaurant: Caffé Praha" (state one-restaurant) | browser |
| page 2 | "Newer" and "Older" (state page-2) | browser |

## 9. Data in

`getAuditLog({ page, action, restaurantId, requestId, hideAutomatic })` (`audit_logs` with actor and restaurant names; RLS: Super Admins).

## 10. Data out and side effects

Nothing. The table cannot be changed from the app or by the database roles the app uses.

## 11. Roles

Super Admin only.

## 12. Accessibility

Heading order (390): h1 "Security" → h2 "Today · Tue, 29 Dec 2026 50 entries".

Landmarks: header, main, nav "Security", nav "Filter by area", section "Today · Tue, 29 Dec 2026", nav "Pagination".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | ADMIN | outline 1px #111111 @0.5 |
| 2 | a | Find a restaurant | outline 1px #111111 @0.5 |
| 3 | button | Open menu | outline 1px #111111 @0.5 |
| 4 | a | Admins | outline 1px #111111 @0.5 |
| 5 | a | Audit log | outline 1px #111111 @0.5 |
| 6 | a | Event deliveries | outline 1px #111111 @0.5 |
| 7 | a | All | outline 1px #111111 @0.5 |
| 8 | a | Restaurants | outline 1px #111111 @0.5 |
| 9 | a | Team | outline 1px #111111 @0.5 |
| 10 | a | Menu | outline 1px #111111 @0.5 |
| 11 | a | Payments | outline 1px #111111 @0.5 |
| 12 | a | Subscriptions | outline 1px #111111 @0.5 |
| 13 | a | Plans | outline 1px #111111 @0.5 |
| 14 | a | Categories | outline 1px #111111 @0.5 |
| 15 | a | Admins | outline 1px #111111 @0.5 |
| 16 | a | Hide automatic | outline 1px #111111 @0.5 |
| 17 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 18 | a | Chai Adda | outline 1px #111111 @0.5 |
| 19 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 20 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 21 | a | Chai Adda | outline 1px #111111 @0.5 |
| 22 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 23 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 24 | a | Chai Adda | outline 1px #111111 @0.5 |
| 25 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 26 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 27 | a | Chai Adda | outline 1px #111111 @0.5 |
| 28 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 29 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 30 | a | Chai Adda | outline 1px #111111 @0.5 |
| 31 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 32 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 33 | a | Chai Adda | outline 1px #111111 @0.5 |
| 34 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 35 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 36 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 37 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 38 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 39 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 40 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 41 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 42 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 43 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 44 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 45 | a | Caffé Praha | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Append-only record of sensitive actions. Entries c | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 600 | Admins | 2 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | 185 entries · times in Pakistan time | 2 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 600 | Today · Tue, 29 Dec 2026 | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 500 | 50 entries | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | 02:25 | 150 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Changed status | 20 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 700 | ADMIN | 1 |
| 16.54 | yes | #111111 (brand black / --foreground) | #F0F0ED (soft / --muted) | 13px / 500 | Bc Cafe | 41 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Security | 1 |

Controls under 44px in either dimension at 390: "ADMIN" 157×24, "Bc Cafe" 81×22, "Chai Adda" 96×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Chai Adda" 96×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Chai Adda" 96×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Chai Adda" 96×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Chai Adda" 96×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Chai Adda" 96×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Caffé Praha" 105×22, "Caffé Praha" 105×22, "Caffé Praha" 105×22, "Caffé Praha" 105×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states (rows with ids starting `5bec0000-` and "Spec test" text, or recorded values changed and put back after each capture). Nothing was saved through the page: error states send input the server refuses before any write, menus and selects were opened and closed. Local two-factor was switched on in `supabase/config.jsonc` for this step only and switched off again afterwards.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 144 ms on p "Append-only record of sensitive actions. Entries can't be ed"; 1440px 184 ms on p "Append-only record of sensitive actions. Entries can't be ed".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 1qhkq9j_jo1ux.js 70, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 1d5mkuhq46e-o.js 27, 2nmk3uxedle-9.js 25.

## 14. Tests

`tests/e2e/super-admin.spec.ts` (manual billing test checks the audit entries), `supabase/tests/rls_foundation_smoke.sql`.

## 15. Known issues and open questions

- "Show all restaurants" / "Show all entries" link to the bare page, so they also drop the chosen area and "Hide automatic" (code `audit-logs/page.tsx`).
