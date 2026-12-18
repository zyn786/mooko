# Café page (guest profile)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/b/[slug]` | customer | complete | 2026-12-18 | all V2 flags on (port 3100) | anonymous guest; member (customer cookie) for one state |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/b/[slug]/page.tsx`; café 404 `src/app/b/[slug]/not-found.tsx`; social image `opengraph-image.tsx` (name + QR card) | code |
| Who can open it | anyone | code |
| Gate | see States (missing → 404 content, lapsed → `/unavailable`) | code |
| Flags | `V2_LOYALTY` adds the stamp-card teaser when the café runs a programme (`page.tsx:59-60, 216-218`); flags-off build is 110px shorter at 390 (no teaser) | code, browser |
| Redirects in | QR/NFC scans `/t/<code>` and `/b/<slug>/<code>` (302) when the code's destination is the profile | code `src/features/access-points/scan.ts:59` |
| Metadata | `buildRestaurantMetadata` (name, description ≤160); inactive cafés get title "Mooko" and noindex (`page.tsx:33-40`) | code |
| Title | "Caffé Praha · Mooko" | browser |
| Description | "Experience European café culture at Caffè Praha, Islamabad. Enjoy great coffee, delicious food, and a welcoming atmosphere." | browser |
| Canonical | https://www.mooko.app/b/cafe-praha | browser |
| Robots | none (indexable) | browser |
| Social image | https://www.mooko.app/b/cafe-praha/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | SAMEORIGIN / CSP frame-ancestors 'self' | browser |

## 2. Purpose and journey

Give a guest who scanned a code everything about the café in one screen: menu, Wi-Fi, directions, feedback, reviews, hours, contact, socials. Primary action: open the menu.

|  |  |
|---|---|
| Arrives from | QR/NFC scan redirect, shared links, Google |
| Exits | menu `/b/<slug>/menu`, feedback sheet (or `/feedback/<slug>` without JS), Google review link, maps, socials (new tab), `tel:`/`mailto:`, stamp card `/me/card/<slug>` (V2), "Powered by Mooko" → `/` |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| WhatsApp | https://wa.me/… | header | new tab |
| Instagram | https://www.instagram.com/… | header | new tab |
| Facebook | https://www.facebook.com/… | header | new tab |
| YouTube | https://www.youtube.com/… | header | new tab |
| GOOD EVENING 👋 · EVENING BITES Explore the menu 106 dishes · 17 categ | /b/cafe-praha/menu | main |  |
| Loyalty card After 8 visits: Free cappuccino | /me/card/cafe-praha | main |  |
| See all | /b/cafe-praha/menu | main |  |
| Scrambled Eggs with Mushroom & Truffle Oil Toasted bread, scrambled eg | /b/cafe-praha/menu | main |  |
| Salmon on Toast Smoked salmon, apple and celery slaw, toasted bread, c | /b/cafe-praha/menu | main |  |
| Nashville Chicken Tenders 4 chicken fingers in a signature flavour, se | /b/cafe-praha/menu | main |  |
| Praha's Caesar Mixed greens, grilled chicken, croutons, parmesan chees | /b/cafe-praha/menu | main |  |
| Crispy Beef Bowl Crispy beef tossed in home-made sauce, served with ga | /b/cafe-praha/menu | main |  |
| Praha BeefSmash Smashed beef patty burger. PKR 2,095 Burger | /b/cafe-praha/menu | main |  |
| Powered by | / | footer |  |

## 3. Layout

