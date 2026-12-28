# Super Admin: Plans

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/super-admin/plans` | admin | complete | 2026-12-29 | all V2 flags on (port 3100); the "Table tags" limit shows only with `V2_ORDERS` on and "Broadcasts / month" only with `V2_BROADCASTS` on; hidden limits keep their stored value (flags-off state) | local test Super Admin `admin.check@example.test` (authenticator enrolled on the local database for this step; every admin capture uses an AAL2 session); local test owner of Caffé Praha (non-admin check); signed out |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/super-admin/plans/page.tsx`; card `PlanCard` in `src/features/super-admin/components/catalog-editors.tsx`; action `savePlan`, schema `planSchema` | code |
| Who can open it | signed out → the proxy redirects to `/login?next=…`; signed in without the `super_admin` role → 404 (`getAdminGate`, `src/features/super-admin/guard.ts:15-19`); admin whose session is not AAL2 → the two-factor screen replaces the page at the same address (`src/app/super-admin/layout.tsx:164-173`) | code |
| Title | "Plans · Mooko Admin" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Edit the plans owners can buy (name, prices, description, features, limits, billing, order, active) and add new ones. Primary action: "Save plan".

|  |  |
|---|---|
| Arrives from | the Billing tabs |
| Exits | the Billing tabs; saved changes show on `/pricing` and owners' billing pages at once |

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

1. h1 "Billing", "The plans owners can buy, with their prices and limits."; Billing tabs; "Prices and features owners see on their billing page. Limits are recorded for reference, not enforced yet."
2. One card per plan (a form): Name, Slug (disabled), "Price / month (PKR)", "Price / year (PKR)" (four columns from 640px); Description; "Features (one per line)"; limits Branches, Menu items, QR/NFC codes, Team members (+ Table tags, Broadcasts / month with the flags on), placeholder "Unlimited"; Billing select (Monthly / Yearly / One-time), Order, Active switch, "Save plan"; "N subscriptions (all time)".
3. h2 "Add a plan" and a blank card with "Add plan".

