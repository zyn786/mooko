# Super Admin: Restaurants

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/super-admin/restaurants` | admin | complete | 2026-12-29 | all V2 flags on (port 3100); no flag | local test Super Admin `admin.check@example.test` (authenticator enrolled on the local database for this step; every admin capture uses an AAL2 session); local test owner of Caffé Praha (non-admin check); signed out |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/super-admin/restaurants/page.tsx`; status menu `src/features/super-admin/components/status-actions.tsx`; filter schema `adminListFilterSchema` (`src/features/super-admin/schemas.ts`) | code |
| Who can open it | signed out → the proxy redirects to `/login?next=…`; signed in without the `super_admin` role → 404 (`getAdminGate`, `src/features/super-admin/guard.ts:15-19`); admin whose session is not AAL2 → the two-factor screen replaces the page at the same address (`src/app/super-admin/layout.tsx:164-173`) | code |
| Query string | `q` (name or web address, up to 60 characters), `status` = all/active/pending/suspended/archived, `plan` = not-live/never-scanned/trial-ending/none (follow-up views), `sort` = newest/oldest/name, `page` | code |
| Title | "Restaurants · Mooko Admin" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Find any restaurant, see whether guests can open its page and where it stands on its plan, and change its status. Primary action: open a restaurant; secondary: "New restaurant".

|  |  |
|---|---|
| Arrives from | sidebar "Restaurants", the search box on every admin page, the Overview attention cards (`?plan=…`) |
| Exits | a row or card → `/super-admin/restaurants/<id>`, `/b/<slug>` (new tab, live restaurants only), "No owner yet: add one" → the Team tab, "New restaurant" |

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
| New restaurant | /super-admin/restaurants/create | main |  |
| All 9 | /super-admin/restaurants | main |  |
| Active 9 | /super-admin/restaurants?status=active | main |  |
| Suspended 0 | /super-admin/restaurants?status=suspended | main |  |
| Archived 0 | /super-admin/restaurants?status=archived | main |  |
| Not live yet | /super-admin/restaurants?plan=not-live | main |  |
| Never scanned | /super-admin/restaurants?plan=never-scanned | main |  |
| Trial ending | /super-admin/restaurants?plan=trial-ending | main |  |
| No plan | /super-admin/restaurants?plan=none | main |  |
| Newest | /super-admin/restaurants | main |  |
| Oldest | /super-admin/restaurants?sort=oldest | main |  |
| A–Z | /super-admin/restaurants?sort=name | main |  |
| Spec Test Cafe | /super-admin/restaurants/<uuid> | main |  |
| /b/spec-test-cafe (opens public page) | /b/spec-test-cafe | main | new tab |
| Chai Adda | /super-admin/restaurants/<uuid> | main |  |
| /b/chai-adda-1797458327910 (opens public page) | /b/chai-adda-1797458327910 | main | new tab |
| Chai Adda | /super-admin/restaurants/<uuid> | main |  |
| /b/chai-adda-1797458192440 (opens public page) | /b/chai-adda-1797458192440 | main | new tab |
| Bc Cafe | /super-admin/restaurants/<uuid> | main |  |
| /b/bc-cafe-1797453023889 (opens public page) | /b/bc-cafe-1797453023889 | main | new tab |
| Bc Cafe | /super-admin/restaurants/<uuid> | main |  |
| /b/bc-cafe-1797452988745 (opens public page) | /b/bc-cafe-1797452988745 | main | new tab |
| Bc Cafe | /super-admin/restaurants/<uuid> | main |  |
| /b/bc-cafe-1797452795860 (opens public page) | /b/bc-cafe-1797452795860 | main | new tab |
| Bc Cafe | /super-admin/restaurants/<uuid> | main |  |
| /b/bc-cafe-1797452388923 (opens public page) | /b/bc-cafe-1797452388923 | main | new tab |
| Bc Cafe | /super-admin/restaurants/<uuid> | main |  |
| /b/bc-cafe-1797451831912 (opens public page) | /b/bc-cafe-1797451831912 | main | new tab |
| Caffé Praha | /super-admin/restaurants/<uuid> | main |  |
| /b/cafe-praha (opens public page) | /b/cafe-praha | main | new tab |
| Find a restaurant | /super-admin/restaurants | header |  |

