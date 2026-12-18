# Counter staff console

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/staff` | staff | complete | 2026-12-18 | all V2 flags on (port 3100); requires `V2_IDENTITY`; Orders tab needs `V2_ORDERS`, Loyalty tab `V2_LOYALTY` | local test counter device "Spec counter" (Caffé Praha, Main branch); PIN staff tiles Ayesha (signed in), Counter A (wrong PIN), Score Check (locked); anonymous browser (unregistered) |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/staff/page.tsx`, tabs `src/app/staff/counter-tabs.tsx`; sign-in `src/features/identity/components/staff-sign-in.tsx`; `end-shift-button.tsx`; boards `src/features/orders/components/order-board.tsx`, `counter-alerts.tsx`, `src/features/loyalty/components/counter-loyalty.tsx`, `card-scanner.tsx`, `src/features/menu/components/availability-board.tsx` | code |
| Who can open it | anyone; what shows depends on the device cookie and the staff session | code |
| Flags | `V2_IDENTITY` off → 404 (`page.tsx:38`; browser flags-off: 404). Tabs: Orders only with `V2_ORDERS` and a readable board, Loyalty only with `V2_LOYALTY`, Menu always (`page.tsx:68-104`); with one tab there is no tab bar. New-order alerts only when web push keys are set (not rendered locally) | code, browser |
| Metadata | title "Counter" in every state (the h1 tells which), noindex nofollow | code, browser |
| Cache | per request (`connection()`); the service worker never caches `/staff` (09-pwa-and-caching.md) | code |
| Business time zone | lock times, wait times and "today" use Asia/Karachi (restaurant time zone for "today" on the board, `order_live`) | code |
| Title | "Counter · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

The shared counter screen: staff tap their name, enter a 4-digit PIN, then run table orders, stamp and redeem loyalty cards, and mark dishes sold out, all on one registered device. Primary action when signed in: move the oldest New order along ("Accept").

|  |  |
|---|---|
| Arrives from | the counter device's home-screen shortcut or bookmark; "Staff sign in at /staff." after registering a device |
| Exits | "End shift" (back to the name tiles); "Owner or manager sign-in" → `/dashboard/staff#devices` on an unregistered device |

## 3. Layout

**Who is identified, and how.**

| Piece | What it is | Source |
|---|---|---|
| Device | cookie `mooko_device`: device id + random secret, `httpOnly`, `sameSite=lax`, 400 days; the database keeps only the secret's hash (`devices`). Set by an owner or manager on this device in Settings → Team & devices ("Register this device", RPC `identity_register_device`; message "This device is registered. Staff sign in at /staff."). Removing it: "Device removed. Anyone signed in on it was signed out." | `src/lib/engines/identity/index.ts:278-304` |
| Tiles | active PIN staff of the device's restaurant who may work at its branch (no branch list = all branches) | `identity_device_tiles`, migration `20261216130100_v2_identity.sql:520-545` |
| PIN | 4 digits, stored as an HMAC with the server secret `STAFF_PIN_PEPPER`; set by an owner or manager in Team | `index.ts:91-95, 201-221` |
| Session | a `staff_sessions` row bound to a Supabase session minted on the server for the staff member's hidden account (`generateLink` + `verifyOtp`, then `identity_bind_staff_session` within 2 minutes) | `index.ts:379-456`, migration `:619-643` |
| Session end | 30 minutes without activity ("You were signed out after 30 minutes without activity."), 12 hours after sign-in ("Shifts end after 12 hours. Sign in again to keep going."), PIN changed ("Your PIN was changed. Sign in with the new one."), signed in on another device ("You signed in on another device."), removed ("That account was removed by a manager."), device revoked, "End shift" | `page.tsx:48-54`, migration `:645-706` |

**Unregistered device** (no or invalid device cookie): logo; card with a lime device icon, h1 "This device isn't registered", "Staff sign in here only on a counter device. An owner or manager registers it once: on this device, open Settings → Team & devices in the dashboard." and "Owner or manager sign-in" (48px, black).

**Registered, signed out**: logo left, "<café> · <branch>" right; an end-of-session notice when one applies; h1 "Who's working?" / "Tap your name, then enter your PIN."; name tiles in a grid (2 columns, 3 from 640px, 4 from 1024px), each 128px tall (160px from 640px) with a 56px lime initials circle and the name; a locked tile adds "Locked until <time>" with a lock icon. No staff: "No staff can sign in here yet. An owner or manager adds counter staff in Team."

**PIN pad** (after a tile): "Not <name>?" back button, h1 "Hi <name>", "Enter your 4-digit PIN", four 16px dots (one image label "<n> of 4 digits entered"), a status line, keys 1-9, 0 and a delete key (each 64px tall, 3 columns, max 320px wide), "Forgot your PIN? Ask a manager to reset it in Team.". The PIN submits on the 4th digit; a hardware keyboard works (digits, Backspace, Escape goes back to the tiles).

