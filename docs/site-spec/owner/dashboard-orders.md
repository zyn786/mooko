# Orders (owner dashboard)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/orders` | owner | complete | 2026-12-19 | all V2 flags on (port 3100); needs `V2_ORDERS`; off → 404 (state flags-off) | local test owner and manager of Caffé Praha (Growth plan, active); local test owner of the new café "Bc Cafe" (Starter trial, empty menu); a signed-in account with no restaurant |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/orders/page.tsx`; board `src/features/orders/components/order-board.tsx` (shared with the counter, `staff/staff.md`); actions `src/features/orders/actions.ts` | code |
| Who can open it | owners and managers | code, browser |
| Branch | `?branch=<id>`; a segmented "Branch" nav when the restaurant has more than one branch (one local branch, so not rendered) | code |
| Refresh | every 5 s (`POLL_MS`), server-time corrected | code |
| Title | "Orders · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

The owner's and manager's view of live table orders: the same board as the counter (New, Preparing, Served; Accept, Served, Paid, Cancel), plus voiding today's paid orders. Primary action: move the oldest New order along.

|  |  |
|---|---|
| Arrives from | sidebar "Orders", push alerts |
| Exits | "Tables" → `/dashboard/qr#tables`; "Add tables" (no tables) → `/dashboard/qr#tables` |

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
| Table tags | /dashboard/qr#tables | main |  |
| 1 (1 unread) Feedback | /dashboard/feedback | other |  |

## 3. Layout

Header "Orders" / "Live table orders. New orders show up within a few seconds." with a "Tables" button (hidden when the board renders, which carries it in its toolbar). No tables: "No table tags yet" / "Add your tables and put their QR codes on them. Guests scan, order from the menu, and pay at the counter." / "Add tables". Board unavailable: "Orders aren't available right now.".