## 3. Layout

1. h1 "Restaurants", "N restaurants", "New restaurant".
2. Search form "Search name or web address" with a search button, and status pills All / Active / (Pending, only when any) / Suspended / Archived with counts.
3. "Follow up" dashed chips: Not live yet, Never scanned, Trial ending, No plan. An active chip adds a status line (e.g. "Never scanned · no QR code or NFC tag has been scanned yet") with "Show all".
4. Sort links Newest / Oldest / A–Z (hidden on "Trial ending", which is always soonest first).
5. Phones: one card per restaurant (initials or logo, name, city · category, status menu; live badge, plan line; owner email and scan count). From 768px a table: Restaurant (name, `/b/slug` link, owner), Location (from 1024px), Page & plan (live badge + plan line), Scans (count + "Last scan …"), Joined (from 1280px), and a "…" status menu. The whole row opens the restaurant.
6. Live badge: Live (lime), Awaiting approval / Suspended / Offline · no plan (amber), Unpublished / Archived (grey). Plan line: "Free trial · N days left · ends …", "<plan> · Paid until …", "No expiry", "<plan> · past due", "No plan".
7. Empty: "No restaurants found" / "Try another search or filter.", or the follow-up's own text (e.g. "No trials end in the next 7 days" / "Nothing to follow up on right now.").

