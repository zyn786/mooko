# Super Admin: Payment methods

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/super-admin/payment-settings` | admin | complete | 2026-12-29 | all V2 flags on (port 3100); no flag | local test Super Admin `admin.check@example.test` (authenticator enrolled on the local database for this step; every admin capture uses an AAL2 session); local test owner of Caffé Praha (non-admin check); signed out |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/super-admin/payment-settings/page.tsx`; card `src/features/subscriptions/components/payment-method-card.tsx`; actions `savePaymentMethodAction`, `deletePaymentMethodAction` | code |
| Who can open it | signed out → the proxy redirects to `/login?next=…`; signed in without the `super_admin` role → 404 (`getAdminGate`, `src/features/super-admin/guard.ts:15-19`); admin whose session is not AAL2 → the two-factor screen replaces the page at the same address (`src/app/super-admin/layout.tsx:164-173`) | code |
| Title | "Payment methods · Mooko Admin" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

The bank and wallet accounts owners pay into, shown to owners on their billing page. Primary action: "Add method" / "Save".

|  |  |
|---|---|
| Arrives from | the Billing tabs |
| Exits | the Billing tabs |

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

1. h1 "Billing", "The bank and wallet accounts owners pay into."; Billing tabs; "Bank and wallet accounts shown to restaurant owners on their billing page. Never shown publicly."
2. One card per method (a form): Name, Provider, Account holder, Bank name, Account number, IBAN, Wallet number, Currency, Display order (three columns from 640px), "Payment instructions", then "Active" switch, "N payment(s) use this method", "Save" and a red trash button "Remove <name>".
3. Empty: "No payment methods yet" / "Add one below — owners need it to submit payments."
4. A blank card at the end with "Add method".