Board (identical to the counter's Orders tab, see `staff/staff.md` section 3): chips Today / Paid, "Tap for sound" (wanted, but the browser still waits for a tap) / "Sound on" / "Sound off", new-order alerts card (push keys only), lime "<n> new orders are waiting over 2 minutes.", phone column switch, three columns from 768px, order cards, "Left open from before (<n>)" (2027-01-02: open orders over 12 hours old, kept out of the columns and the alert; each can be moved on or cancelled, and "Cancel <n> not served" cancels all unserved ones after a question; served ones wait for "Paid"), "Closed today (<n>)". The branch switch shows each branch's new orders. Owners and managers also get "Void" on today's paid orders.

Full-page screenshots at 320 and 390 show the fixed bottom tab bar part-way down the image: the bar is `position: fixed` and the screenshot stitches the whole page, so it lands where the first screen ended. On a phone it stays at the bottom of the screen. Cards with the `rise` entry animation can look faded in some screenshots: the animation (opacity from 0.3) was still running when the image was taken (measured: opacity 0.3 at 300 ms, 1 at 1,500 ms).

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 3896px | none | sticky header 320×53px top 0px z30; fixed nav "Quick navigation" 320×54px bottom 0px z30 | [default-320.webp](../screenshots/owner/dashboard-orders/default-320.webp) |
| 390px | 3844px | none | sticky header 390×53px top 0px z30; fixed nav "Quick navigation" 390×54px bottom 0px z30 | [default-390.webp](../screenshots/owner/dashboard-orders/default-390.webp) |
| 768px | 3876px | none | sticky header 768×53px top 0px z30; fixed nav "Quick navigation" 768×54px bottom 0px z30 | [default-768.webp](../screenshots/owner/dashboard-orders/default-768.webp) |
| 1440px | 3546px | none | sticky aside 256×900px top 0px zauto; sticky div 1184×64px top 0px z30 | [default-1440.webp](../screenshots/owner/dashboard-orders/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/53 | aside @0/900 |
| nav "Quick navigation" @790/54 | nav "Dashboard" @120/366 |
| main @53/3791 | main @64/3482 |
| section "New 13" @456/3210 | section "New 13" @314/3126 |
| header @485/50 | header @379/48 |
| header @749/50 | header @613/48 |
| header @969/50 | header @827/48 |
| header @1261/50 | header @1109/48 |
| header @1481/50 | header @1323/48 |
| header @1727/50 | header @1561/48 |
| header @1947/50 | header @1775/48 |
| header @2167/50 | header @1989/48 |
| header @2485/50 | header @2295/48 |
| header @2705/50 | header @2509/48 |
| header @2997/50 | header @2791/48 |
| header @3217/50 | header @3005/48 |
| header @3437/50 | header @3219/48 |
|  | section "Preparing 5" @314/3126 |
|  | header @379/48 |
|  | header @593/48 |
|  | header @807/48 |
|  | header @1133/48 |
|  | header @1347/48 |
|  | section "Served 2" @314/3126 |
|  | header @379/48 |
|  | header @593/48 |

Text visible at 320 but not 1440: "unread)", "More", "1 h 47 min".

Text visible at 1440 but not 320: "owner", "new", "Analytics", "Loyalty", "Settings", "Page live", "PO", "1 h 58 min", "Crispy Beef Bowl", "PKR 2,095", "2 h 02 min", "Scrambled Eggs with Mushroom & Truffle Oil", "PKR 3,451", "11", "Garden of Praha", "PKR 3,190", "Old Town Omelet", "PKR 1,545", "Tangy Beef Tacos", "Cajun Parmesan", "PKR 3,840".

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
| body | Caffé Praha Home Menu QR & NFC 1 (1 unre | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×3844 |
| main | Orders Live table orders. New orders sho | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 112px | none | 390×3791 |
| h1 | Orders | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | New 13 | Plus Jakarta Sans 16px/24px 600 ls -0.4px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 1×1 |
| bodyText | Live table orders. New orders show up wi | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| mutedText | Live table orders. New orders show up wi | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| primaryButton | Accept | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 16px | none | 196×44 |
| outlineButton | Table tags | Inter 16px/24px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 12px | 8px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 130×44 |
| card | Today 23 orders | Inter 15px/22px 400 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 16px | none | 154×44 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×53 |
| badge | 13 | Plus Jakarta Sans 15px/22px 600 ls -0.4px (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | none | 3.35544e+07px | 0px 8px | none | 33×22 |

Icons (lucide, rendered size, count at 390): layout-dashboard 24px ×1, utensils 24px ×1, qr-code 24px ×1, message-square-heart 24px ×1, ellipsis 24px ×1, table 16px ×1, volume-x 16px ×1, bell-ring 16px ×1, clock 14px ×13.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 63x18 | "Mooko" | lazy |
| img | /logo/logo.svg |  | 0x0 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_72,h_72,g_auto/v1796484336/mooko/restaurants/d9b | 72x72 | 0x0 | "" (decorative) |  |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (34); color, background-color, border-color, outline-color, text-d 0.2s cubic-bezier(0.4, 0, 0.2, 1) (5); background-color, color, box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1) (3). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha

**main**

- Orders
- Live table orders. New orders show up within a few seconds.
- Today
- 23 orders
- Paid
- 2 · PKR 3,835
- Table tags
- Sound off
- 13 new orders are waiting over 2 minutes.
- New
- 13
- Preparing
- 5
- Served
- 2
- New
- 13
- #1
- Table 1
- 2 h 03 min
- 1× Roasted Chilis Grilled Chicken with Garlic Butter Rice and Extra-Hot House Sauce
- Total
- PKR 1,945
- Accept
- Cancel
- #12
- Table 4
- 2 h 01 min
- 1× Nashville Chicken Tenders
- Total
- PKR 1,575
- Accept
- Cancel
- #13
- Table 2
- 1 h 57 min
- 1× The Monster Fudge
- “Less sugar please, and bring water with it.”
- Total
- PKR 1,995
- Accept
- Cancel
- #14
- Table 3
- 1 h 57 min
- 1× Breakfast Chick Croissant
- Total
- PKR 1,945
- Accept
- Cancel
- #15
- Table 4
- 1 h 57 min
- 1× Nashville Chicken Tenders
- 1× Nutella Pancake
- Total
- PKR 3,220
- Accept
- Cancel
- #16
- Table 5
- 1 h 57 min
- 1× Quinoa, Cranberry and Feta
- Total
- PKR 1,695
- Accept
- Cancel
- #17
- Table 6
- 1 h 57 min
- 1× Nashville Chicken Tenders
- Total
- PKR 1,575
- Accept
- Cancel
- #18
- Table 7
- 1 h 57 min
- 1× The Monster Fudge
- 1× Praha BeefSmash
- “Less sugar please, and bring water with it.”
- Total
- PKR 4,090
- Accept
- Cancel
- #19
- Table 5
- 1 h 48 min
- 1× Nashville Chicken Tenders
- Total
- PKR 1,575
- Accept
- Cancel
- #20
- Table 6
- 1 h 48 min
- 2× The Monster Fudge
- “Less sugar please, and bring water with it.”
- Total
- PKR 3,990
- Accept
- Cancel
- #21
- Table 7
- 1 h 48 min
- 1× Breakfast Chick Croissant
- Total
- PKR 1,945
- Accept
- Cancel
- #22
- Table 8
- 1 h 47 min
- 1× Nashville Chicken Tenders
- Total
- PKR 1,575
- Accept
- Cancel
- #23
- Table 1
- 1 h 47 min
- 1× Quinoa, Cranberry and Feta
- 1× Praha's Caesar
- Total
- PKR 3,240
- Accept
- Cancel
- Closed today (3)

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- manager
- PM
- Bc Cafe
- No table tags yet
- Add your tables and put their QR codes on them. Guests scan, order from the menu, and pay at the cou
- Add tables
- PKR 0
- Nothing here.
- Free trial: 28 days left
- B1
- Sound on
- 2 h 04 min
- 1 h 49 min
- 10
- Cancelled
- Guest left before ordering.
- PKR 895
- Void
- PKR 2,940
- 1 h 59 min
- Cancel this order?
- #1
- The guest sees that it was cancelled. A reason is optional.
- Reason
- (optional)
- Cancel order
- Close
- Void this paid order?
- #3
- Use this when a payment was entered by mistake. The order's loyalty stamp is taken back. Give a reas
- Void order
- Error 404
- Page not found
- This link doesn't go anywhere. It may have been mistyped, or the page has moved.
- Go to
- Owner dashboard

**aria-labels**: `a: Dashboard home`, `nav: Quick navigation`, `a: Dashboard home`, `nav: Dashboard`, `ul: Status`, `button: 1 new feedback`, `button: Account menu`, `div: Show orders`, `article: Order 1, Table 1`, `article: Order 12, Table 4`, `article: Order 13, Table 2`, `article: Order 14, Table 3`, `article: Order 15, Table 4`, `article: Order 16, Table 5`, `article: Order 17, Table 6`, `article: Order 18, Table 7`, `article: Order 19, Table 5`, `article: Order 20, Table 6`, `article: Order 21, Table 7`, `article: Order 22, Table 8`, `article: Order 23, Table 1`, `article: Order 6, Table 6`, `article: Order 7, Table 7`, `article: Order 8, Table 8`, `article: Order 9, Table 1`, `article: Order 11, Table 3`, `article: Order 4, Table 4`, `article: Order 5, Table 5`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", ""

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Dashboard home | link | header | always | navigates to `/dashboard` | 63×18 | 92×24 |
| Home | link | other | always | navigates to `/dashboard` | 75×49 | 231×44 |
| Menu | link | other | always | navigates to `/dashboard/menu` | 75×49 | 231×44 |
| QR & NFC | link | other | always | navigates to `/dashboard/qr` | 75×49 | 231×44 |
| 1 (1 unread) Feedback | link | other | always | navigates to `/dashboard/feedback` | 75×49 | hidden |
| More | button | other | always |  | 75×49 | hidden |
| Table tags | link | main | always | navigates to `/dashboard/qr#tables` | 130×44 | 120×44 |
| Sound off | button | main | always | toggles the chime (localStorage `mooko:orders:sound`) | 125×44 | 116×44 |
| New 13 | button | main | always | phone column switch | 111×44 | hidden |
| Preparing 5 | button | main | always | phone column switch | 111×44 | hidden |
| Served 2 | button | main | always | phone column switch | 111×44 | hidden |
| Accept | button | main | always | `order_advance` → preparing; toast "Accepted." | 196×44 | 216×44 |
| Cancel | button | main | always | opens "Cancel this order?" | 88×44 | 81×44 |
| Closed today (3) | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 348×48 | 1118×48 |
| Feedback 1 new | link | other | 1440 only | navigates to `/dashboard/feedback` | hidden | 231×44 |
| Orders | link | other | 1440 only | navigates to `/dashboard/orders` | hidden | 231×44 |
| Analytics | link | other | 1440 only | navigates to `/dashboard/analytics` | hidden | 231×44 |
| Loyalty | link | other | 1440 only | navigates to `/dashboard/loyalty` | hidden | 231×44 |
| Settings | link | other | 1440 only | navigates to `/dashboard/settings` | hidden | 231×44 |
| Page live | link | other | 1440 only | navigates to `/b/cafe-praha` | hidden | 107×36 |
| 1 | button | other | 1440 only |  | hidden | 44×44 |
| PO | button | other | 1440 only |  | hidden | 44×44 |
| Served | button | main | 1440 only | → served; "Marked served." | hidden | 216×44 |
| Paid | button | main | 1440 only | → paid; "Marked paid." | hidden | 305×44 |

Role required: owner or manager. Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

**Cancel** ("Cancel this order? #<ticket>" / "The guest sees that it was cancelled. A reason is optional." / "Reason (optional)" / "Cancel order"): reason up to 140 characters, 3+ when given ("Give a reason (3 to 140 characters).") → "Order cancelled.". **Void** ("Void this paid order? #<ticket>" / "Use this when a payment was entered by mistake. The order's loyalty stamp is taken back. Give a reason." / "Reason" / "Void order"): reason required, 3-140 (`voidOrderSchema`) → RPC `order_void` → "Order voided. Its stamp was taken back." (button disabled until a reason is typed, browser).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /dashboard/orders | Orders | [default-320.webp](../screenshots/owner/dashboard-orders/default-320.webp), [default-390.webp](../screenshots/owner/dashboard-orders/default-390.webp), [default-768.webp](../screenshots/owner/dashboard-orders/default-768.webp), [default-1440.webp](../screenshots/owner/dashboard-orders/default-1440.webp) |
| manager | 390, 1440 | 200 /dashboard/orders | Orders | [manager-390.webp](../screenshots/owner/dashboard-orders/manager-390.webp), [manager-1440.webp](../screenshots/owner/dashboard-orders/manager-1440.webp) |
| no-tables | 390, 1440 | 200 /dashboard/orders | Orders | [no-tables-390.webp](../screenshots/owner/dashboard-orders/no-tables-390.webp), [no-tables-1440.webp](../screenshots/owner/dashboard-orders/no-tables-1440.webp) |
| sound-on | 390, 1440 | 200 /dashboard/orders | Orders | [sound-on-390.webp](../screenshots/owner/dashboard-orders/sound-on-390.webp), [sound-on-1440.webp](../screenshots/owner/dashboard-orders/sound-on-1440.webp) |
| phone-preparing | 390 | 200 /dashboard/orders | Orders | [phone-preparing-390.webp](../screenshots/owner/dashboard-orders/phone-preparing-390.webp) |
| closed-today | 390, 1440 | 200 /dashboard/orders | Orders | [closed-today-390.webp](../screenshots/owner/dashboard-orders/closed-today-390.webp), [closed-today-1440.webp](../screenshots/owner/dashboard-orders/closed-today-1440.webp) |
| cancel-dialog | 390, 1440 | 200 /dashboard/orders | Orders | [cancel-dialog-390.webp](../screenshots/owner/dashboard-orders/cancel-dialog-390.webp), [cancel-dialog-1440.webp](../screenshots/owner/dashboard-orders/cancel-dialog-1440.webp) |
| void-dialog | 390, 1440 | 200 /dashboard/orders | Orders | [void-dialog-390.webp](../screenshots/owner/dashboard-orders/void-dialog-390.webp), [void-dialog-1440.webp](../screenshots/owner/dashboard-orders/void-dialog-1440.webp) |
| flags-off | 390, 1440 | 404 /dashboard/orders | Page not found | [flags-off-390.webp](../screenshots/owner/dashboard-orders/flags-off-390.webp), [flags-off-1440.webp](../screenshots/owner/dashboard-orders/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| busy board | default (13 New, 5 Preparing, 2 Served) | browser |
| manager | same, with Void (state manager) | browser |
| no tables | state no-tables | browser |
| sound on | state sound-on | browser |
| phone column | state phone-preparing | browser |
| closed today | state closed-today | browser |
| dialogs | cancel (state cancel-dialog), void (state void-dialog) | browser |
| flag off | 404 (state flags-off) | browser |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Dialog: Cancel this order?

| Item | Value |
|---|---|
| Kind | dialog (bottom sheet on phones) |
| Opened by | "Cancel" on a New or Preparing order |
| Title | "Cancel this order?" with "#<ticket>" |
| Text | "The guest sees that it was cancelled. A reason is optional." |
| Fields | "Reason (optional)", 3-140 when given |
| Buttons | Cancel order; Cancel |
| Result | "Order cancelled." |
| Roles | owner and manager |
| Evidence | browser: [cancel-dialog-390](../screenshots/owner/dashboard-orders/cancel-dialog-390.webp), [cancel-dialog-1440](../screenshots/owner/dashboard-orders/cancel-dialog-1440.webp) |

#### Dialog: Void this paid order?

| Item | Value |
|---|---|
| Kind | dialog (bottom sheet on phones) |
| Opened by | "Void" on a paid order under "Closed today" |
| Title | "Void this paid order?" with "#<ticket>" |
| Text | "Use this when a payment was entered by mistake. The order's loyalty stamp is taken back. Give a reason." |
| Fields | "Reason", required, 3-140 |
| Buttons | Void order (disabled until a reason is typed); Cancel |
| Result | "Order voided. Its stamp was taken back." |
| Roles | owner and manager |
| Evidence | browser: [void-dialog-390](../screenshots/owner/dashboard-orders/void-dialog-390.webp), [void-dialog-1440](../screenshots/owner/dashboard-orders/void-dialog-1440.webp) |

#### Disclosure: Closed today (<n>)

| Item | Value |
|---|---|
| Kind | `<details>` |
| Opened by | "Closed today (<n>)" under the board |
| Title | none |
| Text | the last 30 paid, cancelled or voided orders today: "#<ticket> · <table> · <status>", reason, total, and "Void" on paid ones |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | owner and manager |
| Evidence | browser: [closed-today-390](../screenshots/owner/dashboard-orders/closed-today-390.webp), [closed-today-1440](../screenshots/owner/dashboard-orders/closed-today-1440.webp) |

#### Tabs (phones): New / Preparing / Served

| Item | Value |
|---|---|
| Kind | segmented control (`role=group`, "Show orders", below 768px) |
| Opened by | always on phones |
| Title | none |
| Text | "New <n>", "Preparing <n>", "Served <n>" |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | owner and manager |
| Evidence | browser: [phone-preparing-390](../screenshots/owner/dashboard-orders/phone-preparing-390.webp) |

## 9. Data in

`listTables` and `getLiveOrders(restaurant, branch)` → RPC `order_live` (open orders oldest first, last 30 closed today, counts, paid total, `can_void`, `late_after_seconds` 120).

## 10. Data out and side effects

Same as the counter (`staff/staff.md` section 10), plus Void: `voidOrderAction` → `order_void` → `orders`, `order_status_history`, event `order.voided` (its handler takes back the order's stamp; the outbox is not delivered locally, so not observed).

## 11. Roles

Owner and manager: the same board, both can void. Counter staff use `/staff`.

## 12. Accessibility

Heading order (390): h1 "Orders" → h2 "New 13" → h2 "Preparing5" (not visible) → h2 "Served2" (not visible).

Landmarks: header, nav "Quick navigation", main, section "New 13".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Dashboard home | outline 1px #111111 @0.5 |
| 2 | a | Home | outline 1px #111111 @0.5 |
| 3 | a | Menu | outline 1px #111111 @0.5 |
| 4 | a | QR & NFC | outline 1px #111111 @0.5 |
| 5 | a | 1 (1 unread) Feedback | outline 1px #111111 @0.5 |
| 6 | button | More | outline 1px #111111 @0.5 |
| 7 | a | Table tags | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 8 | button | Sound off | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 9 | button | New 13 | outline 1px #111111 @0.5 |
| 10 | button | Preparing 5 | outline 1px #111111 @0.5 |
| 11 | button | Served 2 | outline 1px #111111 @0.5 |
| 12 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 13 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 14 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 15 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 16 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 17 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 18 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 19 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 20 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 21 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 22 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 23 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 24 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 25 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 26 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 27 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 28 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 29 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 30 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 31 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 32 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 33 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 34 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 35 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 36 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 37 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 38 | summary | Closed today (3) | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.67 | yes | #6B6B6B (--muted-foreground) | #F0F0ED (soft / --muted) | 15px / 600 | Preparing 5 | 2 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Live table orders. New orders show up within a few | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | Home | 6 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Today | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 600 | 13 | 1 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 15px / 600 | 13 new orders are waiting over 2 minutes. | 14 |
| 16.54 | yes | #111111 (brand black / --foreground) | #F0F0ED (soft / --muted) | 16px / 600 | New 13 | 1 |
| 16.54 | yes | #111111 (brand black / --foreground) | #F0F0ED (soft / --muted) | 15px / 400 | “Less sugar please, and bring water with it.” | 3 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 17px / 700 | Caffé Praha | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Orders | 1 |

Controls under 44px in either dimension at 390: "Dashboard home" 63×18 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 484 ms on li "1× Roasted Chilis Grilled Chicken with Garlic Butter Rice an"; 1440px 456 ms on li "1× Roasted Chilis Grilled Chicken with Garlic Butter Rice an".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 0r6457oxkpmpf.js 16, 3l7xyu20gtf0k.js 13, 2cx_0_gug3yww.js 11.

## 14. Tests

`tests/unit/orders.test.ts`, `supabase/tests/orders_smoke.sql`.

## 15. Known issues and open questions

- Same as the counter board: no message when the 5-second refresh fails (offline, signed out) (`order-board.tsx:76-77`).
