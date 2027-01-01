# Menu (owner dashboard)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/menu` | owner | partial | 2026-12-19 | all V2 flags on (port 3100); no flag; flags-off build renders the same page (state flags-off) | local test owner and manager of Caffé Praha (Growth plan, active); local test owner of the new café "Bc Cafe" (Starter trial, empty menu); a signed-in account with no restaurant |

**Status:** partial


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`. Status note: image upload success and the menu scan import could not run locally (no Cloudinary or AI keys on the local server; the only keys on this machine are for real accounts and were not used). Both are documented from code, with the local error paths observed.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/menu/page.tsx`; editor `src/features/menu/components/menu-editor.tsx`, `item-dialog.tsx`, `category-dialog.tsx`, `menu-toolbar.tsx`, `category-chip-bar.tsx`, `sortable.tsx`; staff view `availability-board.tsx`; scan import `src/features/menu-import/components/menu-scan-dialog.tsx`; actions `src/features/menu/actions.ts`, `src/features/menu-import/actions.ts`; upload `src/components/image-upload.tsx`, `src/lib/image-prep.ts`, `src/app/api/uploads/sign/route.ts`, `src/lib/cloudinary.ts` | code |
| Who can open it | owners and managers get the editor; a dashboard member with the `staff` role gets "Menu availability" (sold-out switches only, `page.tsx:37-47`) | code |
| Scan menu button | only when `DEEPSEEK_API_KEY` is set (`isMenuImportConfigured`, `src/lib/menu-import/index.ts:13`); not shown locally (browser) | code, browser |
| View as guest | only when the restaurant is approved, published, the menu section is on and there is at least one category (`page.tsx:72-86`) | code, browser |
| Title | "Menu · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Build and keep the menu: categories, items with photo, price, discount, tags, status and featuring; reorder; bulk sold-out, move and delete; scan a printed menu. Primary action: "Add item".

|  |  |
|---|---|
| Arrives from | sidebar or tab bar "Menu"; Home setup step "Build your menu"; Home usage row "Menu items" |
| Exits | "View as guest" → `/b/<slug>/menu` (new tab); limit notice → `/dashboard/settings/billing` |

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
| View as guest | /b/cafe-praha/menu | main | new tab |
| Preview | /b/cafe-praha | main | new tab |
| 1 (1 unread) Feedback | /dashboard/feedback | other |  |

## 3. Layout

Editor column plus the sticky live preview from 1280px (the public menu, or the profile page when the menu section is off).

- **Header**: h1 "Menu", "Categories and items guests see when they open your menu.", "View as guest" (icon only on phones), "Scan menu" (when configured), lime "Add item" (adds to the category on screen). A line "<n> categories · <n> items".
- **Plan limit notice** (`plan-limit-notice.tsx`): from 80% of the plan's menu items, amber "<n> menu items left on your plan" / "You're using <used> of <limit>. Upgrade any time for more room." (manager: "The owner can upgrade for more room."); at the limit, black "You've used all <limit> menu items on your plan" / "Everything you have keeps working. To add more menu items, upgrade your plan." (manager: "ask the owner to upgrade the plan"), with a progress bar and an upgrade button for owners.
- **Toolbar**: search "Search all <n> items" (results from every category, "Results from every category."), a sticky chip bar: All <n>, Sold out <n>, one chip per category, lime "+ Category" (`aria-label="Add category"`).
- **Category cards**: name, item count, hidden badge, "Add item" ("Add item to <category>"), ⋯ "More actions for <category>": Add item, Edit category, Mark category sold out / Mark all available, Hide from guests / Show to guests, Move up, Move down, Delete category. Phones: "Select" and "Reorder" pills per category (Reorder only with 2+ items) and an "Add item to <category>" bar at the bottom of the card. Desktop rows: drag handle, photo, name and description, price, "Available" switch, ⋯ "More actions for <item>": Edit, Duplicate, Move up, Move down, Delete.
- **Select mode** (phones): checkboxes "Select <item>", "<n> selected", "Select all", close; a fixed bottom bar "Actions for <n> selected items": "Sold out", "Move to", "Delete".
- **Reorder mode** (phones): numbered rows with handles, "Drag a row by its handle, or focus a handle and use ↑ ↓.", "Done". Desktop drags by the handle at any time. Each move announces "Move <item>. Position <n> of <m>. Use the up and down arrow keys." Lists filtered by search or Sold out cannot be reordered.