Top to bottom (`page.tsx:134-287`): **identity card** (dark header #profile-header: cover photo or a lime/black gradient backdrop, open-status pill and share button over it, 64px logo badge or initials, h1 name (2 lines max), meta line "★ 4.8 (12) · Café · City", description (4 lines max), socials row of 44px icon buttons with WhatsApp first); **menu card** `MenuHero` (up to 3 dish thumbnails, dish and category counts) when any category has items; **Quick actions** dock in fixed order Wi-Fi, Directions, Feedback, Reviews (each left out when unavailable); **loyalty teaser** (V2); **Featured menu** row (up to 6 featured items, snap-scroll on phones, 2-column grid from 768px); **info accordions** (Opening hours, Contact, Our branches; native `<details>`); footer "Powered by Mooko". From 1024px the identity card is pinned on the left (`lg:sticky lg:top-6`, 352px column, 416px from 1280px) and the rest sits on the right. From 640px the page is a rounded bordered card on the page background. `CompactTitleBar` slides in a compact name bar after the identity card scrolls away; `SwipeNav` lets a left swipe open the menu.

**Scan intro** (`src/components/scan-intro.tsx`): first visit of a browser session (`sessionStorage` `mooko-intro`): a black overlay with "Welcome to" and the café name, at least 1.9 s and at most 3 s, until the top of the page is decoded; skipped on repeat visits (state scan-intro shows it at 500 ms).

**Block visibility rules** (`section_visibility`, all default on, `src/features/public-page/schemas.ts`):

| Block | Shown when | Source |
|---|---|---|
| Menu card, Featured menu, swipe to menu | `menu` on and at least one category with items; Featured only with featured items | `page.tsx:58-64, 193-224` |
| Wi-Fi tile | `wifi` on and the café has Wi-Fi saved | `page.tsx:98` |
| Directions tile | `contact` on and an address, city or Google Maps link | `page.tsx:88-89, 99-108` |
| Feedback tile | `feedback` on | `page.tsx:109-117` |
| Reviews tile | `reviews` on and a Google review link; hint shows the average rating or "Google" | `page.tsx:118-127` |
| Rating in the meta line | `rating` on and at least one rating (RPC `restaurant_public_rating`) | `page.tsx:291-315` |
| Opening hours accordion and status pill | `hours` on and any hours saved | `page.tsx:130, 162, 230-238` |
| Contact accordion | `contact` on and phone, email or website | `page.tsx:72-87, 240-248` |
| Our branches | `branches` on and branches other than the default | `page.tsx:131, 250-276` |
| Socials row | `socials` on and links saved; WhatsApp first | `page.tsx:324-347` |
| Stamp-card teaser | `V2_LOYALTY` on and an active programme | `page.tsx:60, 216-218` |
| Table chip | not on this page: the "Ordering for <table> · pay at the counter" chip is on the table-order page (`o-code.md`) | code |

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 1355px | none | none | [default-320.webp](../screenshots/customer/b-slug/default-320.webp) |
| 390px | 1323px | none | none | [default-390.webp](../screenshots/customer/b-slug/default-390.webp) |
| 768px | 1933px | none | none | [default-768.webp](../screenshots/customer/b-slug/default-768.webp) |
| 1440px | 1467px | none | sticky header 416×414px top 57px zauto | [default-1440.webp](../screenshots/customer/b-slug/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| main @0/1323 | main @0/1467 |
| header #profile-header @16/382 | header #profile-header @57/414 |
| section "Menu" @414/92 | section "Menu" @57/92 |
| nav "Quick actions" @522/122 | nav "Quick actions" @169/121 |
| section "Featured menu" @770/283 | section "Featured menu" @402/854 |
| footer @1247/44 | footer @1366/44 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "99+".

Header controls by width:

| Width | Items in order (w×h px) |
|---|---|
| 320px | Share Caffé Praha (44×44); WhatsApp → https://wa.me/… (58×44); Instagram → https://www.instagram.com/… (58×44); Facebook → https://www.facebook.com/… (58×44); YouTube → https://www.youtube.com/… (58×44) |
| 390px | Share Caffé Praha (44×44); WhatsApp → https://wa.me/… (75×44); Instagram → https://www.instagram.com/… (75×44); Facebook → https://www.facebook.com/… (75×44); YouTube → https://www.youtube.com/… (75×44) |
| 768px | Share Caffé Praha (44×44); WhatsApp → https://wa.me/… (64×44); Instagram → https://www.instagram.com/… (64×44); Facebook → https://www.facebook.com/… (64×44); YouTube → https://www.youtube.com/… (64×44) |
| 1440px | Share Caffé Praha (44×44); WhatsApp → https://wa.me/… (92×44); Instagram → https://www.instagram.com/… (92×44); Facebook → https://www.facebook.com/… (92×44); YouTube → https://www.youtube.com/… (92×44) |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Caffé Praha Menu Open until 10 PM Share | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1323 |
| main | Caffé Praha Menu Open until 10 PM Share | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F6F6F2 (hard-coded) | none | 0px | 0px | none | 390×1323 |
| h1 | Caffé Praha | Plus Jakarta Sans 26px/28.6px 700 ls -0.65px (1440: 28px/30.8px) | #FFFFFF (white / --card) | #000000 @0 (transparent) | none | 0px | 0px | none | 240×29 |
| h2 | Featured menu | Plus Jakarta Sans 17px/25.5px 700 ls -0.255px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 121×26 |
| bodyText | Café · Islamabad | Inter 13px/13px 500 | #FFFFFF @0.65 (hard-coded) | #000000 @0 (transparent) | none | 0px | 0px | none | 240×13 |
| mutedText | Today: 9:00 AM – 10:00 PM | Inter 15px/22px 400 (1440: 12px/16px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 252×22 |
| primaryButton | Share Caffé Praha | Inter 16px/24px 400 | #C7F36B (brand lime) | #000000 @0.65 (hard-coded) | none | 3.35544e+07px | 0px | #FFFFFF @0.2 0px 0px 0px 1px, rgba(0, 0, 0, 0) 0px 0px 0px 0px | 44×44 |
| limeButton | GOOD EVENING 👋 · EVENING BITES Explore | Inter 16px/24px 400 | #111111 (brand black / --foreground) | image linear-gradient(in oklab, rgb(214, 250, 102) 0%, rgb(199, 24 | none | 16px | 0px | #000000 @0.1 0px 0px 0px 1px inset, rgba(0, 0, 0, 0) 0px 0px 0px 0px | 350×92 |
| outlineButton | Scrambled Eggs with Mushroom & Truffle O | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 0px | none | 273×248 |
| headerBar | Open until 10 PM Share Caffé Praha Caffé | Inter 16px/24px 400 | #FFFFFF (white / --card) | image radial-gradient(120% 60% at 50% 100%, rgb(28, 28, 28) 0%, rg | none | 24px | 0px | #FFFFFF @0.1 0px 0px 0px 1px, rgba(0, 0, 0, 0.6) 0px 18px 40px -20px | 350×382 |
| footer | Powered by | Inter 13px/18px 400 (1440: 12px/16px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 390×44 |
| badge | Open until 10 PM | Inter 12px/18px 500 | #FFFFFF (white / --card) | #000000 @0.8 (hard-coded) | none | 3.35544e+07px | 0px 10px | #FFFFFF @0.2 0px 0px 0px 1px, rgba(0, 0, 0, 0) 0px 0px 0px 0px | 128×28 |

Icons (lucide, rendered size, count at 390): share-2 18px ×1, wifi 20px ×1, map-pin 20px ×1, message-square-heart 20px ×1, stamp 20px ×1, chevron-right 20px ×1, arrow-right 16px ×1, clock 20px ×1, chevron-down 20px ×2, phone 20px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | https://res.cloudinary.com/… | 389x194 | 350x192 | "" (decorative) |  |
| img | https://res.cloudinary.com/… | 128x128 | 64x64 | "Caffé Praha logo" |  |
| img | https://res.cloudinary.com/… | 64x64 | 0x0 | "" (decorative) |  |
| img | https://res.cloudinary.com/… | 64x64 | 0x0 | "" (decorative) |  |
| img | https://res.cloudinary.com/… | 64x64 | 0x0 | "" (decorative) |  |
| img | https://res.cloudinary.com/… | 273x129 | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 273x129 | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 273x129 | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 273x129 | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 273x129 | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 273x129 | 271x128 | "" (decorative) | lazy |
| img | /logo/logo.svg | 512x146 | 53x15 | "Mooko" | lazy |

Motion at 390 (computed after load): `header.rise.overflow-hidden.rounded-3xl` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1; `img.settle.size-full.object-cover` settle 1.4s cubic-bezier(0.2, 0, 0, 1) ×1; `div.pop.size-16.shrink-0` pop 0.48s cubic-bezier(0.2, 0, 0, 1) ×1; `section.rise` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.07s; `span.anim-sheen.pointer-events-none.absolute` sheenSweep 1.4s ease-in-out ×1 delay 0.5s; `span.mh-late.relative.z-10` mh-in 0.5s cubic-bezier(0.22, 1, 0.36, 1) ×1; `nav.rise.flex.justify-center` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.14s; `a.pressable.flex.min-h-16` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.21s; `section.rise.space-y-2.5` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.21s; `details.reveal.group.rounded-2xl` reveal-in auto linear ×1; `details.reveal.group.rounded-2xl` reveal-in auto linear ×1. Transitions: color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (11); opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (6); transform, translate, scale, rotate 0.2s cubic-bezier(0.4, 0, 0.2, 1) (1); background-color, color, translate 0.2s cubic-bezier(0.4, 0, 0.2, 1) (3); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (2). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Open until 10 PM
- Share Caffé Praha
- Caffé Praha
- Café · Islamabad
- Experience European café culture at Caffè Praha, Islamabad. Enjoy great coffee, delicious food, and a welcoming atmosphere.

**main**

- Caffé Praha
- Menu
- Open until 10 PM
- Share Caffé Praha
- Caffé Praha
- Café · Islamabad
- Experience European café culture at Caffè Praha, Islamabad. Enjoy great coffee, delicious food, and a welcoming atmosphere.
- GOOD EVENING 👋 · EVENING BITES
- Explore the menu
- 106 dishes · 17 categories
- Wi-Fi
- :
- Cafe-Parha
- Map
- :
- Islamabad
- Feedback
- :
- Private
- Loyalty card
- After 8 visits: Free cappuccino
- Featured menu
- See all
- Scrambled Eggs with Mushroom & Truffle Oil
- Toasted bread, scrambled eggs, mushroom sauce, truffle oil.
- PKR 1,456
- Breakfast
- Salmon on Toast
- Smoked salmon, apple and celery slaw, toasted bread, capers.
- PKR 1,895
- Small Plates
- Nashville Chicken Tenders
- 4 chicken fingers in a signature flavour, served with fries and coleslaw.
- PKR 1,575
- Small Plates
- Praha's Caesar
- Mixed greens, grilled chicken, croutons, parmesan cheese, boiled eggs mixed with our homemade dressing.
- PKR 1,545
- Salads
- Crispy Beef Bowl
- Crispy beef tossed in home-made sauce, served with garlic rice, garnished with sesame seeds.
- PKR 2,095
- Mains
- Praha BeefSmash
- Smashed beef patty burger.
- PKR 2,095
- Burger
- Opening hours
- Today: 9:00 AM – 10:00 PM
- Contact
- Phone · Email · Website
- Powered by

**footer**

- Powered by

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Welcome to
- Guest Wi-Fi
- Free for guests. Copy the password, then join in your Wi-Fi settings.
- Unavailable
- Close
- Directions
- Address
- Ground Floor, Shop 2, Plot 18 Agha Khan Rd, F-6 Markaz F 6 Markaz F-6, Islamabad, 04403, Pakistan, I
- Copy
- address
- Open in Maps
- Done
- Private feedback
- Direct note to
- How was your visit?
- Tap a star
- Overall experience (required)
- Food
- Service
- Vibe
- Space
- Your name
- Phone number
- Note for the team
- (optional)
- Photo
- Show us what you mean
- Upload
- a photo
- Only
- sees your note, name, phone and photo. Your star rating counts toward its average.
- Leave this empty
- Send Private Feedback
- Menu
- Monday
- Tuesday
- Wednesday
- Thursday
- Friday
- (today)
- Saturday
- Sunday
- Chai Adda
- CA
- Lahore
- 7 dishes · 3 categories
- After 8 visits: Free Kashmiri Chai
- Phone
- +7
- Bc Cafe
- BC
- After 5 visits: Free chai
- This page isn't available
- The restaurant may have moved to a new address or isn't published yet. Try scanning the QR code agai
- Go to
- This page is taking a short break
- The restaurant's page is temporarily unavailable. Please ask the staff for the menu or the Wi-Fi, or
- Go to mooko.app
- Own this restaurant?
- Sign in to bring it back

**aria-labels**: `div: Socials`, `a: WhatsApp`, `a: Instagram`, `a: Facebook`, `a: YouTube`, `section: Menu`, `nav: Quick actions`, `section: Notifications alt+T`

**Alt texts**: "", "Caffé Praha logo", "", "", "", "", "", "", "", "", "", "Mooko"

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Share Caffé Praha | button | header | always | `ShareButton`: Web Share sheet where available, else copies the link (`features/public-page/components/share-button.tsx`) | 44×44 | 44×44 |
| WhatsApp | link | header | always | navigates to `https://wa.me/…` (new tab) | 75×44 | 92×44 |
| Instagram | link | header | always | navigates to `https://www.instagram.com/…` (new tab) | 75×44 | 92×44 |
| Facebook | link | header | always | navigates to `https://www.facebook.com/…` (new tab) | 75×44 | 92×44 |
| YouTube | link | header | always | navigates to `https://www.youtube.com/…` (new tab) | 75×44 | 92×44 |
| GOOD EVENING 👋 · EVENING BITES Explore the menu 106 dishes · 17 categ | link | main | always | → `/b/<slug>/menu` | 350×92 | 638×92 |
| Wi-Fi : Cafe-Parha | button | main | always | opens the Guest Wi-Fi sheet; the SSID and password are fetched from `POST /api/wifi` only now (no-store); "Copy password" uses the clipboard or shows "Couldn't copy automatically — select the password and copy it." (`wifi-button.tsx:25-64`) | 85×92 | 157×91 |
| Map : Islamabad | button | main | always | opens the Directions sheet (address, hours, "Open in Maps") | 85×92 | 157×91 |
| Feedback : Private | button | main | always | opens the feedback sheet (`FeedbackSheet` → `FeedbackForm`, same form as `/feedback/<slug>`) | 85×92 | 157×91 |
| Loyalty card After 8 visits: Free cappuccino | link | main | always | navigates to `/me/card/cafe-praha` | 350×94 | 638×72 |
| See all | link | main | always | → `/b/<slug>/menu` | 61×20 | 61×20 |
| Scrambled Eggs with Mushroom & Truffle Oil Toasted bread, scrambled eg | link | main | always | navigates to `/b/cafe-praha/menu` | 273×248 | 311×262 |
| Salmon on Toast Smoked salmon, apple and celery slaw, toasted bread, c | link | main | always | navigates to `/b/cafe-praha/menu` | 273×248 | 311×262 |
| Nashville Chicken Tenders 4 chicken fingers in a signature flavour, se | link | main | always | navigates to `/b/cafe-praha/menu` | 273×248 | 311×262 |
| Praha's Caesar Mixed greens, grilled chicken, croutons, parmesan chees | link | main | always | navigates to `/b/cafe-praha/menu` | 273×248 | 311×262 |
| Crispy Beef Bowl Crispy beef tossed in home-made sauce, served with ga | link | main | always | navigates to `/b/cafe-praha/menu` | 273×248 | 311×262 |
| Praha BeefSmash Smashed beef patty burger. PKR 2,095 Burger | link | main | always | navigates to `/b/cafe-praha/menu` | 273×248 | 311×262 |
| Opening hours Today: 9:00 AM – 10:00 PM | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 348×62 | 312×56 |
| Contact Phone · Email · Website | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 348×62 | 312×56 |
| Powered by | link | footer | always | → `/` | 133×44 | 124×44 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /b/cafe-praha | Caffé Praha | [default-320.webp](../screenshots/customer/b-slug/default-320.webp), [default-390.webp](../screenshots/customer/b-slug/default-390.webp), [default-768.webp](../screenshots/customer/b-slug/default-768.webp), [default-1440.webp](../screenshots/customer/b-slug/default-1440.webp) |
| scan-intro | 390, 1440 | 200 /b/cafe-praha | Caffé Praha | [scan-intro-390.webp](../screenshots/customer/b-slug/scan-intro-390.webp), [scan-intro-1440.webp](../screenshots/customer/b-slug/scan-intro-1440.webp) |
| wifi-sheet | 390, 1440 | 200 /b/cafe-praha | Caffé Praha | [wifi-sheet-390.webp](../screenshots/customer/b-slug/wifi-sheet-390.webp), [wifi-sheet-1440.webp](../screenshots/customer/b-slug/wifi-sheet-1440.webp) |
| directions-sheet | 390, 1440 | 200 /b/cafe-praha | Caffé Praha | [directions-sheet-390.webp](../screenshots/customer/b-slug/directions-sheet-390.webp), [directions-sheet-1440.webp](../screenshots/customer/b-slug/directions-sheet-1440.webp) |
| feedback-sheet | 390, 1440 | 200 /b/cafe-praha | Caffé Praha | [feedback-sheet-390.webp](../screenshots/customer/b-slug/feedback-sheet-390.webp), [feedback-sheet-1440.webp](../screenshots/customer/b-slug/feedback-sheet-1440.webp) |
| hours-open | 390, 1440 | 200 /b/cafe-praha | Caffé Praha | [hours-open-390.webp](../screenshots/customer/b-slug/hours-open-390.webp), [hours-open-1440.webp](../screenshots/customer/b-slug/hours-open-1440.webp) |
| member-signed-in | 390, 1440 | 200 /b/cafe-praha | Caffé Praha | [member-signed-in-390.webp](../screenshots/customer/b-slug/member-signed-in-390.webp), [member-signed-in-1440.webp](../screenshots/customer/b-slug/member-signed-in-1440.webp) |
| small-cafe | 390, 1440 | 200 /b/chai-adda-1797458327910 | Chai Adda | [small-cafe-390.webp](../screenshots/customer/b-slug/small-cafe-390.webp), [small-cafe-1440.webp](../screenshots/customer/b-slug/small-cafe-1440.webp) |
| new-cafe | 390, 1440 | 200 /b/bc-cafe-1797451831912 | Bc Cafe | [new-cafe-390.webp](../screenshots/customer/b-slug/new-cafe-390.webp), [new-cafe-1440.webp](../screenshots/customer/b-slug/new-cafe-1440.webp) |
| restaurant-suspended | 390, 1440 | 200 /b/bc-cafe-1797452388923 | This page isn't available | [restaurant-suspended-390.webp](../screenshots/customer/b-slug/restaurant-suspended-390.webp), [restaurant-suspended-1440.webp](../screenshots/customer/b-slug/restaurant-suspended-1440.webp) |
| subscription-lapsed | 390, 1440 | 200 /unavailable | This page is taking a short break | [subscription-lapsed-390.webp](../screenshots/customer/b-slug/subscription-lapsed-390.webp), [subscription-lapsed-1440.webp](../screenshots/customer/b-slug/subscription-lapsed-1440.webp) |
| unknown-slug | 390, 1440 | 200 /b/no-such-cafe | This page isn't available | [unknown-slug-390.webp](../screenshots/customer/b-slug/unknown-slug-390.webp), [unknown-slug-1440.webp](../screenshots/customer/b-slug/unknown-slug-1440.webp) |
| flags-off | 390, 1440 | 200 /b/cafe-praha | Caffé Praha | [flags-off-390.webp](../screenshots/customer/b-slug/flags-off-390.webp), [flags-off-1440.webp](../screenshots/customer/b-slug/flags-off-1440.webp) |
| offline-cached | 390 | 200 /b/cafe-praha (after one online visit, reloaded with the network off; title: Caffé Praha · Mooko) | Caffé Praha | [offline-cached-390.webp](../screenshots/customer/b-slug/offline-cached-390.webp) |

| State | What shows | Source |
|---|---|---|
| missing or unpublished café, or restaurant status suspended/pending/archived | `notFound()` → café 404 "This page isn't available" (`src/app/b/[slug]/not-found.tsx`) | code `queries.ts:62, 116`, browser states restaurant-suspended, unknown-slug |
| subscription lapsed past grace, or subscription suspended | redirect to `/unavailable` | code `queries.ts:65-66, 117`, browser state subscription-lapsed |
| new café (no menu, no Wi-Fi, no hours) | identity card with initials and gradient backdrop, Feedback tile only (state new-cafe) | browser |
| small café (7 items) | state small-cafe | browser |
| loading | `ProfileSkeleton`: three grey blocks (`page.tsx:530-540`), `aria-busy` | code |
| offline | the service worker keeps the last copy of `/b/<slug>` and `/b/<slug>/menu` (network-first, 3.5 s timeout, 20 pages); the browser reload with the network off showed the saved page (state offline-cached). The Wi-Fi password is never cached (`/api/wifi`). | code `public/sw.js:106-125`, browser |
| flag off | no stamp-card teaser (state flags-off) | browser |

## 9. Data in

`getPublicRestaurant` (`src/features/public-page/queries.ts:46-117`): `restaurants` row by slug (`status = 'active'` and `is_published`, else **not found**), then `has_active_subscription` via `getEntitlement` (`src/lib/subscriptions/entitlement.ts`; fails closed), then RPCs `restaurant_wifi_ssid` and `restaurant_public_rating`; `"use cache"` with `cacheLife({ stale: 30, revalidate: 60, expire: 86400 })` and tags per slug and restaurant id, so an owner's change or a status change shows within about a minute unless an action revalidates the tag. `getPublicMenu(r.id)` when the menu section is on (`src/features/menu/queries.ts`), `getCachedOffer` (V2 loyalty). Images: Cloudinary transforms via `cldUrl`/`cldSrcSet`.

## 10. Data out and side effects

`Tracker` posts one anonymous view per page load and delegated clicks on `data-track` elements to `/api/events` (`src/features/engagement/components/tracker.tsx`; no cookies, no identifiers). Wi-Fi: `POST /api/wifi` (rate limited; see 06-api-and-jobs.md). Feedback: see `feedback-restaurantSlug.md`.

## 11. Roles

Anonymous guests and members see the same page; a member's cookie changes nothing here (state member-signed-in, same height).

## 12. Accessibility

Heading order (390): h1 "Caffé Praha" → h2 "Featured menu" → h2 "Opening hours" → h2 "Contact".

Landmarks: main, header, section "Menu", nav "Quick actions", section "Featured menu", footer.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | button | Share Caffé Praha | outline 1px #111111 @0.5 |
| 2 | a | WhatsApp | outline 2px #C7F36B |
| 3 | a | Instagram | outline 2px #C7F36B |
| 4 | a | Facebook | outline 2px #C7F36B |
| 5 | a | YouTube | outline 2px #C7F36B |
| 6 | a | GOOD EVENING 👋 · EVENING BITES Explore the menu 1 | outline 2px #111111 |
| 7 | button | Wi-Fi : Cafe-Parha | outline 2px #111111 |
| 8 | button | Map : Islamabad | outline 2px #111111 |
| 9 | button | Feedback : Private | outline 2px #111111 |
| 10 | a | Loyalty card After 8 visits: Free cappuccino | outline 1px #111111 @0.5 |
| 11 | a | See all | outline 1px #111111 @0.5 |
| 12 | a | Scrambled Eggs with Mushroom & Truffle Oil Toasted | outline 2px #111111 |
| 13 | a | Salmon on Toast Smoked salmon, apple and celery sl | outline 2px #111111 |
| 14 | a | Nashville Chicken Tenders 4 chicken fingers in a s | outline 2px #111111 |
| 15 | a | Praha's Caesar Mixed greens, grilled chicken, crou | outline 2px #111111 |
| 16 | a | Crispy Beef Bowl Crispy beef tossed in home-made s | outline 2px #111111 |
| 17 | a | Praha BeefSmash Smashed beef patty burger. PKR 2,0 | outline 2px #111111 |
| 18 | summary | Opening hours Today: 9:00 AM – 10:00 PM | outline 2px #111111 |
| 19 | summary | Contact Phone · Email · Website | outline 2px #111111 |
| 20 | a | Powered by | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.92 | yes | #6B6B6B (--muted-foreground) | #F6F6F2 (hard-coded) | 13px / 600 | See all | 1 |
| 4.92 | yes | #6B6B6B (--muted-foreground) | #F6F6F2 (hard-coded) | 13px / 400 | Powered by | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 400 | : Cafe-Parha | 3 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | Toasted bread, scrambled eggs, mushroom sauce, tru | 12 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | PKR | 6 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Today: 9:00 AM – 10:00 PM | 2 |
| 9.43 | yes | #B7B7B7 (hard-coded) | #111111 (brand black / --foreground) | 13px / 600 | Loyalty card | 1 |
| 15.89 | yes | #C7F36B (brand lime) | #060606 (hard-coded) | 16px / 400 | Share Caffé Praha | 1 |
| 17.43 | yes | #111111 (brand black / --foreground) | #F6F6F2 (hard-coded) | 17px / 700 | Featured menu | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 13px / 600 | Wi-Fi | 3 |

Controls under 44px in either dimension at 390: "See all" 61×20 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 312 ms on img "https://res.cloudinary.com/…"; 1440px 280 ms on img "https://res.cloudinary.com/…".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0hj0b_s_b48zq.js 59, 159uqo7mb-fgu.js 43, 0sr43olfo6l6t.js 35, 3gd202kmygwbk.js 27, 2ms4u29bkevsb.js 22.

## 14. Tests

`tests/e2e/public-page.spec.ts`, `tests/e2e/responsive.spec.ts` (touch targets ≥44px, keyboard focus on the guest page), `tests/e2e/pwa.spec.ts` (guest page offline), `tests/e2e/subscription-lifecycle.spec.ts`, `tests/e2e/super-admin.spec.ts` (suspend/reactivate). Not covered: section visibility combinations.

## 15. Known issues and open questions

- Unknown, unpublished and suspended cafés answer **HTTP 200** with the not-found content (browser: status 200 on `/b/no-such-cafe`), because `notFound()` runs inside a Suspense boundary after the response has started streaming. Search engines and link checkers see a normal page.
- Restaurant suspension (Super Admin "Suspend") shows the generic not-found content, while a suspended *subscription* shows `/unavailable`; the `/unavailable` page comment says suspended restaurants land there (`src/app/unavailable/page.tsx:7-11`).
- "See all" next to Featured menu measures 61×20 at 390 (it has a `hit-target` extension).
