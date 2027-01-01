# Feedback (owner dashboard)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/feedback` | owner | complete | 2026-12-19 | all V2 flags on (port 3100); no flag (V1); the flags-off build renders the same page (state flags-off) | local test owner and manager of Caffé Praha (Growth plan, active, 1 branch); local test owner of the new café "Spec Test Cafe" (created through `/register` and `/onboarding` for this step: Starter trial, no feedback, no stamp card) |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/feedback/page.tsx`; components `src/features/feedback/components/` (`feedback-card.tsx`, `mark-all-reviewed.tsx`, `feedback-alerts.tsx`, `feedback-more-menu.tsx`, `filter-menu`); actions `src/features/feedback/actions.ts`; export `src/app/api/feedback/export/route.ts`, `src/features/feedback/csv.ts` | code |
| Who can open it | owners, managers and dashboard members with the `staff` role (`getRestaurantAccess(["owner", "manager", "staff"])`, `page.tsx:104`); staff get a read-only view without contact details | code |
| Address state | everything is in the query string: `status` (new, reviewed, archived, all; default new), `rating` (all, low = 1–2, mid = 3, high = 4–5), `sort` (newest, oldest, lowest), `q` (up to 80 characters), `page` (1-1000); invalid values fall back to the defaults (filter schema) | code |
| Page size | 20 cards (`FEEDBACK_PAGE_SIZE`) | code |
| Title | "Feedback · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, must-revalidate, max-age=0 | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

The private inbox for guest feedback: read new messages, reply on WhatsApp, by phone or email, mark them reviewed or archive them, set email alerts, and export a CSV. Primary action: "Mark reviewed" on each new card.

|  |  |
|---|---|
| Arrives from | sidebar "Feedback" (with the unread count), the phone tab bar, Home "Open inbox", email alerts |
| Exits | "Reply on WhatsApp" (`wa.me`), "Call" (`tel:`), "Email" (`mailto:`), "Get more feedback" → `/dashboard/qr`, "Open the guest feedback form" → `/feedback/<slug>` (new tab) |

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
| Reply on WhatsApp | https://wa.me/<phone>?text=Hi%20Sana%2C%20thank%20you%20for%20your%20feedback%20for%20Caff%C3%A9%20Praha.%20 | main | new tab |
| Call | tel:<phone> | main |  |
| Email | mailto:guest1@example.test?subject=Your%20feedback%20for%20Caff%C3%A9%20Praha | main |  |
| Reply on WhatsApp | https://wa.me/<phone>?text=Hi%20Test%2C%20thank%20you%20for%20your%20feedback%20for%20Caff%C3%A9%20Praha.%20 | main | new tab |
| Call | tel:<phone> | main |  |
| Email | mailto:guest4@example.test?subject=Your%20feedback%20for%20Caff%C3%A9%20Praha | main |  |
| Reply on WhatsApp | https://wa.me/<phone>?text=Hi%20Test%2C%20thank%20you%20for%20your%20feedback%20for%20Caff%C3%A9%20Praha.%20 | main | new tab |
| Call | tel:<phone> | main |  |
| Reply on WhatsApp | https://wa.me/<phone>?text=Hi%20Test%2C%20thank%20you%20for%20your%20feedback%20for%20Caff%C3%A9%20Praha.%20 | main | new tab |
| Call | tel:<phone> | main |  |
| Email | mailto:guest13@example.test?subject=Your%20feedback%20for%20Caff%C3%A9%20Praha | main |  |
| Reply on WhatsApp | https://wa.me/<phone>?text=Hi%20Test%2C%20thank%20you%20for%20your%20feedback%20for%20Caff%C3%A9%20Praha.%20 | main | new tab |
| Call | tel:<phone> | main |  |
| Email | mailto:guest16@example.test?subject=Your%20feedback%20for%20Caff%C3%A9%20Praha | main |  |
| Reply on WhatsApp | https://wa.me/<phone>?text=Hi%20Test%2C%20thank%20you%20for%20your%20feedback%20for%20Caff%C3%A9%20Praha.%20 | main | new tab |
| Call | tel:<phone> | main |  |
| Reply on WhatsApp | https://wa.me/<phone>?text=Hi%20Test%2C%20thank%20you%20for%20your%20feedback%20for%20Caff%C3%A9%20Praha.%20 | main | new tab |
| Call | tel:<phone> | main |  |
| 9+ (13 unread) Feedback | /dashboard/feedback | other |  |

## 3. Layout

