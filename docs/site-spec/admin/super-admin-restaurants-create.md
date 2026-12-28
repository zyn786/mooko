# Super Admin: New restaurant

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/super-admin/restaurants/create` | admin | complete | 2026-12-29 | all V2 flags on (port 3100); no flag | local test Super Admin `admin.check@example.test` (authenticator enrolled on the local database for this step; every admin capture uses an AAL2 session); local test owner of Caffé Praha (non-admin check); signed out |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/super-admin/restaurants/create/page.tsx`; form `src/features/super-admin/components/create-restaurant-form.tsx`; action `createRestaurant` (`src/features/super-admin/actions.ts`), schema `createRestaurantSchema` | code |
| Who can open it | signed out → the proxy redirects to `/login?next=…`; signed in without the `super_admin` role → 404 (`getAdminGate`, `src/features/super-admin/guard.ts:15-19`); admin whose session is not AAL2 → the two-factor screen replaces the page at the same address (`src/app/super-admin/layout.tsx:164-173`) | code |
| Title | "New restaurant · Mooko Admin" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Create a restaurant for an owner, with its main branch, and invite the owner. Primary action: "Create restaurant & invite owner".

|  |  |
|---|---|
| Arrives from | "New restaurant" on the Overview and the restaurant list |
| Exits | after success: "Back to restaurants"; the sidebar |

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
| Find a restaurant | /super-admin/restaurants | header |  |

## 3. Layout

Narrow column (672px). h1 "New restaurant", "Creates the restaurant (pending approval), its main branch, and invites the owner." One white card:

1. "Restaurant name"; "Web address" with the hint "mooko.app/b/<slug>" (filled from the name until edited); "Category" select ("Choose a category").
2. Fieldset "Contact & location (optional, also set on the main branch)": Phone (placeholder "0300 1234567"), City ("Lahore"), Address (two columns from 640px).
3. "Approve now" switch row: off "Starts pending. Approve it later from its page."; on "Starts approved. Its page goes live once the owner publishes it."
4. "Owner email", "Owner name (optional)".
5. "Create restaurant & invite owner" (48px, full width on phones).

After success the card is replaced by "<name> created" and either "The owner has been emailed an invitation." or, without email delivery, "Email delivery isn't configured, so no email was sent. Share this sign-in link with the owner — they must use the invited email address:" with the link and "Copy", then "Back to restaurants".

