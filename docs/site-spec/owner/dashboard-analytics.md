# Analytics (owner dashboard)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/analytics` | owner | complete | 2026-12-19 | all V2 flags on (port 3100); page has no flag; the Guests section needs `V2_ANALYTICS`, Table orders needs `V2_ORDERS` (flags-off state has neither) | local test owner and manager of Caffé Praha (Growth plan, active, 1 branch); local test owner of the new café "Spec Test Cafe" (created through `/register` and `/onboarding` for this step: Starter trial, no feedback, no stamp card) |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/analytics/page.tsx`; range rules `src/features/analytics/range.ts`; metrics `src/features/analytics/metrics.ts`; sections `src/features/analytics/components/guest-section.tsx`, order section, glossary; export `src/app/api/analytics/export/route.ts` | code |
| Who can open it | owners and managers (`getRestaurantAccess()` default roles); others get `ForbiddenState` | code, browser |
| Address state | `?range=1\|7\|30\|90` (default 30) or `?from=YYYY-MM-DD&to=YYYY-MM-DD`; `?branch=<id>` for the Guests section | code |
| Range rules | custom ranges are clamped to today and to 366 days (`MAX_SPAN_DAYS`, `range.ts:7, 72-89`); invalid input falls back to 30 days with a notice | code, browser |
| Title | "Analytics · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, must-revalidate, max-age=0 | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

How the restaurant page performs: visitors, scans, menu views, ratings and guest actions for a period, compared with the period before, plus guests and table orders when those engines are on. Primary action: change the period.

|  |  |
|---|---|
| Arrives from | sidebar "Analytics", Home "Full analytics", the weekly digest email (not rendered) |
| Exits | "Manage" → `/dashboard/qr`; "Create a QR code" (no scans) → `/dashboard/qr`; "Loyalty → Results" → `/dashboard/loyalty?tab=results`; "Download CSV" |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Dashboard home | /dashboard | other |  |
| Home | /dashboard | other |  |
| Menu | /dashboard/menu | other |  |
| QR & NFC | /dashboard/qr | other |  |
| Feedback 13 new | /dashboard/feedback | other |  |
| Orders | /dashboard/orders | other |  |
| Analytics | /dashboard/analytics | other |  |
| Loyalty | /dashboard/loyalty | other |  |
| Settings | /dashboard/settings | other |  |
| Page live | /b/cafe-praha | other | new tab |
| Download CSV | /api/analytics/export?range=30 | main |  |
| Today | /dashboard/analytics?range=1 | main |  |
| 7 days | /dashboard/analytics?range=7 | main |  |
| 30 days | /dashboard/analytics?range=30 | main |  |
| 90 days | /dashboard/analytics?range=90 | main |  |
| Manage | /dashboard/qr | main |  |
| Loyalty → Results | /dashboard/loyalty?tab=results | main |  |
| 9+ (13 unread) Feedback | /dashboard/feedback | other |  |

## 3. Layout

