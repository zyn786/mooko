# Super Admin: Payment review

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/super-admin/payments/<uuid>` | admin | complete | 2026-12-29 | all V2 flags on (port 3100); no flag | local test Super Admin `admin.check@example.test` (authenticator enrolled on the local database for this step; every admin capture uses an AAL2 session); local test owner of Caffé Praha (non-admin check); signed out |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/super-admin/payments/[id]/page.tsx`; panel `src/features/subscriptions/components/payment-review-panel.tsx`; actions `reviewPaymentAction`, `startReviewAction`, `notePaymentAction` (`src/features/subscriptions/admin-actions.ts`) | code |
| Who can open it | signed out → the proxy redirects to `/login?next=…`; signed in without the `super_admin` role → 404 (`getAdminGate`, `src/features/super-admin/guard.ts:15-19`); admin whose session is not AAL2 → the two-factor screen replaces the page at the same address (`src/app/super-admin/layout.tsx:164-173`); unknown id → "Payment not found." (200, not a 404) | code, browser |
| Title | "Payment review · Mooko Admin" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Check one manual payment against the bank or wallet and approve it (which activates or renews the subscription) or reject it with a reason. Primary action: "Approve & activate".

|  |  |
|---|---|
| Arrives from | the payments list, the Payments card on a restaurant's Plan tab |
| Exits | "Back to payments", "View payment proof ↗" (`/api/admin/payments/<id>/proof`, new tab), "Open <restaurant> in admin →" |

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
| Back to payments | /super-admin/payments | main |  |
| Open Bc Cafe in admin → | /super-admin/restaurants/<uuid> | main |  |
| Find a restaurant | /super-admin/restaurants | header |  |

## 3. Layout

No section tabs: h1 "Payment · <restaurant>", "Review the manual payment submission.", then "Back to payments".

1. White details grid (two columns from 640px), small uppercase labels: Amount ("PKR 1,499"), Transaction reference (mono), Payment date (`yyyy-mm-dd`), Submitted (`dd/mm/yyyy, hh:mm:ss`, Pakistan), Method, Plan ("Starter (monthly)"), Owner note.
2. "View payment proof ↗" (outline) or "No proof uploaded."
3. **Decision** card while pending or under review: "Start review" (pending only), "Rejection reason (required to reject)" textarea, then "Approve & activate" and a red "Reject" side by side from 640px. Reviewed payments show "Approved <date>." or "Rejected: <reason>" instead.
4. **Internal note** card: textarea "Not visible to the owner" and "Save note".
5. "Open <restaurant> in admin →".

