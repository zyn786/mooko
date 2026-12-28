# Super Admin: Categories

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/super-admin/categories` | admin | complete | 2026-12-29 | all V2 flags on (port 3100); no flag | local test Super Admin `admin.check@example.test` (authenticator enrolled on the local database for this step; every admin capture uses an AAL2 session); local test owner of Caffé Praha (non-admin check); signed out |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/super-admin/categories/page.tsx`; `CategoryList`, `CategoryRow` in `src/features/super-admin/components/catalog-editors.tsx`; action `saveCategory` | code |
| Who can open it | signed out → the proxy redirects to `/login?next=…`; signed in without the `super_admin` role → 404 (`getAdminGate`, `src/features/super-admin/guard.ts:15-19`); admin whose session is not AAL2 → the two-factor screen replaces the page at the same address (`src/app/super-admin/layout.tsx:164-173`) | code |
| Title | "Categories · Mooko Admin" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

The business categories owners choose at sign-up (and admins in New restaurant): add, rename, hide, reorder. Primary action: "Add category" / "Save".

|  |  |
|---|---|
| Arrives from | the Platform settings tabs |
| Exits | the Mooko page tab |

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
| Mooko page | /super-admin/brand-page | main |  |
| Categories | /super-admin/categories | main |  |
| Find a restaurant | /super-admin/restaurants | header |  |

## 3. Layout

1. h1 "Platform settings", "Restaurants pick one when they sign up. Hidden categories stay on existing restaurants but can't be chosen by new ones."; tabs.
2. "Add a category" fold (a `details` button, open by itself when there are none): Name (placeholder "e.g. Bakery"), "Short code" ("Filled in from the name. Can't be changed later."), Shown/Hidden switch, "Add category".
3. h2 "All categories" with "N shown · N hidden"; an ordered list: position number, name, "`slug` · Used by N restaurant(s)" or "No restaurants yet", Active/Hidden pill (from 640px), Move up / Move down, Edit. Edit swaps the row for the form (Save) and "Cancel".
4. "The number is the position in the category picker. Use the arrows to reorder."
5. Empty: "No categories yet. Add the first one above."