The admin shell (black top bar and drawer on phones, icon rail at 768-1023px, black sidebar with search from 1024px) and the access gate are described in `admin/super-admin.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 2220px | none | sticky header 320×56px top 0px z30 | [default-320.webp](../screenshots/admin/restaurants/default-320.webp) |
| 390px | 2220px | none | sticky header 390×56px top 0px z30 | [default-390.webp](../screenshots/admin/restaurants/default-390.webp) |
| 768px | 1212px | none | sticky aside 72×1024px top 0px zauto | [default-768.webp](../screenshots/admin/restaurants/default-768.webp) |
| 1440px | 1175px | none | sticky aside 256×900px top 0px zauto | [default-1440.webp](../screenshots/admin/restaurants/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/56 | aside @0/900 |
| main @56/2164 | nav "Super Admin" @116/228 |
| nav "Filter by status" @283/44 | main @0/1175 |
| nav "Follow up" @351/44 | nav "Filter by status" @138/44 |
| nav "Sort" @411/44 | nav "Follow up" @206/44 |
|  | nav "Sort" @266/36 |

Text visible at 320 but not 1440: "scans", "Islamabad · Café".

Text visible at 1440 but not 320: "Overview", "Billing", "Platform settings", "Security", "Restaurant dashboard", "Sign out", "Restaurant", "Location", "Page & plan", "Scans", "Joined", "Actions", "/b/", "spec-test-cafe", "(opens public page)", "No category", "19 Dec 2026", "chai-adda-1797458327910", "17 Dec 2026", "chai-adda-1797458192440", "bc-cafe-1797453023889", "bc-cafe-1797452988745", "bc-cafe-1797452795860", "bc-cafe-1797452388923", "bc-cafe-1797451831912".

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
| body | ADMIN Restaurants 9 restaurants New rest | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×2220 |
| main | Restaurants 9 restaurants New restaurant | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 16px | none | 390×2164 |
| h1 | Restaurants | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| bodyText | 9 restaurants | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| mutedText | 9 restaurants | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| primaryButton | New restaurant | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 12px | none | 167×44 |
| outlineButton | Active 9 | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 8px 0px 16px | none | 103×44 |
| input | Search restaurants | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #D4D4CE (--input) | 12px | 4px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 300×44 |
| card | ST Spec Test Cafe Lahore Live Free trial | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 16px 0px | none | 350×185 |
| headerBar | ADMIN | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 0px | 0px | none | 390×56 |
| badge | 9 | Inter 13px/18px 500 (1440: 12px/16px) | #FFFFFF (white / --card) | #FFFFFF @0.15 (hard-coded) | none | 3.35544e+07px | 2px 6px | none | 24×22 |

Icons (lucide, rendered size, count at 390): search 20px ×1, menu 20px ×1, plus 16px ×1, search 16px ×1, ellipsis 16px ×9, user 14px ×9.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /_next/image?url=%2Ficons%2Ficon-192.png&w=96&q=75 |  | 0x0 | "" (decorative) | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 0x0 | "Mooko" | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 84x24 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_88,h_88,g_auto/v1796484336/mooko/restaurants/d9b | 88x88 | 44x44 | "" (decorative) |  |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_88,h_88,g_auto/v1796484336/mooko/restaurants/d9b | 88x88 | 0x0 | "" (decorative) |  |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (13); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- ADMIN

**main**

- Restaurants
- 9 restaurants
- New restaurant
- All
- 9
- Active
- 9
- Suspended
- 0
- Archived
- 0
- Follow up
- Not live yet
- Never scanned
- Trial ending
- No plan
- Sort
- Newest
- Oldest
- A–Z
- ST
- Spec Test Cafe
- Lahore
- Live
- Free trial
- 21 days left · ends 18 Jan 2027
- spec.reg@example.test
- 0 scans
- CA
- Chai Adda
- Lahore
- Live
- Free trial
- 19 days left · ends 16 Jan 2027
- audit-owner-1797458327910@t.mooko
- 0 scans
- CA
- Chai Adda
- Lahore
- Live
- Free trial
- 19 days left · ends 16 Jan 2027
- audit-owner-1797458192440@t.mooko
- 0 scans
- BC
- Bc Cafe
- Lahore
- Live
- Free trial
- 18 days left · ends 16 Jan 2027
- bc-owner-1797453023889@t.mooko
- 0 scans
- BC
- Bc Cafe
- Lahore
- Live
- Free trial
- 18 days left · ends 16 Jan 2027
- bc-owner-1797452988745@t.mooko
- 0 scans
- BC
- Bc Cafe
- Lahore
- Live
- Free trial
- 18 days left · ends 16 Jan 2027
- bc-owner-1797452795860@t.mooko
- 0 scans
- BC
- Bc Cafe
- Lahore
- Live
- Free trial
- 18 days left · ends 16 Jan 2027
- bc-owner-1797452388923@t.mooko
- 0 scans
- BC
- Bc Cafe
- Lahore
- Live
- Free trial
- 18 days left · ends 16 Jan 2027
- bc-owner-1797451831912@t.mooko
- 0 scans
- Caffé Praha
- Islamabad · Café
- Live
- Growth
- No expiry
- praha.owner@example.test
- 65 scans

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Offline · no plan
- Trial or subscription ended
- Unpublished
- 3 days left · ends 1 Jan 2027
- 1 restaurant
- 0 restaurants
- No restaurants found
- Try another search or filter.
- 8 restaurants
- no QR code or NFC tag has been scanned yet
- Show all
- Trials ending in 7 days
- soonest first
- No trials end in the next 7 days
- Nothing to follow up on right now.
- Suspend
- Archive

**aria-labels**: `a: Super Admin overview`, `a: Find a restaurant`, `nav: Super Admin`, `a: Overview`, `a: Restaurants`, `a: Billing`, `a: Platform settings`, `a: Security`, `a: Restaurant dashboard`, `input: Quick search: restaurants`, `nav: Super Admin`, `a: Find a restaurant`, `button: Open menu`, `input: Search restaurants`, `button: Search`, `nav: Filter by status`, `nav: Follow up`, `nav: Sort`, `button: Change status of Spec Test Cafe`, `button: Change status of Chai Adda`, `button: Change status of Chai Adda`, `button: Change status of Bc Cafe`, `button: Change status of Bc Cafe`, `button: Change status of Bc Cafe`, `button: Change status of Bc Cafe`, `button: Change status of Bc Cafe`, `button: Change status of Caffé Praha`, `button: Change status of Spec Test Cafe`, `button: Change status of Chai Adda`, `button: Change status of Chai Adda`, `button: Change status of Bc Cafe`, `button: Change status of Bc Cafe`, `button: Change status of Bc Cafe`, `button: Change status of Bc Cafe`, `button: Change status of Bc Cafe`, `button: Change status of Caffé Praha`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko", "Mooko", "", ""

**Placeholders**: q: Find a restaurant; q: Search name or web address

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| ADMIN | link | header | always | navigates to `/super-admin` | 157×24 | 224×24 |
| Find a restaurant | link | header | always | navigates to `/super-admin/restaurants` | 44×44 | hidden |
| Open menu | button | header | always |  | 44×44 | hidden |
| New restaurant | link | main | always | → `/super-admin/restaurants/create` | 167×44 | 152×44 |
| Search restaurants | input (search) | main | always |  | 300×44 | 288×44 |
| Search | button | main | always | submits the search form (GET, keeps status/plan/sort) | 42×44 | 42×44 |
| All 9 | link | main | always | status pill → `?status=…` (leaves any follow-up view) | 76×44 | 75×44 |
| Active 9 | link | main | always | status pill → `?status=…` (leaves any follow-up view) | 103×44 | 100×44 |
| Suspended 0 | link | main | always | status pill → `?status=…` (leaves any follow-up view) | 139×44 | 134×44 |
| Archived 0 | link | main | always | status pill → `?status=…` (leaves any follow-up view) | 122×44 | 118×44 |
| Not live yet | link | main | always | follow-up chip → `?plan=…&status=all`; pressing the active one clears it | 114×44 | 109×44 |
| Never scanned | link | main | always | follow-up chip → `?plan=…&status=all`; pressing the active one clears it | 142×44 | 135×44 |
| Trial ending | link | main | always | follow-up chip → `?plan=…&status=all`; pressing the active one clears it | 118×44 | 113×44 |
| No plan | link | main | always | follow-up chip → `?plan=…&status=all`; pressing the active one clears it | 89×44 | 85×44 |
| Newest | link | main | always | sort → `?sort=…` | 78×44 | 74×36 |
| Oldest | link | main | always | sort → `?sort=…` | 71×44 | 67×36 |
| A–Z | link | main | always | sort → `?sort=…` | 52×44 | 50×36 |
| Spec Test Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 240×24 | 263×20 |
| Change status of Spec Test Cafe | button | main | always | "…" menu: Approve (pending), Suspend / Reactivate, Archive | 16×16 | 16×16 |
| Chai Adda | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 240×24 | 366×20 |
| Change status of Chai Adda | button | main | always | "…" menu: Approve (pending), Suspend / Reactivate, Archive | 16×16 | 16×16 |
| Chai Adda | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 240×24 | 366×20 |
| Bc Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 240×24 | 366×20 |
| Change status of Bc Cafe | button | main | always | "…" menu: Approve (pending), Suspend / Reactivate, Archive | 16×16 | 16×16 |
| Bc Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 240×24 | 366×20 |
| Bc Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 240×24 | 366×20 |
| Bc Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 240×24 | 366×20 |
| Bc Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 240×24 | 366×20 |
| Caffé Praha | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 240×24 | 263×20 |
| Change status of Caffé Praha | button | main | always | "…" menu: Approve (pending), Suspend / Reactivate, Archive | 16×16 | 16×16 |
| Quick search: restaurants | input (search) | other | 1440 only |  | hidden | 224×44 |
| Overview | link | other | 1440 only | navigates to `/super-admin` | hidden | 232×44 |
| Restaurants | link | other | 1440 only | navigates to `/super-admin/restaurants` | hidden | 232×44 |
| Billing | link | other | 1440 only | navigates to `/super-admin/payments` | hidden | 232×44 |
| Platform settings | link | other | 1440 only | navigates to `/super-admin/brand-page` | hidden | 232×44 |
| Security | link | other | 1440 only | navigates to `/super-admin/users` | hidden | 232×44 |
| Restaurant dashboard | link | other | 1440 only | navigates to `/dashboard` | hidden | 232×44 |
| Sign out | button | other | 1440 only |  | hidden | 232×44 |
| /b/spec-test-cafe (opens public page) | link | main | 1440 only | navigates to `/b/spec-test-cafe` | hidden | 114×16 |
| /b/chai-adda-1797458327910 (opens public page) | link | main | 1440 only | navigates to `/b/chai-adda-1797458327910` | hidden | 181×16 |
| /b/chai-adda-1797458192440 (opens public page) | link | main | 1440 only | navigates to `/b/chai-adda-1797458192440` | hidden | 182×16 |
| /b/bc-cafe-1797453023889 (opens public page) | link | main | 1440 only | navigates to `/b/bc-cafe-1797453023889` | hidden | 172×16 |
| /b/bc-cafe-1797452988745 (opens public page) | link | main | 1440 only | navigates to `/b/bc-cafe-1797452988745` | hidden | 170×16 |
| /b/bc-cafe-1797452795860 (opens public page) | link | main | 1440 only | navigates to `/b/bc-cafe-1797452795860` | hidden | 171×16 |
| /b/bc-cafe-1797452388923 (opens public page) | link | main | 1440 only | navigates to `/b/bc-cafe-1797452388923` | hidden | 172×16 |
| /b/bc-cafe-1797451831912 (opens public page) | link | main | 1440 only | navigates to `/b/bc-cafe-1797451831912` | hidden | 164×16 |
| /b/cafe-praha (opens public page) | link | main | 1440 only | navigates to `/b/cafe-praha` | hidden | 93×16 |

Role required: Super Admin (AAL2). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /super-admin/restaurants | Restaurants | [default-320.webp](../screenshots/admin/restaurants/default-320.webp), [default-390.webp](../screenshots/admin/restaurants/default-390.webp), [default-768.webp](../screenshots/admin/restaurants/default-768.webp), [default-1440.webp](../screenshots/admin/restaurants/default-1440.webp) |
| attention | 320, 390, 768, 1440 | 200 /super-admin/restaurants | Restaurants | [attention-320.webp](../screenshots/admin/restaurants/attention-320.webp), [attention-390.webp](../screenshots/admin/restaurants/attention-390.webp), [attention-768.webp](../screenshots/admin/restaurants/attention-768.webp), [attention-1440.webp](../screenshots/admin/restaurants/attention-1440.webp) |
| search | 390, 1440 | 200 /super-admin/restaurants?q=praha | Restaurants | [search-390.webp](../screenshots/admin/restaurants/search-390.webp), [search-1440.webp](../screenshots/admin/restaurants/search-1440.webp) |
| no-results | 390, 1440 | 200 /super-admin/restaurants?q=zzzz | Restaurants | [no-results-390.webp](../screenshots/admin/restaurants/no-results-390.webp), [no-results-1440.webp](../screenshots/admin/restaurants/no-results-1440.webp) |
| never-scanned | 390, 1440 | 200 /super-admin/restaurants?plan=never-scanned | Restaurants | [never-scanned-390.webp](../screenshots/admin/restaurants/never-scanned-390.webp), [never-scanned-1440.webp](../screenshots/admin/restaurants/never-scanned-1440.webp) |
| trial-ending-empty | 390, 1440 | 200 /super-admin/restaurants?plan=trial-ending | Restaurants | [trial-ending-empty-390.webp](../screenshots/admin/restaurants/trial-ending-empty-390.webp), [trial-ending-empty-1440.webp](../screenshots/admin/restaurants/trial-ending-empty-1440.webp) |
| sort-a-z | 390, 1440 | 200 /super-admin/restaurants?sort=name | Restaurants | [sort-a-z-390.webp](../screenshots/admin/restaurants/sort-a-z-390.webp), [sort-a-z-1440.webp](../screenshots/admin/restaurants/sort-a-z-1440.webp) |
| status-menu | 390, 1440 | 200 /super-admin/restaurants | Restaurants | [status-menu-390.webp](../screenshots/admin/restaurants/status-menu-390.webp), [status-menu-1440.webp](../screenshots/admin/restaurants/status-menu-1440.webp) |

| State | What shows | Source |
|---|---|---|
| default | 9 local restaurants, newest first, all "Live" on a free trial except Caffé Praha (Growth, "No expiry") | browser |
| follow-up data | Offline · no plan, Unpublished and a trial ending in 3 days among the rows (state attention, local changes) | browser |
| search | "praha" → one row (state search) | browser |
| no results | "No restaurants found" (state no-results) | browser |
| never scanned | status line + rows without scans (state never-scanned) | browser |
| trial ending, none | "No trials end in the next 7 days" (state trial-ending-empty) | browser |
| A–Z | sorted by name (state sort-a-z) | browser |
| status menu open | Suspend / Archive for an active restaurant (state status-menu) | browser |
| pending restaurants exist | a "Pending" status pill appears | code `page.tsx:180-183` |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Menu: Change status of <restaurant>

| Item | Value |
|---|---|
| Kind | dropdown menu |
| Opened by | the "…" button on a row or card |
| Title | none |
| Text | pending: Approve, Archive; active: Suspend, Archive; suspended: Reactivate, Archive; archived: no menu |
| Fields | none |
| Buttons | none |
| Result | Suspend/Archive first show the browser confirm "Suspend <name>? Its public page goes offline."; then toast "<name>: <status>" |
| Roles | Super Admin |
| Evidence | browser: [status-menu-390](../screenshots/admin/restaurants/status-menu-390.webp), [status-menu-1440](../screenshots/admin/restaurants/status-menu-1440.webp) |

## 9. Data in

`listRestaurantsForAdmin(filter)` (name, slug, logo, city, category, status, published, entitlement, subscription, owners and invite status, scans, last scan, created) and `countRestaurantsByStatus()`; page size `ADMIN_PAGE_SIZE`.

## 10. Data out and side effects

Status menu → `setRestaurantStatus` → RPC `admin_set_restaurant_status` (audited), then the public page cache is dropped; toast "<name>: <status>".

## 11. Roles

Super Admin only.

## 12. Accessibility

Heading order (390): h1 "Restaurants".

Landmarks: header, main, nav "Filter by status", nav "Follow up", nav "Sort".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | ADMIN | outline 1px #111111 @0.5 |
| 2 | a | Find a restaurant | outline 1px #111111 @0.5 |
| 3 | button | Open menu | outline 1px #111111 @0.5 |
| 4 | a | New restaurant | shadow #111111 @0.5 0px 0px 0px 3px, |
| 5 | input | Search restaurants | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 6 | button | Search | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 7 | a | All 9 | outline 1px #111111 @0.5 |
| 8 | a | Active 9 | outline 1px #111111 @0.5 |
| 9 | a | Suspended 0 | outline 1px #111111 @0.5 |
| 10 | a | Archived 0 | outline 1px #111111 @0.5 |
| 11 | a | Not live yet | outline 1px #111111 @0.5 |
| 12 | a | Never scanned | outline 1px #111111 @0.5 |
| 13 | a | Trial ending | outline 1px #111111 @0.5 |
| 14 | a | No plan | outline 1px #111111 @0.5 |
| 15 | a | Newest | outline 1px #111111 @0.5 |
| 16 | a | Oldest | outline 1px #111111 @0.5 |
| 17 | a | A–Z | outline 1px #111111 @0.5 |
| 18 | a | Spec Test Cafe | outline 1px #111111 @0.5 |
| 19 | button | Change status of Spec Test Cafe | shadow #111111 @0.5 0px 0px 0px 3px, |
| 20 | a | Chai Adda | outline 1px #111111 @0.5 |
| 21 | button | Change status of Chai Adda | shadow #111111 @0.5 0px 0px 0px 3px, |
| 22 | a | Chai Adda | outline 1px #111111 @0.5 |
| 23 | button | Change status of Chai Adda | shadow #111111 @0.5 0px 0px 0px 3px, |
| 24 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 25 | button | Change status of Bc Cafe | shadow #111111 @0.5 0px 0px 0px 3px, |
| 26 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 27 | button | Change status of Bc Cafe | shadow #111111 @0.5 0px 0px 0px 3px, |
| 28 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 29 | button | Change status of Bc Cafe | shadow #111111 @0.5 0px 0px 0px 3px, |
| 30 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 31 | button | Change status of Bc Cafe | shadow #111111 @0.5 0px 0px 0px 3px, |
| 32 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 33 | button | Change status of Bc Cafe | shadow #111111 @0.5 0px 0px 0px 3px, |
| 34 | a | Caffé Praha | outline 1px #111111 @0.5 |
| 35 | button | Change status of Caffé Praha | shadow #111111 @0.5 0px 0px 0px 3px, |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | 9 restaurants | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | Follow up | 2 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 500 | Oldest | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Lahore | 18 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | 21 days left · ends 18 Jan 2027 | 9 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 700 | ADMIN | 1 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 600 | Live | 9 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Restaurants | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 16px / 600 | New restaurant | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 15px / 500 | All 9 | 2 |

Controls under 44px in either dimension at 390: "ADMIN" 157×24, "Search" 42×44, "Spec Test Cafe" 240×24, "Change status of Spec Test Cafe" 16×16, "Chai Adda" 240×24, "Change status of Chai Adda" 16×16, "Chai Adda" 240×24, "Change status of Chai Adda" 16×16, "Bc Cafe" 240×24, "Change status of Bc Cafe" 16×16, "Bc Cafe" 240×24, "Change status of Bc Cafe" 16×16, "Bc Cafe" 240×24, "Change status of Bc Cafe" 16×16, "Bc Cafe" 240×24, "Change status of Bc Cafe" 16×16, "Bc Cafe" 240×24, "Change status of Bc Cafe" 16×16, "Caffé Praha" 240×24, "Change status of Caffé Praha" 16×16 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states (rows with ids starting `5bec0000-` and "Spec test" text, or recorded values changed and put back after each capture). Nothing was saved through the page: error states send input the server refuses before any write, menus and selects were opened and closed. Local two-factor was switched on in `supabase/config.jsonc` for this step only and switched off again afterwards.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 164 ms on h1 "Restaurants"; 1440px 224 ms on h1 "Restaurants".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 1qhkq9j_jo1ux.js 70, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 1d5mkuhq46e-o.js 27, 2h_p25zfdgxet.js 24.

## 14. Tests

`tests/e2e/super-admin.spec.ts` (every admin page without horizontal overflow; access control: two-factor first, owners get 404); "quick search from any admin page opens filtered restaurants", "suspending takes the public page offline immediately; reactivating restores it" in the same file.

## 15. Known issues and open questions

- Suspend and Archive ask with the browser's own confirm ("Suspend <name>? Its public page goes offline.") (uses the browser's `window.confirm`, not the app's alert dialog; code `status-actions.tsx:49-51`).
- The success toast shows the raw status value, e.g. "Caffé Praha: suspended" / "…: archived" (code `status-actions.tsx:54`).
- Archive has no way back in the menu: an archived restaurant's menu is empty and the "…" button is not rendered (code `status-actions.tsx:26`).
