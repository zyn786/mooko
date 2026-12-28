# Super Admin: Subscriptions

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/super-admin/subscriptions` | admin | complete | 2026-12-29 | all V2 flags on (port 3100); no flag | local test Super Admin `admin.check@example.test` (authenticator enrolled on the local database for this step; every admin capture uses an AAL2 session); local test owner of Caffé Praha (non-admin check); signed out |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/super-admin/subscriptions/page.tsx`; query `listSubscriptionsForAdmin` | code |
| Who can open it | signed out → the proxy redirects to `/login?next=…`; signed in without the `super_admin` role → 404 (`getAdminGate`, `src/features/super-admin/guard.ts:15-19`); admin whose session is not AAL2 → the two-factor screen replaces the page at the same address (`src/app/super-admin/layout.tsx:164-173`) | code |
| Query string | `status` = current (default: trialing, active, past due, suspended), all, trialing, active, past_due, suspended, cancelled, expired; `page` | code |
| Title | "Subscriptions · Mooko Admin" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Every restaurant's plan and trial in one list, to see who pays, who is on trial and when each ends. Primary action: open a restaurant's Plan tab.

|  |  |
|---|---|
| Arrives from | the Billing tabs, "All subscriptions" on the Overview |
| Exits | a row or card → `/super-admin/restaurants/<id>?tab=plan` |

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
| Payments | /super-admin/payments | main |  |
| Payment methods | /super-admin/payment-settings | main |  |
| Subscriptions | /super-admin/subscriptions | main |  |
| Plans | /super-admin/plans | main |  |
| Current | /super-admin/subscriptions | main |  |
| All | /super-admin/subscriptions?status=all | main |  |
| Trial | /super-admin/subscriptions?status=trialing | main |  |
| Active | /super-admin/subscriptions?status=active | main |  |
| Past due | /super-admin/subscriptions?status=past_due | main |  |
| Suspended | /super-admin/subscriptions?status=suspended | main |  |
| Cancelled | /super-admin/subscriptions?status=cancelled | main |  |
| Expired | /super-admin/subscriptions?status=expired | main |  |
| Spec Test Cafe | /super-admin/restaurants/<uuid>?tab=plan | main |  |
| Chai Adda | /super-admin/restaurants/<uuid>?tab=plan | main |  |
| Chai Adda | /super-admin/restaurants/<uuid>?tab=plan | main |  |
| Bc Cafe | /super-admin/restaurants/<uuid>?tab=plan | main |  |
| Bc Cafe | /super-admin/restaurants/<uuid>?tab=plan | main |  |
| Bc Cafe | /super-admin/restaurants/<uuid>?tab=plan | main |  |
| Bc Cafe | /super-admin/restaurants/<uuid>?tab=plan | main |  |
| Bc Cafe | /super-admin/restaurants/<uuid>?tab=plan | main |  |
| Caffé Praha | /super-admin/restaurants/<uuid>?tab=plan | main |  |
| Find a restaurant | /super-admin/restaurants | header |  |

## 3. Layout

1. h1 "Billing", "Every restaurant's plan and trial."; Billing tabs.
2. Filter pills: Current, All, Trial, Active, Past due, Suspended, Cancelled, Expired.
3. Phones: one card per subscription (restaurant, status badge, "plan · PKR price / period", the end line, owner email and last payment). From 768px a table: Restaurant (+ owner email and note), Registered (from 1280px), Plan (+ price / period), Status, Ends ("Trial ends …", "Paid through …", "No expiry"), Last payment (from 1024px).
4. Empty: "No subscriptions here" / "Assign a plan from a restaurant's page."