The admin shell (black top bar and drawer on phones, icon rail at 768-1023px, black sidebar with search from 1024px) and the access gate are described in `admin/super-admin.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 1240px | none | sticky header 320×56px top 0px z30 | [default-320.webp](../screenshots/admin/restaurants-create/default-320.webp) |
| 390px | 1216px | none | sticky header 390×56px top 0px z30 | [default-390.webp](../screenshots/admin/restaurants-create/default-390.webp) |
| 768px | 1024px | none | sticky aside 72×1024px top 0px zauto | [default-768.webp](../screenshots/admin/restaurants-create/default-768.webp) |
| 1440px | 955px | none | sticky aside 256×900px top 0px zauto | [default-1440.webp](../screenshots/admin/restaurants-create/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/56 | aside @0/900 |
| main @56/1160 | nav "Super Admin" @116/228 |
|  | main @0/955 |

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
| body | ADMIN New restaurant Creates the restaur | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1216 |
| main | New restaurant Creates the restaurant (p | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 16px | none | 390×1160 |
| h1 | New restaurant | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| bodyText | Creates the restaurant (pending approval | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| mutedText | Creates the restaurant (pending approval | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| primaryButton | Create restaurant & invite owner | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 0px 24px | none | 316×48 |
| outlineButton | Choose a category | Inter 16px/24px 400 (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | 1px solid #D4D4CE (--input) | 12px | 8px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 316×48 |
| input |  | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | 1px solid #D4D4CE (--input) | 12px | 4px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 316×44 |
| select | Café Coffee shop Restaurant Bakery Fast | Inter 16px/normal 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 1×1 |
| label | Restaurant name | Inter 15px/15px 500 (1440: 14px/14px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 316×15 |
| card | Restaurant name Web address mooko.app/b/ | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 20px 0px | none | 350×1009 |
| headerBar | ADMIN | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 0px | 0px | none | 390×56 |

Icons (lucide, rendered size, count at 390): search 20px ×1, menu 20px ×1, chevron-down 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /_next/image?url=%2Ficons%2Ficon-192.png&w=96&q=75 |  | 0x0 | "" (decorative) | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 0x0 | "Mooko" | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 84x24 | "Mooko" | lazy |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (3); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (8); all 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- ADMIN

**main**

- New restaurant
- Creates the restaurant (pending approval), its main branch, and invites the owner.
- Restaurant name
- Web address
- mooko.app/b/…
- Category
- Choose a category
- Café
- Coffee shop
- Restaurant
- Bakery
- Fast food
- Dessert shop
- Other hospitality
- Contact & location (optional, also set on the main branch)
- Phone
- City
- Address
- Approve now
- Starts pending. Approve it later from its page.
- Owner email
- Owner name (optional)
- Create restaurant & invite owner

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- mooko.app/b/spec-test-diner
- Café
- Coffee shop
- Restaurant
- Bakery
- Fast food
- Dessert shop
- Other hospitality
- Starts approved. Its page goes live once the owner publishes it.
- Name must be at least 2 characters.
- Web address must be at least 3 characters.
- Choose a category.
- Enter a valid email address.
- Check the highlighted fields.

**aria-labels**: `a: Super Admin overview`, `a: Find a restaurant`, `nav: Super Admin`, `a: Overview`, `a: Restaurants`, `a: Billing`, `a: Platform settings`, `a: Security`, `a: Restaurant dashboard`, `input: Quick search: restaurants`, `nav: Super Admin`, `a: Find a restaurant`, `button: Open menu`, `button: Approve now`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko", "Mooko"

**Placeholders**: q: Find a restaurant; phone: 0300 1234567; city: Lahore

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| ADMIN | link | header | always | navigates to `/super-admin` | 157×24 | 224×24 |
| Find a restaurant | link | header | always | navigates to `/super-admin/restaurants` | 44×44 | hidden |
| Open menu | button | header | always |  | 44×44 | hidden |
| (no name) | input (text) | main | always |  | 316×44 | 622×44 |
| Choose a category | combobox | main | always |  | 316×48 | 622×36 |
| Café Coffee shop Restaurant Bakery Fast food Dessert shop Other hospit | select | main | always |  | 1×1 | 1×1 |
| phone | input (tel) | main | always |  | 316×44 | 301×44 |
| city | input (text) | main | always |  | 316×44 | 301×44 |
| address | input (text) | main | always |  | 316×44 | 622×44 |
| Approve now | switch | main | always | switch: starts approved (active) instead of pending | 51×31 | 32×18 |
| ownerEmail | input (email) | main | always |  | 316×44 | 301×44 |
| ownerName | input (text) | main | always |  | 316×44 | 301×44 |
| Create restaurant & invite owner | button | main | always | `createRestaurant`: checks the slug is free, creates or finds the owner's account, RPC `admin_create_restaurant`, sends the invite | 316×48 | 266×48 |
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

**New restaurant** (server action, `noValidate`):

| Field | Type | Rules | Error |
|---|---|---|---|
| Restaurant name | text, required | 2-80 characters | "Name must be at least 2 characters." |
| Web address | text, lower-cased as typed | `slugSchema` (at least 3 characters); must be free | "Web address must be at least 3 characters." (browser); "That web address is already taken." / "Already taken." |
| Category | select | a category id | "Choose a category." |
| Phone | tel | optional Pakistani phone | the validator's message |
| City / Address | text | ≤ 80 / ≤ 300 | "City must be 80 characters or fewer." / "Address must be 300 characters or fewer." |
| Approve now | switch | — | — |
| Owner email | email, required | valid email | "Enter a valid email address." (browser) |
| Owner name (optional) | text | ≤ 120 | — |

Refused input: errors under the fields and the toast "Check the highlighted fields." (browser, state empty-submit). Success toasts: "Created. Invitation emailed to <email>." or "Created. Share the sign-in link with the owner."

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /super-admin/restaurants/create | New restaurant | [default-320.webp](../screenshots/admin/restaurants-create/default-320.webp), [default-390.webp](../screenshots/admin/restaurants-create/default-390.webp), [default-768.webp](../screenshots/admin/restaurants-create/default-768.webp), [default-1440.webp](../screenshots/admin/restaurants-create/default-1440.webp) |
| filled | 390, 1440 | 200 /super-admin/restaurants/create (typed a name; the web address fills itself (not submitted)) | New restaurant | [filled-390.webp](../screenshots/admin/restaurants-create/filled-390.webp), [filled-1440.webp](../screenshots/admin/restaurants-create/filled-1440.webp) |
| category-open | 390, 1440 | 200 /super-admin/restaurants/create | New restaurant | [category-open-390.webp](../screenshots/admin/restaurants-create/category-open-390.webp), [category-open-1440.webp](../screenshots/admin/restaurants-create/category-open-1440.webp) |
| approve-on | 390, 1440 | 200 /super-admin/restaurants/create (switched Approve now on (not submitted)) | New restaurant | [approve-on-390.webp](../screenshots/admin/restaurants-create/approve-on-390.webp), [approve-on-1440.webp](../screenshots/admin/restaurants-create/approve-on-1440.webp) |
| empty-submit | 390, 1440 | 200 /super-admin/restaurants/create (pressed Create with every field empty (refused by the server before any write)) | New restaurant | [empty-submit-390.webp](../screenshots/admin/restaurants-create/empty-submit-390.webp), [empty-submit-1440.webp](../screenshots/admin/restaurants-create/empty-submit-1440.webp) |

| State | What shows | Source |
|---|---|---|
| empty form | default | browser |
| name typed | web address and hint fill in (state filled) | browser |
| category open | Café, Coffee shop, Restaurant, Bakery, Fast food, Dessert shop, Other hospitality (state category-open) | browser |
| approve on | hint changes (state approve-on) | browser |
| refused | field errors + toast (state empty-submit) | browser |
| created | success card (not rendered: creating would add a restaurant) | code `create-restaurant-form.tsx:52-88` |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Select: Category

| Item | Value |
|---|---|
| Kind | listbox |
| Opened by | the Category field |
| Title | none |
| Text | the active categories in picker order |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | Super Admin |
| Evidence | browser: [category-open-390](../screenshots/admin/restaurants-create/category-open-390.webp), [category-open-1440](../screenshots/admin/restaurants-create/category-open-1440.webp) |

## 9. Data in

`getBusinessCategories()` (active categories in picker order).

## 10. Data out and side effects

`createRestaurant` → `ensureAccountForEmail` (invite-only account when new), RPC `admin_create_restaurant` (restaurant, main branch, owner membership, trial; audited), `inviteEmail` through the mailer.

## 11. Roles

Super Admin only.

## 12. Accessibility

Heading order (390): h1 "New restaurant".

Landmarks: header, main.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | ADMIN | outline 1px #111111 @0.5 |
| 2 | a | Find a restaurant | outline 1px #111111 @0.5 |
| 3 | button | Open menu | outline 1px #111111 @0.5 |
| 4 | input |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 5 | input |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 6 | button | Choose a category | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 7 | input | phone | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 8 | input | city | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 9 | input | address | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 10 | button | Approve now | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 11 | input | ownerEmail | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 12 | input | ownerName | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 13 | button | Create restaurant & invite owner | shadow #111111 @0.5 0px 0px 0px 3px, |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Creates the restaurant (pending approval), its mai | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | mooko.app/b/… | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 16px / 400 | Choose a category | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | (optional, also set on the main branch) | 1 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 700 | ADMIN | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | New restaurant | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 500 | Restaurant name | 9 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 600 | Contact & location (optional, also set on the main | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 16px / 600 | Create restaurant & invite owner | 1 |

Controls under 44px in either dimension at 390: "ADMIN" 157×24, "Café Coffee shop Restaurant Bakery Fast food Dessert shop Other hospit" 1×1, "Approve now" 51×31, "" 51×31 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states (rows with ids starting `5bec0000-` and "Spec test" text, or recorded values changed and put back after each capture). Nothing was saved through the page: error states send input the server refuses before any write, menus and selects were opened and closed. Local two-factor was switched on in `supabase/config.jsonc` for this step only and switched off again afterwards.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 164 ms on p "Creates the restaurant (pending approval), its main branch,"; 1440px 176 ms on p "Creates the restaurant (pending approval), its main branch,".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 1qhkq9j_jo1ux.js 70, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 2nmk3uxedle-9.js 25, 3l7xyu20gtf0k.js 13.

## 14. Tests

`tests/e2e/journeys.spec.ts` (admin creates a restaurant, line ~171), `tests/e2e/super-admin.spec.ts` (every admin page without horizontal overflow; access control: two-factor first, owners get 404).

## 15. Known issues and open questions

- The page description says the restaurant is created "(pending approval)", but the "Approve now" switch can create it approved (code `create/page.tsx`, `create-restaurant-form.tsx:179-190`).