**Signed in**: header with a 44px lime initials circle, h1 the staff member's name, "<café> · <branch>", "End shift" (44px). A sticky tab bar "Counter" (Orders, Loyalty, Menu; 48px tabs, arrow keys move between them; the open tab is remembered for this browser tab in sessionStorage `mooko:counter:tab`). Every panel stays mounted while hidden, so the order board keeps polling on other tabs.

**Orders tab** ("Table orders"): chips "Today <n> orders" and "Paid <amount>"; "Sound off"/"Sound on" toggle (remembered in localStorage `mooko:orders:sound`; a generated two-tone chime, 880 Hz then 1320 Hz, on each new order after the first tap); new-order alerts card (push, only with web push keys); a lime alert "<n> new orders are waiting over 2 minutes." when any New order is older than 120 s, and such cards get a lime ring; on phones a segmented control New / Preparing / Served with counts shows one column at a time, from 768px three columns side by side; each order card: "#<ticket>", table, wait time ("Just now", "<n> min", "<h> h <mm> min"), lines "<qty>× <name> · <option>" with the item note in quotes, the order note in a grey box, "Total", the next-step button (New → "Accept", Preparing → "Served", Served → "Paid") and "Cancel" (not on Served); open orders oldest first; "Closed today (<n>)" disclosure with the last 30 paid, cancelled or voided orders ("#<ticket> · <table> · <status>", reason, total; "Void" only for owners and managers). The board refreshes every 5 seconds (`POLL_MS`, `src/lib/engines/order/core.ts:30`) and corrects for the device clock with the server time.

**Loyalty tab** ("Scan a guest's card", max 448px): "Add a stamp or hand over a reward."; camera scanner ("Scan card") and "Or type the code" field (placeholder "e.g. <code>") with "Open". An opened card: "Guest card", "<n> of <m> stamps", close (X, "Close card"), stamp circles, "Reward: <reward> · one stamp per visit" (or "per <item>"), "Add stamp" or a grey block message, and "Rewards ready" with "Redeem" per reward (disabled until the guest is verified) → "Cancel" / "Confirm".