The admin shell (black top bar and drawer on phones, icon rail at 768-1023px, black sidebar with search from 1024px) and the access gate are described in `admin/super-admin.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 1471px | none | sticky header 320×56px top 0px z30 | [default-320.webp](../screenshots/admin/payments-id/default-320.webp) |
| 390px | 1410px | none | sticky header 390×56px top 0px z30 | [default-390.webp](../screenshots/admin/payments-id/default-390.webp) |
| 768px | 1139px | none | sticky aside 72×1024px top 0px zauto | [default-768.webp](../screenshots/admin/payments-id/default-768.webp) |
| 1440px | 1062px | none | sticky aside 256×900px top 0px zauto | [default-1440.webp](../screenshots/admin/payments-id/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/56 | aside @0/900 |
| main @56/1354 | nav "Super Admin" @116/228 |
|  | main @0/1062 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "Overview", "Restaurants", "Billing", "Platform settings", "Security", "Restaurant dashboard", "Sign out".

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
| body | ADMIN Payment · Bc Cafe Review the manua | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1410 |
| main | Payment · Bc Cafe Review the manual paym | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 16px | none | 390×1354 |
| h1 | Payment · Bc Cafe | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | Decision | Plus Jakarta Sans 16px/24px 700 ls -0.4px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 316×24 |
| bodyText | Review the manual payment submission. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| mutedText | Review the manual payment submission. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| primaryButton | Approve & activate | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 16px | none | 316×40 |
| outlineButton | Start review | Inter 16px/24px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 12px | 8px 16px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 127×44 |
| textLink | Open Bc Cafe in admin → | Inter 15px/22px 400 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 183×19 |
| input |  | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #D4D4CE (--input) | 12px | 8px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 316×112 |
| label | Rejection reason (required to reject) | Inter 15px/15px 500 (1440: 14px/14px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 316×15 |
| card | Decision Start review Rejection reason ( | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 16px | none | 350×373 |
| headerBar | ADMIN | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 0px | 0px | none | 390×56 |

Icons (lucide, rendered size, count at 390): search 20px ×1, menu 20px ×1, chevron-left 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /_next/image?url=%2Ficons%2Ficon-192.png&w=96&q=75 |  | 0x0 | "" (decorative) | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 0x0 | "Mooko" | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 84x24 | "Mooko" | lazy |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (6); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (2). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- ADMIN

**main**

- Payment · Bc Cafe
- Review the manual payment submission.
- Back to payments
- AMOUNT
- PKR 1,499
- TRANSACTION REFERENCE
- SPEC-TEST-0001
- PAYMENT DATE
- 2026-12-27
- SUBMITTED
- 29/12/2026, 02:22:36
- METHOD
- Spec test bank transfer
- PLAN
- Starter (monthly)
- OWNER NOTE
- Paid from the Spec test account (local).
- No proof uploaded.
- Decision
- Start review
- Rejection reason (required to reject)
- Approve & activate
- Reject
- Internal note
- Save note
- Open Bc Cafe in admin →

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- A rejection reason is required.
- Payment · Chai Adda
- SPEC-TEST-0002
- Approved 27/12/2026, 02:22:36.
- Chai Adda
- SPEC-TEST-0003
- Rejected: Reference not found on the statement (spec test).
- Payment review
- Payment not found.

**aria-labels**: `a: Super Admin overview`, `a: Find a restaurant`, `nav: Super Admin`, `a: Overview`, `a: Restaurants`, `a: Billing`, `a: Platform settings`, `a: Security`, `a: Restaurant dashboard`, `input: Quick search: restaurants`, `nav: Super Admin`, `a: Find a restaurant`, `button: Open menu`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko", "Mooko"

**Placeholders**: q: Find a restaurant; : Not visible to the owner

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| ADMIN | link | header | always | navigates to `/super-admin` | 157×24 | 224×24 |
| Find a restaurant | link | header | always | navigates to `/super-admin/restaurants` | 44×44 | hidden |
| Open menu | button | header | always |  | 44×44 | hidden |
| Back to payments | link | main | always | → `/super-admin/payments` | 147×22 | 138×20 |
| Start review | button | main | always | RPC `admin_start_payment_review`; toast "Marked as under review." | 127×44 | 115×44 |
| (no name) | textarea | main | always |  | 316×112 | 1086×64 |
| Approve & activate | button | main | always | RPC `admin_review_payment` (approve): cancels the current subscription and starts a new paid period; owner emails; toast "Payment approved — subscription activated." or "… renewed." | 316×40 | 539×44 |
| Reject | button | main | always | needs a reason; RPC `admin_review_payment` (reject); owner email; toast "Payment rejected." | 316×40 | 539×44 |
| Save note | button | main | always | RPC `admin_note_payment`; toast "Note saved." | 110×44 | 101×44 |
| Open Bc Cafe in admin → | link | main | always | → `/super-admin/restaurants/<id>` | 183×19 | 171×17 |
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

**Decision** (client checks, then server actions):

| Field | Type | Rules | Error |
|---|---|---|---|
| Rejection reason (required to reject) | textarea, 2 rows | required only for Reject; ≤ 500 | "A rejection reason is required." (browser, state reject-no-reason) |
| Internal note | textarea, placeholder "Not visible to the owner" | ≤ 1000 | "Invalid request." |

Server refusals: "This payment was already reviewed.", "Admin verification required.". Errors show in a red line above the Decision card, not as toasts.

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /super-admin/payments/<uuid> | Payment · Bc Cafe | [default-320.webp](../screenshots/admin/payments-id/default-320.webp), [default-390.webp](../screenshots/admin/payments-id/default-390.webp), [default-768.webp](../screenshots/admin/payments-id/default-768.webp), [default-1440.webp](../screenshots/admin/payments-id/default-1440.webp) |
| reject-no-reason | 390, 1440 | 200 /super-admin/payments/<uuid> (pressed Reject with no reason (client check, nothing sent)) | Payment · Bc Cafe | [reject-no-reason-390.webp](../screenshots/admin/payments-id/reject-no-reason-390.webp), [reject-no-reason-1440.webp](../screenshots/admin/payments-id/reject-no-reason-1440.webp) |
| approved | 390, 1440 | 200 /super-admin/payments/<uuid> | Payment · Chai Adda | [approved-390.webp](../screenshots/admin/payments-id/approved-390.webp), [approved-1440.webp](../screenshots/admin/payments-id/approved-1440.webp) |
| rejected | 390, 1440 | 200 /super-admin/payments/<uuid> | Payment · Bc Cafe | [rejected-390.webp](../screenshots/admin/payments-id/rejected-390.webp), [rejected-1440.webp](../screenshots/admin/payments-id/rejected-1440.webp) |
| not-found | 390, 1440 | 200 /super-admin/payments/<uuid> | Payment review | [not-found-390.webp](../screenshots/admin/payments-id/not-found-390.webp), [not-found-1440.webp](../screenshots/admin/payments-id/not-found-1440.webp) |

| State | What shows | Source |
|---|---|---|
| pending | Decision card with Start review (default; local payment SPEC-TEST-0001) | browser |
| reject without reason | "A rejection reason is required." (state reject-no-reason) | browser |
| approved | "Approved <date>.", no Decision card (state approved) | browser |
| rejected | "Rejected: Reference not found on the statement (spec test)." (state rejected) | browser |
| unknown id | h1 "Payment review", "Payment not found." (state not-found) | browser |
| under review | no Start review button | code `payment-review-panel.tsx:96` |
| proof uploaded | "View payment proof ↗" | code |

## 9. Data in

`getPaymentForAdmin(id)` (payment, restaurant, plan, method, proof path, notes, reviewer fields).

## 10. Data out and side effects

RPCs `admin_start_payment_review`, `admin_review_payment`, `admin_note_payment` (each re-checks the AAL2 admin; audited by the `subscription_payments_audit` trigger). Approve/reject also drop the public cache and email the owner (`notifyRestaurantOwner`, deduplicated per payment).

## 11. Roles

Super Admin only.

## 12. Accessibility

Heading order (390): h1 "Payment · Bc Cafe" → h2 "Decision" → h2 "Internal note".

Landmarks: header, main.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | ADMIN | outline 1px #111111 @0.5 |
| 2 | a | Find a restaurant | outline 1px #111111 @0.5 |
| 3 | button | Open menu | outline 1px #111111 @0.5 |
| 4 | a | Back to payments | outline 1px #111111 @0.5 |
| 5 | button | Start review | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 6 | textarea |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 7 | button | Approve & activate | shadow #111111 @0.5 0px 0px 0px 3px, |
| 8 | button | Reject | shadow #DC2626 @0.2 0px 0px 0px 3px, |
| 9 | textarea |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 10 | button | Save note | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 11 | a | Open Bc Cafe in admin → | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.83 | yes | #FFFFFF (white / --card) | #DC2626 (hard-coded) | 16px / 600 | Reject | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Review the manual payment submission. | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | Back to payments | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | AMOUNT | 7 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 700 | ADMIN | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Payment · Bc Cafe | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 400 | Open Bc Cafe in admin → | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 500 | PKR 1,499 | 7 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 13px / 500 | SPEC-TEST-0001 | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 700 | Decision | 2 |

Controls under 44px in either dimension at 390: "ADMIN" 157×24, "Back to payments" 147×22, "Approve & activate" 316×40, "Reject" 316×40, "Open Bc Cafe in admin →" 183×19 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states (rows with ids starting `5bec0000-` and "Spec test" text, or recorded values changed and put back after each capture). Nothing was saved through the page: error states send input the server refuses before any write, menus and selects were opened and closed. Local two-factor was switched on in `supabase/config.jsonc` for this step only and switched off again afterwards.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 204 ms on h1 "Payment · Bc Cafe"; 1440px 288 ms on h1 "Payment · Bc Cafe".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 1qhkq9j_jo1ux.js 70, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 1d5mkuhq46e-o.js 27, 2nmk3uxedle-9.js 25.

## 14. Tests

`tests/e2e/billing.spec.ts`, `tests/unit/subscriptions.test.ts`, `supabase/tests/subscriptions_smoke.sql`.

## 15. Known issues and open questions

- "Approve & activate" acts on the first press with no confirmation, although it activates a paid period and emails the owner (code `payment-review-panel.tsx:106-108`).
- Dates on this page use two other formats than the rest of the admin area: Payment date as `2026-12-27`, Submitted as `29/12/2026, 02:22:36` (browser).
- An unknown payment id shows "Payment not found." inside the admin page, while an unknown restaurant id shows the "Page not found" page (code `payments/[id]/page.tsx`, browser).
- The page has no Billing tab row, unlike the list it comes from (browser).