The admin shell (black top bar and drawer on phones, icon rail at 768-1023px, black sidebar with search from 1024px) and the access gate are described in `admin/super-admin.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 1639px | none | sticky header 320×56px top 0px z30 | [default-320.webp](../screenshots/admin/payment-settings/default-320.webp) |
| 390px | 1583px | none | sticky header 390×56px top 0px z30 | [default-390.webp](../screenshots/admin/payment-settings/default-390.webp) |
| 768px | 1024px | none | sticky aside 72×1024px top 0px zauto | [default-768.webp](../screenshots/admin/payment-settings/default-768.webp) |
| 1440px | 966px | none | sticky aside 256×900px top 0px zauto | [default-1440.webp](../screenshots/admin/payment-settings/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/56 | aside @0/900 |
| main @56/1527 | nav "Super Admin" @116/228 |
| nav "Billing" @183/44 | main @0/966 |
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
| body | ADMIN Billing The bank and wallet accoun | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1583 |
| main | Billing The bank and wallet accounts own | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 16px | none | 390×1527 |
| h1 | Billing | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| bodyText | The bank and wallet accounts owners pay | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| mutedText | The bank and wallet accounts owners pay | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| primaryButton | Add method | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 12px | none | 142×44 |
| input | Bank transfer | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | 1px solid #D4D4CE (--input) | 12px | 4px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 316×44 |
| label | Name | Inter 15px/15px 500 (1440: 14px/14px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 316×15 |
| card | No payment methods yet Add one below — o | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px dashed #E7E7E3 (--border) | 16px | 48px 24px | none | 350×238 |
| headerBar | ADMIN | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 0px | 0px | none | 390×56 |

Icons (lucide, rendered size, count at 390): search 20px ×1, menu 20px ×1, wallet-cards 20px ×1, plus 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /_next/image?url=%2Ficons%2Ficon-192.png&w=96&q=75 |  | 0x0 | "" (decorative) | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 0x0 | "Mooko" | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 84x24 | "Mooko" | lazy |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (3); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (10); all 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- ADMIN

**main**

- Billing
- The bank and wallet accounts owners pay into.
- Payments
- Payment methods
- Subscriptions
- Plans
- Bank and wallet accounts shown to restaurant owners on their billing page. Never shown publicly.
- No payment methods yet
- Add one below — owners need it to submit payments.
- Name
- Provider
- Account holder
- Bank name
- Account number
- IBAN
- Wallet number
- Currency
- Display order
- Payment instructions
- Active
- Add method

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Invented local test method.
- Save
- Remove
- Spec test bank transfer
- Give the method a name, e.g. Bank transfer.
- Check the highlighted fields.

**aria-labels**: `a: Super Admin overview`, `a: Find a restaurant`, `nav: Super Admin`, `a: Overview`, `a: Restaurants`, `a: Billing`, `a: Platform settings`, `a: Security`, `a: Restaurant dashboard`, `input: Quick search: restaurants`, `nav: Super Admin`, `a: Find a restaurant`, `button: Open menu`, `nav: Billing`, `button: New method active`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko", "Mooko"

**Placeholders**: q: Find a restaurant; name: Bank transfer; provider: Meezan Bank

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
| name | input (text) | main | always |  | 316×44 | 349×44 |
| provider | input (text) | main | always |  | 316×44 | 349×44 |
| accountHolder | input (text) | main | always |  | 316×44 | 349×44 |
| bankName | input (text) | main | always |  | 316×44 | 349×44 |
| accountNumber | input (text) | main | always |  | 316×44 | 349×44 |
| iban | input (text) | main | always |  | 316×44 | 349×44 |
| walletNumber | input (text) | main | always |  | 316×44 | 349×44 |
| currency | input (text) | main | always |  | 316×44 | 349×44 |
| sortOrder | input (text) | main | always |  | 316×44 | 349×44 |
| instructions | textarea | main | always |  | 316×112 | 1070×64 |
| New method active | switch | main | always | switch, saved with the form | 51×31 | 32×18 |
| (no name) | input (checkbox) | main | always |  | 51×31 | 32×18 |
| Add method | button | main | always | `savePaymentMethodAction` (create); toast "Payment method added."; the blank form resets | 142×44 | 131×44 |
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

**Payment method** (server action, `noValidate`):

| Field | Type | Rules | Error |
|---|---|---|---|
| Name | text, placeholder "Bank transfer" | 2-80 | "Give the method a name, e.g. Bank transfer." |
| Provider | text, placeholder "Meezan Bank" | ≤ 60 | "Provider can be at most 60 characters." |
| Account holder / Bank name | text | ≤ 120 | "… can be at most 120 characters." |
| Account number / IBAN / Wallet number | text | ≤ 80 each; at least one of the three | "Add an account number, IBAN or wallet number." (on all three) |
| Currency | text, max 3, shown upper-case | 3 letters | "Use a 3-letter currency code, e.g. PKR." |
| Display order | numeric text | whole number 0-10,000 | "Display order must be a whole number." etc. |
| Payment instructions | textarea | ≤ 1000 | "Instructions can be at most 1000 characters." |
| Active | switch | — | — |

Refused input: errors under the fields and the toast "Check the highlighted fields." (browser, state add-empty). Removing a method with payments: "This method has payment history — deactivate it instead."

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /super-admin/payment-settings | Billing | [default-320.webp](../screenshots/admin/payment-settings/default-320.webp), [default-390.webp](../screenshots/admin/payment-settings/default-390.webp), [default-768.webp](../screenshots/admin/payment-settings/default-768.webp), [default-1440.webp](../screenshots/admin/payment-settings/default-1440.webp) |
| with-method | 320, 390, 768, 1440 | 200 /super-admin/payment-settings | Billing | [with-method-320.webp](../screenshots/admin/payment-settings/with-method-320.webp), [with-method-390.webp](../screenshots/admin/payment-settings/with-method-390.webp), [with-method-768.webp](../screenshots/admin/payment-settings/with-method-768.webp), [with-method-1440.webp](../screenshots/admin/payment-settings/with-method-1440.webp) |
| add-empty | 390, 1440 | 200 /super-admin/payment-settings (pressed Add method with the form empty (refused by the server before any write)) | Billing | [add-empty-390.webp](../screenshots/admin/payment-settings/add-empty-390.webp), [add-empty-1440.webp](../screenshots/admin/payment-settings/add-empty-1440.webp) |

| State | What shows | Source |
|---|---|---|
| no methods | empty state + blank card (default) | browser |
| one method | a filled card above the blank one (state with-method, local row) | browser |
| refused | "Give the method a name, e.g. Bank transfer." + toast (state add-empty); the account-number rule is checked only once every field passes | browser, code `admin-actions.ts` |

## 9. Data in

`listPaymentMethodsForAdmin()` (every field including account numbers, and how many payments use each).

## 10. Data out and side effects

RPCs `admin_save_payment_method`, `admin_delete_payment_method` (AAL2 admin re-checked; audited).

## 11. Roles

Super Admin only. Account numbers are shown only here and to signed-in owners on their billing page.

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
| 8 | input | name | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 9 | input | provider | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 10 | input | accountHolder | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 11 | input | bankName | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 12 | input | accountNumber | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 13 | input | iban | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 14 | input | walletNumber | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 15 | input | currency | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 16 | input | sortOrder | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 17 | textarea | instructions | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 18 | button | New method active | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 19 | button | Add method | shadow #111111 @0.5 0px 0px 0px 3px, |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | The bank and wallet accounts owners pay into. | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 600 | Payments | 3 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | Bank and wallet accounts shown to restaurant owner | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Add one below — owners need it to submit payments. | 1 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 700 | ADMIN | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Billing | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 600 | Payment methods | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 600 | No payment methods yet | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 500 | Name | 10 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 400 | Active | 1 |

Controls under 44px in either dimension at 390: "ADMIN" 157×24, "New method active" 51×31, "" 51×31 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states (rows with ids starting `5bec0000-` and "Spec test" text, or recorded values changed and put back after each capture). Nothing was saved through the page: error states send input the server refuses before any write, menus and selects were opened and closed. Local two-factor was switched on in `supabase/config.jsonc` for this step only and switched off again afterwards.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 208 ms on p "Bank and wallet accounts shown to restaurant owners on their"; 1440px 204 ms on p "Bank and wallet accounts shown to restaurant owners on their".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 1qhkq9j_jo1ux.js 70, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 2nmk3uxedle-9.js 25, 3l7xyu20gtf0k.js 13.

## 14. Tests

`tests/e2e/super-admin.spec.ts` (every admin page without horizontal overflow; access control: two-factor first, owners get 404)

## 15. Known issues and open questions

- Remove uses the browser's `window.confirm`, not the app's alert dialog (code `payment-method-card.tsx:47`).
- The remove button is an icon only on every width; its name exists only for screen readers ("Remove <name>") (code).