1. **Header**: h1 "Analytics", "<range label> · times in <time zone>" ("Last 30 days · times in Asia/Karachi"), "Download CSV".
2. **Range bar** (white card): presets Today, 7 days, 30 days, 90 days (a segmented nav; the current one is white); "From" / "To" native date fields and a round black → button ("Apply dates"). A notice line under it when the input was changed.
3. **Totals**: four tiles — Visitors (lime), QR & NFC scans, Menu views, Average rating ("<n> /5" or "—") — each with a sparkline and, when the previous period has data, an arrow and percent "vs <previous period>" ("vs yesterday" for Today). Otherwise one line: "No data from <previous period> yet, so changes against the previous period will show up later."
4. **Highlights** (three cards): "Busiest day" ("Fri 18 Dec · 10 visitors"), "Most-used code" ("Main QR · 4 scans"), "Menu opens" ("<n> per 100 page views").
5. **Charts** (ranges over one day): "Visitors per day" with its definition, "QR & NFC scans per day".
6. "Top QR codes & NFC tags" ("Scans per code in this period.", "Manage", ranked bars; empty "No scans in this period." + "Create a QR code") and "Feedback ratings" ("<n> responses in this period.", lime average badge, 5-to-1 bars with "<n> (<p>%)"; empty "No feedback in this period.").
7. "Guest actions" ("What guests did on your page in this period, with the change vs <previous>."): Page views, Menu views, Wi-Fi shown, Google review taps, Directions taps, Contact taps, Social taps, each with its definition, count, bar and change.
8. "Daily table" disclosure (ranges over one day): Day, Visitors, Scans, Page, Menu, Wi-Fi, Reviews, Feedback.
9. **Guests** (`V2_ANALYTICS`): "Guests with a Mooko profile who opened your page or card, or got a stamp. Each guest counts once a day. Stamps and rewards are on Loyalty → Results."; "Today" ("So far today at all branches.", Guest visits); tiles Guest visits, New guests, Returning guests; "Guest visits per day"; "Busiest times" heat map Mon-Sun × 12 am-11 pm ("No guest visits in this period yet."). A "Branch" segmented nav appears with more than one branch (one local branch, not rendered).
10. **Table orders** (`V2_ORDERS`): "Orders guests placed from a table tag at all branches. Revenue counts orders marked paid, without voided ones."; tiles Paid revenue ("PKR 0"), Paid orders, Orders placed; "Paid orders per day" ("Today so far: 0 paid · PKR 0"); "Top items" ("Most ordered on paid orders in this period." / "No paid orders in this period yet.").
11. "What the numbers mean" (disclosure) and a privacy footnote ("Page numbers above are anonymous: no cookies, no names, and IP addresses are never stored. …"; three variants by flag, `page.tsx:547-551`).

