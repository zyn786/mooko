# Print table cards and table tags

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/qr/print` | owner | complete | 2026-12-19 | all V2 flags on (port 3100); `?tables=` needs `V2_ORDERS`; with it off the parameter is ignored (state flags-off-tables-param) | local test owner and manager of Caffé Praha (Growth plan, active); local test owner of the new café "Bc Cafe" (Starter trial, empty menu); a signed-in account with no restaurant |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/qr/print/page.tsx`; `src/components/dashboard/print-button.tsx` (`window.print()`) | code |
| Parameters | none: every active QR code (NFC tags are never printed); `?id=<code id>`: that one code; `?tables=<branch id>`: the active table tags of that branch; any other value, including `all`, falls back to the first branch (`page.tsx:47-62`) | code |
| Title | "Print table cards" or "Print table tags" (`generateMetadata`) | code, browser |
| Title | "Print table cards · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

A print sheet: two cards per A4 row, each with the café name, a tagline, a 6 cm QR code, the label, the link and "Powered by Mooko". Primary action: "Print cards" / "Print tags".

|  |  |
|---|---|
| Arrives from | QR & NFC "Print cards", a card's "Print", a branch's "Print tags"; legacy `/dashboard/orders/tables/print` |
| Exits | "QR & NFC" back link; the browser print dialog |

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
| 1 (1 unread) Feedback | /dashboard/feedback | other |  |

## 3. Layout