1. **Header**: h1 "Feedback", "Private messages from your guests. Never published." (staff: "… Read-only for staff."). Actions on the right (wrap under the text on phones; at 390px the ⋯ button drops to its own line): "Mark all read" (only when there is new feedback; screen-reader suffix " (<n> new)"), "Email alerts" with its state ("On", "Off" or "1–3 ★"), and ⋯ "More feedback actions".
2. **Summary** (black card, `aria-label="Summary"`): the 30-day average to one decimal in lime ("—" when there is none), stars, "<n> ratings · 30 days", and a 5-to-1 star breakdown with bars (lime for 3+, white for 1-2) and percentages (`aria-label="Ratings breakdown, last 30 days"`).
3. **Status tabs**: New (with the unread count), Reviewed, Archived, All — links, so each is a page load.
4. **Search and Filters**: a GET search form (`role=search`, placeholder "Search", label "Search comments", a clear X "Clear search" when a query is set) and a "Filters" menu.
5. **Cards** (one white grouped list on phones with hairlines; separate cards from 640px): the overall rating as a number and stars "out of 5", the received time ("18 Dec, 16:46"), badges "New" / "Archived" and "Needs attention" (red, ratings 1-2; the card gets a red left border), Food / Service / Vibe sub-ratings when given, "What stood out" chips (Food, Service, Vibe, Space), the comment, then a grey footer with the guest's name, phone and email and buttons "Reply on WhatsApp" / "Call" (phone given) and "Email" (email given), and on the right "Mark reviewed" (new) or "Mark as new" (reviewed, archived) and an archive icon button ("Archive").
6. **Pagination** (`aria-label="Pagination"`, more than 20 results): "Previous", "Page <n> of <m>", "Next".

