# QR & NFC (owner dashboard)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/qr` | owner | complete | 2026-12-19 | all V2 flags on (port 3100); the Table ordering tags section needs `V2_ORDERS` (state flags-off shows the page without it) | local test owner and manager of Caffé Praha (Growth plan, active); local test owner of the new café "Bc Cafe" (Starter trial, empty menu); a signed-in account with no restaurant |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/qr/page.tsx`; `src/features/access-points/components/access-point-card.tsx`, `create-dialog.tsx`, `nfc-guide.tsx`, `share-link-button.tsx`; tables `src/features/orders/components/tables-section.tsx`, `tables-manager.tsx`; actions `src/features/access-points/actions.ts`, `src/features/orders/actions.ts` → `src/lib/engines/order/index.ts:335-371`; downloads `src/app/api/qr/[id]/route.ts` | code |
| Who can open it | owners and managers | code, browser |
| Anchor | `#tables` (the legacy `/dashboard/orders/tables` redirects here) | code, browser |
| Title | "QR & NFC · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Make and manage the codes guests scan or tap: the restaurant link, per-spot QR codes and NFC tags with scan counts, and (with ordering on) one ordering tag per table. Primary action: "New QR / NFC".

|  |  |
|---|---|
| Arrives from | sidebar or tab bar "QR & NFC"; Home usage row "QR / NFC codes"; Orders "Add tables" / "Tables" |
| Exits | "Print cards" → `/dashboard/qr/print`; card "Print" → `/dashboard/qr/print?id=<id>`; "Print tags" → `/dashboard/qr/print?tables=<branch id>`; PNG/SVG downloads; open page (new tab) |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Dashboard home | /dashboard | other |  |
| Home | /dashboard | other |  |
| Menu | /dashboard/menu | other |  |
| QR & NFC | /dashboard/qr | other |  |
| Feedback 1 new | /dashboard/feedback | other |  |
| Orders | /dashboard/orders | other |  |
| Analytics | /dashboard/analytics | other |  |
| Loyalty | /dashboard/loyalty | other |  |
| Settings | /dashboard/settings | other |  |
| Page live | /b/cafe-praha | other | new tab |
| Print cards | /dashboard/qr/print | main |  |
| Open your page in a new tab | /b/cafe-praha | main | new tab |
| PNG | /api/qr/<uuid>?format=png | main |  |
| SVG | /api/qr/<uuid>?format=svg | main |  |
| Print | /dashboard/qr/print?id=<uuid> | main |  |
| Print tags | /dashboard/qr/print?tables=<uuid> | main |  |
| 1 (1 unread) Feedback | /dashboard/feedback | other |  |

## 3. Layout

- **Header**: h1 "QR & NFC", "Print QR codes for tables and counters, or write the link to NFC tags.", "Print cards" (only when an active QR code exists), "New QR / NFC". With no codes the header has no buttons and an empty state shows instead: "Create your first QR code" / "Each code gets its own short link, so you can see scans per table or counter, and replace a lost sticker without reprinting the rest." / "Create QR code".
- A note when the page is not live (eye-off icon).
- **Restaurant link** (black card): "Your restaurant link", "Live" or "Not live yet", h2 "One link for everywhere you post.", chips Instagram bio, WhatsApp, Google Business Profile, the link, "Copy", share (Web Share where available) and open ("Open your page in a new tab").
- **Scans this week** ("Which spots guests actually use"): total for the last 7 days and a ranked list (top 20 codes from the RPC) with bars; empty text when no scans.
- **Your codes · <n>** ("One per table, counter or door"): plan limit notice for QR / NFC codes, then one card per code: QR/NFC badge, switch "<label> active" (off: "Deactivated. Scans now show “code not active”."), QR image, label, "This week" and "All time" scans, "Last scan <date>", link with "Copy", "Opens" select ("Opens restaurant page" / "Opens menu"; toast "Saved."), "PNG" and "SVG" downloads, "Print", and "Not needed any more?" with "Remove". NFC cards show "Write this link to an NFC sticker" instead of the QR. A dashed tile "Add another code" / "A new table, the counter or the front door. Each one tracks its own scans."
- **Table ordering tags** (`#tables`, `V2_ORDERS` only): "Each table has its own tag. Guests scan it to order; the order shows the table's name. <used> of <limit> in use on your plan (switched-off tables don't count)."; per branch: name, "<n> tables · <n> taking orders", "Print tags", an "Add a table" form (placeholder "E.g. Table 4 or Terrace 2", "Add"), and a card per table: name, "Taking orders" / "Off", "<n> open orders", switch "<label> takes orders" ("Table switched on." / "Table switched off."), ⋯ "More for <label>" (Rename, New tag, Delete — Delete only for tables that never had an order), and `/o/<tag>` with a copy button. At the limit: lime "You've reached your plan's table limit. Switch a table off, or upgrade …" and the Add field is disabled (browser).
- **Writing an NFC tag** (collapsible on phones, always open from 640px): "Works with any standard NTAG213/215/216 sticker or card. Takes about a minute." and four steps: Copy the link, Get a writer app, Write it, Test it.

