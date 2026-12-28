# Super Admin: Payments

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/super-admin/payments` | admin | complete | 2026-12-29 | all V2 flags on (port 3100); no flag | local test Super Admin `admin.check@example.test` (authenticator enrolled on the local database for this step; every admin capture uses an AAL2 session); local test owner of Caffé Praha (non-admin check); signed out |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/super-admin/payments/page.tsx`; query `listPaymentsForAdmin`, `hasAnyPaymentForAdmin` (`src/features/subscriptions/admin-queries.ts`) | code |
| Who can open it | signed out → the proxy redirects to `/login?next=…`; signed in without the `super_admin` role → 404 (`getAdminGate`, `src/features/super-admin/guard.ts:15-19`); admin whose session is not AAL2 → the two-factor screen replaces the page at the same address (`src/app/super-admin/layout.tsx:164-173`) | code |
| Query string | `status` = current ("To review": pending and under review, default), all, pending, under_review, approved, rejected, cancelled; `page` | code |
| Title | "Payments · Mooko Admin" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

The queue of manual payments owners submitted (bank transfer or wallet with a reference), to verify one by one. Primary action: open a payment to review it.

|  |  |
|---|---|
| Arrives from | sidebar "Billing", the Overview card "Payments to review" |
| Exits | a row or card → `/super-admin/payments/<id>`; the Billing tabs |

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
| Find a restaurant | /super-admin/restaurants | header |  |

## 3. Layout

1. h1 "Billing", "Verify owners' manual payments."; tabs Payments / Payment methods / Subscriptions / Plans.
2. Filter pills (only once any payment exists): To review, All, Pending, Under review, Approved, Rejected, Cancelled.
3. Phones: one card per payment (restaurant, status badge, amount in 20px bold, "plan · method · date", "Ref <reference> · <owner email>"). From 768px a table: Restaurant (+ owner email), Plan, Amount, Method & reference (from 1024px), Submitted, Status. The whole row opens the payment.
4. Empty: "No payments yet" / "When an owner pays by bank transfer or wallet and sends proof, it appears here for you to verify." (no payment ever), or "No payments here" / "Nothing with this status. New submissions from restaurant owners appear under To review."
5. Pagination.