The admin shell (black top bar and drawer on phones, icon rail at 768-1023px, black sidebar with search from 1024px) and the access gate are described in `admin/super-admin.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 963px | none | sticky header 320×56px top 0px z30 | [default-320.webp](../screenshots/admin/categories/default-320.webp) |
| 390px | 939px | none | sticky header 390×56px top 0px z30 | [default-390.webp](../screenshots/admin/categories/default-390.webp) |
| 768px | 1024px | none | sticky aside 72×1024px top 0px zauto | [default-768.webp](../screenshots/admin/categories/default-768.webp) |
| 1440px | 900px | none | sticky aside 256×900px top 0px zauto | [default-1440.webp](../screenshots/admin/categories/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/56 | aside @0/900 |
| main @56/883 | nav "Super Admin" @116/228 |
| nav "Platform settings" @207/44 | main @0/866 |
|  | nav "Platform settings" @130/44 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "Overview", "Restaurants", "Billing", "Security", "Restaurant dashboard", "Sign out", "Active", "Edit".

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
| body | ADMIN Platform settings Restaurants pick | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×939 |
| main | Platform settings Restaurants pick one w | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 16px | none | 390×883 |
| h1 | Platform settings | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | All categories | Plus Jakarta Sans 18px/28px 600 ls -0.45px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 112×28 |
| bodyText | Restaurants pick one when they sign up. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| mutedText | Restaurants pick one when they sign up. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| outlineButton | Edit | Inter 16px/24px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 12px | 8px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 42×44 |
| headerBar | ADMIN | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 0px | 0px | none | 390×56 |

Icons (lucide, rendered size, count at 390): search 20px ×1, menu 20px ×1, plus 16px ×1, chevron-down 16px ×1, arrow-up 16px ×7, arrow-down 16px ×7, pencil 16px ×7.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /_next/image?url=%2Ficons%2Ficon-192.png&w=96&q=75 |  | 0x0 | "" (decorative) | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 0x0 | "Mooko" | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 84x24 | "Mooko" | lazy |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (24); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- ADMIN

**main**

- Platform settings
- Restaurants pick one when they sign up. Hidden categories stay on existing restaurants but can't be chosen by new ones.
- Mooko page
- Categories
- Add a category
- All categories
- 7 shown · 0 hidden
- Position
- 1
- Café
- cafe · Used by 1 restaurant
- Position
- 2
- Coffee shop
- coffee-shop · No restaurants yet
- Position
- 3
- Restaurant
- restaurant · No restaurants yet
- Position
- 4
- Bakery
- bakery · No restaurants yet
- Position
- 5
- Fast food
- fast-food · No restaurants yet
- Position
- 6
- Dessert shop
- dessert-shop · No restaurants yet
- Position
- 7
- Other hospitality
- other · No restaurants yet
- The number is the position in the category picker. Use the arrows to reorder.

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Name
- Short code
- Filled in from the name. Can't be changed later.
- Shown
- Add category
- Too small: expected string to have >=2 characters
- Use lowercase letters, numbers and hyphens.
- Check the highlighted fields.
- Can't be changed after creation.
- Save
- Cancel

**aria-labels**: `a: Super Admin overview`, `a: Find a restaurant`, `nav: Super Admin`, `a: Overview`, `a: Restaurants`, `a: Billing`, `a: Platform settings`, `a: Security`, `a: Restaurant dashboard`, `input: Quick search: restaurants`, `nav: Super Admin`, `a: Find a restaurant`, `button: Open menu`, `nav: Platform settings`, `button: New category active`, `ol: All categories`, `button: Move Café up`, `button: Move Café down`, `button: Edit Café`, `button: Move Coffee shop up`, `button: Move Coffee shop down`, `button: Edit Coffee shop`, `button: Move Restaurant up`, `button: Move Restaurant down`, `button: Edit Restaurant`, `button: Move Bakery up`, `button: Move Bakery down`, `button: Edit Bakery`, `button: Move Fast food up`, `button: Move Fast food down`, `button: Edit Fast food`, `button: Move Dessert shop up`, `button: Move Dessert shop down`, `button: Edit Dessert shop`, `button: Move Other hospitality up`, `button: Move Other hospitality down`, `button: Edit Other hospitality`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko", "Mooko"

**Placeholders**: q: Find a restaurant; new-name: e.g. Bakery

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| ADMIN | link | header | always | navigates to `/super-admin` | 157×24 | 224×24 |
| Find a restaurant | link | header | always | navigates to `/super-admin/restaurants` | 44×44 | hidden |
| Open menu | button | header | always |  | 44×44 | hidden |
| Mooko page | link | main | always | navigates to `/super-admin/brand-page` | 114×44 | 116×44 |
| Categories | link | main | always | navigates to `/super-admin/categories` | 103×44 | 106×44 |
| Add a category | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 193×44 | 185×44 |
| (no name) | input (text) | main | always |  | 316×44 | 403×44 |
| Move Café up | button | main | disabled | renumbers positions 10, 20, 30… and saves the rows that changed; toast "<name> moved up/down." | 44×44 | 40×40 |
| Move Café down | button | main | always | renumbers positions 10, 20, 30… and saves the rows that changed; toast "<name> moved up/down." | 44×44 | 40×40 |
| Edit | button | main | always | swaps the row for its form | 42×44 | 76×44 |
| Move Coffee shop up | button | main | always | renumbers positions 10, 20, 30… and saves the rows that changed; toast "<name> moved up/down." | 44×44 | 40×40 |
| Move Coffee shop down | button | main | always | renumbers positions 10, 20, 30… and saves the rows that changed; toast "<name> moved up/down." | 44×44 | 40×40 |
| Edit | button | main | always | swaps the row for its form | 42×44 | 76×44 |
| Move Restaurant up | button | main | always | renumbers positions 10, 20, 30… and saves the rows that changed; toast "<name> moved up/down." | 44×44 | 40×40 |
| Move Restaurant down | button | main | always | renumbers positions 10, 20, 30… and saves the rows that changed; toast "<name> moved up/down." | 44×44 | 40×40 |
| Edit | button | main | always | swaps the row for its form | 42×44 | 76×44 |
| Move Bakery up | button | main | always | renumbers positions 10, 20, 30… and saves the rows that changed; toast "<name> moved up/down." | 44×44 | 40×40 |
| Move Bakery down | button | main | always | renumbers positions 10, 20, 30… and saves the rows that changed; toast "<name> moved up/down." | 44×44 | 40×40 |
| Edit | button | main | always | swaps the row for its form | 42×44 | 76×44 |
| Move Fast food up | button | main | always | renumbers positions 10, 20, 30… and saves the rows that changed; toast "<name> moved up/down." | 44×44 | 40×40 |
| Move Fast food down | button | main | always | renumbers positions 10, 20, 30… and saves the rows that changed; toast "<name> moved up/down." | 44×44 | 40×40 |
| Edit | button | main | always | swaps the row for its form | 42×44 | 76×44 |
| Move Dessert shop up | button | main | always | renumbers positions 10, 20, 30… and saves the rows that changed; toast "<name> moved up/down." | 44×44 | 40×40 |
| Move Dessert shop down | button | main | always | renumbers positions 10, 20, 30… and saves the rows that changed; toast "<name> moved up/down." | 44×44 | 40×40 |
| Edit | button | main | always | swaps the row for its form | 42×44 | 76×44 |
| Move Other hospitality up | button | main | always | renumbers positions 10, 20, 30… and saves the rows that changed; toast "<name> moved up/down." | 44×44 | 40×40 |
| Move Other hospitality down | button | main | disabled | renumbers positions 10, 20, 30… and saves the rows that changed; toast "<name> moved up/down." | 44×44 | 40×40 |
| Edit | button | main | always | swaps the row for its form | 42×44 | 76×44 |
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

**Category** (client form → server action):

| Field | Rules | Error |
|---|---|---|
| Name | 2-60 | "Too small: expected string to have >=2 characters" (Zod's built-in message) |
| Short code | lower-case letters, numbers and hyphens, ≤ 40, unique; locked after creation | "Use lowercase letters, numbers and hyphens." / "That category slug already exists." |
| Shown / Hidden | switch | — |

Refused input: errors under the fields and the toast "Check the highlighted fields." (browser, state add-empty).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /super-admin/categories | Platform settings | [default-320.webp](../screenshots/admin/categories/default-320.webp), [default-390.webp](../screenshots/admin/categories/default-390.webp), [default-768.webp](../screenshots/admin/categories/default-768.webp), [default-1440.webp](../screenshots/admin/categories/default-1440.webp) |
| add-open | 390, 1440 | 200 /super-admin/categories | Platform settings | [add-open-390.webp](../screenshots/admin/categories/add-open-390.webp), [add-open-1440.webp](../screenshots/admin/categories/add-open-1440.webp) |
| add-empty | 390, 1440 | 200 /super-admin/categories (pressed Add category with no name (refused by the server before any write)) | Platform settings | [add-empty-390.webp](../screenshots/admin/categories/add-empty-390.webp), [add-empty-1440.webp](../screenshots/admin/categories/add-empty-1440.webp) |
| edit-open | 390, 1440 | 200 /super-admin/categories | Platform settings | [edit-open-390.webp](../screenshots/admin/categories/edit-open-390.webp), [edit-open-1440.webp](../screenshots/admin/categories/edit-open-1440.webp) |

| State | What shows | Source |
|---|---|---|
| default | 7 categories, all shown, add form folded | browser |
| add form open | state add-open | browser |
| refused | state add-empty | browser |
| editing a row | Café's form with the short code locked (state edit-open) | browser |
| no categories | add form open + "No categories yet. Add the first one above." | code |

## 9. Data in

`listCategoriesForAdmin()` (name, slug, order, active, restaurants using it).

## 10. Data out and side effects

`saveCategory` → `business_categories` insert/update (RLS: AAL2 Super Admin; audited).

## 11. Roles

Super Admin only.

## 12. Accessibility

Heading order (390): h1 "Platform settings" → h2 "All categories".

Landmarks: header, main, nav "Platform settings".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | ADMIN | outline 1px #111111 @0.5 |
| 2 | a | Find a restaurant | outline 1px #111111 @0.5 |
| 3 | button | Open menu | outline 1px #111111 @0.5 |
| 4 | a | Mooko page | outline 1px #111111 @0.5 |
| 5 | a | Categories | outline 1px #111111 @0.5 |
| 6 | summary | Add a category | outline 1px #111111 @0.5 |
| 7 | button | Move Café down | shadow #111111 @0.5 0px 0px 0px 3px, |
| 8 | button | Edit Café | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 9 | button | Move Coffee shop up | shadow #111111 @0.5 0px 0px 0px 3px, |
| 10 | button | Move Coffee shop down | shadow #111111 @0.5 0px 0px 0px 3px, |
| 11 | button | Edit Coffee shop | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 12 | button | Move Restaurant up | shadow #111111 @0.5 0px 0px 0px 3px, |
| 13 | button | Move Restaurant down | shadow #111111 @0.5 0px 0px 0px 3px, |
| 14 | button | Edit Restaurant | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 15 | button | Move Bakery up | shadow #111111 @0.5 0px 0px 0px 3px, |
| 16 | button | Move Bakery down | shadow #111111 @0.5 0px 0px 0px 3px, |
| 17 | button | Edit Bakery | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 18 | button | Move Fast food up | shadow #111111 @0.5 0px 0px 0px 3px, |
| 19 | button | Move Fast food down | shadow #111111 @0.5 0px 0px 0px 3px, |
| 20 | button | Edit Fast food | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 21 | button | Move Dessert shop up | shadow #111111 @0.5 0px 0px 0px 3px, |
| 22 | button | Move Dessert shop down | shadow #111111 @0.5 0px 0px 0px 3px, |
| 23 | button | Edit Dessert shop | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 24 | button | Move Other hospitality up | shadow #111111 @0.5 0px 0px 0px 3px, |
| 25 | button | Edit Other hospitality | shadow #111111 @0.5 0px 0px 0px 3px, rgb |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Restaurants pick one when they sign up. Hidden cat | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 600 | Mooko page | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | 7 shown · 0 hidden | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 400 | The number is the position in the category picker. | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | cafe · Used by 1 restaurant | 14 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 700 | ADMIN | 1 |
| 16.54 | yes | #111111 (brand black / --foreground) | #F0F0ED (soft / --muted) | 15px / 600 | Position | 7 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Platform settings | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 600 | Categories | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 18px / 600 | All categories | 1 |

Controls under 44px in either dimension at 390: "ADMIN" 157×24, "Edit" 42×44, "Edit" 42×44, "Edit" 42×44, "Edit" 42×44, "Edit" 42×44, "Edit" 42×44, "Edit" 42×44 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states (rows with ids starting `5bec0000-` and "Spec test" text, or recorded values changed and put back after each capture). Nothing was saved through the page: error states send input the server refuses before any write, menus and selects were opened and closed. Local two-factor was switched on in `supabase/config.jsonc` for this step only and switched off again afterwards.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 204 ms on p "Restaurants pick one when they sign up. Hidden categories st"; 1440px 144 ms on p "Restaurants pick one when they sign up. Hidden categories st".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 1qhkq9j_jo1ux.js 70, 0g0n76bq2gaej.js 47, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 2nmk3uxedle-9.js 25.

## 14. Tests

`tests/e2e/super-admin.spec.ts` ("categories and plans can be added").

## 15. Known issues and open questions

- Pressing "Add category" with no name shows Zod's built-in English message "Too small: expected string to have >=2 characters" under Name (browser, state add-empty).
- Moving one category can save several rows one after another; if one save fails, the earlier ones stay saved and the order is left half-changed (code `catalog-editors.tsx:40-57`).
- On phones the Active/Hidden pill is not shown, so a hidden category is marked only by grey text (code `catalog-editors.tsx`, `sm:inline`).