The admin shell (black top bar and drawer on phones, icon rail at 768-1023px, black sidebar with search from 1024px) and the access gate are described in `admin/super-admin.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 4815px | none | sticky header 320×56px top 0px z30 | [default-320.webp](../screenshots/admin/plans/default-320.webp) |
| 390px | 4439px | none | sticky header 390×56px top 0px z30 | [default-390.webp](../screenshots/admin/plans/default-390.webp) |
| 768px | 2879px | none | sticky aside 72×1024px top 0px zauto | [default-768.webp](../screenshots/admin/plans/default-768.webp) |
| 1440px | 2694px | none | sticky aside 256×900px top 0px zauto | [default-1440.webp](../screenshots/admin/plans/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/56 | aside @0/900 |
| main @56/4383 | nav "Super Admin" @116/228 |
| nav "Billing" @183/44 | main @0/2694 |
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
| body | ADMIN Billing The plans owners can buy, | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×4439 |
| main | Billing The plans owners can buy, with t | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 16px | none | 390×4383 |
| h1 | Billing | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | Add a plan | Plus Jakarta Sans 18px/28px 600 ls -0.45px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×28 |
| bodyText | The plans owners can buy, with their pri | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| mutedText | The plans owners can buy, with their pri | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| primaryButton | Save plan | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 16px | none | 107×44 |
| outlineButton | Monthly | Inter 16px/24px 400 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | 1px solid #D4D4CE (--input) | 12px | 8px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 144×48 |
| input |  | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | 1px solid #D4D4CE (--input) | 12px | 4px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 316×44 |
| select | Monthly Yearly One-time | Inter 16px/normal 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 1×1 |
| label | Name | Inter 15px/15px 500 (1440: 14px/14px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 316×15 |
| card | Name Slug Price / month (PKR) Price / ye | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 20px 0px | none | 350×1006 |
| headerBar | ADMIN | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 0px | 0px | none | 390×56 |

Icons (lucide, rendered size, count at 390): search 20px ×1, menu 20px ×1, chevron-down 16px ×4.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /_next/image?url=%2Ficons%2Ficon-192.png&w=96&q=75 |  | 0x0 | "" (decorative) | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 0x0 | "Mooko" | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 84x24 | "Mooko" | lazy |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (6); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (56); all 0.15s cubic-bezier(0.4, 0, 0.2, 1) (4); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (4). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- ADMIN

**main**

- Billing
- The plans owners can buy, with their prices and limits.
- Payments
- Payment methods
- Subscriptions
- Plans
- Prices and features owners see on their billing page. Limits are recorded for reference, not enforced yet.
- Name
- Slug
- Price / month (PKR)
- Price / year (PKR)
- Description
- Features (one per line)
- Branches
- Menu items
- QR/NFC codes
- Team members
- Table tags
- Broadcasts / month
- Billing
- Monthly
- Monthly
- Yearly
- One-time
- Order
- Active
- Save plan
- 8 subscriptions (all time)
- Name
- Slug
- Price / month (PKR)
- Price / year (PKR)
- Description
- Features (one per line)
- Branches
- Menu items
- QR/NFC codes
- Team members
- Table tags
- Broadcasts / month
- Billing
- Monthly
- Monthly
- Yearly
- One-time
- Order
- Active
- Save plan
- 1 subscriptions (all time)
- Name
- Slug
- Price / month (PKR)
- Price / year (PKR)
- Description
- Features (one per line)
- Branches
- Menu items
- QR/NFC codes
- Team members
- Table tags
- Broadcasts / month
- Billing
- Monthly
- Monthly
- Yearly
- One-time
- Order
- Active
- Save plan
- 0 subscriptions (all time)
- Add a plan
- Name
- Slug
- Price / month (PKR)
- Price / year (PKR)
- Description
- Features (one per line)
- Branches
- Menu items
- QR/NFC codes
- Team members
- Table tags
- Broadcasts / month
- Billing
- Monthly
- Monthly
- Yearly
- One-time
- Order
- Active
- Add plan

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Enter a price like 2500.
- Check the highlighted fields.
- Yearly
- One-time

**aria-labels**: `a: Super Admin overview`, `a: Find a restaurant`, `nav: Super Admin`, `a: Overview`, `a: Restaurants`, `a: Billing`, `a: Platform settings`, `a: Security`, `a: Restaurant dashboard`, `input: Quick search: restaurants`, `nav: Super Admin`, `a: Find a restaurant`, `button: Open menu`, `nav: Billing`, `button: Starter active`, `button: Growth active`, `button: Chain active`, `button: New plan active`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko", "Mooko"

**Placeholders**: q: Find a restaurant; priceYearly: Optional; features: Digital menu QR & NFC codes Private guest feedback; branches: Unlimited; menu_items: Unlimited; access_points: Unlimited; team_members: Unlimited; tables: Unlimited; broadcasts_per_month: Unlimited; priceYearly: Optional; features: Digital menu QR & NFC codes Private guest feedback; branches: Unlimited; menu_items: Unlimited; access_points: Unlimited; team_members: Unlimited; tables: Unlimited; broadcasts_per_month: Unlimited; priceYearly: Optional; features: Digital menu QR & NFC codes Private guest feedback; branches: Unlimited; menu_items: Unlimited; access_points: Unlimited; team_members: Unlimited; tables: Unlimited; broadcasts_per_month: Unlimited; priceYearly: Optional; features: Digital menu QR & NFC codes Private guest feedback; branches: Unlimited; menu_items: Unlimited; access_points: Unlimited; team_members: Unlimited; tables: Unlimited; broadcasts_per_month: Unlimited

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
| name | input (text) | main | always |  | 316×44 | 259×44 |
| slug | input (text) | main | disabled |  | 316×44 | 259×44 |
| price | input (text) | main | always |  | 316×44 | 259×44 |
| priceYearly | input (text) | main | always | billing period select | 316×44 | 259×44 |
| description | input (text) | main | always |  | 316×44 | 1070×44 |
| features | textarea | main | always |  | 316×112 | 1070×78 |
| branches | input (text) | main | always |  | 152×44 | 259×44 |
| menu_items | input (text) | main | always |  | 152×44 | 259×44 |
| access_points | input (text) | main | always |  | 152×44 | 259×44 |
| team_members | input (text) | main | always |  | 152×44 | 259×44 |
| tables | input (text) | main | always |  | 152×44 | 259×44 |
| broadcasts_per_month | input (text) | main | always |  | 152×44 | 259×44 |
| Monthly | combobox | main | always | billing period select | 144×48 | 144×36 |
| Monthly Yearly One-time | select | main | always | billing period select | 1×1 | 1×1 |
| sortOrder | input (text) | main | always |  | 96×44 | 96×44 |
| Starter active | switch | main | always | switch, saved with the form | 51×31 | 32×18 |
| (no name) | input (checkbox) | main | always |  | 51×31 | 32×18 |
| Save plan | button | main | always | `savePlan` (update); toast "Plan saved."; `/pricing` cache tag refreshed | 107×44 | 98×44 |
| Growth active | switch | main | always | switch, saved with the form | 51×31 | 32×18 |
| Chain active | switch | main | always | switch, saved with the form | 51×31 | 32×18 |
| New plan active | switch | main | always | switch, saved with the form | 51×31 | 32×18 |
| Add plan | button | main | always | `savePlan` (create); toast "Plan added." | 101×44 | 92×44 |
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

**Plan** (server action, `noValidate`):

| Field | Type | Rules | Error |
|---|---|---|---|
| Name | text | 2-60 | Zod default message |
| Slug | text (new plans only) | lower-case letters, numbers, hyphens, ≤ 40; unique | "Use lowercase letters, numbers and hyphens." / "That plan slug already exists." |
| Price / month (PKR) | decimal text | a PKR amount | "Enter a price like 2500." (browser, state price-error) |
| Price / year (PKR) | decimal text, placeholder "Optional" | blank or > 0 | "Enter a yearly price like 25000, or leave blank." |
| Description | text | ≤ 300 | — |
| Features (one per line) | textarea | ≤ 20 lines, ≤ 120 characters each | "Up to 20 features." / "Keep each feature under 120 characters." |
| Limits | numeric text, placeholder "Unlimited" | blank or a whole number 0-1,000,000 | "Whole number, or blank for unlimited." |
| Billing | select | monthly / yearly / one_time | — |
| Order | numeric text | 0-10,000 | Zod default message |
| Active | switch | — | — |

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /super-admin/plans | Billing | [default-320.webp](../screenshots/admin/plans/default-320.webp), [default-390.webp](../screenshots/admin/plans/default-390.webp), [default-768.webp](../screenshots/admin/plans/default-768.webp), [default-1440.webp](../screenshots/admin/plans/default-1440.webp) |
| price-error | 390, 1440 | 200 /super-admin/plans (typed abc as the Starter price and pressed Save plan (refused by the server before any write)) | Billing | [price-error-390.webp](../screenshots/admin/plans/price-error-390.webp), [price-error-1440.webp](../screenshots/admin/plans/price-error-1440.webp) |
| billing-open | 390, 1440 | 200 /super-admin/plans | Billing | [billing-open-390.webp](../screenshots/admin/plans/billing-open-390.webp), [billing-open-1440.webp](../screenshots/admin/plans/billing-open-1440.webp) |
| flags-off | 390, 1440 | 200 /super-admin/plans | Billing | [flags-off-390.webp](../screenshots/admin/plans/flags-off-390.webp), [flags-off-1440.webp](../screenshots/admin/plans/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| default | Starter (PKR 1,499), Growth (PKR 2,999) and Chain (PKR 0), then "Add a plan" (flags on: six limits per plan) | browser |
| price refused | "Enter a price like 2500." + toast "Check the highlighted fields." (state price-error) | browser |
| billing select open | Monthly / Yearly / One-time (state billing-open) | browser |
| flags off | four limits per plan (state flags-off) | browser |

## 9. Data in

`listPlansForAdmin()` (every plan with limits, features and its subscription count).

## 10. Data out and side effects

`savePlan` → `plans` insert/update (RLS: AAL2 Super Admin; audited). Limits the form did not show keep their stored value.

## 11. Roles

Super Admin only.

## 12. Accessibility

Heading order (390): h1 "Billing" → h2 "Add a plan".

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
| 9 | input | price | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 10 | input | priceYearly | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 11 | input | description | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 12 | textarea | features | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 13 | input | branches | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 14 | input | menu_items | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 15 | input | access_points | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 16 | input | team_members | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 17 | input | tables | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 18 | input | broadcasts_per_month | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 19 | button | Monthly | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 20 | input | sortOrder | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 21 | button | Starter active | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 22 | button | Save plan | shadow #111111 @0.5 0px 0px 0px 3px, |
| 23 | input | name | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 24 | input | price | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 25 | input | priceYearly | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 26 | input | description | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 27 | textarea | features | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 28 | input | branches | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 29 | input | menu_items | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 30 | input | access_points | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 31 | input | team_members | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 32 | input | tables | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 33 | input | broadcasts_per_month | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 34 | button | Monthly | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 35 | input | sortOrder | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 36 | button | Growth active | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 37 | button | Save plan | shadow #111111 @0.5 0px 0px 0px 3px, |
| 38 | input | name | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 39 | input | price | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 40 | input | priceYearly | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 41 | input | description | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 42 | textarea | features | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 43 | input | branches | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 44 | input | menu_items | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 45 | input | access_points | shadow #111111 @0.5 0px 0px 0px 3px, rgb |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | The plans owners can buy, with their prices and li | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 600 | Payments | 3 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | Prices and features owners see on their billing pa | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | 8 subscriptions (all time) | 3 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 700 | ADMIN | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Billing | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 600 | Plans | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 18px / 600 | Add a plan | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 500 | Name | 56 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 400 | Monthly | 4 |

Controls under 44px in either dimension at 390: "ADMIN" 157×24, "Monthly Yearly One-time" 1×1, "Starter active" 51×31, "" 51×31, "Monthly Yearly One-time" 1×1, "Growth active" 51×31, "" 51×31, "Monthly Yearly One-time" 1×1, "Chain active" 51×31, "" 51×31, "Monthly Yearly One-time" 1×1, "New plan active" 51×31, "" 51×31 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states (rows with ids starting `5bec0000-` and "Spec test" text, or recorded values changed and put back after each capture). Nothing was saved through the page: error states send input the server refuses before any write, menus and selects were opened and closed. Local two-factor was switched on in `supabase/config.jsonc` for this step only and switched off again afterwards.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 208 ms on p "Prices and features owners see on their billing page. Limits"; 1440px 196 ms on p "Prices and features owners see on their billing page. Limits".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 1qhkq9j_jo1ux.js 70, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 2nmk3uxedle-9.js 25, 1pc5iujh9i1cr.js 15.

## 14. Tests

`tests/unit/plan-save.test.ts`; `tests/e2e/super-admin.spec.ts` ("categories and plans can be added").

## 15. Known issues and open questions

- The page says "Limits are recorded for reference, not enforced yet.", but owners are already stopped at their plan's limits (owner dashboard, Step 8a) and a restaurant's Plan tab says "Limits are enforced on new items only" (code `plans/page.tsx`).
- Name and Order fall back to Zod's built-in messages (e.g. "Too small: expected string to have >=2 characters") instead of written ones (code `schemas.ts:planSchema`; the same message shows on Categories, browser).