The admin shell (black top bar and drawer on phones, icon rail at 768-1023px, black sidebar with search from 1024px) and the access gate are described in `admin/super-admin.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 844px | none | sticky header 320×56px top 0px z30 | [default-320.webp](../screenshots/admin/payments/default-320.webp) |
| 390px | 844px | none | sticky header 390×56px top 0px z30 | [default-390.webp](../screenshots/admin/payments/default-390.webp) |
| 768px | 1024px | none | sticky aside 72×1024px top 0px zauto | [default-768.webp](../screenshots/admin/payments/default-768.webp) |
| 1440px | 900px | none | sticky aside 256×900px top 0px zauto | [default-1440.webp](../screenshots/admin/payments/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/56 | aside @0/900 |
| main @56/447 | nav "Super Admin" @116/228 |
| nav "Billing" @159/44 | main @0/472 |
|  | nav "Billing" @130/44 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "Overview", "Restaurants", "Platform settings", "Security", "Restaurant dashboard", "Sign out".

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
| body | ADMIN Billing Verify owners' manual paym | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| main | Billing Verify owners' manual payments. | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 16px | none | 390×447 |
| h1 | Billing | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| bodyText | Verify owners' manual payments. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| mutedText | Verify owners' manual payments. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| card | No payments yet When an owner pays by ba | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px dashed #E7E7E3 (--border) | 16px | 48px 24px | none | 350×260 |
| headerBar | ADMIN | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 0px | 0px | none | 390×56 |

Icons (lucide, rendered size, count at 390): search 20px ×1, menu 20px ×1, receipt-text 20px ×1.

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

- Billing
- Verify owners' manual payments.
- Payments
- Payment methods
- Subscriptions
- Plans
- No payments yet
- When an owner pays by bank transfer or wallet and sends proof, it appears here for you to verify.

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- To review
- All
- Pending
- Under review
- Approved
- Rejected
- Cancelled
- Bc Cafe
- PKR 1,499
- Starter
- Spec test bank transfer
- 29 Dec 2026
- Ref
- SPEC-TEST-0001
- · bc-owner-1797451831912@t.mooko
- Payment verification requests
- Restaurant
- Plan
- Amount
- Submitted
- Status
- bc-owner-1797451831912@t.mooko
- Method & reference
- SPEC-TEST-0003
- · bc-owner-1797452388923@t.mooko
- Chai Adda
- SPEC-TEST-0002
- · audit-owner-1797458192440@t.mooko
- bc-owner-1797452388923@t.mooko
- audit-owner-1797458192440@t.mooko
- No payments here
- Nothing with this status. New submissions from restaurant owners appear under To review.

**aria-labels**: `a: Super Admin overview`, `a: Find a restaurant`, `nav: Super Admin`, `a: Overview`, `a: Restaurants`, `a: Billing`, `a: Platform settings`, `a: Security`, `a: Restaurant dashboard`, `input: Quick search: restaurants`, `nav: Super Admin`, `a: Find a restaurant`, `button: Open menu`, `nav: Billing`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko", "Mooko"

**Placeholders**: q: Find a restaurant

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| ADMIN | link | header | always | navigates to `/super-admin` | 157×24 | 224×24 |
| Find a restaurant | link | header | always | navigates to `/super-admin/restaurants` | 44×44 | hidden |
| Open menu | button | header | always |  | 44×44 | hidden |
| Payments | link | main | always | Billing tabs | 96×44 | 99×44 |
| Payment methods | link | main | always | Billing tabs | 155×44 | 154×44 |
| Subscriptions | link | main | always | Billing tabs | 124×44 | 126×44 |
| Plans | link | main | always | Billing tabs | 64×44 | 69×44 |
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
| default | 320, 390, 768, 1440 | /super-admin/payments | Billing | [default-320.webp](../screenshots/admin/payments/default-320.webp), [default-390.webp](../screenshots/admin/payments/default-390.webp), [default-768.webp](../screenshots/admin/payments/default-768.webp), [default-1440.webp](../screenshots/admin/payments/default-1440.webp) |
| to-review | 320, 390, 768, 1440 | 200 /super-admin/payments | Billing | [to-review-320.webp](../screenshots/admin/payments/to-review-320.webp), [to-review-390.webp](../screenshots/admin/payments/to-review-390.webp), [to-review-768.webp](../screenshots/admin/payments/to-review-768.webp), [to-review-1440.webp](../screenshots/admin/payments/to-review-1440.webp) |
| all | 320, 390, 768, 1440 | 200 /super-admin/payments?status=all | Billing | [all-320.webp](../screenshots/admin/payments/all-320.webp), [all-390.webp](../screenshots/admin/payments/all-390.webp), [all-768.webp](../screenshots/admin/payments/all-768.webp), [all-1440.webp](../screenshots/admin/payments/all-1440.webp) |
| filter-empty | 390, 1440 | 200 /super-admin/payments?status=cancelled | Billing | [filter-empty-390.webp](../screenshots/admin/payments/filter-empty-390.webp), [filter-empty-1440.webp](../screenshots/admin/payments/filter-empty-1440.webp) |

| State | What shows | Source |
|---|---|---|
| no payment ever | "No payments yet", no filter pills (default) | browser |
| to review | one pending payment (state to-review, local rows) | browser |
| all | pending, approved and rejected rows (state all) | browser |
| filter with no rows | "No payments here" (state filter-empty) | browser |

## 9. Data in

`listPaymentsForAdmin({ status, page }, ADMIN_PAGE_SIZE)` (restaurant, owner email, plan, method, amount, currency, reference, submitted, status) and `hasAnyPaymentForAdmin()`.

## 10. Data out and side effects

Nothing on this page.

## 11. Roles

Super Admin only.

## 12. Accessibility

Heading order (390): h1 "Billing".

Landmarks: header, main, nav "Billing".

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

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Verify owners' manual payments. | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 600 | Payment methods | 3 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | When an owner pays by bank transfer or wallet and | 1 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 700 | ADMIN | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Billing | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 600 | Payments | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 600 | No payments yet | 1 |

Controls under 44px in either dimension at 390: "ADMIN" 157×24 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states (rows with ids starting `5bec0000-` and "Spec test" text, or recorded values changed and put back after each capture). Nothing was saved through the page: error states send input the server refuses before any write, menus and selects were opened and closed. Local two-factor was switched on in `supabase/config.jsonc` for this step only and switched off again afterwards.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 156 ms on p "When an owner pays by bank transfer or wallet and sends proo"; 1440px 200 ms on p "When an owner pays by bank transfer or wallet and sends proo".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 1qhkq9j_jo1ux.js 70, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 2nmk3uxedle-9.js 25, 1pc5iujh9i1cr.js 15.

## 14. Tests

`tests/e2e/billing.spec.ts` (owner submits, admin approves at `/super-admin/payments`), `tests/e2e/super-admin.spec.ts` (every admin page without horizontal overflow; access control: two-factor first, owners get 404).

## 15. Known issues and open questions

None found.