Full-page screenshots at 320 and 390 show the fixed bottom tab bar part-way down the image: the bar is `position: fixed` and the screenshot stitches the whole page, so it lands where the first screen ended. On a phone it stays at the bottom of the screen.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 5645px | none | sticky header 320×53px top 0px z30; fixed nav "Quick navigation" 320×54px bottom 0px z30 | [default-320.webp](../screenshots/owner/dashboard-analytics/default-320.webp) |
| 390px | 5337px | none | sticky header 390×53px top 0px z30; fixed nav "Quick navigation" 390×54px bottom 0px z30 | [default-390.webp](../screenshots/owner/dashboard-analytics/default-390.webp) |
| 768px | 4503px | none | sticky header 768×53px top 0px z30; fixed nav "Quick navigation" 768×54px bottom 0px z30 | [default-768.webp](../screenshots/owner/dashboard-analytics/default-768.webp) |
| 1440px | 3244px | none | sticky aside 256×900px top 0px zauto; sticky div 1184×64px top 0px z30 | [default-1440.webp](../screenshots/owner/dashboard-analytics/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/53 | aside @0/900 |
| nav "Quick navigation" @790/54 | nav "Dashboard" @120/366 |
| main @53/5284 | main @64/3180 |
| nav "Date range" @233/52 | nav "Date range" @207/48 |
| section "Totals" @386/238 | section "Totals" @292/146 |
| section "Guests" @2989/1186 | section "Guests" @1722/762 |
| section "Table orders" @4215/804 | section "Table orders" @2524/550 |

Text visible at 320 but not 1440: "9+", "unread)", "More".

Text visible at 1440 but not 320: "owner", "new", "Orders", "Loyalty", "Settings", "Page live", "PO".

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
| body | Caffé Praha Home Menu QR & NFC 9+ (13 un | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×5337 |
| main | Analytics Last 30 days · times in Asia/K | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 112px | none | 390×5284 |
| h1 | Analytics | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | Visitors per day | Plus Jakarta Sans 17px/23.375px 600 ls -0.425px (1440: 16px/22px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 316×23 |
| bodyText | Last 30 days · times in Asia/Karachi | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| mutedText | Last 30 days · times in Asia/Karachi | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| outlineButton | Download CSV | Inter 16px/24px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 12px | 8px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 165×44 |
| textLink | Loyalty → Results | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 336×41 |
| input |  | Inter 16px/24px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 108×24 |
| label | From | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 12px | 0px 12px | none | 134×56 |
| card | Today 7 days 30 days 90 days From To | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 8px | none | 350×138 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×53 |
| badge | 1 | Inter 13px/18px 700 (1440: 12px/16px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 3.35544e+07px | 0px | none | 24×24 |

Icons (lucide, rendered size, count at 390): layout-dashboard 24px ×1, utensils 24px ×1, qr-code 24px ×1, message-square-heart 24px ×1, ellipsis 24px ×1, download 16px ×1, arrow-right 16px ×2, calendar 16px ×1, qr-code 16px ×1, utensils 16px ×2, eye 16px ×1, wifi 16px ×1, star 16px ×1, navigation 16px ×1, phone 16px ×1, at-sign 16px ×1, calendar-clock 16px ×1, chevron-down 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 63x18 | "Mooko" | lazy |
| img | /logo/logo.svg |  | 0x0 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_72,h_72,g_auto/v1796484336/mooko/restaurants/d9b | 72x72 | 0x0 | "" (decorative) |  |
| svg |  |  | 316x200 | (none) |  |
| svg |  |  | 316x200 | (none) |  |
| svg |  |  | 316x200 | (none) |  |
| svg |  |  | 316x200 | (none) |  |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1; `section.rise.grid.grid-cols-2` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.07s; `ul.rise.mt-4.grid` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.14s. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (9); color, background-color, border-color, outline-color, text-d 0.2s cubic-bezier(0.4, 0, 0.2, 1) (5); background-color, color, box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1) (4); color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (2); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha

**main**

- Analytics
- Last 30 days · times in Asia/Karachi
- Download CSV
- Today
- 7 days
- 30 days
- 90 days
- From
- To
- Visitors
- 14
- QR & NFC scans
- 4
- Menu views
- 99
- Average rating
- 3.3 / 5
- No data from 21 Oct – 19 Nov yet, so changes against the previous period will show up later.
- Busiest day
- Fri 18 Dec · 10 visitors
- Most-used code
- Main QR · 4 scans
- Menu opens
- 190 per 100 page views
- Visitors per day
- Estimated number of phones and computers that opened your page, menu or a QR/NFC link each day. Guests with the same phone model on one Wi-Fi may count as one. A guest who comes back on another day counts again.
- 0
- 2
- 4
- 6
- 8
- 10
- 20 Nov
- 4 Dec
- 19 Dec
- 1
- Visitors per day: 14 visitors over 30 days, 1 on the last day. Use the data table below for every day.
- QR & NFC scans per day
- Times a Mooko QR code or NFC tag was opened.
- 0
- 1
- 2
- 3
- 4
- 20 Nov
- 4 Dec
- 19 Dec
- 0
- QR and NFC scans per day: 4 scans over 30 days, 0 on the last day. Use the data table below for every day.
- Top QR codes & NFC tags
- Scans per code in this period.
- Manage
- 1
- Main QR
- QR
- 4
- Feedback ratings
- 15 responses in this period.
- 3.3
- average
- 5 ★
- 4 (27%)
- 4 ★
- 3 (20%)
- 3 ★
- 3 (20%)
- 2 ★
- 3 (20%)
- 1 ★
- 2 (13%)
- Guest actions
- What guests did on your page in this period, with the change vs 21 Oct – 19 Nov.
- Page views
- Times your restaurant page was opened.
- 52
- Menu views
- Times your digital menu was opened.
- 99
- Wi-Fi shown
- Times a guest tapped Wi-Fi and saw the password.
- 0
- Google review taps
- Taps on your Google review button (we can't see whether a review was posted).
- 0
- Directions taps
- Taps on Directions or your address.
- 0
- Contact taps
- Taps on Call, WhatsApp, Website or email.
- 0
- Social taps
- Taps on your social media links.
- 0
- Daily table
- Guests
- Guests with a Mooko profile who opened your page or card, or got a stamp. Each guest counts once a day. Stamps and rewards are on Loyalty → Results.
- Today
- So far today at all branches.
- Guest visits
- 0
- Guest visits
- 0
- New guests
- 0
- Returning guests
- 0
- Guest visits per day
- At all branches.
- 0
- 1
- 2
- 3
- 4
- 20 Nov
- 4 Dec
- 19 Dec
- 0
- Guest visits per day: 0 visits over 30 days, 0 on the last day. Use the data table below for every day.
- Busiest times
- No guest visits in this period yet.
- Mon
- Tue
- Wed
- Thu
- Fri
- Sat
- Sun
- 12 am
- 6 am
- 12 pm
- 6 pm
- 11 pm
- Table orders
- Orders guests placed from a table tag at all branches. Revenue counts orders marked paid, without voided ones.
- Paid revenue
- PKR 0
- Paid orders
- 0
- Orders placed
- 0
- Paid orders per day
- Today so far: 0 paid · PKR 0
- 0
- 1
- 2
- 3
- 4
- 20 Nov
- 4 Dec
- 19 Dec
- 0
- Paid orders per day: 0 orders over 30 days, 0 on the last day. Use the data table below for every day.
- Top items
- Most ordered on paid orders in this period.
- No paid orders in this period yet.
- What the numbers mean
- Page numbers above are anonymous: no cookies, no names, and IP addresses are never stored. Guest numbers count only guests who chose a Mooko profile, and show counts, never people. Revenue counts only table orders placed in Mooko and marked paid at the counter, not your other sales.

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- manager
- PM
- Today · times in Asia/Karachi
- 90
- vs yesterday
- 100
- 43
- 16
- No scans in this period.
- Create a QR code
- No feedback in this period.
- Guest visits per day: 0 visits over 1 days, 0 on the last day.
- Paid orders per day: 0 orders over 1 days, 0 on the last day.
- Last 90 days · times in Asia/Karachi
- 3.2
- 23 Jun – 20 Sept
- 21 Sept
- 4 Nov
- Visitors per day: 14 visitors over 90 days, 1 on the last day.
- QR and NFC scans per day: 4 scans over 90 days, 0 on the last day.
- 25
- 24
- vs 23 Jun – 20 Sept
- Guest visits per day: 0 visits over 90 days, 0 on the last day.
- Paid orders per day: 0 orders over 90 days, 0 on the last day.
- 1 Dec – 10 Dec · times in Asia/Karachi
- 3.0
- 21 Nov – 30 Nov
- 1 Dec
- 5 Dec
- 10 Dec
- Visitors per day: 0 visitors over 10 days, 0 on the last day.
- QR and NFC scans per day: 0 scans over 10 days, 0 on the last day.
- vs 21 Nov – 30 Nov
- Guest visits per day: 0 visits over 10 days, 0 on the last day.
- Paid orders per day: 0 orders over 10 days, 0 on the last day.
- Those dates didn't work ("From" must be on or before "To"), so this shows the last 30 days.
- 19 Dec – 19 Dec · times in Asia/Karachi
- Showing 19 Dec – 19 Dec: a range can't go past today or cover more than 366 days.
- 18 Dec – 18 Dec
- 19 Jun
- Visitors per day: 14 visitors over 366 days, 1 on the last day.
- QR and NFC scans per day: 4 scans over 366 days, 0 on the last day.
- vs 18 Dec – 18 Dec
- Guest visits per day: 0 visits over 366 days, 0 on the last day.
- Paid orders per day: 0 orders over 366 days, 0 on the last day.
- Daily analytics for
- Last 30 days
- Day
- Scans
- Page
- Wi-Fi
- Reviews
- 18 Dec
- 44
- 51
- 17 Dec
- 16 Dec
- 15 Dec
- 14 Dec
- 13 Dec
- 12 Dec
- 11 Dec
- 9 Dec
- 8 Dec
- 7 Dec
- 6 Dec
- 3 Dec
- 2 Dec
- 30 Nov
- 29 Nov
- 28 Nov
- 27 Nov
- 26 Nov
- 25 Nov
- 24 Nov
- 23 Nov
- 22 Nov
- 21 Nov
- Spec Test Cafe

**aria-labels**: `a: Dashboard home`, `nav: Quick navigation`, `a: Dashboard home`, `nav: Dashboard`, `ul: Status`, `button: 13 new feedback`, `button: Account menu`, `nav: Date range`, `form: Custom date range`, `button: Apply dates`, `section: Totals`, `ul: Highlights`, `ul: Ratings distribution`, `div: Guest totals`, `div: Visits by weekday and hour`, `div: Order totals`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", ""

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Dashboard home | link | header | always | navigates to `/dashboard` | 63×18 | 92×24 |
| Home | link | other | always | navigates to `/dashboard` | 75×49 | 231×44 |
| Menu | link | other | always | navigates to `/dashboard/menu` | 75×49 | 231×44 |
| QR & NFC | link | other | always | navigates to `/dashboard/qr` | 75×49 | 231×44 |
| 9+ (13 unread) Feedback | link | other | always | navigates to `/dashboard/feedback` | 75×49 | hidden |
| More | button | other | always |  | 75×49 | hidden |
| Download CSV | link | main | always | `/api/analytics/export?range=` or `?from=&to=` | 165×44 | 151×44 |
| Today | link | main | always | preset link `?range=1\|7\|30\|90` | 78×44 | 73×40 |
| 7 days | link | main | always | preset link `?range=1\|7\|30\|90` | 78×44 | 76×40 |
| 30 days | link | main | always | preset link `?range=1\|7\|30\|90` | 78×44 | 86×40 |
| 90 days | link | main | always | preset link `?range=1\|7\|30\|90` | 78×44 | 86×40 |
| from | input (date) | main | always | custom range form (GET `from`, `to`) | 108×24 | 166×20 |
| to | input (date) | main | always | custom range form (GET `from`, `to`) | 108×24 | 166×20 |
| Apply dates | button | main | always | custom range form (GET `from`, `to`) | 48×48 | 48×48 |
| Manage | link | main | always | → `/dashboard/qr` | 101×40 | 97×32 |
| Daily table | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 348×48 | 1118×48 |
| Loyalty → Results | link | main | always | → `/dashboard/loyalty?tab=results` (text link in the Guests intro) | 336×41 | 120×17 |
| What the numbers mean | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 348×48 | 1118×48 |
| Feedback 13 new | link | other | 1440 only | navigates to `/dashboard/feedback` | hidden | 231×44 |
| Orders | link | other | 1440 only | navigates to `/dashboard/orders` | hidden | 231×44 |
| Analytics | link | other | 1440 only | navigates to `/dashboard/analytics` | hidden | 231×44 |
| Loyalty | link | other | 1440 only | navigates to `/dashboard/loyalty` | hidden | 231×44 |
| Settings | link | other | 1440 only | navigates to `/dashboard/settings` | hidden | 231×44 |
| Page live | link | other | 1440 only | navigates to `/b/cafe-praha` | hidden | 107×36 |
| 13 | button | other | 1440 only |  | hidden | 44×44 |
| PO | button | other | 1440 only |  | hidden | 44×44 |

Role required: owner or manager. Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

**Custom date range** (`aria-label="Custom date range"`, GET): `from` and `to` native date inputs (the headless browser showed US format "11/20/2026"; the format follows the browser's locale), submit "Apply dates" (icon button). Rules (`range.ts`): `from` after `to` → the last 30 days with "Those dates didn't work ("From" must be on or before "To"), so this shows the last 30 days."; a range past today or over 366 days is clamped with "Showing <label>: a range can't go past today or cover more than 366 days." (browser, states dates-reversed, range-too-long).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /dashboard/analytics | Analytics | [default-320.webp](../screenshots/owner/dashboard-analytics/default-320.webp), [default-390.webp](../screenshots/owner/dashboard-analytics/default-390.webp), [default-768.webp](../screenshots/owner/dashboard-analytics/default-768.webp), [default-1440.webp](../screenshots/owner/dashboard-analytics/default-1440.webp) |
| manager | 390, 1440 | 200 /dashboard/analytics | Analytics | [manager-390.webp](../screenshots/owner/dashboard-analytics/manager-390.webp), [manager-1440.webp](../screenshots/owner/dashboard-analytics/manager-1440.webp) |
| today | 390, 1440 | 200 /dashboard/analytics?range=1 | Analytics | [today-390.webp](../screenshots/owner/dashboard-analytics/today-390.webp), [today-1440.webp](../screenshots/owner/dashboard-analytics/today-1440.webp) |
| last-90-days | 390, 1440 | 200 /dashboard/analytics?range=90 | Analytics | [last-90-days-390.webp](../screenshots/owner/dashboard-analytics/last-90-days-390.webp), [last-90-days-1440.webp](../screenshots/owner/dashboard-analytics/last-90-days-1440.webp) |
| custom-range | 390, 1440 | 200 /dashboard/analytics?from=2026-12-01&to=2026-12-10 | Analytics | [custom-range-390.webp](../screenshots/owner/dashboard-analytics/custom-range-390.webp), [custom-range-1440.webp](../screenshots/owner/dashboard-analytics/custom-range-1440.webp) |
| dates-reversed | 390, 1440 | 200 /dashboard/analytics?from=2026-12-10&to=2026-12-01 | Analytics | [dates-reversed-390.webp](../screenshots/owner/dashboard-analytics/dates-reversed-390.webp), [dates-reversed-1440.webp](../screenshots/owner/dashboard-analytics/dates-reversed-1440.webp) |
| range-too-long | 390, 1440 | 200 /dashboard/analytics?from=2024-01-01&to=2026-12-19 | Analytics | [range-too-long-390.webp](../screenshots/owner/dashboard-analytics/range-too-long-390.webp), [range-too-long-1440.webp](../screenshots/owner/dashboard-analytics/range-too-long-1440.webp) |
| daily-table-open | 390, 1440 | 200 /dashboard/analytics | Analytics | [daily-table-open-390.webp](../screenshots/owner/dashboard-analytics/daily-table-open-390.webp), [daily-table-open-1440.webp](../screenshots/owner/dashboard-analytics/daily-table-open-1440.webp) |
| new-cafe | 320, 390, 1440 | 200 /dashboard/analytics | Analytics | [new-cafe-320.webp](../screenshots/owner/dashboard-analytics/new-cafe-320.webp), [new-cafe-390.webp](../screenshots/owner/dashboard-analytics/new-cafe-390.webp), [new-cafe-1440.webp](../screenshots/owner/dashboard-analytics/new-cafe-1440.webp) |
| flags-off | 390, 1440 | 200 /dashboard/analytics | Analytics | [flags-off-390.webp](../screenshots/owner/dashboard-analytics/flags-off-390.webp), [flags-off-1440.webp](../screenshots/owner/dashboard-analytics/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| last 30 days (default) | browser, all widths | browser |
| manager | identical (state manager) | browser |
| today | no per-day charts, no daily table; changes "vs yesterday" (state today) | browser |
| 90 days, custom range | states last-90-days, custom-range ("1 Dec – 10 Dec") | browser |
| reversed dates | notice, falls back to 30 days (state dates-reversed) | browser |
| range over 366 days | clamped to 19 Dec 2025 – 19 Dec 2026 but labelled "19 Dec – 19 Dec" (state range-too-long) | browser |
| daily table open | state daily-table-open | browser |
| new café, no data | zeros, "No data from … yet" (state new-cafe) | browser |
| flags off | no Guests and no Table orders sections (state flags-off) | browser |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Disclosure: Daily table

| Item | Value |
|---|---|
| Kind | `<details>` |
| Opened by | "Daily table" (ranges over one day) |
| Title | none |
| Text | a table Day, Visitors, Scans, Page, Menu, Wi-Fi, Reviews, Feedback, one row per day |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | owner and manager |
| Evidence | browser: [daily-table-open-390](../screenshots/owner/dashboard-analytics/daily-table-open-390.webp), [daily-table-open-1440](../screenshots/owner/dashboard-analytics/daily-table-open-1440.webp) |

#### Disclosure: What the numbers mean

| Item | Value |
|---|---|
| Kind | `<details>` (MetricGlossary) |
| Opened by | near the end of the page |
| Title | none |
| Text | each metric's label and definition from `src/features/analytics/metrics.ts` (e.g. "Visitors" — "Estimated number of phones and computers that opened your page, menu or a QR/NFC link each day. Guests with the same phone model on one Wi-Fi may count as one. A guest who comes back on another day counts again.") |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | owner and manager |
| Evidence | browser (closed, default); code |

#### Notice: range changed

| Item | Value |
|---|---|
| Kind | inline status line |
| Opened by | a custom range that was invalid or clamped |
| Title | none |
| Text | "Those dates didn't work ("From" must be on or before "To"), so this shows the last 30 days." / "Showing <label>: a range can't go past today or cover more than 366 days." |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | owner and manager |
| Evidence | browser: [dates-reversed-390](../screenshots/owner/dashboard-analytics/dates-reversed-390.webp), [dates-reversed-1440](../screenshots/owner/dashboard-analytics/dates-reversed-1440.webp), browser: [range-too-long-390](../screenshots/owner/dashboard-analytics/range-too-long-390.webp), [range-too-long-1440](../screenshots/owner/dashboard-analytics/range-too-long-1440.webp) |

## 9. Data in

`getAnalytics(restaurant, range)` over the anonymous page-event tables (visitors, scans, events per metric, feedback), the previous period of the same length, top codes; `getGuestSummary` (RPC `analytics_guest_summary`) and `getOrderNumbers` (RPC `analytics_order_summary`) read the V2 rollups `analytics_daily`, `analytics_hourly`, `analytics_item_daily` (`src/lib/engines/analytics/index.ts:113-174`). Those rollups are written by event handlers (`analytics_apply_event`) that run from the `/api/cron/tick` route.

## 10. Data out and side effects

Writes nothing. **CSV export** `GET /api/analytics/export?range=30` (owner, manager), browser (local): 200, `text/csv; charset=utf-8`, `attachment; filename="mooko-cafe-praha-analytics-2026-11-20-to-2026-12-19.csv"`, `Cache-Control: private, no-cache, no-store, must-revalidate, max-age=0`, UTF-8 BOM, CRLF. Header row: `Date,Visitors,QR & NFC scans,Page views,Menu views,Wi-Fi shown,Google review taps,Directions taps,Contact taps,Social taps,Feedback received`; one row per day then a `Total` row (30 days → 31 rows; `from=2026-12-01&to=2026-12-03` → 4). Guest and order numbers are not in the CSV. Anonymous: 307 → `/login?next=%2Fdashboard`.

## 11. Roles

Owner and manager: identical (browser, state manager). Staff-role members: `ForbiddenState` (code).

## 12. Accessibility

Heading order (390): h1 "Analytics" → h2 "Visitors per day" → h2 "QR & NFC scans per day" → h2 "Top QR codes & NFC tags" → h2 "Feedback ratings" → h2 "Guest actions" → h2 "Guests" → h2 "Today" → h2 "Guest visits per day" → h2 "Busiest times" → h2 "Table orders" → h2 "Paid orders per day" → h2 "Top items".

Landmarks: header, nav "Quick navigation", main, nav "Date range", section "Totals", section "Guests", section "Table orders".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Dashboard home | outline 1px #111111 @0.5 |
| 2 | a | Home | outline 1px #111111 @0.5 |
| 3 | a | Menu | outline 1px #111111 @0.5 |
| 4 | a | QR & NFC | outline 1px #111111 @0.5 |
| 5 | a | 9+ (13 unread) Feedback | outline 1px #111111 @0.5 |
| 6 | button | More | outline 1px #111111 @0.5 |
| 7 | a | Download CSV | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 8 | a | Today | outline 1px #111111 @0.5 |
| 9 | a | 7 days | outline 1px #111111 @0.5 |
| 10 | a | 30 days | outline 1px #111111 @0.5 |
| 11 | a | 90 days | outline 1px #111111 @0.5 |
| 12 | input | from | none |
| 13 | input | from | none |
| 14 | input | from | none |
| 15 | input | from | none |
| 16 | input | to | none |
| 17 | input | to | none |
| 18 | input | to | none |
| 19 | input | to | none |
| 20 | button | Apply dates | shadow #111111 @0.5 0px 0px 0px 3px, |
| 21 | svg |  | shadow #111111 0px 0px 0px 2px, |
| 22 | svg |  | shadow #111111 0px 0px 0px 2px, |
| 23 | a | Manage | shadow #111111 @0.5 0px 0px 0px 3px, |
| 24 | summary | Daily table | outline 1px #111111 @0.5 |
| 25 | a | Loyalty → Results | outline 1px #111111 @0.5 |
| 26 | svg |  | shadow #111111 0px 0px 0px 2px, |
| 27 | svg |  | shadow #111111 0px 0px 0px 2px, |
| 28 | summary | What the numbers mean | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.67 | yes | #6B6B6B (--muted-foreground) | #F0F0ED (soft / --muted) | 15px / 600 | Today | 3 |
| 4.67 | yes | #6B6B6B (--muted-foreground) | #F0F0ED (soft / --muted) | 13px / 400 | Guest visits | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Last 30 days · times in Asia/Karachi | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 400 | No data from 21 Oct – 19 Nov yet, so changes again | 2 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | Guests with a Mooko profile who opened your page o | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | Home | 6 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 600 | From | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | QR & NFC scans | 23 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 16px / 600 | / 5 | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | Busiest day | 22 |

Controls under 44px in either dimension at 390: "Dashboard home" 63×18, "from" 108×24, "to" 108×24, "Manage" 101×40, "Loyalty → Results" 336×41 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 1052 ms on p "No data from 21 Oct – 19 Nov yet, so changes against the pre"; 1440px 724 ms on div "Distinct phones or computers that opened your page, menu or".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0x1-mxt2pmfxx.js 49, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 2h_p25zfdgxet.js 24, 0r6457oxkpmpf.js 16.

## 14. Tests

`tests/e2e/analytics-settings.spec.ts`, `tests/unit/analytics-range.test.ts`, `tests/unit/analytics-csv.test.ts`, `tests/unit/analytics-engine.test.ts`, `supabase/tests/analytics_smoke.sql`.

## 15. Known issues and open questions

- A clamped custom range is labelled without years: `from=2024-01-01&to=2026-12-19` shows "19 Dec – 19 Dec" in the header and the notice ("Showing 19 Dec – 19 Dec: …"), which reads as one day while the page covers 366 days; the comparison line says "No data from 18 Dec – 18 Dec yet" (browser, state range-too-long; `range.ts:51`).
- Locally the Table orders section shows 0 paid orders and PKR 0 while the board has 2 paid orders: all 56 `order.placed` and 4 `order.paid` events are undelivered because no tick runs locally, so the rollups are empty. Open question: production shows the same until the tick schedule is switched on (browser, local database).
- "Menu opens" can exceed 100 per 100 page views ("190 per 100 page views") because menu views also come from QR codes that open the menu directly; the label reads as a share (browser, default).
- The analytics CSV is sent without `X-Robots-Tag: noindex`, unlike the feedback CSV (browser).