**Menu tab** ("Menu availability", max 768px): search "Find an item", status line "Everything is available." or "<n> item(s) sold out.", category tabs "All <count>", "Sold out", then each category; rows 64px tall with name, price and a switch ("<item> available"); sold-out rows are struck through with "· Sold out". An item switched back on stays in the Sold out tab until the tab changes, so a mis-tap can be undone in place.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 3844px | none | sticky div 320×81px top 71px z20 | [default-320.webp](../screenshots/staff/staff/default-320.webp) |
| 390px | 3792px | none | sticky div 390×81px top 71px z20 | [default-390.webp](../screenshots/staff/staff/default-390.webp) |
| 768px | 3838px | none | sticky div 768×81px top 69px z20 | [default-768.webp](../screenshots/staff/staff/default-768.webp) |
| 1440px | 3558px | none | sticky div 1440×81px top 69px z20 | [default-1440.webp](../screenshots/staff/staff/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/71 | header @0/69 |
| main @71/3721 | main @69/3489 |
| section "Table orders" @176/3592 | section "Table orders" @174/3360 |
| section "New 13" @492/3210 | section "New 13" @342/3126 |
| header @521/50 | header @407/48 |
| header @785/50 | header @641/48 |
| header @1005/50 | header @855/48 |
| header @1297/50 | header @1137/48 |
| header @1517/50 | header @1351/48 |
| header @1763/50 | header @1589/48 |
| header @1983/50 | header @1803/48 |
| header @2203/50 | header @2017/48 |
| header @2521/50 | header @2323/48 |
| header @2741/50 | header @2537/48 |
| header @3033/50 | header @2819/48 |
| header @3253/50 | header @3033/48 |
| header @3473/50 | header @3247/48 |
|  | section "Preparing 5" @342/3126 |
|  | header @407/48 |
|  | header @621/48 |
|  | header @835/48 |
|  | header @1161/48 |
|  | header @1375/48 |
|  | section "Served 2" @342/3126 |
|  | header @407/48 |
|  | header @621/48 |

Text visible at 320 but not 1440: "3 min".

Text visible at 1440 but not 320: "14 min", "Crispy Beef Bowl", "PKR 2,095", "18 min", "Scrambled Eggs with Mushroom & Truffle Oil", "PKR 3,451", "11", "Garden of Praha", "PKR 3,190", "Old Town Omelet", "PKR 1,545", "Tangy Beef Tacos", "Cajun Parmesan", "PKR 3,840".

Header controls by width:

| Width | Items in order (w×h px) |
|---|---|
| 320px | End shift (118×44) |
| 390px | End shift (118×44) |
| 768px | End shift (118×44) |
| 1440px | End shift (109×44) |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | A Ayesha Caffé Praha · Main branch End s | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×3792 |
| main | Orders Loyalty Menu Table orders Today 2 | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 390×3721 |
| h1 | Ayesha | Plus Jakarta Sans 16px/24px 600 ls -0.4px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 164×24 |
| h2 | Table orders | Plus Jakarta Sans 24px/32px 700 ls -0.6px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×32 |
| bodyText | 13 new orders are waiting over 2 minutes | Inter 15px/22px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 12px | 12px 16px | none | 350×68 |
| primaryButton | Accept | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 16px | none | 196×44 |
| outlineButton | Sound off | Inter 16px/24px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 12px | 8px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 125×44 |
| card | Today 23 orders | Inter 15px/22px 400 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 16px | none | 154×44 |
| headerBar | A Ayesha Caffé Praha · Main branch End s | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | none | 0px | 0px | none | 390×71 |
| tab | Orders | Inter 15px/22.5px 600 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | none | 12px | 0px 12px | rgba(0, 0, 0, 0.12) 0px 1px 3px 0px | 111×48 |
| badge | 13 | Plus Jakarta Sans 15px/22px 600 ls -0.4px (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | none | 3.35544e+07px | 0px 8px | none | 33×22 |

Icons (lucide, rendered size, count at 390): log-out 16px ×1, receipt-text 18px ×1, credit-card 18px ×1, utensils 18px ×1, volume-x 16px ×1, bell-ring 16px ×1, clock 14px ×13.

Images at 390:

None found.

Motion at 390 (computed after load): no running CSS animations. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (28); color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (3); background-color, color, box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1) (3). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- A
- Ayesha
- Caffé Praha · Main branch
- End shift

**main**

- Orders
- Loyalty
- Menu
- Table orders
- Today
- 23 orders
- Paid
- 2 · PKR 3,835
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
- 19 min
- 1× Roasted Chilis Grilled Chicken with Garlic Butter Rice and Extra-Hot House Sauce
- Total
- PKR 1,945
- Accept
- Cancel
- #12
- Table 4
- 17 min
- 1× Nashville Chicken Tenders
- Total
- PKR 1,575
- Accept
- Cancel
- #13
- Table 2
- 14 min
- 1× The Monster Fudge
- “Less sugar please, and bring water with it.”
- Total
- PKR 1,995
- Accept
- Cancel
- #14
- Table 3
- 13 min
- 1× Breakfast Chick Croissant
- Total
- PKR 1,945
- Accept
- Cancel
- #15
- Table 4
- 13 min
- 1× Nashville Chicken Tenders
- 1× Nutella Pancake
- Total
- PKR 3,220
- Accept
- Cancel
- #16
- Table 5
- 13 min
- 1× Quinoa, Cranberry and Feta
- Total
- PKR 1,695
- Accept
- Cancel
- #17
- Table 6
- 13 min
- 1× Nashville Chicken Tenders
- Total
- PKR 1,575
- Accept
- Cancel
- #18
- Table 7
- 13 min
- 1× The Monster Fudge
- 1× Praha BeefSmash
- “Less sugar please, and bring water with it.”
- Total
- PKR 4,090
- Accept
- Cancel
- #19
- Table 5
- 4 min
- 1× Nashville Chicken Tenders
- Total
- PKR 1,575
- Accept
- Cancel
- #20
- Table 6
- 4 min
- 2× The Monster Fudge
- “Less sugar please, and bring water with it.”
- Total
- PKR 3,990
- Accept
- Cancel
- #21
- Table 7
- 4 min
- 1× Breakfast Chick Croissant
- Total
- PKR 1,945
- Accept
- Cancel
- #22
- Table 8
- 4 min
- 1× Nashville Chicken Tenders
- Total
- PKR 1,575
- Accept
- Cancel
- #23
- Table 1
- 4 min
- 1× Quinoa, Cranberry and Feta
- 1× Praha's Caesar
- Total
- PKR 3,240
- Accept
- Cancel
- Closed today (3)

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Who's working?
- Tap your name, then enter your PIN.
- CA
- Counter A
- PC
- Perf Check
- SC
- Score Check
- Locked until
- 1:38 am
- 10
- Cancelled
- Guest left before ordering.
- PKR 895
- PKR 2,940
- 20 min
- Cancel this order?
- #12
- The guest sees that it was cancelled. A reason is optional.
- Reason
- (optional)
- Cancel order
- 5 min
- Close
- Scan a guest's card
- Add a stamp or hand over a reward.
- Guest card
- of
- stamps
- Reward:
- Free cappuccino
- · one stamp per visit
- Add stamp
- Stamp added for this code. For another visit, ask the guest to show their card again.
- Stamp added.
- This card has had today's stamps already.
- Rewards ready
- The guest must confirm their WhatsApp number in Mooko before using a reward.
- Redeem
- That code isn't valid or has expired. Ask the guest to open their card again.
- Scan card
- Or type the code
- Open
- Menu availability
- Everything is available.
- No items match “
- zzzz
- ”.
- 1 item sold out.
- Small Plates
- Salmon on Toast
- PKR 1,895
- · Sold out
- Marked sold out.
- All
- 106
- Sold out
- Breakfast
- Salads
- Mains
- Burger
- Chimney
- Pasta
- Pizza
- Loaded Fries
- Sandwiches
- Dessert
- French Toast
- Pancake
- Hot Coffee
- Cold Coffee
- Refreshers
- Tea
- Marked available.
- Shift ended. See you next time.
- This device isn't registered
- Staff sign in here only on a counter device. An owner or manager registers it once: on this device,
- Owner or manager sign-in
- Not
- Hi

**aria-labels**: `div: Counter`, `div: Show orders`, `article: Order 1, Table 1`, `article: Order 12, Table 4`, `article: Order 13, Table 2`, `article: Order 14, Table 3`, `article: Order 15, Table 4`, `article: Order 16, Table 5`, `article: Order 17, Table 6`, `article: Order 18, Table 7`, `article: Order 19, Table 5`, `article: Order 20, Table 6`, `article: Order 21, Table 7`, `article: Order 22, Table 8`, `article: Order 23, Table 1`, `article: Order 6, Table 6`, `article: Order 7, Table 7`, `article: Order 8, Table 8`, `article: Order 9, Table 1`, `article: Order 11, Table 3`, `article: Order 4, Table 4`, `article: Order 5, Table 5`, `input: Find an item`, `div: Menu categories`, `section: Breakfast`, `button: Scrambled Eggs with Mushroom & Truffle Oil available`, `button: Healthy Granola Bowl available`, `button: Salmon Avocado Brioche available`, `button: Breakfast Chick Croissant available`, `button: Steak on Toast available`, `button: American Breakfast available`, `button: Old Town Omelet available`, `button: Mediterranean Omelet available`, `section: Notifications alt+T`

**Alt texts**: no images

**Placeholders**: card-code: e.g. <code>; : Find an item

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| End shift | button | header | always | `endShiftAction` → RPC `identity_end_staff_session` (`end_reason` signed_out); toast "Shift ended. See you next time."; back to the tiles | 118×44 | 109×44 |
| Orders | tab | main | always | tab | 111×48 | 365×48 |
| Loyalty | tab | main | always | tab | 111×48 | 365×48 |
| Menu | tab | main | always | tab | 111×48 | 365×48 |
| Sound off | button | main | always | toggles the new-order chime | 125×44 | 116×44 |
| New 13 | button | main | always | phone column switch (below 768px): shows that column only; Served and Paid buttons sit on cards in the other columns, so on phones they appear only after switching | 111×44 | hidden |
| Preparing 5 | button | main | always | phone column switch (below 768px): shows that column only; Served and Paid buttons sit on cards in the other columns, so on phones they appear only after switching | 111×44 | hidden |
| Served 2 | button | main | always | phone column switch (below 768px): shows that column only; Served and Paid buttons sit on cards in the other columns, so on phones they appear only after switching | 111×44 | hidden |
| Accept | button | main | always | `advanceOrderAction` → RPC `order_advance(p_to='preparing')`; toast "Accepted." | 196×44 | 213×44 |
| Cancel | button | main | always | opens "Cancel this order?" | 88×44 | 81×44 |
| Closed today (3) | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 348×48 | 1110×48 |
| Served | button | main | 1440 only | `order_advance(p_to='served')`; toast "Marked served." | hidden | 213×44 |
| Paid | button | main | 1440 only | `order_advance(p_to='paid')`; toast "Marked paid." | hidden | 302×44 |

Role required: a live PIN staff session on a registered counter device (the tiles and PIN pad need only the device cookie; the unregistered card needs nothing). Keyboard: links and buttons activate with Enter (buttons also Space); PIN pad: digits, Backspace, Escape (`staff-sign-in.tsx:83-92`). Tabs: Left and Right arrows move and focus (`counter-tabs.tsx:22-30`)..

## 7. Forms

**PIN** (`pinSignInSchema`, server; `pinSignIn` in `src/lib/engines/identity/index.ts:379-456`; RPC `identity_pin_login`, migration `20261216130100_v2_identity.sql:549-617`):

| Case | Message shown | Rule |
|---|---|---|
| wrong PIN | "Wrong PIN. <n> tries left." (browser: "Wrong PIN. 4 tries left.") | each wrong PIN adds 1 to `staff_pins.failed_attempts` |
| 4th wrong PIN | "Wrong PIN. 1 try left before a 15-minute lock." | browser |
| 5th wrong PIN | "Too many wrong PINs. Locked until <h:mm am>. A manager can unlock it in Team." (browser: "… Locked until 1:38 am …") | lock 15 minutes from the 5th try; counter reset to 0; event `staff.pin_locked`; audit `member.pin_locked` |
| during the lock | same "Too many wrong PINs…" message; the tile shows "Locked until <time>" | a right PIN is refused too |
| device limit | "Too many tries on this device. Wait 15 minutes, then try again." | 20 tries per 15 minutes per device (`index.ts:385`) |
| staff not allowed here | "<name> can't sign in on this device." | other branch, removed, or no PIN |
| device no longer valid | "This device is no longer registered." | revoked or bad cookie |
| anything else | "Sign-in isn't available right now. Try again in a moment." | — |
| right PIN | page reloads into the console | resets the counter; ends the member's other sessions (`replaced`) |

Unlock: Team → "Unlocked. They can try their PIN again." (`index.ts:224-229`). **Cancel reason**: optional, 3 to 140 characters when given ("Give a reason (3 to 140 characters)."). **Typed card code**: 1-80 characters ("Scan or type the code."); unknown or expired → "That code isn't valid or has expired. Ask the guest to open their card again." (browser).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /staff | Ayesha | [default-320.webp](../screenshots/staff/staff/default-320.webp), [default-390.webp](../screenshots/staff/staff/default-390.webp), [default-768.webp](../screenshots/staff/staff/default-768.webp), [default-1440.webp](../screenshots/staff/staff/default-1440.webp) |
| locked-tile | 390, 1440 | 200 /staff | Who's working? | [locked-tile-390.webp](../screenshots/staff/staff/locked-tile-390.webp), [locked-tile-1440.webp](../screenshots/staff/staff/locked-tile-1440.webp) |
| orders-preparing-phone | 390 | 200 /staff | Ayesha | [orders-preparing-phone-390.webp](../screenshots/staff/staff/orders-preparing-phone-390.webp) |
| closed-today | 390, 1440 | 200 /staff | Ayesha | [closed-today-390.webp](../screenshots/staff/staff/closed-today-390.webp), [closed-today-1440.webp](../screenshots/staff/staff/closed-today-1440.webp) |
| cancel-dialog | 390, 1440 | 200 /staff | Ayesha | [cancel-dialog-390.webp](../screenshots/staff/staff/cancel-dialog-390.webp), [cancel-dialog-1440.webp](../screenshots/staff/staff/cancel-dialog-1440.webp) |
| long-item-name | 390, 768, 1440 | 200 /staff | Ayesha | [long-item-name-390.webp](../screenshots/staff/staff/long-item-name-390.webp), [long-item-name-768.webp](../screenshots/staff/staff/long-item-name-768.webp), [long-item-name-1440.webp](../screenshots/staff/staff/long-item-name-1440.webp) |
| loyalty-card-open | 390, 768, 1440 | 200 /staff (code read from a local test guest's card page and typed into the field) | Ayesha | [loyalty-card-open-390.webp](../screenshots/staff/staff/loyalty-card-open-390.webp), [loyalty-card-open-768.webp](../screenshots/staff/staff/loyalty-card-open-768.webp), [loyalty-card-open-1440.webp](../screenshots/staff/staff/loyalty-card-open-1440.webp) |
| loyalty-stamped | 390 | 200 /staff (pressed Add stamp for a local test guest) | Ayesha | [loyalty-stamped-390.webp](../screenshots/staff/staff/loyalty-stamped-390.webp) |
| loyalty-reward-unverified | 390, 1440 | 200 /staff (code read from a local test guest's card page and typed into the field) | Ayesha | [loyalty-reward-unverified-390.webp](../screenshots/staff/staff/loyalty-reward-unverified-390.webp), [loyalty-reward-unverified-1440.webp](../screenshots/staff/staff/loyalty-reward-unverified-1440.webp) |
| loyalty-bad-code | 390, 1440 | 200 /staff (typed an unknown code) | Ayesha | [loyalty-bad-code-390.webp](../screenshots/staff/staff/loyalty-bad-code-390.webp), [loyalty-bad-code-1440.webp](../screenshots/staff/staff/loyalty-bad-code-1440.webp) |
| menu-search-no-match | 390, 1440 | 200 /staff | Ayesha | [menu-search-no-match-390.webp](../screenshots/staff/staff/menu-search-no-match-390.webp), [menu-search-no-match-1440.webp](../screenshots/staff/staff/menu-search-no-match-1440.webp) |
| menu-sold-out | 390, 1440 | 200 /staff (switched Salmon on Toast off) | Ayesha | [menu-sold-out-390.webp](../screenshots/staff/staff/menu-sold-out-390.webp), [menu-sold-out-1440.webp](../screenshots/staff/staff/menu-sold-out-1440.webp) |
| menu-sold-out-filter | 390, 1440 | 200 /staff | Ayesha | [menu-sold-out-filter-390.webp](../screenshots/staff/staff/menu-sold-out-filter-390.webp), [menu-sold-out-filter-1440.webp](../screenshots/staff/staff/menu-sold-out-filter-1440.webp) |
| menu-back-on | 390 | 200 /staff (switched Salmon on Toast back on) | Ayesha | [menu-back-on-390.webp](../screenshots/staff/staff/menu-back-on-390.webp) |
| end-shift | 390 | 200 /staff (pressed End shift) | Who's working? | [end-shift-390.webp](../screenshots/staff/staff/end-shift-390.webp) |
| unregistered-device | 390, 768, 1440 | 200 /staff | This device isn't registered | [unregistered-device-390.webp](../screenshots/staff/staff/unregistered-device-390.webp), [unregistered-device-768.webp](../screenshots/staff/staff/unregistered-device-768.webp), [unregistered-device-1440.webp](../screenshots/staff/staff/unregistered-device-1440.webp) |
| who-is-working | 390, 768, 1440 | 200 /staff | Who's working? | [who-is-working-390.webp](../screenshots/staff/staff/who-is-working-390.webp), [who-is-working-768.webp](../screenshots/staff/staff/who-is-working-768.webp), [who-is-working-1440.webp](../screenshots/staff/staff/who-is-working-1440.webp) |
| pin-pad | 390, 768, 1440 | 200 /staff | Hi Ayesha | [pin-pad-390.webp](../screenshots/staff/staff/pin-pad-390.webp), [pin-pad-768.webp](../screenshots/staff/staff/pin-pad-768.webp), [pin-pad-1440.webp](../screenshots/staff/staff/pin-pad-1440.webp) |
| wrong-pin | 390, 1440 | 200 /staff (typed an invented wrong PIN for the Counter A test tile) | Hi Counter A | [wrong-pin-390.webp](../screenshots/staff/staff/wrong-pin-390.webp), [wrong-pin-1440.webp](../screenshots/staff/staff/wrong-pin-1440.webp) |
| orders-empty | 390, 768, 1440 | 200 /staff | Ayesha | [orders-empty-390.webp](../screenshots/staff/staff/orders-empty-390.webp), [orders-empty-768.webp](../screenshots/staff/staff/orders-empty-768.webp), [orders-empty-1440.webp](../screenshots/staff/staff/orders-empty-1440.webp) |
| loyalty-scanner | 390, 768, 1440 | 200 /staff | Ayesha | [loyalty-scanner-390.webp](../screenshots/staff/staff/loyalty-scanner-390.webp), [loyalty-scanner-768.webp](../screenshots/staff/staff/loyalty-scanner-768.webp), [loyalty-scanner-1440.webp](../screenshots/staff/staff/loyalty-scanner-1440.webp) |
| menu-tab | 390, 768, 1440 | 200 /staff | Ayesha | [menu-tab-390.webp](../screenshots/staff/staff/menu-tab-390.webp), [menu-tab-768.webp](../screenshots/staff/staff/menu-tab-768.webp), [menu-tab-1440.webp](../screenshots/staff/staff/menu-tab-1440.webp) |
| flags-off | 390, 1440 | 404 /staff | Page not found | [flags-off-390.webp](../screenshots/staff/staff/flags-off-390.webp), [flags-off-1440.webp](../screenshots/staff/staff/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| unregistered device | state unregistered-device (390, 768, 1440) | browser |
| name tiles | state who-is-working (390, 768, 1440) | browser |
| PIN pad | state pin-pad (390, 768, 1440) | browser |
| wrong PIN | "Wrong PIN. 4 tries left." (state wrong-pin) | browser |
| locked | tile "Locked until 1:38 am" (state locked-tile); lock made with five invented wrong PINs on a local test tile | browser |
| ended by idle, shift limit, PIN reset, other device, removal | notice above the tiles (texts under Layout); not rendered | code `page.tsx:48-54, 150-154` |
| after End shift | tiles with toast "Shift ended. See you next time." (state end-shift) | browser |
| orders: empty | "Nothing here." in each column, Today 0, Paid PKR 0 (state orders-empty) | browser |
| orders: busy (20 open) | 13 New, 5 Preparing, 2 Served; lime banner "13 new orders are waiting over 2 minutes."; page 3,792px tall at 390 (default) | browser |
| orders: phone column switch | state orders-preparing-phone | browser |
| orders: long item name | an 80-character dish name (the database maximum) wraps inside the card at 390, 768 and 1440 with no overflow (state long-item-name) | browser |
| orders: cancel dialog | "Cancel this order?" / "#<ticket>" / "The guest sees that it was cancelled. A reason is optional." / "Reason (optional)" / "Cancel order" (state cancel-dialog) | browser |
| orders: closed today | state closed-today | browser |
| orders: slow connection | with 2,000 ms latency and 50 KB/s each way (Chrome DevTools Protocol): first byte after 2143 ms, header with "End shift" after 6542 ms, page loaded after 13966 ms, "Accept" to the toast "Accepted." in 2453 ms; nothing else shows while an action is pending except the button spinner. Screenshots [early](../screenshots/staff/staff/slow-connection-early-390.webp), [loaded](../screenshots/staff/staff/slow-connection-loaded-390.webp) | browser |
| orders: offline | not cached; the 5-second poll fails silently and the board keeps its last state; actions show their error toast; nothing is queued | code `order-board.tsx:76-95` |
| loyalty: scanner | state loyalty-scanner | browser |
| loyalty: card open | "0 of 8 stamps", "Add stamp" (state loyalty-card-open) | browser |
| loyalty: stamped | toast "Stamp added.", then "Stamp added for this code. For another visit, ask the guest to show their card again." (state loyalty-stamped) | browser |
| loyalty: daily cap and unverified reward | "This card has had today's stamps already.", "Rewards ready", "The guest must confirm their WhatsApp number in Mooko before using a reward.", Redeem disabled (state loyalty-reward-unverified) | browser |
| loyalty: bad code | "That code isn't valid or has expired. Ask the guest to open their card again." (state loyalty-bad-code) | browser |
| loyalty: other blocks | "The loyalty card is paused, so no stamps can be added.", "This card doesn't collect stamps at this branch.", "This card got a stamp a short while ago. Try again later.", "This card is no longer active." (not rendered) | code `counter-loyalty.tsx:14-21` |
| menu: all available | state menu-tab | browser |
| menu: sold out | toast "Marked sold out.", "1 item sold out." (state menu-sold-out), Sold out tab (state menu-sold-out-filter), back on: "Marked available." (state menu-back-on) | browser |
| menu: no match | "No items match “zzzz”." (state menu-search-no-match) | browser |
| menu: no items | "No menu items yet" / "Your manager hasn't added menu items yet." (not rendered) | code `availability-board.tsx:97-102` |
| loading | grey title bar and four grey tiles (`CounterSkeleton`) | code |
| flag off | 404 (state flags-off) | browser |

## 9. Data in

`getStaffSession()` → RPC `identity_staff_session` (touches activity at most once a minute); `getCounterMenu()` → `identity_staff_menu`; `getLiveOrders(restaurant, null)` → `order_live` (open orders of the device's branch oldest first, closed today's last 30, today's counts and paid total, `can_void`, `late_after_seconds` 120); signed out: `getCounterDevice()` → `identity_device_tiles`.

## 10. Data out and side effects

| Action | Server action → RPC | Tables written | Event | What the others see |
|---|---|---|---|---|
| PIN sign-in | `pinSignInAction` → `identity_pin_login`, `identity_bind_staff_session` | `staff_pins`, `staff_sessions`, `devices.last_seen_at` | `staff.pin_locked` on lock | owners see the session in Team |
| Accept / Served / Paid / Cancel | `advanceOrderAction` → `order_advance` → `app.order_transition` | `orders`, `order_status_history` | `order.status_changed`; `order.paid` on Paid; `order.cancelled` on Cancel | guest `/orders/<id>` within 5 s ("Your order is being prepared.", "Your order is on its way…", "Paid. Thank you!", "This order was cancelled."); owner board within 5 s; guest push via the notification engine when the outbox is delivered |
| Paid → stamp | `order.paid` handler `loyalty.onOrderPaid` → `loyalty_on_order_paid` | `loyalty_cards`, `loyalty_transactions` | — | one stamp per paid order on the guest's card. **Not rendered locally**: the local database has no job delivering the outbox (deliveries stayed `pending`) |
| Add stamp | `counterStampAction` → `loyalty_counter_stamp` | `loyalty_cards`, `loyalty_counter_codes.stamped_at`, `loyalty_transactions` (ledger) | `stamp.earned` | guest card shows the stamp on next load |
| Redeem | `counterRedeemAction` → `loyalty_counter_redeem` | `loyalty_rewards`, `loyalty_transactions` | `reward.redeemed` | reward leaves the guest's card (member pages) |
| Sold out / available | `setCounterAvailabilityAction` → `identity_staff_set_availability` | `menu_items.is_available` | — | public menu shows "Sold out" and sorts it last; the order page refuses it ("Sold out right now."); the action invalidates the café's public cache |
| End shift | `endShiftAction` → `identity_end_staff_session` | `staff_sessions` | — | — |

Every RPC re-checks the live PIN session and its registered device (`app.order_actor`, CLAUDE.md engine rules).

## 11. Roles

PIN staff on a registered device only. Owners and managers use the same boards from the dashboard (Orders, Loyalty scan) with a branch picker and can also void paid orders; they cannot sign in here with email. Super Admin has no counter access.

## 12. Accessibility

Heading order (390): h1 "Ayesha" → h2 "Table orders" → h2 "New 13" → h2 "Preparing5" (not visible) → h2 "Served2" (not visible) → h2 "Scan a guest's card" (not visible) → h2 "Menu availability" (not visible).

Landmarks: header, main, section "Table orders", section "New 13".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | button | End shift | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 2 | button | Orders | outline 1px #111111 @0.5 |
| 3 | button | Sound off | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 4 | button | New 13 | outline 1px #111111 @0.5 |
| 5 | button | Preparing 5 | outline 1px #111111 @0.5 |
| 6 | button | Served 2 | outline 1px #111111 @0.5 |
| 7 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 8 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 9 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 10 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 11 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 12 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 13 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 14 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 15 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 16 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 17 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 18 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 19 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 20 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 21 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 22 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 23 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 24 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 25 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 26 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 27 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 28 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 29 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 30 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 31 | button | Accept | shadow #111111 @0.5 0px 0px 0px 3px, |
| 32 | button | Cancel | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 33 | summary | Closed today (3) | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.67 | yes | #6B6B6B (--muted-foreground) | #F0F0ED (soft / --muted) | 15px / 600 | Loyalty | 4 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Caffé Praha · Main branch | 3 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 600 | 13 | 1 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 15px / 600 | 13 new orders are waiting over 2 minutes. | 14 |
| 16.54 | yes | #111111 (brand black / --foreground) | #F0F0ED (soft / --muted) | 16px / 600 | New 13 | 1 |
| 16.54 | yes | #111111 (brand black / --foreground) | #F0F0ED (soft / --muted) | 15px / 400 | “Less sugar please, and bring water with it.” | 3 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 24px / 700 | Table orders | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 600 | Ayesha | 17 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 600 | Orders | 31 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 500 | Table 1 | 13 |

Controls under 44px in either dimension at 390: none.

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 656 ms on li "1× Roasted Chilis Grilled Chicken with Garlic Butter Rice an"; 1440px 372 ms on li "1× Roasted Chilis Grilled Chicken with Garlic Butter Rice an".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0sr43olfo6l6t.js 35, 0o4mmuiw0nre0.js 23, 3l7xyu20gtf0k.js 13, 2cx_0_gug3yww.js 11, 1vdcw5yb5ws6w.js 11.

## 14. Tests

`tests/e2e/staff.spec.ts` (counter sign-in), `tests/unit/orders.test.ts`, `tests/unit/loyalty.test.ts`, `supabase/tests/orders_smoke.sql`, `supabase/tests/loyalty_smoke.sql`, identity smoke tests in `supabase/tests`. Not covered: the device rate limit, the busy board, slow connections.

## 15. Known issues and open questions

- The order board fails silently while offline or signed out: no message tells staff that the list is stale (`order-board.tsx:76-77`).
- Locally the event outbox is not delivered, so "one stamp per paid order", order push alerts and guest push were not observed (deliveries stayed pending).
- Placing 23 test orders from one network: 18 attempts failed with no message captured, and the rest went through about 10 minutes later. That matches the order rate limit (30 per 10 minutes per IP, `src/lib/engines/order/index.ts:168-195`) but was not confirmed. A busy café whose guests share one Wi-Fi address could hit the same limit.
- From code, not observed: the session's activity time (`staff_sessions.last_seen_at`) is refreshed only by `identity_staff_session` (each page load) and the Menu switch (`getStaffSession`); the 5-second board refresh and Accept/Served/Paid/Cancel do not refresh it (`order_live`, `order_advance` → `app.order_actor` only read `app.pin_session_id`, migrations `20261216130100_v2_identity.sql:131-150, 680`, `20261217100000_v2_orders.sql:158-185`). So a counter that works only on the Orders tab for 30 minutes without reloading is signed out: the board stops updating with no message (the poll ignores errors, `order-board.tsx:76-77`) and the next action fails with "You can't do that here.".
- The tile list shows every PIN staff member of the branch to anyone at the device, including locked ones and their lock time.
