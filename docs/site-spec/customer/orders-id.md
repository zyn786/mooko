# Order status (guest)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/orders/[id]` | customer | complete | 2026-12-18 | all V2 flags on (port 3100); requires `V2_ORDERS` | the guest browser that placed the order (customer cookie); also a different browser |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/orders/[id]/page.tsx`, `src/features/orders/components/order-status.tsx` | code |
| Who can open it | only the browser whose `mooko_customer` cookie placed the order (`getMyOrder` → RPC `order_for_customer`); others see "Order not found" | code, browser state other-browser |
| Flags | `V2_ORDERS` off → 404 (browser state flags-off) | code, browser |
| Metadata | title "Your order", noindex nofollow | code |
| Title | "Your order · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Show the guest where their order is (sent, preparing, served, paid) and let them cancel before the staff accept it.

|  |  |
|---|---|
| Arrives from | `/o/<tag>` after "Place order"; push notifications |
| Exits | "Order something else" → `/o/<tag>` (only while the table is active) |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| add your email address | /me | main |  |
| Order something else | /o/<table tag> | main |  |

## 3. Layout

Logo header; status card: 56px status icon, h1 "Order #<n> · <table>", live status line (`role=status`), café name, a 4-step progress bar Sent → Preparing → Served → Paid (only the current step's label shows on phones), line items with quantity, options and notes, order note, total, "Cancel order" while new. Below: push opt-in (when VAPID keys exist), "Offers by email" card (V2 broadcasts), "Order something else".

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 844px | none | none | [default-320.webp](../screenshots/customer/orders-id/default-320.webp) |
| 390px | 844px | none | none | [default-390.webp](../screenshots/customer/orders-id/default-390.webp) |
| 768px | 1024px | none | none | [default-768.webp](../screenshots/customer/orders-id/default-768.webp) |
| 1440px | 900px | none | none | [default-1440.webp](../screenshots/customer/orders-id/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| main @0/844 | main @0/900 |
| header @24/22 | header @24/22 |
| section "Order #1 · Family hall" @70/364 | section "Order #1 · Family hall" @70/374 |
| section "Offers by email" @458/126 | section "Offers by email" @468/122 |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Order #1 · Family hall Waiting for the s | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| main | Order #1 · Family hall Waiting for the s | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px | none | 390×844 |
| h1 | Order #1 · Family hall | Plus Jakarta Sans 15px/22px 400 ls -0.375px (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 236×22 |
| h2 | Offers by email | Plus Jakarta Sans 18px/28px 600 ls -0.45px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 308×28 |
| bodyText | Waiting for the staff to accept your ord | Plus Jakarta Sans 20px/25px 700 ls -0.5px (1440: 24px/30px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 236×50 |
| mutedText | Chai Adda | Inter 15px/22px 400 (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 236×22 |
| outlineButton | Cancel order | Inter 16px/24px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 12px | 8px 16px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 308×44 |
| textLink | add your email address | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 167×19 |
| headerBar |  | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×22 |

Icons (lucide, rendered size, count at 390): send 28px ×1, mail 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo.svg | 512x146 | 77x22 | "Mooko" | lazy |

Motion at 390 (computed after load): no running CSS animations. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (2). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**



**main**

- Order #1 · Family hall
- Waiting for the staff to accept your order.
- Chai Adda
- Sent
- Preparing
- Served
- Paid
- 1× Doodh Patti Chai
- PKR 150
- Total
- PKR 150
- Cancel order
- Offers by email
- To get offers from Chai Adda by email, add your email address to your profile.
- Order something else

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Order not found
- Orders open only on the phone that placed them. If you ordered here, ask the staff.
- Error 404
- Page not found
- This link doesn't go anywhere. It may have been mistyped, or the page has moved.
- Go to
- Owner dashboard
- This order was cancelled.
- Order cancelled.

**aria-labels**: `ol: Progress`, `section: Notifications alt+T`

**Alt texts**: "Mooko"

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Cancel order | button | main | always | `cancelMyOrderAction` → "Order cancelled." toast, or "The staff already accepted this order, so it can't be cancelled here. Please ask them." | 308×44 | 486×44 |
| add your email address | link | main | always | → the guest profile to add an email | 167×19 | 156×17 |
| Order something else | link | main | always | → `/o/<tag>` | 350×48 | 536×48 |

Role required: the browser that placed the order (its `mooko_customer` cookie). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /orders/<order id> | Order #1 · Family hall | [default-320.webp](../screenshots/customer/orders-id/default-320.webp), [default-390.webp](../screenshots/customer/orders-id/default-390.webp), [default-768.webp](../screenshots/customer/orders-id/default-768.webp), [default-1440.webp](../screenshots/customer/orders-id/default-1440.webp) |
| other-browser | 390, 1440 | 200 /orders/<order id> | Order not found | [other-browser-390.webp](../screenshots/customer/orders-id/other-browser-390.webp), [other-browser-1440.webp](../screenshots/customer/orders-id/other-browser-1440.webp) |
| unknown-id | 390, 1440 | 200 /orders/<phone> | Order not found | [unknown-id-390.webp](../screenshots/customer/orders-id/unknown-id-390.webp), [unknown-id-1440.webp](../screenshots/customer/orders-id/unknown-id-1440.webp) |
| flags-off | 390, 1440 | 404 /orders/<order id> | Page not found | [flags-off-390.webp](../screenshots/customer/orders-id/flags-off-390.webp), [flags-off-1440.webp](../screenshots/customer/orders-id/flags-off-1440.webp) |
| cancelled | 390 | 200 /orders/<order id> | Order #1 · Family hall | [cancelled-390.webp](../screenshots/customer/orders-id/cancelled-390.webp) |

| State | What shows | Source |
|---|---|---|
| new | "Waiting for the staff to accept your order." (default) | browser, `src/lib/engines/order/core.ts:82-89` |
| preparing / served / paid | "Your order is being prepared." / "Your order is on its way. Pay at the counter when you're done." / "Paid. Thank you!" (not rendered: needs a staff action) | code |
| cancelled | "This order was cancelled." in red, toast "Order cancelled." (state cancelled) | browser |
| voided | "This order was cancelled after payment. Please ask the staff." (not rendered) | code |
| not found / other browser | "Order not found" / "Orders open only on the phone that placed them. If you ordered here, ask the staff." | browser |
| flag off | 404 | browser |

## 9. Data in

`getMyOrder(id)` (UUID check first) → RPC `order_for_customer`; push and email-offer consent lookups (`page.tsx:35-56`). The status card polls `myOrderAction` every `POLL_MS` while the tab is visible and on tab focus (`order-status.tsx:48-57`).

## 10. Data out and side effects

Cancel: RPC `order_cancel_by_customer` (only while `new`; publishes `order.cancelled`). Push opt-in and email offers write consents (see member pages).

## 11. Roles

The ordering browser only.

## 12. Accessibility

Heading order (390): h1 "Order #1 · Family hall" → h2 "Offers by email".

Landmarks: main, header, section "Order #1 · Family hall", section "Offers by email".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | button | Cancel order | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 2 | a | add your email address | outline 1px #111111 @0.5 |
| 3 | a | Order something else | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Order #1 · Family hall | 3 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | Preparing | 3 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 20px / 700 | Waiting for the staff to accept your order. | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 13px / 600 | Sent | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 400 | 1× Doodh Patti Chai | 2 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 600 | Total | 4 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 18px / 600 | Offers by email | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 500 | add your email address | 1 |

Controls under 44px in either dimension at 390: "add your email address" 167×19 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 312 ms on span "To get offers from Chai Adda by email, add your email addres"; 1440px 132 ms on p "Waiting for the staff to accept your order.".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0htpvy5y2d1kq.js 53, 0sr43olfo6l6t.js 35, 3s8rtw_40qwpw.js 31, 2ofsr2tgqm-ug.js 26, 2h_p25zfdgxet.js 24.

## 14. Tests

`tests/unit/orders.test.ts`, `supabase/tests/orders_smoke.sql` (`order_for_customer`, customer cancel). No e2e test opens `/orders/<id>`; polling is untested.

## 15. Known issues and open questions

None found.