The admin shell (black top bar and drawer on phones, icon rail at 768-1023px, black sidebar with search from 1024px) and the access gate are described in `admin/super-admin.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 1676px | none | sticky header 320×56px top 0px z30 | [default-320.webp](../screenshots/admin/subscriptions/default-320.webp) |
| 390px | 1676px | none | sticky header 390×56px top 0px z30 | [default-390.webp](../screenshots/admin/subscriptions/default-390.webp) |
| 768px | 1024px | none | sticky aside 72×1024px top 0px zauto | [default-768.webp](../screenshots/admin/subscriptions/default-768.webp) |
| 1440px | 900px | none | sticky aside 256×900px top 0px zauto | [default-1440.webp](../screenshots/admin/subscriptions/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/56 | aside @0/900 |
| main @56/1620 | nav "Super Admin" @116/228 |
| nav "Billing" @159/44 | main @0/893 |
| nav "Filter by status" @227/44 | nav "Billing" @130/44 |
|  | nav "Filter by status" @198/44 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "Overview", "Restaurants", "Platform settings", "Security", "Restaurant dashboard", "Sign out", "Restaurant", "Registered", "Plan", "Status", "Ends", "Last payment", "19 Dec 2026", "17 Dec 2026", "1 Dec 2026".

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
| body | ADMIN Billing Every restaurant's plan an | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1676 |
| main | Billing Every restaurant's plan and tria | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 16px | none | 390×1620 |
| h1 | Billing | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| bodyText | Every restaurant's plan and trial. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| mutedText | Every restaurant's plan and trial. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| primaryButton | Current | Inter 15px/22px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 3.35544e+07px | 0px 16px | none | 87×44 |
| outlineButton | All | Inter 15px/22px 600 (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 16px | none | 53×44 |
| card | Spec Test Cafe Trial Starter · PKR 1,499 | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 16px | none | 350×141 |
| headerBar | ADMIN | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 0px | 0px | none | 390×56 |
| badge | Trial | Inter 13px/18px 500 (1440: 12px/16px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 2px 8px | none | 45×24 |

Icons (lucide, rendered size, count at 390): search 20px ×1, menu 20px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /_next/image?url=%2Ficons%2Ficon-192.png&w=96&q=75 |  | 0x0 | "" (decorative) | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 0x0 | "Mooko" | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 84x24 | "Mooko" | lazy |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (10); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (9). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- ADMIN

**main**

- Billing
- Every restaurant's plan and trial.
- Payments
- Payment methods
- Subscriptions
- Plans
- Current
- All
- Trial
- Active
- Past due
- Suspended
- Cancelled
- Expired
- Spec Test Cafe
- Trial
- Starter · PKR 1,499 / monthly
- Trial ends 18 Jan 2027
- spec.reg@example.test
- Chai Adda
- Trial
- Starter · PKR 1,499 / monthly
- Trial ends 16 Jan 2027
- audit-owner-1797458327910@t.mooko
- Chai Adda
- Trial
- Starter · PKR 1,499 / monthly
- Trial ends 16 Jan 2027
- audit-owner-1797458192440@t.mooko
- Bc Cafe
- Trial
- Starter · PKR 1,499 / monthly
- Trial ends 16 Jan 2027
- bc-owner-1797453023889@t.mooko
- Bc Cafe
- Trial
- Starter · PKR 1,499 / monthly
- Trial ends 16 Jan 2027
- bc-owner-1797452988745@t.mooko
- Bc Cafe
- Trial
- Starter · PKR 1,499 / monthly
- Trial ends 16 Jan 2027
- bc-owner-1797452795860@t.mooko
- Bc Cafe
- Trial
- Starter · PKR 1,499 / monthly
- Trial ends 16 Jan 2027
- bc-owner-1797452388923@t.mooko
- Bc Cafe
- Trial
- Starter · PKR 1,499 / monthly
- Trial ends 16 Jan 2027
- bc-owner-1797451831912@t.mooko
- Caffé Praha
- Active
- Growth · PKR 2,999 / monthly
- No expiry
- praha.owner@example.test

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- No subscriptions here
- Assign a plan from a restaurant's page.
- · last paid PKR 1,499
- 27 Dec 2026

**aria-labels**: `a: Super Admin overview`, `a: Find a restaurant`, `nav: Super Admin`, `a: Overview`, `a: Restaurants`, `a: Billing`, `a: Platform settings`, `a: Security`, `a: Restaurant dashboard`, `input: Quick search: restaurants`, `nav: Super Admin`, `a: Find a restaurant`, `button: Open menu`, `nav: Billing`, `nav: Filter by status`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko", "Mooko"

**Placeholders**: q: Find a restaurant

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| ADMIN | link | header | always | navigates to `/super-admin` | 157×24 | 224×24 |
| Find a restaurant | link | header | always | navigates to `/super-admin/restaurants` | 44×44 | hidden |
| Open menu | button | header | always |  | 44×44 | hidden |
| Payments | link | main | always | navigates to `/super-admin/payments` | 96×44 | 99×44 |
| Payment methods | link | main | always | navigates to `/super-admin/payment-settings` | 155×44 | 154×44 |
| Subscriptions | link | main | always | navigates to `/super-admin/subscriptions` | 124×44 | 126×44 |
| Plans | link | main | always | navigates to `/super-admin/plans` | 64×44 | 69×44 |
| Current | link | main | always | filter → `?status=…` | 87×44 | 84×44 |
| All | link | main | always | filter → `?status=…` | 53×44 | 52×44 |
| Trial | link | main | always | filter → `?status=…` | 66×44 | 63×44 |
| Active | link | main | always | filter → `?status=…` | 80×44 | 77×44 |
| Past due | link | main | always | filter → `?status=…` | 97×44 | 93×44 |
| Suspended | link | main | always | filter → `?status=…` | 116×44 | 111×44 |
| Cancelled | link | main | always | filter → `?status=…` | 107×44 | 102×44 |
| Expired | link | main | always | filter → `?status=…` | 89×44 | 85×44 |
| Spec Test Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>?tab=plan` | 115×24 | 118×20 |
| Chai Adda | link | main | always | navigates to `/super-admin/restaurants/<uuid>?tab=plan` | 79×24 | 118×20 |
| Chai Adda | link | main | always | navigates to `/super-admin/restaurants/<uuid>?tab=plan` | 79×24 | 118×20 |
| Bc Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>?tab=plan` | 61×24 | 118×20 |
| Bc Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>?tab=plan` | 61×24 | 118×20 |
| Bc Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>?tab=plan` | 61×24 | 118×20 |
| Bc Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>?tab=plan` | 61×24 | 118×20 |
| Bc Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>?tab=plan` | 61×24 | 118×20 |
| Caffé Praha | link | main | always | navigates to `/super-admin/restaurants/<uuid>?tab=plan` | 90×24 | 118×20 |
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
| default | 320, 390, 768, 1440 | /super-admin/subscriptions | Billing | [default-320.webp](../screenshots/admin/subscriptions/default-320.webp), [default-390.webp](../screenshots/admin/subscriptions/default-390.webp), [default-768.webp](../screenshots/admin/subscriptions/default-768.webp), [default-1440.webp](../screenshots/admin/subscriptions/default-1440.webp) |
| all | 390, 1440 | 200 /super-admin/subscriptions?status=all | Billing | [all-390.webp](../screenshots/admin/subscriptions/all-390.webp), [all-1440.webp](../screenshots/admin/subscriptions/all-1440.webp) |
| past-due-empty | 390, 1440 | 200 /super-admin/subscriptions?status=past_due | Billing | [past-due-empty-390.webp](../screenshots/admin/subscriptions/past-due-empty-390.webp), [past-due-empty-1440.webp](../screenshots/admin/subscriptions/past-due-empty-1440.webp) |
| with-payment | 390, 1440 | 200 /super-admin/subscriptions | Billing | [with-payment-390.webp](../screenshots/admin/subscriptions/with-payment-390.webp), [with-payment-1440.webp](../screenshots/admin/subscriptions/with-payment-1440.webp) |

| State | What shows | Source |
|---|---|---|
| current | 9 rows: 8 Starter trials and Caffé Praha Growth "No expiry" (default) | browser |
| all | same rows plus any ended ones (state all) | browser |
| past due, none | "No subscriptions here" (state past-due-empty) | browser |
| with an approved payment | "Last payment" filled for one row (state with-payment, local rows) | browser |

## 9. Data in

`listSubscriptionsForAdmin({ status, page })` (restaurant, owner email, plan with price, status, trial end, paid-through, notes, last approved payment).

## 10. Data out and side effects

Nothing on this page.

## 11. Roles

Super Admin only.

## 12. Accessibility

Heading order (390): h1 "Billing".

Landmarks: header, main, nav "Billing", nav "Filter by status".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | ADMIN | outline 1px #111111 @0.5 |
| 2 | a | Find a restaurant | outline 1px #111111 @0.5 |
| 3 | button | Open menu | outline 1px #111111 @0.5 |
| 4 | a | Payments | outline 1px #111111 @0.5 |
| 5 | a | Payment methods | outline 1px #111111 @0.5 |
| 6 | a | Subscriptions | outline 1px #111111 @0.5 |
| 7 | a | Plans | outline 1px #111111 @0.5 |
| 8 | a | Current | outline 1px #111111 @0.5 |
| 9 | a | All | outline 1px #111111 @0.5 |
| 10 | a | Trial | outline 1px #111111 @0.5 |
| 11 | a | Active | outline 1px #111111 @0.5 |
| 12 | a | Past due | outline 1px #111111 @0.5 |
| 13 | a | Suspended | outline 1px #111111 @0.5 |
| 14 | a | Cancelled | outline 1px #111111 @0.5 |
| 15 | a | Expired | outline 1px #111111 @0.5 |
| 16 | a | Spec Test Cafe | outline 1px #111111 @0.5 |
| 17 | a | Chai Adda | outline 1px #111111 @0.5 |
| 18 | a | Chai Adda | outline 1px #111111 @0.5 |
| 19 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 20 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 21 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 22 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 23 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 24 | a | Caffé Praha | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Every restaurant's plan and trial. | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 600 | Payments | 3 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 600 | All | 7 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | · PKR 1,499 / monthly | 18 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | spec.reg@example.test | 9 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 700 | ADMIN | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Billing | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 600 | Subscriptions | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 15px / 600 | Current | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 600 | Spec Test Cafe | 9 |

Controls under 44px in either dimension at 390: "ADMIN" 157×24, "Spec Test Cafe" 115×24, "Chai Adda" 79×24, "Chai Adda" 79×24, "Bc Cafe" 61×24, "Bc Cafe" 61×24, "Bc Cafe" 61×24, "Bc Cafe" 61×24, "Bc Cafe" 61×24, "Caffé Praha" 90×24 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states (rows with ids starting `5bec0000-` and "Spec test" text, or recorded values changed and put back after each capture). Nothing was saved through the page: error states send input the server refuses before any write, menus and selects were opened and closed. Local two-factor was switched on in `supabase/config.jsonc` for this step only and switched off again afterwards.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 276 ms on p "Every restaurant's plan and trial."; 1440px 204 ms on p "Every restaurant's plan and trial.".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 1qhkq9j_jo1ux.js 70, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 1d5mkuhq46e-o.js 27, 2nmk3uxedle-9.js 25.

## 14. Tests

`tests/e2e/super-admin.spec.ts` ("subscriptions list filters by status").

## 15. Known issues and open questions

- "No expiry" is decided by a date more than 50 years ahead (grandfathered accounts carry a ~100-year period); a real long contract would read the same (code `subscriptions/page.tsx:paidThroughLabel`).