Full-page screenshots at 320 and 390 show the fixed bottom tab bar part-way down the image: the bar is `position: fixed` and the screenshot stitches the whole page, so it lands where the first screen ended. On a phone it stays at the bottom of the screen.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 4661px | none | sticky header 320×53px top 0px z30; fixed nav "Quick navigation" 320×54px bottom 0px z30 | [default-320.webp](../screenshots/owner/dashboard-feedback/default-320.webp) |
| 390px | 4055px | none | sticky header 390×53px top 0px z30; fixed nav "Quick navigation" 390×54px bottom 0px z30 | [default-390.webp](../screenshots/owner/dashboard-feedback/default-390.webp) |
| 768px | 3644px | none | sticky header 768×53px top 0px z30; fixed nav "Quick navigation" 768×54px bottom 0px z30 | [default-768.webp](../screenshots/owner/dashboard-feedback/default-768.webp) |
| 1440px | 3509px | none | sticky aside 256×900px top 0px zauto; sticky div 1184×64px top 0px z30 | [default-1440.webp](../screenshots/owner/dashboard-feedback/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/53 | aside @0/900 |
| nav "Quick navigation" @790/54 | nav "Dashboard" @120/366 |
| main @53/4002 | main @64/3445 |
| section "Summary" @300/146 | section "Summary" @194/144 |

Text visible at 320 but not 1440: "9+", "unread)", "More".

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
| body | Caffé Praha Home Menu QR & NFC 9+ (13 un | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×4055 |
| main | Feedback Private messages from your gues | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 112px | none | 390×4002 |
| h1 | Feedback | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| bodyText | Private messages from your guests. Never | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| mutedText | Private messages from your guests. Never | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| primaryButton | New 13 | Inter 15px/22px 500 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 1px solid #111111 (brand black / --foreground) | 3.35544e+07px | 0px 14px | none | 85×36 |
| outlineButton | Mark all read (13 new) | Inter 15px/22px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 12px | 8px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 171×44 |
| input | Search comments | Inter 16px/24px 400 (1440: 14px/21px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #D4D4CE (--input) | 12px | 4px 44px 4px 36px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 229×44 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×53 |
| tab | New 13 | Inter 15px/22px 500 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 1px solid #111111 (brand black / --foreground) | 3.35544e+07px | 0px 14px | none | 85×36 |
| badge | New | Inter 13px/18px 500 (1440: 12px/16px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 1px solid #000000 @0 (transparent) | 3.35544e+07px | 2px 8px | none | 46×24 |

Icons (lucide, rendered size, count at 390): layout-dashboard 24px ×1, utensils 24px ×1, qr-code 24px ×1, message-square 24px ×1, ellipsis 24px ×1, check-check 16px ×1, bell 16px ×1, ellipsis 16px ×1, star 16px ×75, star 12px ×75, search 16px ×1, sliders-horizontal 16px ×1, chevron-down 16px ×1, message-circle 16px ×7, phone 16px ×7, check 16px ×13, archive 16px ×13, mail 16px ×4.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 63x18 | "Mooko" | lazy |
| img | /logo/logo.svg |  | 0x0 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_72,h_72,g_auto/v1796484336/mooko/restaurants/d9b | 72x72 | 0x0 | "" (decorative) |  |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1; `section.rise.mb-5` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.07s; `div.rise.mb-5.space-y-3` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.14s. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (53); color, background-color, border-color, outline-color, text-d 0.2s cubic-bezier(0.4, 0, 0.2, 1) (5); color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (5); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (19). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha

**main**

- Feedback
- Private messages from your guests. Never published.
- Mark all read
- (13 new)
- Email alerts
- On
- 3.3
- 15 ratings · 30 days
- 5
- 27%
- 4
- 20%
- 3
- 20%
- 2
- 20%
- 1
- 13%
- New
- 13
- Reviewed
- Archived
- All
- Filters
- 5
- out of 5
- 18 Dec, 16:46
- New
- Lovely chai, quick service.
- Sana
- <phone>
- Reply on WhatsApp
- Call
- Mark reviewed
- 2
- out of 5
- 17 Dec, 00:49
- New
- Needs attention
- Food
- Service
- Great coffee, friendly staff.
- Test Guest 01
- guest1@example.test
- Email
- Mark reviewed
- 5
- out of 5
- 11 Dec, 00:49
- New
- Food
- Food
- Service
- Burger was perfect.
- Test Guest 04
- <phone> · guest4@example.test
- Reply on WhatsApp
- Call
- Email
- Mark reviewed
- 1
- out of 5
- 9 Dec, 00:49
- New
- Needs attention
- Food
- Service
- Mark reviewed
- 4
- out of 5
- 3 Dec, 00:49
- New
- Food
- Food
- Service
- Waited too long for the bill.
- Test Guest 08
- <phone>
- Reply on WhatsApp
- Call
- Mark reviewed
- 5
- out of 5
- 1 Dec, 00:49
- New
- Service
- Lovely place to sit and work.
- Mark reviewed
- 3
- out of 5
- 25 Nov, 00:49
- New
- Food
- Service
- Tea was cold and service slow.
- Test Guest 12
- <phone>
- Reply on WhatsApp
- Call
- Mark reviewed
- 4
- out of 5
- 23 Nov, 00:49
- New
- Food
- Service
- Great coffee, friendly staff.
- Test Guest 13
- guest13@example.test
- Email
- Mark reviewed
- 2
- out of 5
- 17 Nov, 00:49
- New
- Needs attention
- Food
- Food
- Service
- Burger was perfect.
- Test Guest 16
- <phone> · guest16@example.test
- Reply on WhatsApp
- Call
- Email
- Mark reviewed
- 3
- out of 5
- 15 Nov, 00:49
- New
- Food
- Service
- Mark reviewed
- 1
- out of 5
- 9 Nov, 00:49
- New
- Needs attention
- Food
- Food
- Service
- Waited too long for the bill.
- Test Guest 20
- <phone>
- Reply on WhatsApp
- Call
- Mark reviewed
- 2
- out of 5
- 7 Nov, 00:49
- New
- Needs attention
- Service
- Lovely place to sit and work.
- Mark reviewed
- 5
- out of 5
- 1 Nov, 00:49
- New
- Food
- Service
- Tea was cold and service slow.
- Test Guest 24
- <phone>
- Reply on WhatsApp
- Call
- Mark reviewed

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- manager
- PM
- Spec Test Cafe
- You're all caught up
- When guests send feedback from your page, it appears here. Only you and your team can see it. Put th
- Get more feedback
- Free trial: 30 days left
- ST
- 15 Dec, 00:49
- Test Guest 02
- <phone>
- Mark as new
- 7 Dec, 00:49
- Test Guest 06
- <phone>
- 29 Nov, 00:49
- Test Guest 10
- <phone> · guest10@example.test
- 21 Nov, 00:49
- Test Guest 14
- <phone>
- 13 Nov, 00:49
- Test Guest 18
- <phone>
- 5 Nov, 00:49
- Test Guest 22
- <phone> · guest22@example.test
- 13 Dec, 00:49
- 5 Dec, 00:49
- Test Guest 07
- guest7@example.test
- 27 Nov, 00:49
- 19 Nov, 00:49
- 11 Nov, 00:49
- Test Guest 19
- guest19@example.test
- 3 Nov, 00:49
- Page
- of
- Next
- Previous
- Rating
- All ratings
- 1–2 ★
- 3 ★
- 4–5 ★
- Sort
- Newest first
- Oldest first
- Lowest rating first
- No comments match "zzzz"
- Try another filter or clear your search.
- Clear filters
- Emails go to every active owner and manager. New feedback always shows here.
- Email delivery isn't set up on this server yet, so nothing is sent for now. Your choices are still s
- Email me when guests send feedback
- Only for 1–3 star feedback
- Skip emails for 4 and 5 star feedback.
- Close
- Download CSV
- 13 messages with guest contact details
- Open the guest feedback form
- (opens in a new tab)

**aria-labels**: `a: Dashboard home`, `nav: Quick navigation`, `a: Dashboard home`, `nav: Dashboard`, `ul: Status`, `button: 13 new feedback`, `button: Account menu`, `button: More feedback actions`, `section: Summary`, `ul: Ratings breakdown, last 30 days`, `li: 5 stars: 4 guests`, `li: 4 stars: 3 guests`, `li: 3 stars: 3 guests`, `li: 2 stars: 3 guests`, `li: 1 stars: 2 guests`, `div: Feedback status`, `input: Search comments`, `button: Filters`, `span: Overall: 5 out of 5`, `button: Archive`, `span: Overall: 2 out of 5`, `span: Food: 3 out of 5`, `span: Service: 4 out of 5`, `button: Archive`, `span: Overall: 5 out of 5`, `span: Food: 1 out of 5`, `ul: What stood out`, `button: Archive`, `span: Overall: 1 out of 5`, `span: Food: 2 out of 5`, `span: Service: 3 out of 5`, `button: Archive`, `span: Overall: 4 out of 5`, `span: Food: 5 out of 5`, `ul: What stood out`, `button: Archive`, `span: Overall: 5 out of 5`, `span: Service: 2 out of 5`, `button: Archive`, `span: Overall: 3 out of 5`, `ul: What stood out`, `button: Archive`, `span: Overall: 4 out of 5`, `span: Food: 5 out of 5`, `span: Service: 1 out of 5`, `button: Archive`, `span: Overall: 2 out of 5`, `span: Food: 3 out of 5`, `ul: What stood out`, `button: Archive`, `span: Overall: 3 out of 5`, `span: Food: 4 out of 5`, `span: Service: 5 out of 5`, `button: Archive`, `span: Overall: 1 out of 5`, `span: Food: 2 out of 5`, `ul: What stood out`, `button: Archive`, `span: Overall: 2 out of 5`, `span: Service: 4 out of 5`, `button: Archive`, `span: Overall: 5 out of 5`, `ul: What stood out`, `button: Archive`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", ""

**Placeholders**: q: Search

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Dashboard home | link | header | always | navigates to `/dashboard` | 63×18 | 92×24 |
| Home | link | other | always | navigates to `/dashboard` | 75×49 | 231×44 |
| Menu | link | other | always | navigates to `/dashboard/menu` | 75×49 | 231×44 |
| QR & NFC | link | other | always | navigates to `/dashboard/qr` | 75×49 | 231×44 |
| 9+ (13 unread) Feedback | link | other | always | navigates to `/dashboard/feedback` | 75×49 | hidden |
| More | button | other | always |  | 75×49 | hidden |
| Mark all read (13 new) | button | main | always | `markAllFeedbackReviewed` → every new row becomes reviewed; toast "Marked <n> as reviewed." ("Nothing new to mark." when none) | 171×44 | 138×44 |
| Email alerts On | button | main | always | opens the "Email alerts" sheet | 171×44 | 170×44 |
| More feedback actions | button | main | always | opens the ⋯ menu (Download CSV, Open the guest feedback form) | 44×44 | 44×44 |
| New 13 | tab | main | always | status tab link (`?status=`) | 85×36 | 82×36 |
| Reviewed | tab | main | always | status tab link (`?status=`) | 99×36 | 95×36 |
| Archived | tab | main | always | status tab link (`?status=`) | 94×36 | 90×36 |
| All | tab | main | always | status tab link (`?status=`) | 48×36 | 47×36 |
| Search comments | input (search) | main | always | GET `?q=` keeping status, rating and sort | 229×44 | 1002×44 |
| Filters | button | main | always | opens the Rating / Sort menu | 113×44 | 110×44 |
| Reply on WhatsApp | link | main | always | `https://wa.me/<number>?text=Hi <first name>…` (new tab) | 187×40 | 177×36 |
| Call | link | main | always | `tel:<phone>` | 72×40 | 70×36 |
| Mark reviewed | button | main | always | `setFeedbackStatus` reviewed → "Marked as reviewed." | 149×40 | 142×36 |
| Archive | button | main | always | `setFeedbackStatus` archived → "Archived." | 40×40 | 36×36 |
| Email | link | main | always | `mailto:<email>?subject=Your feedback for <restaurant>` | 83×40 | 80×36 |
| Reply on WhatsApp | link | main | always | `https://wa.me/<number>?text=Hi <first name>…` (new tab) | 187×40 | 177×36 |
| Call | link | main | always | `tel:<phone>` | 72×40 | 70×36 |
| Email | link | main | always | `mailto:<email>?subject=Your feedback for <restaurant>` | 83×40 | 80×36 |
| Reply on WhatsApp | link | main | always | `https://wa.me/<number>?text=Hi <first name>…` (new tab) | 187×40 | 177×36 |
| Call | link | main | always | `tel:<phone>` | 72×40 | 70×36 |
| Reply on WhatsApp | link | main | always | `https://wa.me/<number>?text=Hi <first name>…` (new tab) | 187×40 | 177×36 |
| Call | link | main | always | `tel:<phone>` | 72×40 | 70×36 |
| Email | link | main | always | `mailto:<email>?subject=Your feedback for <restaurant>` | 83×40 | 80×36 |
| Reply on WhatsApp | link | main | always | `https://wa.me/<number>?text=Hi <first name>…` (new tab) | 187×40 | 177×36 |
| Call | link | main | always | `tel:<phone>` | 72×40 | 70×36 |
| Email | link | main | always | `mailto:<email>?subject=Your feedback for <restaurant>` | 83×40 | 80×36 |
| Reply on WhatsApp | link | main | always | `https://wa.me/<number>?text=Hi <first name>…` (new tab) | 187×40 | 177×36 |
| Call | link | main | always | `tel:<phone>` | 72×40 | 70×36 |
| Reply on WhatsApp | link | main | always | `https://wa.me/<number>?text=Hi <first name>…` (new tab) | 187×40 | 177×36 |
| Call | link | main | always | `tel:<phone>` | 72×40 | 70×36 |
| Feedback 13 new | link | other | 1440 only | navigates to `/dashboard/feedback` | hidden | 231×44 |
| Orders | link | other | 1440 only | navigates to `/dashboard/orders` | hidden | 231×44 |
| Analytics | link | other | 1440 only | navigates to `/dashboard/analytics` | hidden | 231×44 |
| Loyalty | link | other | 1440 only | navigates to `/dashboard/loyalty` | hidden | 231×44 |
| Settings | link | other | 1440 only | navigates to `/dashboard/settings` | hidden | 231×44 |
| Page live | link | other | 1440 only | navigates to `/b/cafe-praha` | hidden | 107×36 |
| 13 | button | other | 1440 only |  | hidden | 44×44 |
| PO | button | other | 1440 only |  | hidden | 44×44 |

Role required: owner or manager (staff see no triage buttons, no alerts and no export). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

**Search** (`<form role="search" action="/dashboard/feedback">`): one field `q`, type search, `maxLength=80`, label "Search comments"; hidden `status`, `rating`, `sort` when not default (`page.tsx:223-249`). Works without JavaScript. Matching is on the comment (browser: "coffee" found the four "Great coffee, friendly staff." cards).

**Email alerts** (sheet): two switches saved at once through `saveFeedbackAlerts` (`src/features/settings/actions`), toast "Saved." or the error. See the overlay entry.

**Export**: a plain link (see the ⋯ menu entry and Data out).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /dashboard/feedback | Feedback | [default-320.webp](../screenshots/owner/dashboard-feedback/default-320.webp), [default-390.webp](../screenshots/owner/dashboard-feedback/default-390.webp), [default-768.webp](../screenshots/owner/dashboard-feedback/default-768.webp), [default-1440.webp](../screenshots/owner/dashboard-feedback/default-1440.webp) |
| manager | 390, 1440 | 200 /dashboard/feedback | Feedback | [manager-390.webp](../screenshots/owner/dashboard-feedback/manager-390.webp), [manager-1440.webp](../screenshots/owner/dashboard-feedback/manager-1440.webp) |
| empty | 320, 390, 1440 | 200 /dashboard/feedback | Feedback | [empty-320.webp](../screenshots/owner/dashboard-feedback/empty-320.webp), [empty-390.webp](../screenshots/owner/dashboard-feedback/empty-390.webp), [empty-1440.webp](../screenshots/owner/dashboard-feedback/empty-1440.webp) |
| tab-reviewed | 390, 1440 | 200 /dashboard/feedback?status=reviewed | Feedback | [tab-reviewed-390.webp](../screenshots/owner/dashboard-feedback/tab-reviewed-390.webp), [tab-reviewed-1440.webp](../screenshots/owner/dashboard-feedback/tab-reviewed-1440.webp) |
| tab-archived | 390, 1440 | 200 /dashboard/feedback?status=archived | Feedback | [tab-archived-390.webp](../screenshots/owner/dashboard-feedback/tab-archived-390.webp), [tab-archived-1440.webp](../screenshots/owner/dashboard-feedback/tab-archived-1440.webp) |
| tab-all | 390, 1440 | 200 /dashboard/feedback?status=all | Feedback | [tab-all-390.webp](../screenshots/owner/dashboard-feedback/tab-all-390.webp), [tab-all-1440.webp](../screenshots/owner/dashboard-feedback/tab-all-1440.webp) |
| page-2 | 390, 1440 | 200 /dashboard/feedback?status=all&page=2 | Feedback | [page-2-390.webp](../screenshots/owner/dashboard-feedback/page-2-390.webp), [page-2-1440.webp](../screenshots/owner/dashboard-feedback/page-2-1440.webp) |
| filters-menu | 390, 1440 | 200 /dashboard/feedback | Feedback | [filters-menu-390.webp](../screenshots/owner/dashboard-feedback/filters-menu-390.webp), [filters-menu-1440.webp](../screenshots/owner/dashboard-feedback/filters-menu-1440.webp) |
| low-ratings | 390, 1440 | 200 /dashboard/feedback?status=all&rating=low | Feedback | [low-ratings-390.webp](../screenshots/owner/dashboard-feedback/low-ratings-390.webp), [low-ratings-1440.webp](../screenshots/owner/dashboard-feedback/low-ratings-1440.webp) |
| lowest-first | 390, 1440 | 200 /dashboard/feedback?status=all&sort=lowest | Feedback | [lowest-first-390.webp](../screenshots/owner/dashboard-feedback/lowest-first-390.webp), [lowest-first-1440.webp](../screenshots/owner/dashboard-feedback/lowest-first-1440.webp) |
| search | 390, 1440 | 200 /dashboard/feedback?status=all&q=coffee | Feedback | [search-390.webp](../screenshots/owner/dashboard-feedback/search-390.webp), [search-1440.webp](../screenshots/owner/dashboard-feedback/search-1440.webp) |
| search-no-match | 390, 1440 | 200 /dashboard/feedback?status=all&q=zzzz | Feedback | [search-no-match-390.webp](../screenshots/owner/dashboard-feedback/search-no-match-390.webp), [search-no-match-1440.webp](../screenshots/owner/dashboard-feedback/search-no-match-1440.webp) |
| alerts-sheet | 390, 1440 | 200 /dashboard/feedback | Feedback | [alerts-sheet-390.webp](../screenshots/owner/dashboard-feedback/alerts-sheet-390.webp), [alerts-sheet-1440.webp](../screenshots/owner/dashboard-feedback/alerts-sheet-1440.webp) |
| more-menu | 390, 1440 | 200 /dashboard/feedback | Feedback | [more-menu-390.webp](../screenshots/owner/dashboard-feedback/more-menu-390.webp), [more-menu-1440.webp](../screenshots/owner/dashboard-feedback/more-menu-1440.webp) |
| flags-off | 390, 1440 | 200 /dashboard/feedback | Feedback | [flags-off-390.webp](../screenshots/owner/dashboard-feedback/flags-off-390.webp), [flags-off-1440.webp](../screenshots/owner/dashboard-feedback/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| new tab (default) | 13 new cards, newest first (browser) | browser |
| manager | identical to the owner, with triage, alerts and export (state manager) | browser |
| reviewed / archived / all tabs | states tab-reviewed, tab-archived, tab-all | browser |
| page 2 | "Previous", "Page 2 of 2" (state page-2) | browser |
| rating filter 1–2 ★ | only red-bordered "Needs attention" cards (state low-ratings) | browser |
| lowest rating first | state lowest-first | browser |
| search | `?q=coffee` (state search); no match: "No comments match "zzzz"" / "Try another filter or clear your search." / "Clear filters" (state search-no-match) | browser |
| no feedback at all (new café) | summary "—", "0 ratings · 30 days", 0% bars; "You're all caught up" with the no-feedback body and "Get more feedback" (state empty) | browser |
| new tab empty, older feedback exists | "You're all caught up" / "No new feedback to read. Earlier messages are under Reviewed. More guests reply when the QR code is on the table." / "See reviewed feedback" + "Get more feedback" (not rendered) | code `page.tsx:289-317` |
| filtered tab empty | "No feedback here" / "Try another filter or clear your search." / "Clear filters" | code |
| menus and sheet open | states filters-menu, more-menu, alerts-sheet | browser |
| staff-role member | read-only: no contact details, no triage, no alerts, no export, description "… Read-only for staff." (not rendered: no local dashboard member has the staff role) | code |
| flags off | same page (state flags-off) | browser |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Tabs: New / Reviewed / Archived / All

| Item | Value |
|---|---|
| Kind | status tabs (links) |
| Opened by | under the summary |
| Title | none |
| Text | "New <n>" (count only when there is new feedback), "Reviewed", "Archived", "All" |
| Fields | none |
| Buttons | none |
| Result | page load with `?status=`; the list is the tab panel |
| Roles | owner and manager |
| Evidence | browser: [tab-reviewed-390](../screenshots/owner/dashboard-feedback/tab-reviewed-390.webp), [tab-reviewed-1440](../screenshots/owner/dashboard-feedback/tab-reviewed-1440.webp), browser: [tab-archived-390](../screenshots/owner/dashboard-feedback/tab-archived-390.webp), [tab-archived-1440](../screenshots/owner/dashboard-feedback/tab-archived-1440.webp), browser: [tab-all-390](../screenshots/owner/dashboard-feedback/tab-all-390.webp), [tab-all-1440](../screenshots/owner/dashboard-feedback/tab-all-1440.webp) |

#### Menu: Filters

| Item | Value |
|---|---|
| Kind | dropdown menu of links |
| Opened by | "Filters" |
| Title | none |
| Text | group "Rating": All ratings; 1–2 ★; 3 ★; 4–5 ★. Group "Sort": Newest first; Oldest first; Lowest rating first. The active ones have a check mark. |
| Fields | none |
| Buttons | none |
| Result | page load with `?rating=` / `?sort=` (other filters kept) |
| Roles | owner and manager |
| Evidence | browser: [filters-menu-390](../screenshots/owner/dashboard-feedback/filters-menu-390.webp), [filters-menu-1440](../screenshots/owner/dashboard-feedback/filters-menu-1440.webp); code `page.tsx:250-274` |

#### Menu: More feedback actions

| Item | Value |
|---|---|
| Kind | dropdown menu |
| Opened by | ⋯ (`aria-label="More feedback actions"`) |
| Title | none |
| Text | "Download CSV" (or "Download CSV (first 10,000)"; screen-reader note "<n> messages with guest contact details"); "Open the guest feedback form" (only when the page is live) |
| Fields | none |
| Buttons | none |
| Result | a CSV download, or `/feedback/<slug>` in a new tab |
| Roles | owner and manager |
| Evidence | browser: [more-menu-390](../screenshots/owner/dashboard-feedback/more-menu-390.webp), [more-menu-1440](../screenshots/owner/dashboard-feedback/more-menu-1440.webp) |

#### Sheet: Email alerts

| Item | Value |
|---|---|
| Kind | bottom sheet (max 512px wide, rounded top) |
| Opened by | "Email alerts" |
| Title | "Email alerts" |
| Text | "Emails go to every active owner and manager. New feedback always shows here."; when email is not configured, an amber note "Email delivery isn't set up on this server yet, so nothing is sent for now. Your choices are still saved." |
| Fields | switch "Email me when guests send feedback"; switch "Only for 1–3 star feedback" — "Skip emails for 4 and 5 star feedback." (when the first is off: "Turn on feedback emails to use this.", disabled) |
| Buttons | close (X) |
| Result | each switch saves at once; toast "Saved." |
| Roles | owner and manager |
| Evidence | browser: [alerts-sheet-390](../screenshots/owner/dashboard-feedback/alerts-sheet-390.webp), [alerts-sheet-1440](../screenshots/owner/dashboard-feedback/alerts-sheet-1440.webp) |

## 9. Data in

`getFeedbackSummary` (30-day average, distribution, count, unread; `feedback` table), `getFeedbackPage(filter)` (20 rows), alert preferences for owners and managers, restaurant (slug, live state for the form link) (`src/features/feedback/queries.ts`). Feedback rows are invented: 24 local rows for Caffé Praha named "Test Guest 01"–"24" with `+92300000…` phones and `@example.test` emails (tag `session_hash = 'spec-seed-8b'`), plus one earlier invented row ("Sana").

## 10. Data out and side effects

- Status changes: `setFeedbackStatus` and `markAllFeedbackReviewed` update `feedback.status` and `reviewed_at` (`actions.ts:13-48`); owners and managers only ("You don't have permission to manage feedback.").
- Alerts: `saveFeedbackAlerts` stores the two preferences; new feedback then emails every active owner and manager (`notifyNewFeedback`, `src/features/feedback/notify.ts`). No email is sent locally (`RESEND_API_KEY` unset).
- **CSV export** `GET /api/feedback/export?status=&rating=&sort=&q=` (owner, manager): browser (local, owner): 200, `text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="mooko-cafe-praha-feedback-all-2026-12-19.csv"`, `Cache-Control: private, no-cache, no-store, must-revalidate, max-age=0`, `X-Robots-Tag: noindex`, UTF-8 BOM, CRLF line ends. Header row: `Received,Status,Overall,Food,Service,Atmosphere,What stood out,Comment,Name,Phone,Email,Photo,Reviewed`. `status=all` gave 25 rows; a manager with `status=new&rating=low` got 5 rows. Times in the restaurant's time zone; Pakistani phones in local form (leading 0, a space after the 4-digit prefix); text cells that start with `= + - @` are neutralised (`csvText`); at most 10,000 rows (the menu then says "Download CSV (first 10,000)"). 20 downloads per hour per user (429 "Too many downloads. Try again in an hour.", `Retry-After: 3600`); 403 "Forbidden" for other roles, 404 "Not found" without a restaurant (code). Anonymous: 307 → `/login?next=%2Fdashboard` (browser).

## 11. Roles

Owner and manager: identical (browser, state manager). Staff-role member: read-only list without contact details (code). Export, alerts and triage are owner/manager only, in the UI and again in the actions and the export route.

## 12. Accessibility

Heading order (390): h1 "Feedback".

Landmarks: header, nav "Quick navigation", main, section "Summary".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Dashboard home | outline 1px #111111 @0.5 |
| 2 | a | Home | outline 1px #111111 @0.5 |
| 3 | a | Menu | outline 1px #111111 @0.5 |
| 4 | a | QR & NFC | outline 1px #111111 @0.5 |
| 5 | a | 9+ (13 unread) Feedback | outline 1px #111111 @0.5 |
| 6 | button | More | outline 1px #111111 @0.5 |
| 7 | button | Mark all read (13 new) | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 8 | button | Email alerts On | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 9 | button | More feedback actions | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 10 | button | New 13 | outline 2px #111111 |
| 11 | input | Search comments | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 12 | button | Filters | shadow #111111 0px 0px 0px 2px, |
| 13 | a | Reply on WhatsApp | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 14 | a | Call | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 15 | button | Mark reviewed | shadow #111111 @0.5 0px 0px 0px 3px, |
| 16 | button | Archive | shadow #111111 @0.5 0px 0px 0px 3px, |
| 17 | a | Email | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 18 | button | Mark reviewed | shadow #111111 @0.5 0px 0px 0px 3px, |
| 19 | button | Archive | shadow #111111 @0.5 0px 0px 0px 3px, |
| 20 | a | Reply on WhatsApp | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 21 | a | Call | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 22 | a | Email | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 23 | button | Mark reviewed | shadow #111111 @0.5 0px 0px 0px 3px, |
| 24 | button | Archive | shadow #111111 @0.5 0px 0px 0px 3px, |
| 25 | button | Mark reviewed | shadow #111111 @0.5 0px 0px 0px 3px, |
| 26 | button | Archive | shadow #111111 @0.5 0px 0px 0px 3px, |
| 27 | a | Reply on WhatsApp | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 28 | a | Call | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 29 | button | Mark reviewed | shadow #111111 @0.5 0px 0px 0px 3px, |
| 30 | button | Archive | shadow #111111 @0.5 0px 0px 0px 3px, |
| 31 | button | Mark reviewed | shadow #111111 @0.5 0px 0px 0px 3px, |
| 32 | button | Archive | shadow #111111 @0.5 0px 0px 0px 3px, |
| 33 | a | Reply on WhatsApp | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 34 | a | Call | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 35 | button | Mark reviewed | shadow #111111 @0.5 0px 0px 0px 3px, |
| 36 | button | Archive | shadow #111111 @0.5 0px 0px 0px 3px, |
| 37 | a | Email | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 38 | button | Mark reviewed | shadow #111111 @0.5 0px 0px 0px 3px, |
| 39 | button | Archive | shadow #111111 @0.5 0px 0px 0px 3px, |
| 40 | a | Reply on WhatsApp | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 41 | a | Call | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 42 | a | Email | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 43 | button | Mark reviewed | shadow #111111 @0.5 0px 0px 0px 3px, |
| 44 | button | Archive | shadow #111111 @0.5 0px 0px 0px 3px, |
| 45 | button | Mark reviewed | shadow #111111 @0.5 0px 0px 0px 3px, |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Private messages from your guests. Never published | 1 |
| 5.06 | yes | #6B6B6B (--muted-foreground) | #F9F9F8 (hard-coded) | 13px / 400 | <phone> | 9 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | Home | 4 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 600 | On | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | out of 5 | 40 |
| 5.87 | yes | #C10007 (hard-coded) | #FEF2F2 (hard-coded) | 13px / 500 | Needs attention | 5 |
| 7.2 | yes | #A0A0A0 (hard-coded) | #111111 (brand black / --foreground) | 13px / 400 | 15 ratings · 30 days | 1 |
| 10.74 | yes | #C3C3C3 (hard-coded) | #111111 (brand black / --foreground) | 13px / 500 | 13 | 1 |
| 14.8 | yes | #C7F36B (brand lime) | #111111 (brand black / --foreground) | 48px / 800 | 3.3 | 1 |
| 14.8 | yes | #C7F36B (brand lime) | #111111 (brand black / --foreground) | 13px / 600 | Food | 12 |

Controls under 44px in either dimension at 390: "Dashboard home" 63×18, "New 13" 85×36, "Reviewed" 99×36, "Archived" 94×36, "All" 48×36, "Reply on WhatsApp" 187×40, "Call" 72×40, "Mark reviewed" 149×40, "Archive" 40×40, "Email" 83×40, "Mark reviewed" 149×40, "Archive" 40×40, "Reply on WhatsApp" 187×40, "Call" 72×40, "Email" 83×40, "Mark reviewed" 149×40, "Archive" 40×40, "Mark reviewed" 149×40, "Archive" 40×40, "Reply on WhatsApp" 187×40, "Call" 72×40, "Mark reviewed" 149×40, "Archive" 40×40, "Mark reviewed" 149×40, "Archive" 40×40, "Reply on WhatsApp" 187×40, "Call" 72×40, "Mark reviewed" 149×40, "Archive" 40×40, "Email" 83×40, "Mark reviewed" 149×40, "Archive" 40×40, "Reply on WhatsApp" 187×40, "Call" 72×40, "Email" 83×40, "Mark reviewed" 149×40, "Archive" 40×40, "Mark reviewed" 149×40, "Archive" 40×40, "Reply on WhatsApp" 187×40, "Call" 72×40, "Mark reviewed" 149×40, "Archive" 40×40, "Mark reviewed" 149×40, "Archive" 40×40, "Reply on WhatsApp" 187×40, "Call" 72×40, "Mark reviewed" 149×40, "Archive" 40×40 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 652 ms on p "Private messages from your guests. Never published."; 1440px 336 ms on p "Private messages from your guests. Never published.".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 0r6457oxkpmpf.js 16, 3l7xyu20gtf0k.js 13, 2cx_0_gug3yww.js 11.

## 14. Tests

`tests/e2e/feedback.spec.ts`, `tests/unit/feedback-csv.test.ts`, `tests/unit/feedback-schema.test.ts`, `tests/unit/feedback-alerts.test.ts`.

## 15. Known issues and open questions

- A café with no feedback at all shows the title "You're all caught up" over the body "When guests send feedback from your page, it appears here. …": the title and the body describe two different situations (browser, state empty; `page.tsx:289-300`).
- "Mark all read" (button) and "Marked <n> as reviewed." (toast) and "Mark reviewed" (cards) use two words for the same status (browser, code).
- "Mark all read" asks for no confirmation and has no undo, although it changes every new message at once (code `mark-all-reviewed.tsx`).
- The export filename names the status but not the rating filter or the search (`…-feedback-new-<date>.csv` for `status=new&rating=low`, browser).
- The Email alerts button says "On" on a server where email is not set up; only the sheet says "Email delivery isn't set up on this server yet, so nothing is sent for now." (browser, state alerts-sheet).
