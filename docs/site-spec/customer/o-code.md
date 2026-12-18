# Table order (guest)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/o/[code]` | customer | complete | 2026-12-18 | all V2 flags on (port 3100); requires `V2_ORDERS` | anonymous |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/o/[code]/page.tsx`, `src/features/orders/components/table-order.tsx` | code |
| Who can open it | anyone with a table tag link (the QR/NFC tag on the table) | code |
| Flags | `V2_ORDERS` off → 404 (`page.tsx:22`; browser state flags-off: status 404) | code, browser |
| Metadata | title "Order", noindex nofollow | code |
| Cache | never cached (service worker private prefix `/o/`; `connection()` forces per-request rendering) | code |
| Title | "Order · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Let a guest at a table build an order from the menu and send it to the staff; payment happens at the counter. Primary action: "Place order".

|  |  |
|---|---|
| Arrives from | the table's QR/NFC tag: `/o/<10-character tag>` |
| Exits | `/orders/<id>` after placing; café menu back arrow |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Back to Chai Adda | /b/chai-adda-1797458327910 | header |  |
| Chai & coffee | #menu-<uuid> | main |  |
| Snacks | #menu-<uuid> | main |  |
| Desserts | #menu-<uuid> | main |  |
| Powered by | / | footer |  |

## 3. Layout