Full-page screenshots at 320 and 390 show the fixed bottom tab bar part-way down the image: the bar is `position: fixed` and the screenshot stitches the whole page, so it lands where the first screen ended. On a phone it stays at the bottom of the screen. Cards with the `rise` entry animation can look faded in some screenshots: the animation (opacity from 0.3) was still running when the image was taken (measured: opacity 0.3 at 300 ms, 1 at 1,500 ms).

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 1522px | none | sticky header 320×53px top 0px z30; fixed nav "Quick navigation" 320×54px bottom 0px z30; sticky div 320×52px top 267px z20; fixed div 1×1px top -1px zauto; fixed div 1×1px top -1px zauto | [default-320.webp](../screenshots/owner/dashboard-menu/default-320.webp) |
| 390px | 1412px | none | sticky header 390×53px top 0px z30; fixed nav "Quick navigation" 390×54px bottom 0px z30; sticky div 390×52px top 267px z20; fixed div 1×1px top -1px zauto; fixed div 1×1px top -1px zauto | [default-390.webp](../screenshots/owner/dashboard-menu/default-390.webp) |
| 768px | 1420px | none | sticky header 768×53px top 0px z30; fixed nav "Quick navigation" 768×54px bottom 0px z30; sticky div 768×52px top 297px z20; fixed div 1×1px top -1px zauto; fixed div 1×1px top -1px zauto | [default-768.webp](../screenshots/owner/dashboard-menu/default-768.webp) |
| 1440px | 1142px | none | sticky aside 256×900px top 0px zauto; sticky div 1184×64px top 0px z30; sticky div 771×52px top 278px z20; fixed div 1×1px top -1px zauto; fixed div 1×1px top -1px zauto; sticky aside "Live preview" 317×780px top 96px zauto | [default-1440.webp](../screenshots/owner/dashboard-menu/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/53 | aside @0/900 |
| nav "Quick navigation" @790/54 | nav "Dashboard" @120/366 |
| main @53/1359 | main @64/1078 |
| section "Breakfast" #category-<uuid> @335/949 | section "Breakfast" #category-<uuid> @346/740 |
|  | aside "Live preview" @96/780 |
|  | section "Share your page" @778/98 |

Text visible at 320 but not 1440: "unread)", "More", "Select", "Reorder", "Add item to".

Text visible at 1440 but not 320: "owner", "new", "Orders", "Analytics", "Loyalty", "Settings", "Page live", "PO", "Item", "Price", "Featured", "Scan with your phone", "localhost:3100/b/cafe-praha".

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
| body | Caffé Praha Home Menu QR & NFC 1 (1 unre | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1412 |
| main | Menu Categories and items guests see whe | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 112px | none | 390×1359 |
| h1 | Menu | Plus Jakarta Sans 24px/27.6px 800 ls -0.72px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 169×28 |
| h2 | Breakfast 8 8 items | Plus Jakarta Sans 18px/28px 700 ls -0.45px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 123×28 |
| bodyText | Categories and items guests see when the | Inter 15px/22px 400 (1440: 16px/24px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×44 |
| mutedText | Categories and items guests see when the | Inter 15px/22px 400 (1440: 16px/24px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×44 |
| primaryButton | Breakfast 8 | Inter 15px/22px 500 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 1px solid #111111 (brand black / --foreground) | 3.35544e+07px | 0px 14px | none | 113×36 |
| limeButton | Add item | Inter 16px/24px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 2px solid #111111 (brand black / --foreground) | 12px | 8px 12px | #111111 4px 4px 0px 0px | 121×40 |
| outlineButton | View as guest | Inter 16px/24px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 12px | 8px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 40×40 |
| input | Search menu items | Inter 16px/24px 400 (1440: 14px/21px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #D4D4CE (--input) | 3.35544e+07px | 4px 48px 4px 40px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 350×44 |
| label | Available | Inter 13px/18px 400 (1440: 12px/16px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 104×44 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×53 |
| tab | All 106 | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 14px | none | 79×36 |
| badge | 8 8 items | Plus Jakarta Sans 13px/18px 700 ls -0.45px | #C7F36B (brand lime) | #111111 (brand black / --foreground) | none | 3.35544e+07px | 0px 6px | none | 22×20 |

Icons (lucide, rendered size, count at 390): layout-dashboard 24px ×1, utensils 24px ×1, qr-code 24px ×1, message-square-heart 24px ×1, ellipsis 24px ×1, external-link 16px ×1, plus 16px ×3, search 16px ×1, ellipsis 16px ×9, star 12px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 63x18 | "Mooko" | lazy |
| img | /logo/logo.svg |  | 0x0 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_72,h_72,g_auto/v1796484336/mooko/restaurants/d9b | 72x72 | 0x0 | "" (decorative) |  |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto:eco,c_fill,g_auto,w_128,h_128/v1796798859/mooko/restauran | 64x64 | 64x64 | "" (decorative) | eager |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto:eco,c_fill,g_auto,w_128,h_128/v1796801210/mooko/restauran | 64x64 | 64x64 | "" (decorative) | eager |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto:eco,c_fill,g_auto,w_128,h_128/v1796802558/mooko/restauran | 64x64 | 64x64 | "" (decorative) | eager |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto:eco,c_fill,g_auto,w_128,h_128/v1796802569/mooko/restauran | 64x64 | 64x64 | "" (decorative) | eager |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto:eco,c_fill,g_auto,w_128,h_128/v1796802657/mooko/restauran | 64x64 | 64x64 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto:eco,c_fill,g_auto,w_128,h_128/v1796802681/mooko/restauran | 64x64 | 64x64 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto:eco,c_fill,g_auto,w_128,h_128/v1796802741/mooko/restauran | 64x64 | 64x64 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto:eco,c_fill,g_auto,w_128,h_128/v1796802751/mooko/restauran | 64x64 | 64x64 | "" (decorative) | lazy |
| img | data:image/… | 150x150 | 0x0 | "QR code for http://localhost:3100/b/cafe-praha" |  |

Motion at 390 (computed after load): `div.rise.mb-4.grid` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1; `p.rise.-mt-3.text-sm` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.07s. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (16); color, background-color, border-color, outline-color, text-d 0.2s cubic-bezier(0.4, 0, 0.2, 1) (5); translate, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1); color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (31); all 0.15s cubic-bezier(0.4, 0, 0.2, 1) (8); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (8). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha

**main**

- Menu
- Categories and items guests see when they open your menu.
- View as guest
- Add item
- Menu at a glance:
- 17 categories · 106 items
- All
- 106
- Sold out
- 0
- Breakfast
- 8
- Small Plates
- 9
- Salads
- 3
- Mains
- 6
- Burger
- 3
- Chimney
- 7
- Pasta
- 5
- Pizza
- 7
- Loaded Fries
- 3
- Sandwiches
- 8
- Dessert
- 9
- French Toast
- 3
- Pancake
- 2
- Hot Coffee
- 5
- Cold Coffee
- 12
- Refreshers
- 12
- Tea
- 4
- Category
- Breakfast
- 8
- 8 items
- Select
- Reorder
- Scrambled Eggs with Mushroom & Truffle Oil
- Toasted bread, scrambled eggs, mushroom sauce, truffle oil.
- PKR 1,456
- Available
- Healthy Granola Bowl
- Yogurt, seasonal fruits, homemade granola, honey.
- PKR 1,445
- Available
- Salmon Avocado Brioche
- Grilled brioche bread, smoked salmon, poached egg and guacamole, topped with hollandaise sauce.
- PKR 2,295
- Available
- Breakfast Chick Croissant
- Grilled chicken and scrambled eggs complemented with mushroom sauce, cheese and a fresh croissant.
- PKR 1,945
- Available
- Steak on Toast
- Grilled beef on toast with scrambled eggs, served with mushroom sauce.
- PKR 2,745
- Available
- American Breakfast
- Grilled brioche bread, scrambled egg, sautéed sausages and mushroom, topped with mushroom sauce.
- PKR 1,645
- Available
- Old Town Omelet
- Egg stuffed with cheese, spinach and mushroom, topped with parmesan cheese.
- PKR 1,545
- Available
- Mediterranean Omelet
- Bell peppers, onion, mushrooms, feta cheese and sundried tomatoes.
- PKR 1,495
- Available
- Add item to Breakfast

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Bc Cafe
- Start your menu
- Add a category like “Coffee” or “Breakfast”, then add items to it.
- Add category
- Free trial: 28 days left
- B1
- localhost:3100/b/bc-cafe-1797451831912
- You've used all 106 menu items on your plan
- Everything you have keeps working. To add more menu items, ask the owner to upgrade the plan.
- manager
- PM
- 14 menu items left on your plan
- You're using 106 of 120. Upgrade any time for more room.
- Upgrade plan
- Everything you have keeps working. To add more menu items, upgrade your plan.
- Cancel
- Only a name and price are needed. Everything else is optional.
- Add photo
- Name
- PKR
- Was price
- Shown struck through next to the price. Leave empty when there's no discount.
- % off
- 10
- 15
- 20
- 25
- Description
- What's in it, how it's cooked, how spicy it is.
- Tags
- Vegetarian
- Spicy
- New
- Serving, prep time, calories
- Status
- Hidden
- Guests can see it on your menu.
- On your profile page and top of the menu (up to
- Add another
- (optional)
- Visibility
- Add & add another
- Close
- Edit item
- Label on the card
- None
- Signature
- Chef’s pick
- Popular
- Save item
- Categories group your menu, like sections in a printed menu.
- Starters
- BBQ
- Hot drinks
- Cold drinks
- Add a description (optional)
- Show on menu
- Off hides it and its items from guests.
- Description (optional)
- Shown under the category name on your menu.
- Edit category
- Mark category sold out
- Hide from guests
- Move up
- Move down
- Delete category
- Edit
- Duplicate
- Delete
- Mark
- sold out?
- Guests see
- in
- as sold out until you mark them available. You can undo this right after.
- sold out
- Its 8 items are deleted too.
- This can't be undone. To take it off the menu for now, turn off Show on menu instead.
- category
- item
- Results from every category.

**aria-labels**: `a: Dashboard home`, `nav: Quick navigation`, `a: Dashboard home`, `nav: Dashboard`, `ul: Status`, `button: 1 new feedback`, `button: Account menu`, `input: Search menu items`, `div: Menu categories`, `button: Add category`, `section: Breakfast`, `button: More actions for Breakfast`, `span: Featured`, `button: Edit Scrambled Eggs with Mushroom & Truffle Oil`, `button: Scrambled Eggs with Mushroom & Truffle Oil available`, `button: More actions for Scrambled Eggs with Mushroom & Truffle Oil`, `button: Edit Healthy Granola Bowl`, `button: Healthy Granola Bowl available`, `button: More actions for Healthy Granola Bowl`, `button: Edit Salmon Avocado Brioche`, `button: Salmon Avocado Brioche available`, `button: More actions for Salmon Avocado Brioche`, `button: Edit Breakfast Chick Croissant`, `button: Breakfast Chick Croissant available`, `button: More actions for Breakfast Chick Croissant`, `button: Edit Steak on Toast`, `button: Steak on Toast available`, `button: More actions for Steak on Toast`, `button: Edit American Breakfast`, `button: American Breakfast available`, `button: More actions for American Breakfast`, `button: Edit Old Town Omelet`, `button: Old Town Omelet available`, `button: More actions for Old Town Omelet`, `button: Edit Mediterranean Omelet`, `button: Mediterranean Omelet available`, `button: More actions for Mediterranean Omelet`, `aside: Live preview`, `section: Share your page`, `button: Copy link`, `a: Preview`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", "", "", "", "", "", "", "", "", "", "QR code for http://localhost:3100/b/cafe-praha"

**Placeholders**: : Search all 106 items

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Dashboard home | link | header | always | navigates to `/dashboard` | 63×18 | 92×24 |
| Home | link | other | always | navigates to `/dashboard` | 75×49 | 231×44 |
| Menu | link | other | always | navigates to `/dashboard/menu` | 75×49 | 231×44 |
| QR & NFC | link | other | always | navigates to `/dashboard/qr` | 75×49 | 231×44 |
| 1 (1 unread) Feedback | link | other | always | navigates to `/dashboard/feedback` | 75×49 | hidden |
| More | button | other | always |  | 75×49 | hidden |
| View as guest | link | main | always | → `/b/<slug>/menu` (new tab) | 40×40 | 145×44 |
| Add item | button | main | always | opens the item dialog for the category on screen | 121×40 | 112×44 |
| Search menu items | input (search) | main | always |  | 350×44 | 771×44 |
| All 106 | tab | main | always | filter chip | 79×36 | 76×36 |
| Sold out 0 | tab | main | always | filter chip | 103×36 | 99×36 |
| Breakfast 8 | tab | main | always |  | 113×36 | 108×36 |
| Small Plates 9 | tab | main | always |  | 131×36 | 125×36 |
| Salads 3 | tab | main | always |  | 92×36 | 88×36 |
| Mains 6 | tab | main | always |  | 88×36 | 84×36 |
| Burger 3 | tab | main | always |  | 93×36 | 89×36 |
| Chimney 7 | tab | main | always |  | 108×36 | 103×36 |
| Pasta 5 | tab | main | always |  | 84×36 | 81×36 |
| Pizza 7 | tab | main | always |  | 83×36 | 80×36 |
| Loaded Fries 3 | tab | main | always |  | 137×36 | 130×36 |
| Sandwiches 8 | tab | main | always |  | 132×36 | 125×36 |
| Dessert 9 | tab | main | always |  | 100×36 | 96×36 |
| French Toast 3 | tab | main | always |  | 137×36 | 131×36 |
| Pancake 2 | tab | main | always |  | 106×36 | 101×36 |
| Hot Coffee 5 | tab | main | always |  | 122×36 | 116×36 |
| Cold Coffee 12 | tab | main | always |  | 138×36 | 131×36 |
| Refreshers 12 | tab | main | always |  | 131×36 | 124×36 |
| Tea 4 | tab | main | always |  | 71×36 | 68×36 |
| Category | button | main | always | opens the category dialog | 117×36 | 113×36 |
| Select | button | main | always | phones: select mode for that category | 65×32 | hidden |
| Reorder | button | main | always | phones: reorder mode for that category | 76×32 | hidden |
| More actions for Breakfast | button | main | always | opens the category or item menu | 40×40 | 36×36 |
| Scrambled Eggs with Mushroom & Truffle Oil | button | main | always |  | 248×44 | 227×44 |
| Scrambled Eggs with Mushroom & Truffle Oil available | switch | main | always | `setItemAvailability`; toast "<item> marked sold out." / "<item> is available again." with Undo (8 s) | 40×24 | 32×18 |
| More actions for Scrambled Eggs with Mushroom & Truffle Oil | button | main | always | opens the category or item menu | 44×44 | 36×36 |
| Healthy Granola Bowl | button | main | always |  | 248×22 | 313×22 |
| Healthy Granola Bowl available | switch | main | always | `setItemAvailability`; toast "<item> marked sold out." / "<item> is available again." with Undo (8 s) | 40×24 | 32×18 |
| More actions for Healthy Granola Bowl | button | main | always | opens the category or item menu | 44×44 | 36×36 |
| Salmon Avocado Brioche | button | main | always |  | 248×22 | 313×22 |
| Salmon Avocado Brioche available | switch | main | always | `setItemAvailability`; toast "<item> marked sold out." / "<item> is available again." with Undo (8 s) | 40×24 | 32×18 |
| More actions for Salmon Avocado Brioche | button | main | always | opens the category or item menu | 44×44 | 36×36 |
| Breakfast Chick Croissant | button | main | always |  | 248×22 | 313×22 |
| Breakfast Chick Croissant available | switch | main | always | `setItemAvailability`; toast "<item> marked sold out." / "<item> is available again." with Undo (8 s) | 40×24 | 32×18 |
| More actions for Breakfast Chick Croissant | button | main | always | opens the category or item menu | 44×44 | 36×36 |
| Steak on Toast | button | main | always |  | 248×22 | 313×22 |
| Steak on Toast available | switch | main | always | `setItemAvailability`; toast "<item> marked sold out." / "<item> is available again." with Undo (8 s) | 40×24 | 32×18 |
| More actions for Steak on Toast | button | main | always | opens the category or item menu | 44×44 | 36×36 |
| American Breakfast | button | main | always |  | 248×22 | 313×22 |
| American Breakfast available | switch | main | always | `setItemAvailability`; toast "<item> marked sold out." / "<item> is available again." with Undo (8 s) | 40×24 | 32×18 |
| More actions for American Breakfast | button | main | always | opens the category or item menu | 44×44 | 36×36 |
| Old Town Omelet | button | main | always |  | 248×22 | 313×22 |
| Old Town Omelet available | switch | main | always | `setItemAvailability`; toast "<item> marked sold out." / "<item> is available again." with Undo (8 s) | 40×24 | 32×18 |
| More actions for Old Town Omelet | button | main | always | opens the category or item menu | 44×44 | 36×36 |
| Mediterranean Omelet | button | main | always |  | 248×22 | 313×22 |
| Mediterranean Omelet available | switch | main | always | `setItemAvailability`; toast "<item> marked sold out." / "<item> is available again." with Undo (8 s) | 40×24 | 32×18 |
| More actions for Mediterranean Omelet | button | main | always | opens the category or item menu | 44×44 | 36×36 |
| Add item to Breakfast | button | main | always | opens the item dialog for that category | 324×56 | hidden |
| Feedback 1 new | link | other | 1440 only | navigates to `/dashboard/feedback` | hidden | 231×44 |
| Orders | link | other | 1440 only | navigates to `/dashboard/orders` | hidden | 231×44 |
| Analytics | link | other | 1440 only | navigates to `/dashboard/analytics` | hidden | 231×44 |
| Loyalty | link | other | 1440 only | navigates to `/dashboard/loyalty` | hidden | 231×44 |
| Settings | link | other | 1440 only | navigates to `/dashboard/settings` | hidden | 231×44 |
| Page live | link | other | 1440 only | navigates to `/b/cafe-praha` | hidden | 107×36 |
| 1 | button | other | 1440 only |  | hidden | 44×44 |
| PO | button | other | 1440 only |  | hidden | 44×44 |
| Copy link | button | main | 1440 only |  | hidden | 32×32 |
| Preview | link | main | 1440 only | navigates to `/b/cafe-praha` | hidden | 32×32 |

Role required: owner or manager. Keyboard: links and buttons activate with Enter (buttons also Space); reorder handles: ↑/↓ move one place (`menu-editor.tsx:827-840`); item status radiogroup: arrow keys (`item-dialog.tsx:289-300`).

## 7. Forms

**Item dialog** ("Add item" / "Edit item"; full-screen sheet on phones, dialog from 640px; "Only a name and price are needed. Everything else is optional.") — `itemSchema`, `src/features/menu/schemas.ts:35-116`:

| Field | Rule | Message |
|---|---|---|
| Photo (optional) | JPG, PNG or WebP (`image/jpeg, image/png, image/webp`); source up to 25 MB; shortest side at least 320 px; resized in the browser so the longest side is at most 1,600 px and the file at most 5 MB; uploaded straight to Cloudinary with a signed request (folder `mooko/restaurants/<restaurant id>/menu`, formats `jpg,jpeg,png,webp`, server transformation `c_limit,w_1200,h_1200`); the item stores the HTTPS delivery URL, which the server checks belongs to that restaurant's folder ("Upload images with the uploader.") | "Use a JPG, PNG or WebP photo." (browser, a GIF); "This photo is too small (200×150). Use one at least 320 pixels on its shortest side." (browser); "This photo is too large. Choose one under 25 MB."; "We couldn't read this photo. Try a JPG or PNG."; sign endpoint: "Too many uploads. Try again later." (60 per hour per user), "Image uploads are not configured." (503, browser locally) |
| Name * | 1-80 characters | "Give the item a name." (browser-side check), "Item name is required." |
| Category | one of the restaurant's categories | "Choose a category." |
| Price * | PKR, like 650 or 650.50 | "Enter the price.", "Enter a price like 650 or 650.50." |
| Was price | optional, higher than Price; "Shown struck through next to the price. Leave empty when there's no discount." | "Was price must be higher than the price." / "The regular price must be higher than the price guests pay." |
| % off | quick buttons 10%, 15%, 20%, 25% (`aria-label="Quick discount"`) set the price from the was-price | — |
| Description | up to 500 characters; hint "What's in it, how it's cooked, how spicy it is." | "Description …" length message |
| Tags | Vegetarian, Spicy, New | — |
| Serving, prep time, calories (expander) | Serving size up to 40 characters (placeholder "Serves 2"); Prep time (min) whole number 1-240; Calories (kcal) 0-10,000 | "Prep time must be a whole number from 1 to 240.", "Calories must be a whole number from 0 to 10000." |
| Status | radiogroup Available ("Guests can see it on your menu."), Sold out ("Shown on the menu with a “Sold out” label."), Hidden ("Not shown to guests.") | — |
| Featured | switch "On your profile page and top of the menu (up to 6)"; edit adds "Label on the card": None, Signature, Chef’s pick, Popular | "You can feature up to 6 items. Unfeature one first." |

Buttons: "Cancel", "Add another" (saves and keeps the dialog open: toast "Added <name>. Add the next one."), "Add item" / "Save item" (toast "Item added." / "Item saved."). Leaving with changes asks "Discard your changes?" (phones: a bar with "Keep editing" / "Discard"). Phones' edit dialog has "More actions" (Duplicate, Delete).

**Category dialog** ("Add category" / "Edit category", "Categories group your menu, like sections in a printed menu."): Name 1-60 (placeholder "e.g. Hot drinks", suggestion chips Starters, BBQ, Hot drinks, Cold drinks when adding) — "Category name is required."; "Add a description (optional)" up to 300 (placeholder "e.g. Served 8 am – 12 pm"); switch "Show on menu" / "Off hides it and its items from guests."; "Add category" / "Save category" (toasts "Category added." / "Category saved.").

**Plan limit** (DB trigger `plan_limit_reached`, message from `limitReachedMessage`): adding an item at the limit is refused with the toast "Your plan includes 106 menu items. Upgrade your plan to add more. Everything you already have keeps working." and the dialog stays open (browser, limit lowered to the café's 106 items; nothing was created) [screenshot](../screenshots/owner/dashboard-menu/limit-blocked-390.webp).

**Menu scan import** ("Scan menu", title "Scan a menu", then "Check your menu") — code only, not rendered:

| Step | What happens |
|---|---|
| 1. Add files | "Take photo" (camera) or "Choose files": JPEG, PNG, WebP or PDF; up to 6 files, 4,000,000 bytes together, a PDF at most 3,500,000 bytes; photos are shrunk in the browser to 2,000 px on the long edge, and further if they don't fit together (`image-prep.ts`); a preview of each page, drag and drop on computers |
| 2. Read menu | POST `/api/menu-import` (same origin only, owner or manager, max 60 s); "Reading your menu…" / "This can take up to a minute."; each scan is logged in `menu_import_runs` and limited per restaurant per day (`MENU_IMPORT_DAILY_LIMIT`, 1-100, default 10) |
| 3. Check | the AI's draft: up to 50 categories and 500 items, names cut to 60/80 characters, up to 6 sizes per item; flags "Add a price", "Hard to read: check it", "Appears twice", "Check this price", "Only 6 sizes kept", "Already on your menu" (unticked), "Already on your menu in another category"; "To check" filter, "Looks right", the scanned photo beside the list or behind "Photo"; "Add pages" and "Try again" for skipped files keep the edits; untick anything; edit names and prices |
| 4. Add | `applyMenuImportAction` → RPC `menu_import_apply` (add-only: never changes or removes existing items); toast "Added <n> items to your menu." |

Errors: "Add at least one photo or PDF of the menu.", "Add up to 6 files at a time.", "These files are too large together. Scan fewer at a time.", "Only photos and PDFs can be scanned.", "No connection. Check your internet and try again.", "That took too long or was too large. Try fewer photos at a time.", "You've used today's menu scans. Try again tomorrow, or add items by hand.", "Menu scanning isn't set up yet.", "Only owners and managers can scan a menu.", "Switch to this restaurant and try again.", "We couldn't start the scan. Please try again.", "We couldn't read the menu. Please try again."; on adding: "That would take the menu over 50 categories. …", "That would take the menu over 500 items. …", "That's more items than your plan allows. Untick some items, or upgrade your plan.", "Tick at least one item to add.", "Check the prices: use numbers like 650 or 650.50." (`src/lib/menu-import/files.ts`, `src/app/api/menu-import/route.ts`, `src/features/menu-import/actions.ts:13-19`, `menu-scan-dialog.tsx`).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /dashboard/menu | Menu | [default-320.webp](../screenshots/owner/dashboard-menu/default-320.webp), [default-390.webp](../screenshots/owner/dashboard-menu/default-390.webp), [default-768.webp](../screenshots/owner/dashboard-menu/default-768.webp), [default-1440.webp](../screenshots/owner/dashboard-menu/default-1440.webp) |
| empty | 320, 390, 1440 | 200 /dashboard/menu | Menu | [empty-320.webp](../screenshots/owner/dashboard-menu/empty-320.webp), [empty-390.webp](../screenshots/owner/dashboard-menu/empty-390.webp), [empty-1440.webp](../screenshots/owner/dashboard-menu/empty-1440.webp) |
| manager-at-limit | 390, 1440 | 200 /dashboard/menu | Menu | [manager-at-limit-390.webp](../screenshots/owner/dashboard-menu/manager-at-limit-390.webp), [manager-at-limit-1440.webp](../screenshots/owner/dashboard-menu/manager-at-limit-1440.webp) |
| near-limit | 390, 1440 | 200 /dashboard/menu | Menu | [near-limit-390.webp](../screenshots/owner/dashboard-menu/near-limit-390.webp), [near-limit-1440.webp](../screenshots/owner/dashboard-menu/near-limit-1440.webp) |
| at-limit | 390, 1440 | 200 /dashboard/menu | Menu | [at-limit-390.webp](../screenshots/owner/dashboard-menu/at-limit-390.webp), [at-limit-1440.webp](../screenshots/owner/dashboard-menu/at-limit-1440.webp) |
| add-item-dialog | 390, 1440 | 200 /dashboard/menu | Menu | [add-item-dialog-390.webp](../screenshots/owner/dashboard-menu/add-item-dialog-390.webp), [add-item-dialog-1440.webp](../screenshots/owner/dashboard-menu/add-item-dialog-1440.webp) |
| edit-item-dialog | 390, 1440 | 200 /dashboard/menu | Menu | [edit-item-dialog-390.webp](../screenshots/owner/dashboard-menu/edit-item-dialog-390.webp), [edit-item-dialog-1440.webp](../screenshots/owner/dashboard-menu/edit-item-dialog-1440.webp) |
| add-category-dialog | 390, 1440 | 200 /dashboard/menu | Menu | [add-category-dialog-390.webp](../screenshots/owner/dashboard-menu/add-category-dialog-390.webp), [add-category-dialog-1440.webp](../screenshots/owner/dashboard-menu/add-category-dialog-1440.webp) |
| category-actions | 390, 1440 | 200 /dashboard/menu | Menu | [category-actions-390.webp](../screenshots/owner/dashboard-menu/category-actions-390.webp), [category-actions-1440.webp](../screenshots/owner/dashboard-menu/category-actions-1440.webp) |
| item-actions | 390, 1440 | 200 /dashboard/menu | Menu | [item-actions-390.webp](../screenshots/owner/dashboard-menu/item-actions-390.webp), [item-actions-1440.webp](../screenshots/owner/dashboard-menu/item-actions-1440.webp) |
| category-sold-out-confirm | 390, 1440 | 200 /dashboard/menu | Menu | [category-sold-out-confirm-390.webp](../screenshots/owner/dashboard-menu/category-sold-out-confirm-390.webp), [category-sold-out-confirm-1440.webp](../screenshots/owner/dashboard-menu/category-sold-out-confirm-1440.webp) |
| delete-category-confirm | 390, 1440 | 200 /dashboard/menu | Menu | [delete-category-confirm-390.webp](../screenshots/owner/dashboard-menu/delete-category-confirm-390.webp), [delete-category-confirm-1440.webp](../screenshots/owner/dashboard-menu/delete-category-confirm-1440.webp) |
| delete-item-confirm | 390, 1440 | 200 /dashboard/menu | Menu | [delete-item-confirm-390.webp](../screenshots/owner/dashboard-menu/delete-item-confirm-390.webp), [delete-item-confirm-1440.webp](../screenshots/owner/dashboard-menu/delete-item-confirm-1440.webp) |
| search | 390, 1440 | 200 /dashboard/menu | Menu | [search-390.webp](../screenshots/owner/dashboard-menu/search-390.webp), [search-1440.webp](../screenshots/owner/dashboard-menu/search-1440.webp) |
| search-no-match | 390, 1440 | 200 /dashboard/menu | Menu | [search-no-match-390.webp](../screenshots/owner/dashboard-menu/search-no-match-390.webp), [search-no-match-1440.webp](../screenshots/owner/dashboard-menu/search-no-match-1440.webp) |
| sold-out-filter | 390, 1440 | 200 /dashboard/menu?tab=sold-out | Menu | [sold-out-filter-390.webp](../screenshots/owner/dashboard-menu/sold-out-filter-390.webp), [sold-out-filter-1440.webp](../screenshots/owner/dashboard-menu/sold-out-filter-1440.webp) |
| select-mode | 390 | 200 /dashboard/menu | Menu | [select-mode-390.webp](../screenshots/owner/dashboard-menu/select-mode-390.webp) |
| move-sheet | 390 | 200 /dashboard/menu | Menu | [move-sheet-390.webp](../screenshots/owner/dashboard-menu/move-sheet-390.webp) |
| bulk-delete-confirm | 390 | 200 /dashboard/menu | Menu | [bulk-delete-confirm-390.webp](../screenshots/owner/dashboard-menu/bulk-delete-confirm-390.webp) |
| reorder-mode | 390 | 200 /dashboard/menu | Menu | [reorder-mode-390.webp](../screenshots/owner/dashboard-menu/reorder-mode-390.webp) |
| flags-off | 390, 1440 | 200 /dashboard/menu | Menu | [flags-off-390.webp](../screenshots/owner/dashboard-menu/flags-off-390.webp), [flags-off-1440.webp](../screenshots/owner/dashboard-menu/flags-off-1440.webp) |
| edit-category-dialog | 390, 1440 | 200 /dashboard/menu | Menu | [edit-category-dialog-390.webp](../screenshots/owner/dashboard-menu/edit-category-dialog-390.webp), [edit-category-dialog-1440.webp](../screenshots/owner/dashboard-menu/edit-category-dialog-1440.webp) |
| empty-add-category-dialog | 390, 1440 | 200 /dashboard/menu | Menu | [empty-add-category-dialog-390.webp](../screenshots/owner/dashboard-menu/empty-add-category-dialog-390.webp), [empty-add-category-dialog-1440.webp](../screenshots/owner/dashboard-menu/empty-add-category-dialog-1440.webp) |

| State | What shows | Source |
|---|---|---|
| filled menu (Caffé Praha, 17 categories, 106 items) | default | browser |
| empty menu | "Start your menu" / "Add a category like “Coffee” or “Breakfast”, then add items to it." / "Add category" (state empty); its dialog (state empty-add-category-dialog) | browser |
| near the limit (106 of 120) | amber notice (state near-limit) | browser |
| at the limit, owner / manager | black notice with and without the upgrade button (states at-limit, manager-at-limit); adding refused (limit-blocked) | browser |
| item dialog | add (state add-item-dialog), edit (state edit-item-dialog) | browser |
| category dialog | add (state add-category-dialog), edit (state edit-category-dialog) | browser |
| menus | category menu (state category-actions), item menu (state item-actions) | browser |
| confirm: category sold out | "Mark Breakfast sold out?" / "Guests see 8 items in Breakfast as sold out until you mark them available. You can undo this right after." / Cancel / "Mark 8 items sold out" (state category-sold-out-confirm) | browser |
| confirm: delete category | "Delete Breakfast?" / "Its 8 items are deleted too. This can't be undone. To take it off the menu for now, turn off Show on menu instead." / "Delete category" (state delete-category-confirm) | browser |
| confirm: delete item | "Delete <item>?" / "This can't be undone. To take it off the menu for now, turn off Show on menu instead." / "Delete item" (state delete-item-confirm) | browser |
| search | matches (state search), no match (state search-no-match) | browser |
| Sold out filter | state sold-out-filter | browser |
| select mode and bulk bar (phones) | state select-mode | browser |
| move sheet | "Move 2 items to" / "They go to the end of the category you pick.", one row per other category with its count, Close (state move-sheet) | browser |
| bulk delete confirm | "Delete 2 items?" / "All 2 are removed from your menu. This can't be undone. To take items off the menu for now, mark them sold out instead." / "Delete 2 items" (state bulk-delete-confirm) | browser |
| reorder mode (phones) | state reorder-mode | browser |
| upload errors | [wrong type](../screenshots/owner/dashboard-menu/upload-gif-390.webp), [too small](../screenshots/owner/dashboard-menu/upload-small-390.webp), [not configured](../screenshots/owner/dashboard-menu/upload-ok-390.webp) | browser |
| bulk results | toasts "<n> items marked sold out." / "… available." with Undo, "<n> items moved to <category>." with Undo, "<n> items deleted.", "Those items are already sold out.", failure "<n> items couldn't be updated. Try again."; reorder conflict "The menu changed in the meantime. Try again." | code `menu-editor.tsx:330-431`, `actions.ts:354` |
| staff-role member | "Menu availability" / "Mark items sold out when they run out, and back on when they return." (not rendered: no local staff-role member) | code `page.tsx:37-47` |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Dialog: Add item

| Item | Value |
|---|---|
| Kind | dialog (full-screen sheet below 640px) |
| Opened by | "Add item" in the header (category on screen), "Add item to <category>", category menu "Add item" |
| Title | "Add item" |
| Text | "Only a name and price are needed. Everything else is optional." |
| Fields | see section 7 (photo, Name, Category, Price, Was price, % off, Description, Tags, Serving/prep/calories, Status, Featured) |
| Buttons | Cancel; Add another; Add item |
| Result | "Item added." or "Added <name>. Add the next one."; at the plan limit the toast "Your plan includes <n> menu items. …" and the dialog stays open |
| Roles | owner and manager |
| Evidence | browser: [add-item-dialog-390](../screenshots/owner/dashboard-menu/add-item-dialog-390.webp), [add-item-dialog-1440](../screenshots/owner/dashboard-menu/add-item-dialog-1440.webp), [limit-blocked-390](../screenshots/owner/dashboard-menu/limit-blocked-390.webp) |

#### Dialog: Edit item

| Item | Value |
|---|---|
| Kind | dialog (sheet on phones) |
| Opened by | item row, or item menu "Edit" |
| Title | "Edit item" |
| Text | as Add item |
| Fields | as Add item, plus "Label on the card" (None, Signature, Chef’s pick, Popular) when Featured is on |
| Buttons | Cancel; Save item; phones: "More actions" (Duplicate, Delete) |
| Result | "Item saved." |
| Roles | owner and manager |
| Evidence | browser: [edit-item-dialog-390](../screenshots/owner/dashboard-menu/edit-item-dialog-390.webp), [edit-item-dialog-1440](../screenshots/owner/dashboard-menu/edit-item-dialog-1440.webp) |

#### Confirm: Discard your changes?

| Item | Value |
|---|---|
| Kind | confirm (phones: a bar replacing the dialog footer) |
| Opened by | Cancel, Escape or tapping outside a changed item dialog; Duplicate with unsaved edits |
| Title | "Discard your changes?" |
| Text | none |
| Fields | none |
| Buttons | Keep editing; Discard |
| Result | Discard restores the values the dialog opened with and closes it |
| Roles | owner and manager |
| Evidence | code `item-dialog.tsx:505-510, 1017-1045` (not rendered) |

#### Confirm: Delete item (inside the edit dialog, phones)

| Item | Value |
|---|---|
| Kind | confirm bar |
| Opened by | edit dialog "More actions" → Delete |
| Title | none |
| Text | none |
| Fields | none |
| Buttons | Cancel; Delete |
| Result | "Item deleted." |
| Roles | owner and manager |
| Evidence | code `item-dialog.tsx:1017-1045` (not rendered) |

#### Dialog: Add category / Edit category

| Item | Value |
|---|---|
| Kind | dialog |
| Opened by | "+ Category" chip (`aria-label="Add category"`), empty state "Add category", category menu "Edit category" |
| Title | "Add category" / "Edit category" |
| Text | "Categories group your menu, like sections in a printed menu." |
| Fields | Name (suggestions Starters, BBQ, Hot drinks, Cold drinks when adding); "Add a description (optional)"; switch "Show on menu" — "Off hides it and its items from guests." |
| Buttons | Cancel; Add category / Save category |
| Result | "Category added." / "Category saved." |
| Roles | owner and manager |
| Evidence | browser: [add-category-dialog-390](../screenshots/owner/dashboard-menu/add-category-dialog-390.webp), [add-category-dialog-1440](../screenshots/owner/dashboard-menu/add-category-dialog-1440.webp), browser: [edit-category-dialog-390](../screenshots/owner/dashboard-menu/edit-category-dialog-390.webp), [edit-category-dialog-1440](../screenshots/owner/dashboard-menu/edit-category-dialog-1440.webp), browser: [empty-add-category-dialog-390](../screenshots/owner/dashboard-menu/empty-add-category-dialog-390.webp), [empty-add-category-dialog-1440](../screenshots/owner/dashboard-menu/empty-add-category-dialog-1440.webp) |

#### Menu: category actions

| Item | Value |
|---|---|
| Kind | dropdown menu |
| Opened by | ⋯ "More actions for <category>" |
| Title | none |
| Text | Add item; Edit category; Mark category sold out (or Mark all available when all are sold out); Hide from guests / Show to guests; Move up; Move down (disabled at the ends; only when the list can be reordered); Delete category |
| Fields | none |
| Buttons | none |
| Result | Hide/show: "Category hidden from guests." / "Category shown to guests."; moves: "Order updated." |
| Roles | owner and manager |
| Evidence | browser: [category-actions-390](../screenshots/owner/dashboard-menu/category-actions-390.webp), [category-actions-1440](../screenshots/owner/dashboard-menu/category-actions-1440.webp) |

#### Menu: item actions

| Item | Value |
|---|---|
| Kind | dropdown menu |
| Opened by | ⋯ "More actions for <item>" |
| Title | none |
| Text | Edit; Duplicate; Move up; Move down; Delete |
| Fields | none |
| Buttons | none |
| Result | Duplicate: "Copy added below. It's hidden from guests until you turn on Show on menu."; moves "Order updated." |
| Roles | owner and manager |
| Evidence | browser: [item-actions-390](../screenshots/owner/dashboard-menu/item-actions-390.webp), [item-actions-1440](../screenshots/owner/dashboard-menu/item-actions-1440.webp) |

#### Confirm: Mark category sold out

| Item | Value |
|---|---|
| Kind | alert dialog |
| Opened by | category menu "Mark category sold out" |
| Title | "Mark <category> sold out?" |
| Text | "Guests see <n> items in <category> as sold out until you mark them available. You can undo this right after." |
| Fields | none |
| Buttons | Cancel; "Mark <n> items sold out" |
| Result | toast "<n> items marked sold out." with Undo (8 s) |
| Roles | owner and manager |
| Evidence | browser: [category-sold-out-confirm-390](../screenshots/owner/dashboard-menu/category-sold-out-confirm-390.webp), [category-sold-out-confirm-1440](../screenshots/owner/dashboard-menu/category-sold-out-confirm-1440.webp) |

#### Confirm: Delete category

| Item | Value |
|---|---|
| Kind | alert dialog |
| Opened by | category menu "Delete category" |
| Title | "Delete <category>?" |
| Text | "Its <n> items are deleted too. This can't be undone. To take it off the menu for now, turn off Show on menu instead." |
| Fields | none |
| Buttons | Cancel; Delete category (red) |
| Result | "Category deleted." |
| Roles | owner and manager |
| Evidence | browser: [delete-category-confirm-390](../screenshots/owner/dashboard-menu/delete-category-confirm-390.webp), [delete-category-confirm-1440](../screenshots/owner/dashboard-menu/delete-category-confirm-1440.webp) |

#### Confirm: Delete item

| Item | Value |
|---|---|
| Kind | alert dialog |
| Opened by | item menu "Delete" |
| Title | "Delete <item>?" |
| Text | "This can't be undone. To take it off the menu for now, turn off Show on menu instead." |
| Fields | none |
| Buttons | Cancel; Delete item (red) |
| Result | "Item deleted." |
| Roles | owner and manager |
| Evidence | browser: [delete-item-confirm-390](../screenshots/owner/dashboard-menu/delete-item-confirm-390.webp), [delete-item-confirm-1440](../screenshots/owner/dashboard-menu/delete-item-confirm-1440.webp) |

#### Mode: Select (bulk actions)

| Item | Value |
|---|---|
| Kind | in-card mode with a fixed bottom bar (phones only; leaves when the window grows to 1024px) |
| Opened by | "Select" on a category |
| Title | none |
| Text | "<n> selected", "Select all", close ("Stop selecting"); checkboxes "Select <item>" |
| Fields | none |
| Buttons | bar "Actions for <n> selected items": Sold out; Move to; Delete |
| Result | Sold out: "<n> items marked sold out." with Undo, or "Those items are already sold out." |
| Roles | owner and manager |
| Evidence | browser: [select-mode-390](../screenshots/owner/dashboard-menu/select-mode-390.webp) |

#### Sheet: Move <n> items to

| Item | Value |
|---|---|
| Kind | bottom sheet |
| Opened by | bulk bar "Move to" |
| Title | "Move <n> items to" |
| Text | "They go to the end of the category you pick."; one row per other category with "<n> items" |
| Fields | none |
| Buttons | a row per category; Close |
| Result | "<n> items moved to <category>." with Undo (8 s) |
| Roles | owner and manager |
| Evidence | browser: [move-sheet-390](../screenshots/owner/dashboard-menu/move-sheet-390.webp) |

#### Confirm: Delete <n> items

| Item | Value |
|---|---|
| Kind | alert dialog |
| Opened by | bulk bar "Delete" |
| Title | "Delete <n> items?" |
| Text | "All <n> are removed from your menu. This can't be undone. To take items off the menu for now, mark them sold out instead." (one item: "It's removed …") |
| Fields | none |
| Buttons | Cancel; "Delete <n> items" (red) |
| Result | "<n> items deleted." or "<n> items couldn't be deleted. Try again." |
| Roles | owner and manager |
| Evidence | browser: [bulk-delete-confirm-390](../screenshots/owner/dashboard-menu/bulk-delete-confirm-390.webp) |

#### Mode: Reorder

| Item | Value |
|---|---|
| Kind | in-card mode (phones; desktop drags any time) |
| Opened by | "Reorder" on a category with 2+ items |
| Title | none |
| Text | "Drag a row by its handle, or focus a handle and use ↑ ↓."; numbered rows |
| Fields | none |
| Buttons | Done |
| Result | "Order updated." or "The menu changed in the meantime. Try again." |
| Roles | owner and manager |
| Evidence | browser: [reorder-mode-390](../screenshots/owner/dashboard-menu/reorder-mode-390.webp) |

#### Dialog: Scan a menu → Check your menu

| Item | Value |
|---|---|
| Kind | dialog (wider for the review step) |
| Opened by | "Scan menu" (only with `DEEPSEEK_API_KEY`) |
| Title | "Scan a menu", then "Check your menu" |
| Text | pick step: "Up to 6 at a time. Flat, well lit, one page per photo reads best. An AI reads them: they go to DeepSeek in China, and Mooko doesn't keep them."; scanning: "Reading your menu…" / "This can take up to a minute."; review: the draft with flags and up to 5 problems ("And <n> more.") |
| Fields | none |
| Buttons | pick: Take photo; Choose files; "Remove <file>" per file; Read menu (disabled with no files). Scanning: Stop. Review: Scan again; "Add <n> items" |
| Result | "Added <n> items to your menu." |
| Roles | owner and manager |
| Evidence | code `src/features/menu-import/components/menu-scan-dialog.tsx` (not rendered: no AI key on the local server) |

## 9. Data in

`getMenuForDashboard` (categories with items), `getRestaurant` (currency, status, slug, section visibility), `getPlanUsage` (`plan_usage`); the preview reloads when a hash of the menu changes (`page.tsx:58`).

## 10. Data out and side effects

| Action | Server action | Writes | Message |
|---|---|---|---|
| add / edit category | `saveCategory` | `menu_categories` | "Category added." / "Category saved." |
| delete category | `deleteCategory` | `menu_categories` and its items | "Category deleted." |
| show / hide category | `setCategoryVisibility` | `menu_categories.is_visible` | "Category shown to guests." / "Category hidden from guests." |
| category sold out / available | `setCategoryAvailability` | `menu_items.is_available` | bulk toast with Undo |
| add / edit item | `saveItem` (idempotent `requestId`) | `menu_items` | "Item added." / "Item saved." |
| duplicate | `duplicateItem` (copy is hidden, placed below the original) | `menu_items` | "Copy added below. It's hidden from guests until you turn on Show on menu." |
| delete item(s) | `deleteItem` | `menu_items` | "Item deleted." / "<n> items deleted." |
| availability | `setItemAvailability` | `menu_items.is_available` | see Controls |
| reorder / move | `reorderItems`, `reorderCategories`, `moveItem`, `moveCategory`, `moveItemsToCategory` (RPCs check the full order, else "The menu changed in the meantime. Try again.") | `sort_order`, `category_id` | "Order updated.", "Item moved." / "Items moved." |
| scan import | `/api/menu-import` then `menu_import_apply` | `menu_import_runs`, `menu_categories`, `menu_items` | "Added <n> items to your menu." |

Every write re-checks owner or manager (`requireManagerOf`, `actions.ts:26-31`) and clears the café's public cache (`invalidatePublicRestaurant`), so the public menu changes on the next visit.

## 11. Roles

Owner and manager: the same editor; at the plan limit the notice offers an upgrade button only to the owner, the manager reads "ask the owner to upgrade the plan" (browser, states at-limit, manager-at-limit). Staff-role dashboard member: availability switches only.

## 12. Accessibility

Heading order (390): h1 "Menu" → h2 "Breakfast 8 8 items".

Landmarks: header, nav "Quick navigation", main, section "Breakfast".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Dashboard home | outline 1px #111111 @0.5 |
| 2 | a | Home | outline 1px #111111 @0.5 |
| 3 | a | Menu | outline 1px #111111 @0.5 |
| 4 | a | QR & NFC | outline 1px #111111 @0.5 |
| 5 | a | 1 (1 unread) Feedback | outline 1px #111111 @0.5 |
| 6 | button | More | outline 1px #111111 @0.5 |
| 7 | a | View as guest | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 8 | button | Add item | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 9 | input | Search menu items | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 10 | button | Breakfast 8 | outline 2px #111111 |
| 11 | button | Category | outline 2px #111111 |
| 12 | button | Select | outline 2px #111111 |
| 13 | button | Reorder | outline 2px #111111 |
| 14 | button | More actions for Breakfast | shadow #111111 @0.5 0px 0px 0px 3px, |
| 15 | button | Scrambled Eggs with Mushroom & Truffle Oil | none |
| 16 | button | Scrambled Eggs with Mushroom & Truffle Oil availab | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 17 | button | More actions for Scrambled Eggs with Mushroom & Tr | shadow #111111 @0.5 0px 0px 0px 3px, |
| 18 | button | Healthy Granola Bowl | none |
| 19 | button | Healthy Granola Bowl available | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 20 | button | More actions for Healthy Granola Bowl | shadow #111111 @0.5 0px 0px 0px 3px, |
| 21 | button | Salmon Avocado Brioche | none |
| 22 | button | Salmon Avocado Brioche available | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 23 | button | More actions for Salmon Avocado Brioche | shadow #111111 @0.5 0px 0px 0px 3px, |
| 24 | button | Breakfast Chick Croissant | none |
| 25 | button | Breakfast Chick Croissant available | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 26 | button | More actions for Breakfast Chick Croissant | shadow #111111 @0.5 0px 0px 0px 3px, |
| 27 | button | Steak on Toast | none |
| 28 | button | Steak on Toast available | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 29 | button | More actions for Steak on Toast | shadow #111111 @0.5 0px 0px 0px 3px, |
| 30 | button | American Breakfast | none |
| 31 | button | American Breakfast available | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 32 | button | More actions for American Breakfast | shadow #111111 @0.5 0px 0px 0px 3px, |
| 33 | button | Old Town Omelet | none |
| 34 | button | Old Town Omelet available | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 35 | button | More actions for Old Town Omelet | shadow #111111 @0.5 0px 0px 0px 3px, |
| 36 | button | Mediterranean Omelet | none |
| 37 | button | Mediterranean Omelet available | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 38 | button | More actions for Mediterranean Omelet | shadow #111111 @0.5 0px 0px 0px 3px, |
| 39 | button | Add item to Breakfast | outline 2px #111111 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | Categories and items guests see when they open you | 3 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | Home | 5 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 500 | 106 | 11 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 14px / 400 | Toasted bread, scrambled eggs, mushroom sauce, tru | 8 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 16px / 600 | Add item | 1 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 15px / 600 | Category | 1 |
| 14.8 | yes | #C7F36B (brand lime) | #111111 (brand black / --foreground) | 13px / 700 | 8 items | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 17px / 700 | Caffé Praha | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 24px / 800 | Menu | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 12px / 600 | Menu | 1 |

Controls under 44px in either dimension at 390: "Dashboard home" 63×18, "View as guest" 40×40, "Add item" 121×40, "All 106" 79×36, "Sold out 0" 103×36, "Breakfast 8" 113×36, "Small Plates 9" 131×36, "Salads 3" 92×36, "Mains 6" 88×36, "Burger 3" 93×36, "Chimney 7" 108×36, "Pasta 5" 84×36, "Pizza 7" 83×36, "Loaded Fries 3" 137×36, "Sandwiches 8" 132×36, "Dessert 9" 100×36, "French Toast 3" 137×36, "Pancake 2" 106×36, "Hot Coffee 5" 122×36, "Cold Coffee 12" 138×36, "Refreshers 12" 131×36, "Tea 4" 71×36, "Category" 117×36, "Select" 65×32, "Reorder" 76×32, "More actions for Breakfast" 40×40, "Scrambled Eggs with Mushroom & Truffle Oil available" 40×24, "Healthy Granola Bowl" 248×22, "Healthy Granola Bowl available" 40×24, "Salmon Avocado Brioche" 248×22, "Salmon Avocado Brioche available" 40×24, "Breakfast Chick Croissant" 248×22, "Breakfast Chick Croissant available" 40×24, "Steak on Toast" 248×22, "Steak on Toast available" 40×24, "American Breakfast" 248×22, "American Breakfast available" 40×24, "Old Town Omelet" 248×22, "Old Town Omelet available" 40×24, "Mediterranean Omelet" 248×22, "Mediterranean Omelet available" 40×24 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 796 ms on p "Categories and items guests see when they open your menu."; 1440px 760 ms on p "Categories and items guests see when they open your menu.".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0sr43olfo6l6t.js 35, 3oaidt0ykl564.js 34, 030f994j92nzr.js 31, 0r6457oxkpmpf.js 16, 2u_-tel5750g0.js 16.

## 14. Tests

`tests/e2e/menu.spec.ts`, `tests/e2e/plan-limits.spec.ts`, `tests/unit/menu-import.test.ts`, `tests/unit/menu-import-action.test.ts`, `supabase/tests/menu_import_smoke.sql`, `supabase/tests/menu_category_availability_smoke.sql`, `supabase/tests/plan_limits_smoke.sql`.

## 15. Known issues and open questions

- The delete-item confirm says "turn off Show on menu instead" and Duplicate's toast says "Copy added below. It's hidden from guests until you turn on Show on menu.", but the item dialog has no "Show on menu" control: items use Status → Hidden (browser, states delete-item-confirm, add-item-dialog; code `actions.ts:298-302`). Categories do have the switch.
- From code, not observed: the item dialog always sends `variants: []` (`item-dialog.tsx:565`) and `saveItem` writes it as sent (`actions.ts:143, 169`). An item with sizes, which only the menu scan import can create, loses its sizes when it is edited and saved in the dashboard. No local item has sizes, so this was not reproduced.
- Image uploads and the menu scan could not be exercised locally (no keys on the local server); only their error paths were observed.