Screen: back link "QR & NFC", h1, "<summary> · two per A4 row. Cut along the dashed lines." (summary "<n> card(s)" or "<branch> · <n> tag(s)"), print button, then the cards (one column, two from 640px). Card taglines: QR codes "Scan for menu, Wi-Fi & feedback"; table tags "Scan to order · pay at the counter". Print media: the header and app chrome hide (`print:hidden`), cards lose their rounding and get a border, two per row, QR at 6 cm, colours forced (`print-color-adjust: exact`) (browser, states print-media, table-tags-print-media). No codes: "No active QR codes to print" / "Create a QR code first, or reactivate one." / "Go to QR & NFC".

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 882px | none | sticky header 320×53px top 0px z30; fixed nav "Quick navigation" 320×54px bottom 0px z30 | [default-320.webp](../screenshots/owner/dashboard-qr-print/default-320.webp) |
| 390px | 844px | none | sticky header 390×53px top 0px z30; fixed nav "Quick navigation" 390×54px bottom 0px z30 | [default-390.webp](../screenshots/owner/dashboard-qr-print/default-390.webp) |
| 768px | 1024px | none | sticky header 768×53px top 0px z30; fixed nav "Quick navigation" 768×54px bottom 0px z30 | [default-768.webp](../screenshots/owner/dashboard-qr-print/default-768.webp) |
| 1440px | 900px | none | sticky aside 256×900px top 0px zauto; sticky div 1184×64px top 0px z30 | [default-1440.webp](../screenshots/owner/dashboard-qr-print/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/53 | aside @0/900 |
| nav "Quick navigation" @790/54 | nav "Dashboard" @120/366 |
| main @53/789 | main @64/640 |

Text visible at 320 but not 1440: "unread)", "More".

Text visible at 1440 but not 320: "owner", "new", "Orders", "Analytics", "Loyalty", "Settings", "Page live", "PO".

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
| body | Caffé Praha Home Menu QR & NFC 1 (1 unre | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| main | QR & NFC Print table cards 1 card · two | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 112px | none | 390×789 |
| h1 | Print table cards | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| bodyText | 1 card · two per A4 row. Cut along the d | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| mutedText | 1 card · two per A4 row. Cut along the d | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| primaryButton | Print cards | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 12px | none | 132×44 |
| card | Caffé Praha Scan for menu, Wi-Fi & feedb | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 24px | 32px | none | 350×446 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×53 |

Icons (lucide, rendered size, count at 390): layout-dashboard 24px ×1, utensils 24px ×1, qr-code 24px ×1, message-square-heart 24px ×1, ellipsis 24px ×1, arrow-left 16px ×1, printer 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 63x18 | "Mooko" | lazy |
| img | /logo/logo.svg |  | 0x0 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_72,h_72,g_auto/v1796484336/mooko/restaurants/d9b | 72x72 | 0x0 | "" (decorative) |  |
| img | data:image/… | 150x150 | 192x192 | "QR code for Main QR" |  |

Motion at 390 (computed after load): no running CSS animations. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (8); color, background-color, border-color, outline-color, text-d 0.2s cubic-bezier(0.4, 0, 0.2, 1) (5). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha

**main**

- QR & NFC
- Print table cards
- 1 card · two per A4 row. Cut along the dashed lines.
- Print cards
- Caffé Praha
- Scan for menu, Wi-Fi & feedback
- Main QR
- localhost:3100/b/cafe-praha/<code>
- Powered by Mooko

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Print table tags
- Main branch · 8 tags
- Print tags
- Scan to order · pay at the counter
- Table 1
- localhost:3100/o/<tag>
- Table 2
- localhost:3100/o/<tag>
- Table 3
- localhost:3100/o/<tag>
- Table 4
- localhost:3100/o/<tag>
- Table 5
- localhost:3100/o/<tag>
- Table 6
- localhost:3100/o/<tag>
- Table 7
- localhost:3100/o/<tag>
- Table 8
- localhost:3100/o/<tag>
- Bc Cafe
- 0 cards
- No active QR codes to print
- Create a QR code first, or reactivate one.
- Go to QR & NFC
- Free trial: 28 days left
- B1
- manager
- PM

**aria-labels**: `a: Dashboard home`, `nav: Quick navigation`, `a: Dashboard home`, `nav: Dashboard`, `ul: Status`, `button: 1 new feedback`, `button: Account menu`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", "", "QR code for Main QR"

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Dashboard home | link | header | always | navigates to `/dashboard` | 63×18 | 92×24 |
| Home | link | other | always | navigates to `/dashboard` | 75×49 | 231×44 |
| Menu | link | other | always | navigates to `/dashboard/menu` | 75×49 | 231×44 |
| QR & NFC | link | other | always | → `/dashboard/qr` | 75×49 | 231×44 |
| 1 (1 unread) Feedback | link | other | always | navigates to `/dashboard/feedback` | 75×49 | hidden |
| More | button | other | always |  | 75×49 | hidden |
| QR & NFC | link | main | always | → `/dashboard/qr` | 123×44 | 231×44 |
| Print cards | button | main | always | opens the browser print dialog | 132×44 | 121×44 |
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

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /dashboard/qr/print | Print table cards | [default-320.webp](../screenshots/owner/dashboard-qr-print/default-320.webp), [default-390.webp](../screenshots/owner/dashboard-qr-print/default-390.webp), [default-768.webp](../screenshots/owner/dashboard-qr-print/default-768.webp), [default-1440.webp](../screenshots/owner/dashboard-qr-print/default-1440.webp) |
| table-tags | 390, 1440 | 200 /dashboard/qr/print?tables=all | Print table tags | [table-tags-390.webp](../screenshots/owner/dashboard-qr-print/table-tags-390.webp), [table-tags-1440.webp](../screenshots/owner/dashboard-qr-print/table-tags-1440.webp) |
| empty | 390, 1440 | 200 /dashboard/qr/print | Print table cards | [empty-390.webp](../screenshots/owner/dashboard-qr-print/empty-390.webp), [empty-1440.webp](../screenshots/owner/dashboard-qr-print/empty-1440.webp) |
| flags-off-tables-param | 390, 1440 | 200 /dashboard/qr/print?tables=all | Print table cards | [flags-off-tables-param-390.webp](../screenshots/owner/dashboard-qr-print/flags-off-tables-param-390.webp), [flags-off-tables-param-1440.webp](../screenshots/owner/dashboard-qr-print/flags-off-tables-param-1440.webp) |
| print-media | 1440 | 200 /dashboard/qr/print (emulated print media) | Print table cards | [print-media-1440.webp](../screenshots/owner/dashboard-qr-print/print-media-1440.webp) |
| table-tags-print-media | 1440 | 200 /dashboard/qr/print?tables=all (emulated print media) | Print table tags | [table-tags-print-media-1440.webp](../screenshots/owner/dashboard-qr-print/table-tags-print-media-1440.webp) |
| unknown-id | 390, 1440 | 200 /dashboard/qr/print?id=<uuid> | Print table cards | [unknown-id-390.webp](../screenshots/owner/dashboard-qr-print/unknown-id-390.webp), [unknown-id-1440.webp](../screenshots/owner/dashboard-qr-print/unknown-id-1440.webp) |
| manager | 390, 1440 | 200 /dashboard/qr/print | Print table cards | [manager-390.webp](../screenshots/owner/dashboard-qr-print/manager-390.webp), [manager-1440.webp](../screenshots/owner/dashboard-qr-print/manager-1440.webp) |

| State | What shows | Source |
|---|---|---|
| QR cards | default (1 card) | browser |
| table tags | 8 tags (state table-tags) | browser |
| print media | states print-media, table-tags-print-media (1440, emulated print) | browser |
| no codes | state empty | browser |
| unknown id | the empty state (state unknown-id) | browser |
| manager | state manager | browser |
| ordering off with ?tables= | QR cards instead of tags (state flags-off-tables-param) | browser |

## 9. Data in

`getAccessPoints` (QR data URLs) or `listTables` + `qrSvgDataUrl(tableOrderUrl(tag))` per table.

## 10. Data out and side effects

not applicable (prints only)

## 11. Roles

Owner and manager: the same.

## 12. Accessibility

Heading order (390): h1 "Print table cards".

Landmarks: header, nav "Quick navigation", main.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Dashboard home | outline 1px #111111 @0.5 |
| 2 | a | Home | outline 1px #111111 @0.5 |
| 3 | a | Menu | outline 1px #111111 @0.5 |
| 4 | a | QR & NFC | outline 1px #111111 @0.5 |
| 5 | a | 1 (1 unread) Feedback | outline 1px #111111 @0.5 |
| 6 | button | More | outline 1px #111111 @0.5 |
| 7 | a | QR & NFC | shadow #111111 @0.5 0px 0px 0px 3px, |
| 8 | button | Print cards | shadow #111111 @0.5 0px 0px 0px 3px, |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | 1 card · two per A4 row. Cut along the dashed line | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | Home | 5 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Scan for menu, Wi-Fi & feedback | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | localhost:3100/b/cafe-praha/<code> | 2 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 15px / 700 | Main QR | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 17px / 700 | Caffé Praha | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 16px / 600 | QR & NFC | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Print table cards | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 12px / 600 | QR & NFC | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 16px / 600 | Print cards | 1 |

Controls under 44px in either dimension at 390: "Dashboard home" 63×18 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 500 ms on img "data:image/…"; 1440px 448 ms on img "data:image/…".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 0r6457oxkpmpf.js 16, 3l7xyu20gtf0k.js 13, 2cx_0_gug3yww.js 11.

## 14. Tests

`tests/e2e/qr.spec.ts`.

## 15. Known issues and open questions

- "Cut along the dashed lines" is shown on screen while the cards have solid borders on screen and in print (browser, states default and print-media).
- From code: `?tables=all` (which the legacy route sends) matches no branch and falls back to the first branch, so a restaurant with several branches gets only its first branch's tags (`page.tsx:49`). Only one local branch exists, so this was not reproduced.