Downloads (`/api/qr/<id>`): signed-in owner or manager of the code's restaurant (401 "Sign in required", 404 "Not found"); `?format=png` gives a 1024 px PNG, otherwise SVG; `Content-Disposition: attachment; filename="mooko-<slug>-<label>.<ext>"`.

Full-page screenshots at 320 and 390 show the fixed bottom tab bar part-way down the image: the bar is `position: fixed` and the screenshot stitches the whole page, so it lands where the first screen ended. On a phone it stays at the bottom of the screen. Cards with the `rise` entry animation can look faded in some screenshots: the animation (opacity from 0.3) was still running when the image was taken (measured: opacity 0.3 at 300 ms, 1 at 1,500 ms).

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 3666px | none | sticky header 320×53px top 0px z30; fixed nav "Quick navigation" 320×54px bottom 0px z30 | [default-320.webp](../screenshots/owner/dashboard-qr/default-320.webp) |
| 390px | 3350px | none | sticky header 390×53px top 0px z30; fixed nav "Quick navigation" 390×54px bottom 0px z30 | [default-390.webp](../screenshots/owner/dashboard-qr/default-390.webp) |
| 768px | 2665px | none | sticky header 768×53px top 0px z30; fixed nav "Quick navigation" 768×54px bottom 0px z30 | [default-768.webp](../screenshots/owner/dashboard-qr/default-768.webp) |
| 1440px | 2141px | none | sticky aside 256×900px top 0px zauto; sticky div 1184×64px top 0px z30 | [default-1440.webp](../screenshots/owner/dashboard-qr/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/53 | aside @0/900 |
| nav "Quick navigation" @790/54 | nav "Dashboard" @120/366 |
| main @53/3297 | main @64/2077 |
| section "Your codes · 1" @738/671 | section "Your codes · 1" @450/678 |
| section "Table ordering tags" #tables @1433/1657 | section "Table ordering tags" #tables @1152/659 |
| section "Main branch" @1565/1525 | section "Main branch" @1216/595 |
| section "Writing an NFC tag Works with any standard NTAG213/215/216 s" @3114/124 | section "Writing an NFC tag Works with any standard NTAG213/215/216 s" @1835/266 |

Text visible at 320 but not 1440: "unread)", "More".

Text visible at 1440 but not 320: "owner", "new", "Orders", "Analytics", "Loyalty", "Settings", "Page live", "PO", "Which spots guests actually use", "01", "Copy the link", "Create an NFC code above and copy its link.", "02", "Get a writer app", "Install a free app such as “NFC Tools”.", "03", "Write it", "Choose Write → Add a record → URL, paste the link, then hold the tag to your phone.", "04", "Test it", "Tap the tag with another phone. Your page opens, no app needed.".

Header controls by width:

| Width | Items in order (w×h px) |
|---|---|
| 320px | Dashboard home → /dashboard (63×18) |
| 390px | Dashboard home → /dashboard (63×18) |
| 768px | Dashboard home → /dashboard (63×18) |
| 1440px | none |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Caffé Praha Home Menu QR & NFC 1 (1 unre | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×3350 |
| main | QR & NFC Print QR codes for tables and c | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 112px | none | 390×3297 |
| h1 | QR & NFC | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | One link for everywhere you post. | Plus Jakarta Sans 24px/32px 800 ls -0.6px | #FFFFFF (white / --card) | #000000 @0 (transparent) | none | 0px | 0px | none | 310×64 |
| h3 | Main QR | Plus Jakarta Sans 17px/23.375px 600 ls -0.425px (1440: 18px/28px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 320×23 |
| bodyText | Print QR codes for tables and counters, | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| mutedText | Print QR codes for tables and counters, | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| primaryButton | New QR / NFC | Inter 15px/22px 600 (1440: 16px/24px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 12px | none | 170×48 |
| limeButton | Copy | Inter 15px/22px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 1px solid #E7E7E3 (--border) | 12px | 8px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 246×44 |
| outlineButton | Print cards | Inter 15px/22px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 12px | 8px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 172×48 |
| input | E.g. Table 4 or Terrace 2 | Inter 16px/24px 400 (1440: 14px/21px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | 1px solid #D4D4CE (--input) | 12px | 4px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 229×48 |
| label | Active | Inter 13px/18px 500 (1440: 12px/16px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 105×44 |
| card | QR Active Main QR This week 4 All time 6 | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 0px | none | 350×519 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×53 |
| badge | Your restaurant link | Inter 13px/18px 700 (1440: 12px/16px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 3.35544e+07px | 4px 10px | none | 164×26 |

Icons (lucide, rendered size, count at 390): layout-dashboard 24px ×1, utensils 24px ×1, qr-code 24px ×1, message-square-heart 24px ×1, ellipsis 24px ×1, printer 16px ×3, plus 16px ×2, link 14px ×1, camera 14px ×1, message-circle 14px ×1, map-pin 14px ×1, copy 16px ×10, arrow-up-right 16px ×1, chart-column 16px ×1, qr-code 14px ×2, chevron-down 16px ×1, download 16px ×2, trash 16px ×1, plus 20px ×1, ellipsis 16px ×8, nfc 20px ×1, chevron-down 20px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 63x18 | "Mooko" | lazy |
| img | /logo/logo.svg |  | 0x0 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_72,h_72,g_auto/v1796484336/mooko/restaurants/d9b | 72x72 | 0x0 | "" (decorative) |  |
| img | data:image/… | 150x150 | 112x112 | "QR code for Main QR" |  |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1; `div.rise.grid.gap-4` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.07s; `section.rise` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.14s. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (33); color, background-color, border-color, outline-color, text-d 0.2s cubic-bezier(0.4, 0, 0.2, 1) (5); opacity 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1); all 0.15s cubic-bezier(0.4, 0, 0.2, 1) (9); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (10); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (2); color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha

**main**

- QR & NFC
- Print QR codes for tables and counters, or write the link to NFC tags.
- Print cards
- New QR / NFC
- Your restaurant link
- Live
- One link for everywhere you post.
- Instagram bio
- WhatsApp
- Google Business Profile
- http://localhost:3100/b/cafe-praha
- Copy
- Scans this week
- 4
- last 7 days
- 1
- Main QR
- 4
- Your codes · 1
- One per table, counter or door
- QR
- Active
- Main QR
- This week
- 4
- All time
- 65 scans
- Last scan 18 Dec, 03:50
- http://localhost:3100/b/cafe-praha/<code>
- Copy
- Opens restaurant page
- PNG
- SVG
- Print
- Not needed any more?
- Remove
- Add another code
- A new table, the counter or the front door. Each one tracks its own scans.
- Table ordering tags
- Each table has its own tag. Guests scan it to order; the order shows the table's name. 8 of 50 in use on your plan (switched-off tables don't count).
- Main branch
- 8 tables · 8 taking orders
- Print tags
- Add a table
- Add
- Table 1
- Taking orders
- 3 open orders
- /o/<tag>
- Table 2
- Taking orders
- 1 open order
- /o/<tag>
- Table 3
- Taking orders
- 2 open orders
- /o/<tag>
- Table 4
- Taking orders
- 3 open orders
- /o/<tag>
- Table 5
- Taking orders
- 3 open orders
- /o/<tag>
- Table 6
- Taking orders
- 3 open orders
- /o/<tag>
- Table 7
- Taking orders
- 3 open orders
- /o/<tag>
- Table 8
- Taking orders
- 2 open orders
- /o/<tag>
- Writing an NFC tag
- Works with any standard NTAG213/215/216 sticker or card. Takes about a minute.

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- manager
- PM
- Bc Cafe
- http://localhost:3100/b/bc-cafe-1797451831912
- No scans yet this week. Your busiest tables and counters will rank here.
- Create your first QR code
- Each code gets its own short link, so you can see scans per table or counter, and replace a lost sti
- Create QR code
- 0 of 15 in use on your plan (switched-off tables don't count).
- No tables yet
- Free trial: 28 days left
- B1
- New QR code or NFC tag
- Make one per table stand, counter or tag to see where guests scan from.
- Name
- Type
- QR code (print)
- Opens
- Restaurant page
- Create
- Cancel
- Close
- This can't be undone.
- Printed codes
- with this link stop working and show “code not active”. Its
- past
- scans stay
- in your analytics. To pause it instead, turn it off.
- code
- Rename
- New tag
- Rename table
- Guests and staff see this name on orders.
- Save
- New tag for Table 1?
- Use this if a sticker was copied or taken. The old QR code and link stop working, so print the new t
- Keep
- Make new tag
- 9 of 50 in use on your plan (switched-off tables don't count).
- 9 tables · 9 taking orders
- Terrace 1
- z948hagwas
- Delete Terrace 1?
- Its QR code stops working. This can't be undone.
- Delete
- You've used the 1 QR / NFC code on your plan
- Everything you have keeps working. To add more QR / NFC codes, upgrade your plan.
- Upgrade plan
- 8 of 8 in use on your plan (switched-off tables don't count).
- You've reached your plan's table limit. Switch a table off, or
- change your plan
- Table added.
- 9 of 9 in use on your plan (switched-off tables don't count).

**aria-labels**: `a: Dashboard home`, `nav: Quick navigation`, `a: Dashboard home`, `nav: Dashboard`, `ul: Status`, `button: 1 new feedback`, `button: Account menu`, `ul: Good places to share it`, `button: Share your restaurant link`, `a: Open your page in a new tab`, `ul: Your codes`, `button: Main QR active`, `button: Main QR opens`, `a: Print card for Main QR`, `button: Remove Main QR`, `button: Table 1 takes orders`, `button: More for Table 1`, `button: Copy the link for Table 1`, `button: Table 2 takes orders`, `button: More for Table 2`, `button: Copy the link for Table 2`, `button: Table 3 takes orders`, `button: More for Table 3`, `button: Copy the link for Table 3`, `button: Table 4 takes orders`, `button: More for Table 4`, `button: Copy the link for Table 4`, `button: Table 5 takes orders`, `button: More for Table 5`, `button: Copy the link for Table 5`, `button: Table 6 takes orders`, `button: More for Table 6`, `button: Copy the link for Table 6`, `button: Table 7 takes orders`, `button: More for Table 7`, `button: Copy the link for Table 7`, `button: Table 8 takes orders`, `button: More for Table 8`, `button: Copy the link for Table 8`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", "", "QR code for Main QR"

**Placeholders**: new-table-<uuid>: E.g. Table 4 or Terrace 2

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Dashboard home | link | header | always | navigates to `/dashboard` | 63×18 | 92×24 |
| Home | link | other | always | navigates to `/dashboard` | 75×49 | 231×44 |
| Menu | link | other | always | navigates to `/dashboard/menu` | 75×49 | 231×44 |
| QR & NFC | link | other | always | navigates to `/dashboard/qr` | 75×49 | 231×44 |
| 1 (1 unread) Feedback | link | other | always | navigates to `/dashboard/feedback` | 75×49 | hidden |
| More | button | other | always |  | 75×49 | hidden |
| Print cards | link | main | always | → `/dashboard/qr/print` | 172×48 | 123×44 |
| New QR / NFC | button | main | always | opens "New QR code or NFC tag" | 170×48 | 157×44 |
| Copy | button | main | always | copies the link | 246×44 | 98×44 |
| Open your page in a new tab | link | main | always | → `/b/<slug>` (new tab) | 44×44 | 44×44 |
| Main QR active | switch | main | always | switches the code on or off | 51×31 | 32×18 |
| Opens restaurant page | combobox | main | always |  | 320×48 | 329×36 |
| PNG | link | main | always | downloads `/api/qr/<id>?format=png` | 101×44 | 104×44 |
| SVG | link | main | always | downloads `/api/qr/<id>?format=svg` | 101×44 | 104×44 |
| Print | link | main | always | → `/dashboard/qr/print?id=<id>` | 101×44 | 104×44 |
| Remove | button | main | always |  | 106×40 | 110×40 |
| Add another code A new table, the counter or the front door. Each one | button | main | always |  | 350×95 | 363×638 |
| Print tags | link | main | always | → `/dashboard/qr/print?tables=<branch id>` | 124×44 | 115×44 |
| (no name) | input (text) | main | always |  | 229×48 | 493×48 |
| Add | button | main | disabled | `createTableAction`; toast "Table added." | 79×48 | 75×48 |
| Table 1 takes orders | switch | main | always | switches the table on or off | 51×31 | 32×18 |
| More for Table 1 | button | main | always | table menu: Rename, New tag, Delete | 44×44 | 44×44 |
| Copy the link for Table 1 | button | main | always | copies the link | 44×44 | 44×44 |
| Table 2 takes orders | switch | main | always | switches the table on or off | 51×31 | 32×18 |
| More for Table 2 | button | main | always | table menu: Rename, New tag, Delete | 44×44 | 44×44 |
| Copy the link for Table 2 | button | main | always | copies the link | 44×44 | 44×44 |
| Table 3 takes orders | switch | main | always | switches the table on or off | 51×31 | 32×18 |
| More for Table 3 | button | main | always | table menu: Rename, New tag, Delete | 44×44 | 44×44 |
| Copy the link for Table 3 | button | main | always | copies the link | 44×44 | 44×44 |
| Table 4 takes orders | switch | main | always | switches the table on or off | 51×31 | 32×18 |
| More for Table 4 | button | main | always | table menu: Rename, New tag, Delete | 44×44 | 44×44 |
| Copy the link for Table 4 | button | main | always | copies the link | 44×44 | 44×44 |
| Table 5 takes orders | switch | main | always | switches the table on or off | 51×31 | 32×18 |
| More for Table 5 | button | main | always | table menu: Rename, New tag, Delete | 44×44 | 44×44 |
| Copy the link for Table 5 | button | main | always | copies the link | 44×44 | 44×44 |
| Table 6 takes orders | switch | main | always | switches the table on or off | 51×31 | 32×18 |
| More for Table 6 | button | main | always | table menu: Rename, New tag, Delete | 44×44 | 44×44 |
| Copy the link for Table 6 | button | main | always | copies the link | 44×44 | 44×44 |
| Table 7 takes orders | switch | main | always | switches the table on or off | 51×31 | 32×18 |
| More for Table 7 | button | main | always | table menu: Rename, New tag, Delete | 44×44 | 44×44 |
| Copy the link for Table 7 | button | main | always | copies the link | 44×44 | 44×44 |
| Table 8 takes orders | switch | main | always | switches the table on or off | 51×31 | 32×18 |
| More for Table 8 | button | main | always | table menu: Rename, New tag, Delete | 44×44 | 44×44 |
| Copy the link for Table 8 | button | main | always | copies the link | 44×44 | 44×44 |
| Writing an NFC tag Works with any standard NTAG213/215/216 sticker or | button | main | always | phones: opens or closes the steps | 320×102 | 1070×48 |
| Feedback 1 new | link | other | 1440 only | navigates to `/dashboard/feedback` | hidden | 231×44 |
| Orders | link | other | 1440 only | navigates to `/dashboard/orders` | hidden | 231×44 |
| Analytics | link | other | 1440 only | navigates to `/dashboard/analytics` | hidden | 231×44 |
| Loyalty | link | other | 1440 only | navigates to `/dashboard/loyalty` | hidden | 231×44 |
| Settings | link | other | 1440 only | navigates to `/dashboard/settings` | hidden | 231×44 |
| Page live | link | other | 1440 only | navigates to `/b/cafe-praha` | hidden | 107×36 |
| 1 | button | other | 1440 only |  | hidden | 44×44 |
| PO | button | other | 1440 only |  | hidden | 44×44 |

Role required: owner or manager. Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

**New QR code or NFC tag** ("Make one per table stand, counter or tag to see where guests scan from."): Name 1-60 ("Give it a name, e.g. Table 4 or Counter."), Type "QR code (print)" / "NFC tag (tap)", Opens "Restaurant page" / "Menu directly", "Create". Results: "QR code created." / "NFC tag link created."; "Couldn't create a unique code. Try again."; "You don't have permission to manage QR codes.". At the plan limit the toast reads "Your plan includes 1 QR / NFC code. Upgrade your plan to add more. Everything you already have keeps working." (browser, limit lowered to the café's 1 code; nothing created) [screenshot](../screenshots/owner/dashboard-qr/limit-blocked-390.webp).

**Remove code**: "Remove <label>?" / "This can't be undone. Printed codes with this link stop working and show “code not active”. Its <n> past scans stay in your analytics. To pause it instead, turn it off." / Cancel / "Remove code" → "Code removed. Its past scans stay in analytics." ("That code was already removed.").

**Add a table**: label 1-40 ("Give the table a name.", "Up to 40 characters."); "A table with that name already exists in this branch."; at the limit "Your plan's table limit is reached. Switch off a table or upgrade the plan." (the field is disabled first, browser [screenshot](../screenshots/owner/dashboard-qr/table-limit-blocked-390.webp)). Added: toast "Table added." (browser, local test table "Terrace 1", state table-added).

**Rename table** ("Guests and staff see this name on orders.", field "Table name", Save) → "Table renamed.". **New tag** ("New tag for <label>?" / "Use this if a sticker was copied or taken. The old QR code and link stop working, so print the new tag." / Keep / "Make new tag") → "New tag made. Print it: the old sticker no longer works.". **Delete table** ("Delete <label>?" / "Its QR code stops working. This can't be undone." / Keep / Delete) → "Table deleted." (browser: the local test table was deleted this way); a table with orders: "This table has orders, so it can't be deleted. Switch it off instead.".

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /dashboard/qr | QR & NFC | [default-320.webp](../screenshots/owner/dashboard-qr/default-320.webp), [default-390.webp](../screenshots/owner/dashboard-qr/default-390.webp), [default-768.webp](../screenshots/owner/dashboard-qr/default-768.webp), [default-1440.webp](../screenshots/owner/dashboard-qr/default-1440.webp) |
| manager | 390, 1440 | 200 /dashboard/qr | QR & NFC | [manager-390.webp](../screenshots/owner/dashboard-qr/manager-390.webp), [manager-1440.webp](../screenshots/owner/dashboard-qr/manager-1440.webp) |
| empty | 320, 390, 1440 | 200 /dashboard/qr | QR & NFC | [empty-320.webp](../screenshots/owner/dashboard-qr/empty-320.webp), [empty-390.webp](../screenshots/owner/dashboard-qr/empty-390.webp), [empty-1440.webp](../screenshots/owner/dashboard-qr/empty-1440.webp) |
| create-dialog | 390, 1440 | 200 /dashboard/qr | QR & NFC | [create-dialog-390.webp](../screenshots/owner/dashboard-qr/create-dialog-390.webp), [create-dialog-1440.webp](../screenshots/owner/dashboard-qr/create-dialog-1440.webp) |
| remove-code-confirm | 390, 1440 | 200 /dashboard/qr | QR & NFC | [remove-code-confirm-390.webp](../screenshots/owner/dashboard-qr/remove-code-confirm-390.webp), [remove-code-confirm-1440.webp](../screenshots/owner/dashboard-qr/remove-code-confirm-1440.webp) |
| nfc-guide-open | 390 | 200 /dashboard/qr | QR & NFC | [nfc-guide-open-390.webp](../screenshots/owner/dashboard-qr/nfc-guide-open-390.webp) |
| table-actions | 390, 1440 | 200 /dashboard/qr | QR & NFC | [table-actions-390.webp](../screenshots/owner/dashboard-qr/table-actions-390.webp), [table-actions-1440.webp](../screenshots/owner/dashboard-qr/table-actions-1440.webp) |
| rename-table-dialog | 390, 1440 | 200 /dashboard/qr | QR & NFC | [rename-table-dialog-390.webp](../screenshots/owner/dashboard-qr/rename-table-dialog-390.webp), [rename-table-dialog-1440.webp](../screenshots/owner/dashboard-qr/rename-table-dialog-1440.webp) |
| new-tag-confirm | 390, 1440 | 200 /dashboard/qr | QR & NFC | [new-tag-confirm-390.webp](../screenshots/owner/dashboard-qr/new-tag-confirm-390.webp), [new-tag-confirm-1440.webp](../screenshots/owner/dashboard-qr/new-tag-confirm-1440.webp) |
| delete-table-confirm | 390, 1440 | 200 /dashboard/qr (opened Delete for the local test table Terrace 1 (not confirmed)) | QR & NFC | [delete-table-confirm-390.webp](../screenshots/owner/dashboard-qr/delete-table-confirm-390.webp), [delete-table-confirm-1440.webp](../screenshots/owner/dashboard-qr/delete-table-confirm-1440.webp) |
| plan-at-limit | 390, 1440 | 200 /dashboard/qr | QR & NFC | [plan-at-limit-390.webp](../screenshots/owner/dashboard-qr/plan-at-limit-390.webp), [plan-at-limit-1440.webp](../screenshots/owner/dashboard-qr/plan-at-limit-1440.webp) |
| flags-off | 390, 1440 | 200 /dashboard/qr | QR & NFC | [flags-off-390.webp](../screenshots/owner/dashboard-qr/flags-off-390.webp), [flags-off-1440.webp](../screenshots/owner/dashboard-qr/flags-off-1440.webp) |
| table-added | 390 | 200 /dashboard/qr (typed the local test table name Terrace 1 and pressed Enter) | QR & NFC | [table-added-390.webp](../screenshots/owner/dashboard-qr/table-added-390.webp) |
| table-limit-reached | 390, 1440 | 200 /dashboard/qr | QR & NFC | [table-limit-reached-390.webp](../screenshots/owner/dashboard-qr/table-limit-reached-390.webp), [table-limit-reached-1440.webp](../screenshots/owner/dashboard-qr/table-limit-reached-1440.webp) |

| State | What shows | Source |
|---|---|---|
| codes and tables (Caffé Praha: 1 QR code, 8 tables) | default | browser |
| manager | same page (state manager) | browser |
| no codes (new café) | empty state "Create your first QR code" (state empty) | browser |
| dialogs | create (state create-dialog), remove confirm (state remove-code-confirm), table menu (state table-actions), rename (state rename-table-dialog), new tag (state new-tag-confirm), delete table (state delete-table-confirm) | browser |
| NFC steps open on a phone | state nfc-guide-open | browser |
| table added | toast "Table added." (state table-added) | browser |
| plan at its limit | codes 1 of 1 and tables 8 of 8 (state plan-at-limit); tables only (state table-limit-reached) | browser |
| ordering off | no Table ordering tags section (state flags-off) | browser |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Dialog: New QR code or NFC tag

| Item | Value |
|---|---|
| Kind | dialog |
| Opened by | "New QR / NFC", empty state "Create QR code" |
| Title | "New QR code or NFC tag" |
| Text | "Make one per table stand, counter or tag to see where guests scan from." |
| Fields | Name; Type (QR code (print), NFC tag (tap)); Opens (Restaurant page, Menu directly) |
| Buttons | Create; Cancel (X) |
| Result | "QR code created." / "NFC tag link created."; at the limit "Your plan includes <n> QR / NFC code(s). …" |
| Roles | owner and manager |
| Evidence | browser: [create-dialog-390](../screenshots/owner/dashboard-qr/create-dialog-390.webp), [create-dialog-1440](../screenshots/owner/dashboard-qr/create-dialog-1440.webp), [limit-blocked-390](../screenshots/owner/dashboard-qr/limit-blocked-390.webp) |

#### Confirm: Remove code

| Item | Value |
|---|---|
| Kind | alert dialog |
| Opened by | card "Remove" (`aria-label="Remove <label>"`) |
| Title | "Remove <label>?" |
| Text | "This can't be undone. Printed codes with this link stop working and show “code not active”. Its <n> past scans stay in your analytics. To pause it instead, turn it off." |
| Fields | none |
| Buttons | Cancel; Remove code |
| Result | "Code removed. Its past scans stay in analytics." |
| Roles | owner and manager |
| Evidence | browser: [remove-code-confirm-390](../screenshots/owner/dashboard-qr/remove-code-confirm-390.webp), [remove-code-confirm-1440](../screenshots/owner/dashboard-qr/remove-code-confirm-1440.webp) |

#### Select: Opens

| Item | Value |
|---|---|
| Kind | select (listbox) |
| Opened by | card "<label> opens" |
| Title | none |
| Text | Opens restaurant page; Opens menu |
| Fields | none |
| Buttons | none |
| Result | "Saved." |
| Roles | owner and manager |
| Evidence | code `access-point-card.tsx:155-161`; browser (default shows "Opens restaurant page") |

#### Disclosure: Writing an NFC tag

| Item | Value |
|---|---|
| Kind | collapsible section (phones; always open from 640px) |
| Opened by | its heading button |
| Title | none |
| Text | four steps: "Copy the link" — "Create an NFC code above and copy its link."; "Get a writer app" — "Install a free app such as “NFC Tools”."; "Write it" — "Choose Write → Add a record → URL, paste the link, then hold the tag to your phone."; "Test it" — "Tap the tag with another phone. Your page opens, no app needed." |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | owner and manager |
| Evidence | browser: [nfc-guide-open-390](../screenshots/owner/dashboard-qr/nfc-guide-open-390.webp) |

#### Menu: table actions

| Item | Value |
|---|---|
| Kind | dropdown menu |
| Opened by | ⋯ "More for <table>" |
| Title | none |
| Text | Rename; New tag; Delete (only for a table that never had an order) |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | owner and manager |
| Evidence | browser: [table-actions-390](../screenshots/owner/dashboard-qr/table-actions-390.webp), [table-actions-1440](../screenshots/owner/dashboard-qr/table-actions-1440.webp) |

#### Dialog: Rename table

| Item | Value |
|---|---|
| Kind | dialog |
| Opened by | table menu "Rename" |
| Title | "Rename table" |
| Text | "Guests and staff see this name on orders." |
| Fields | "Table name" (1-40) |
| Buttons | Save; Cancel |
| Result | "Table renamed." or "A table with that name already exists in this branch." |
| Roles | owner and manager |
| Evidence | browser: [rename-table-dialog-390](../screenshots/owner/dashboard-qr/rename-table-dialog-390.webp), [rename-table-dialog-1440](../screenshots/owner/dashboard-qr/rename-table-dialog-1440.webp) |

#### Confirm: New tag

| Item | Value |
|---|---|
| Kind | alert dialog |
| Opened by | table menu "New tag" |
| Title | "New tag for <table>?" |
| Text | "Use this if a sticker was copied or taken. The old QR code and link stop working, so print the new tag." |
| Fields | none |
| Buttons | Keep; Make new tag |
| Result | "New tag made. Print it: the old sticker no longer works." |
| Roles | owner and manager |
| Evidence | browser: [new-tag-confirm-390](../screenshots/owner/dashboard-qr/new-tag-confirm-390.webp), [new-tag-confirm-1440](../screenshots/owner/dashboard-qr/new-tag-confirm-1440.webp) |

#### Confirm: Delete table

| Item | Value |
|---|---|
| Kind | alert dialog |
| Opened by | table menu "Delete" |
| Title | "Delete <table>?" |
| Text | "Its QR code stops working. This can't be undone." |
| Fields | none |
| Buttons | Keep; Delete |
| Result | "Table deleted." (browser, local test table) |
| Roles | owner and manager |
| Evidence | browser: [delete-table-confirm-390](../screenshots/owner/dashboard-qr/delete-table-confirm-390.webp), [delete-table-confirm-1440](../screenshots/owner/dashboard-qr/delete-table-confirm-1440.webp) |

## 9. Data in

`getAccessPoints` (codes with QR data URLs and links), the scans RPC (top 20 codes for the last 7 days, `page.tsx:57`), `getPlanUsage`; tables: `listTables` (RPC with `used`/`limit` from `app.current_limits(...)->'tables'`).

## 10. Data out and side effects

Access points: `access_points` insert/update/delete through the actions above (owner or manager re-checked). Tables: RPCs `order_table_create`, `order_table_update` (label, active, new tag), `order_table_delete` → `order_tables`. A new tag or a removed code makes the old printed link stop working at once.

## 11. Roles

Owner and manager: the same page; the plan limit notice offers an upgrade button only to owners. Staff-role members: forbidden.

## 12. Accessibility

Heading order (390): h1 "QR & NFC" → h2 "One link for everywhere you post." → h2 "Scans this week" → h2 "Your codes · 1" → h3 "Main QR" → h2 "Table ordering tags" → h3 "Main branch" → h2 "Writing an NFC tag Works with any standard NTAG213/215/216 sticker or card. Takes about a minute.".

Landmarks: header, nav "Quick navigation", main, section "Your codes · 1", section "Table ordering tags", section "Main branch", section "Writing an NFC tag Works with any standard NTAG213/215/216 s".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Dashboard home | outline 1px #111111 @0.5 |
| 2 | a | Home | outline 1px #111111 @0.5 |
| 3 | a | Menu | outline 1px #111111 @0.5 |
| 4 | a | QR & NFC | outline 1px #111111 @0.5 |
| 5 | a | 1 (1 unread) Feedback | outline 1px #111111 @0.5 |
| 6 | button | More | outline 1px #111111 @0.5 |
| 7 | a | Print cards | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 8 | button | New QR / NFC | shadow #111111 @0.5 0px 0px 0px 3px, |
| 9 | ul | Instagram bio WhatsApp Google Business Profile | outline 1px #111111 @0.5 |
| 10 | button | Copy | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 11 | a | Open your page in a new tab | shadow #111111 @0.5 0px 0px 0px 3px, |
| 12 | button | Main QR active | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 13 | button | Copy | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 14 | button | Opens restaurant page | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 15 | a | PNG | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 16 | a | SVG | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 17 | a | Print | shadow #111111 @0.5 0px 0px 0px 3px, |
| 18 | button | Remove | shadow #111111 @0.5 0px 0px 0px 3px, |
| 19 | button | Add another code A new table, the counter or the f | shadow #111111 0px 0px 0px 2px, |
| 20 | a | Print tags | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 21 | input |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 22 | button | Table 1 takes orders | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 23 | button | More for Table 1 | shadow #111111 @0.5 0px 0px 0px 3px, |
| 24 | button | Copy the link for Table 1 | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 25 | button | Table 2 takes orders | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 26 | button | More for Table 2 | shadow #111111 @0.5 0px 0px 0px 3px, |
| 27 | button | Copy the link for Table 2 | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 28 | button | Table 3 takes orders | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 29 | button | More for Table 3 | shadow #111111 @0.5 0px 0px 0px 3px, |
| 30 | button | Copy the link for Table 3 | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 31 | button | Table 4 takes orders | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 32 | button | More for Table 4 | shadow #111111 @0.5 0px 0px 0px 3px, |
| 33 | button | Copy the link for Table 4 | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 34 | button | Table 5 takes orders | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 35 | button | More for Table 5 | shadow #111111 @0.5 0px 0px 0px 3px, |
| 36 | button | Copy the link for Table 5 | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 37 | button | Table 6 takes orders | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 38 | button | More for Table 6 | shadow #111111 @0.5 0px 0px 0px 3px, |
| 39 | button | Copy the link for Table 6 | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 40 | button | Table 7 takes orders | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 41 | button | More for Table 7 | shadow #111111 @0.5 0px 0px 0px 3px, |
| 42 | button | Copy the link for Table 7 | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 43 | button | Table 8 takes orders | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 44 | button | More for Table 8 | shadow #111111 @0.5 0px 0px 0px 3px, |
| 45 | button | Copy the link for Table 8 | shadow #111111 @0.5 0px 0px 0px 3px, rgb |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.83 | yes | #DC2626 (hard-coded) | #FFFFFF (white / --card) | 15px / 600 | Remove | 1 |
| 4.93 | yes | #6B6B6B (--muted-foreground) | #F6F6F4 (hard-coded) | 13px / 400 | This week | 2 |
| 4.93 | yes | #6B6B6B (--muted-foreground) | #F6F6F4 (hard-coded) | 13px / 500 | scans | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Print QR codes for tables and counters, or write t | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 400 | One per table, counter or door | 2 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | Each table has its own tag. Guests scan it to orde | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | Home | 5 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | last 7 days | 4 |
| 5.33 | yes | #888888 (hard-coded) | #111111 (brand black / --foreground) | 16px / 600 | Add | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | /o/<tag> | 8 |

Controls under 44px in either dimension at 390: "Dashboard home" 63×18, "Main QR active" 51×31, "Remove" 106×40, "Table 1 takes orders" 51×31, "Table 2 takes orders" 51×31, "Table 3 takes orders" 51×31, "Table 4 takes orders" 51×31, "Table 5 takes orders" 51×31, "Table 6 takes orders" 51×31, "Table 7 takes orders" 51×31, "Table 8 takes orders" 51×31 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 736 ms on h2 "One link for everywhere you post."; 1440px 428 ms on img "data:image/…".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 2ljnh9juvzgid.js 54, 0-bv3-i-cdmfk.js 40, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 43hd2dzxqhmbh.js 27.

## 14. Tests

`tests/e2e/qr.spec.ts`, `tests/e2e/plan-limits.spec.ts`, `tests/e2e/idor.spec.ts`, `supabase/tests/orders_smoke.sql`, `supabase/tests/plan_limits_smoke.sql`.

## 15. Known issues and open questions

- The page logo in the sidebar can be caught mid-animation in screenshots ("M  KO"); this is the logo's own animation, not a fault.