The guest menu (`MenuBrowser`) with a lime chip under its bar: "Ordering for <table> · pay at the counter" (the **table chip**). Tapping a dish opens its sheet with options (radio pills), a note field "Note (optional), e.g. no onions", a quantity stepper and "Add · <price>". Phones: once the cart has items a fixed bottom bar shows the count and total and opens the "Your order" sheet; from 1024px a right-hand panel "Your order" (352px, sticky) is always visible. The order panel lists lines with steppers (the minus becomes a bin at 1), "Note for the staff (optional)" (placeholder "E.g. bring the chai first"), and "Place order · <total>"; empty: "Your order is empty" / "Tap a dish to add it.".

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 1287px | none | sticky header 320×57px top 0px z30; sticky div 320×48px top 173px z20 | [default-320.webp](../screenshots/customer/o-code/default-320.webp) |
| 390px | 1287px | none | sticky header 390×57px top 0px z30; sticky div 390×48px top 173px z20 | [default-390.webp](../screenshots/customer/o-code/default-390.webp) |
| 768px | 1024px | none | sticky header 574×57px top 25px z30; sticky div 574×56px top 198px z20 | [default-768.webp](../screenshots/customer/o-code/default-768.webp) |
| 1440px | 962px | none | sticky header 798×57px top 25px z30; sticky div 798×56px top 198px z20; sticky div 351×385px top 25px zauto | [default-1440.webp](../screenshots/customer/o-code/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| main @0/1287 | main @0/962 |
| header @0/57 | header @25/57 |
| nav "Menu categories" @173/48 | nav "Menu categories" @198/56 |
| section "Chai & coffee" #menu-<uuid> @237/349 | section "Chai & coffee" #menu-<uuid> @270/168 |
| section "Snacks" #menu-<uuid> @602/349 | section "Snacks" #menu-<uuid> @454/168 |
| section "Desserts" #menu-<uuid> @966/146 | section "Desserts" #menu-<uuid> @639/125 |
| footer @1202/85 | aside "Your order" @25/827 |
|  | footer @852/85 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "Your order", "Family hall · Chai Adda. Staff confirm it, and you pay at the counter.", "Your order is empty", "Tap a dish to add it.", "Place order", "PKR 0".

Header controls by width:

| Width | Items in order (w×h px) |
|---|---|
| 320px | Back to Chai Adda → /b/chai-adda-1797458327910 (44×44) |
| 390px | Back to Chai Adda → /b/chai-adda-1797458327910 (44×44) |
| 768px | Back to Chai Adda → /b/chai-adda-1797458327910 (44×44); Search the menu (44×44) |
| 1440px | Back to Chai Adda → /b/chai-adda-1797458327910 (44×44) |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Chai Adda · Menu · 7 items Ordering for | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1287 |
| main | Chai Adda · Menu · 7 items Ordering for | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1287 |
| h1 | Chai Adda · Menu · 7 items | Plus Jakarta Sans 16px/24px 400 ls -0.4px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 238×36 |
| h2 | Chai & coffee | Plus Jakarta Sans 20px/28px 700 ls -0.5px (1440: 16px/24px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 126×28 |
| bodyText | Ordering for Family hall · pay at the co | Inter 15px/22px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 12px | 0px 16px | none | 358×44 |
| mutedText | Prices in PKR. Ask staff about allergens | Inter 13px/18px 400 (1440: 12px/16px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×18 |
| limeButton | Chai & coffee | Inter 13px/22px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 1px solid #C7F36B (brand lime) | 3.35544e+07px | 0px 14px | none | 114×32 |
| outlineButton | Chai & coffee | Inter 13px/22px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 1px solid #C7F36B (brand lime) | 3.35544e+07px | 0px 14px | none | 114×32 |
| input | Search the menu | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #D4D4CE (--input) | 3.35544e+07px | 4px 48px 4px 44px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 350×44 |
| headerBar | Chai Adda · Menu · 7 items | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px 20px | none | 390×57 |
| footer | Powered by | Inter 13px/18px 400 (1440: 12px/16px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | 1px solid #E7E7E3 (--border) | 0px | 24px 0px 16px | none | 390×85 |

Icons (lucide, rendered size, count at 390): arrow-left 20px ×1, search 20px ×1, plus 16px ×7.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo.svg | 512x146 | 53x15 | "Mooko" | lazy |

Motion at 390 (computed after load): `article.push-in.mx-auto.min-h-dvh` push-in 0.46s cubic-bezier(0.2, 0, 0, 1) ×1; `header.menu-bar.safe-px.safe-pt` menu-bar-line auto linear ×1; `button.menu-bar-search.pressable.grid` menu-bar-search-in auto linear ×1. Transitions: color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (11); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1); box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Chai Adda
- ·
- Menu · 7 items

**main**

- Chai Adda
- ·
- Menu · 7 items
- Ordering for Family hall · pay at the counter
- Chai & coffee
- Snacks
- Desserts
- Chai & coffee
- 3 items
- Doodh Patti Chai
- Strong milky tea, brewed slow.
- PKR 150
- Kashmiri Chai
- Pink tea with pistachio.
- PKR 250
- Iced Latte
- PKR 450
- Snacks
- 3 items
- Masala Fries
- Crispy fries with chaat masala.
- PKR 300
- Chicken Samosa (2)
- PKR 180
- Bun Kebab
- Shami kebab, egg, chutney.
- PKR 350
- Desserts
- 1 item
- Gulab Jamun
- PKR 200
- Prices in PKR. Ask staff about allergens.
- Powered by

**footer**

- Powered by

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Available
- Add
- PKR 150
- In your order:
- View order ·
- item
- Added Doodh Patti Chai.
- Note for the staff
- (optional)
- Close
- This table tag isn't active
- Please order at the counter or ask the staff.
- Error 404
- Page not found
- This link doesn't go anywhere. It may have been mistyped, or the page has moved.
- Go to
- Owner dashboard

**aria-labels**: `a: Back to Chai Adda`, `button: Search the menu`, `input: Search the menu`, `nav: Menu categories`, `button: Earlier categories`, `button: More categories`, `section: Chai & coffee`, `section: Snacks`, `section: Desserts`, `section: Notifications alt+T`

**Alt texts**: "Mooko"

**Placeholders**: : Search dishes and drinks

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Back to Chai Adda | link | header | always | navigates to `/b/chai-adda-1797458327910` | 44×44 | 44×44 |
| Search the menu | input (search) | main | always |  | 350×44 | 750×44 |
| Chai & coffee | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 114×32 | 124×44 |
| Snacks | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 76×32 | 84×44 |
| Desserts | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 86×32 | 94×44 |
| Doodh Patti Chai Strong milky tea, brewed slow. PKR 150 | button | main | always |  | 348×101 | 179×124 |
| Kashmiri Chai Pink tea with pistachio. PKR 250 | button | main | always |  | 348×101 | 179×124 |
| Iced Latte PKR 450 | button | main | always |  | 348×96 | 179×124 |
| Masala Fries Crispy fries with chaat masala. PKR 300 | button | main | always |  | 348×101 | 179×124 |
| Chicken Samosa (2) PKR 180 | button | main | always |  | 348×96 | 179×124 |
| Bun Kebab Shami kebab, egg, chutney. PKR 350 | button | main | always |  | 348×101 | 179×124 |
| Gulab Jamun PKR 200 | button | main | always |  | 348×96 | 179×81 |
| Powered by | link | footer | always | navigates to `/` | 133×44 | 124×44 |
| Place order PKR 0 | button | main | 1440 only | `placeOrderAction`, then `/orders/<id>` | hidden | 303×48 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

**Place order** (`placeOrderSchema`, `src/features/orders/schemas.ts:6-21`, server only): `tag` 10 characters from `a-h j-k m-n p-z 2-9`; `clientKey` UUID (one key per cart content, so a double tap resends the same order, `table-order.tsx:63-76`); `note` ≤140; `items` 1-20 lines, each `menuItemId` UUID, `variant` 1-60 or null, `qty` 1-20, `note` ≤140. Any schema failure → "Something went wrong. Please try again.". Engine messages (`src/lib/engines/order/index.ts:30-45`): "This table tag isn't active. Please ask the staff.", "This table already has 3 open orders. Please ask the staff.", "Something in your order just sold out. Check the order and try again.", "Your order couldn't be read. Check it and try again.", "Notes can be up to 140 characters.", "Too many requests. Wait a moment and try again." (30 per 10 min per IP), "Ordering isn't available." (flag off). Errors show as an error toast.

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /o/<table tag> | Chai Adda · Menu · 7 items | [default-320.webp](../screenshots/customer/o-code/default-320.webp), [default-390.webp](../screenshots/customer/o-code/default-390.webp), [default-768.webp](../screenshots/customer/o-code/default-768.webp), [default-1440.webp](../screenshots/customer/o-code/default-1440.webp) |
| item-sheet | 390, 1440 | 200 /o/<table tag> | Chai Adda · Menu · 7 items | [item-sheet-390.webp](../screenshots/customer/o-code/item-sheet-390.webp), [item-sheet-1440.webp](../screenshots/customer/o-code/item-sheet-1440.webp) |
| cart-bar | 390, 1440 | 200 /o/<table tag> | Chai Adda · Menu · 7 items | [cart-bar-390.webp](../screenshots/customer/o-code/cart-bar-390.webp), [cart-bar-1440.webp](../screenshots/customer/o-code/cart-bar-1440.webp) |
| cart-open | 390, 1440 | 200 /o/<table tag> | Chai Adda · Menu · 7 items | [cart-open-390.webp](../screenshots/customer/o-code/cart-open-390.webp), [cart-open-1440.webp](../screenshots/customer/o-code/cart-open-1440.webp) |
| unknown-tag | 390, 1440 | 200 /o/aaaaaaaaaa | This table tag isn't active | [unknown-tag-390.webp](../screenshots/customer/o-code/unknown-tag-390.webp), [unknown-tag-1440.webp](../screenshots/customer/o-code/unknown-tag-1440.webp) |
| flags-off | 390, 1440 | 404 /o/<table tag> | Page not found | [flags-off-390.webp](../screenshots/customer/o-code/flags-off-390.webp), [flags-off-1440.webp](../screenshots/customer/o-code/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| unknown or inactive tag | "This table tag isn't active" / "Please order at the counter or ask the staff." (status 200; state unknown-tag) | browser, code `page.tsx:37-45` |
| item sheet | state item-sheet | browser |
| cart bar / cart open | states cart-bar, cart-open | browser |
| café lapsed or missing | as the café page: `/unavailable` or 404 content | code `page.tsx:47` |
| offline | not cached; the cart stays in the tab; nothing is queued (CLAUDE.md: no offline order queue) | code |
| flag off | 404 (state flags-off) | browser |
| loading | `OrderSkeleton` | code |

## 9. Data in

`lookupTable(code)` → RPC `order_table_lookup` (table id, label, restaurant, branch, currency, open orders); `requirePublicRestaurant`; `getPublicMenu` (`page.tsx:34-48`).

## 10. Data out and side effects

`placeOrder` (`src/lib/engines/order/index.ts:168-195`): rate limit; creates the guest's Mooko profile and `mooko_customer` cookie if this browser has none; RPC `order_place` (inserts `orders`, `order_items`, `order_status_history`; publishes `order.placed`, which pushes "New order #<n> · <table>" to the branch's counter devices). The cart in sessionStorage is cleared after success.

## 11. Roles

Anyone with the tag. No sign-in.

## 12. Accessibility

Heading order (390): h1 "Chai Adda · Menu · 7 items" → h2 "Chai & coffee" → h2 "Snacks" → h2 "Desserts" → h2 "Your order" (not visible).

Landmarks: main, header, nav "Menu categories", section "Chai & coffee", section "Snacks", section "Desserts", footer.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Back to Chai Adda | outline 1px #111111 @0.5 |
| 2 | button | Search the menu | outline 1px #111111 @0.5 |
| 3 | input | Search the menu | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 4 | a | Chai & coffee | outline 1px #111111 @0.5 |
| 5 | a | Snacks | outline 1px #111111 @0.5 |
| 6 | a | Desserts | outline 1px #111111 @0.5 |
| 7 | button | Doodh Patti Chai Strong milky tea, brewed slow. PK | outline 2px #111111 |
| 8 | button | Kashmiri Chai Pink tea with pistachio. PKR 250 | outline 2px #111111 |
| 9 | button | Iced Latte PKR 450 | outline 2px #111111 |
| 10 | button | Masala Fries Crispy fries with chaat masala. PKR 3 | outline 2px #111111 |
| 11 | button | Chicken Samosa (2) PKR 180 | outline 2px #111111 |
| 12 | button | Bun Kebab Shami kebab, egg, chutney. PKR 350 | outline 2px #111111 |
| 13 | button | Gulab Jamun PKR 200 | outline 2px #111111 |
| 14 | a | Powered by | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 400 | Menu · 7 items | 6 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 600 | Snacks | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | Strong milky tea, brewed slow. | 4 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | PKR | 7 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 15px / 600 | Ordering for Family hall · pay at the counter | 1 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 600 | Chai & coffee | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 17px / 600 | Chai Adda | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 20px / 700 | Chai & coffee | 3 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 17px / 600 | Doodh Patti Chai | 7 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 700 | PKR 150 | 7 |

Controls under 44px in either dimension at 390: "Chai & coffee" 114×32, "Snacks" 76×32, "Desserts" 86×32 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 204 ms on p "Ordering for Family hall · pay at the counter"; 1440px 216 ms on p "Family hall · Chai Adda. Staff confirm it, and you pay at th".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 2ljnh9juvzgid.js 54, 159uqo7mb-fgu.js 43, 0sr43olfo6l6t.js 35, 43hd2dzxqhmbh.js 27, 3gd202kmygwbk.js 27.

## 14. Tests

`tests/unit/orders.test.ts` (schemas, engine), `supabase/tests/orders_smoke.sql` (RPCs incl. open-order limit), `tests/unit/notification-engine.test.ts` (order push). No e2e test drives `/o/<tag>` in a browser.

## 15. Known issues and open questions

None found.
