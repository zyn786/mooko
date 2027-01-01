# Restaurant profile (owner dashboard)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/profile` | owner | complete | 2026-12-29 | all V2 flags on (port 3100); no flag (V1); the flags-off build renders the same page (state flags-off) | local test owner and manager of Caffé Praha (Growth plan, grandfathered, active, 1 branch, 3 dashboard members, 4 counter tiles, 5 devices); local test owner of Bc Cafe (Starter trial, sparse profile, no Wi-Fi); local test owner of Spec Test Cafe (Starter trial, made in Step 8b); a local account with no restaurant |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/profile/page.tsx`; sections `src/features/restaurants/components/profile-sections.tsx`; Details `profile-form.tsx`, `brand-images.tsx`, `save-bar.tsx`, `publish-card.tsx`; Socials, Hours, Wi-Fi, Page sections forms in `src/features/public-page/components/`; time zone `src/features/settings/components/time-zone-form.tsx`; branches `src/features/branches/components/`; preview `src/components/dashboard/live-preview.tsx` | code |
| Who can open it | owners and managers; staff-role members get the forbidden state; no restaurant → the no-restaurant state | code |
| Address state | `?tab=details\|socials\|hours\|wifi\|locations\|sections` opens that section (phones: that row open and scrolled to; 1024px and up: that tab); old values `social` → socials and `branches` → locations; unknown values are ignored. Switching writes `?tab=` with `history.replaceState` (no reload) | code `schemas.ts:16-23`, `profile-sections.tsx:27-33` |
| Title | "Restaurant profile · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Edit everything guests see on the public page `/b/<slug>`: publish switch, details, social links, opening hours and time zone, Wi-Fi, branches, and which page sections show. Wide screens show the live page beside the form. Primary actions: the Publish switch and "Save changes".

|  |  |
|---|---|
| Arrives from | navigation "Profile" (since 2027-01-01; before: Settings), Home setup checklist, the Menu and QR pages' links, old `/dashboard/branches` and `/dashboard/settings/notifications` (308) |
| Exits | "Settings" back link, "View public page" and the preview's open button (`/b/<slug>`, new tab), "Upgrade plan" → billing, branch staff links → `/dashboard/staff` |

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
| Preview | /b/cafe-praha | main | new tab |
| 9+ (13 unread) Feedback | /dashboard/feedback | other |  |
| View public page (opens in a new tab) | /b/cafe-praha | main | new tab |

## 3. Layout

1. h1 "Restaurant profile", "What guests see when they scan your QR code."
2. **Publish card** (lime tint when on, white when off): globe or eye-off icon, "Publish profile", one line by state, switch. Below 1280px and when live, a second strip "View public page ↗" (new tab) and a copy-link icon.
3. **Sections**. From 1024px: a tab row (rounded pills with icons; six tabs wrap, so "Page sections" starts a second row at 1440) and one panel. Below 1024px: six full-width rows (black icon tile, label, a status line, chevron), one open at a time; an open row shows its hint instead of the status. Status lines: Details "<n> fields to fill in" / "All filled in" (counts logo, cover, phone, address, description), Socials "<n> links" / "No links yet", Hours "Open every day" / "Open <n> days a week" / "Not set", Wi-Fi "<network>[ · hidden]" / "Not set", Locations "<n> branch(es)", Page sections "<n> of 9 shown". Panels stay mounted, so typed input survives switching.
4. **Panels**:
   - **Details**: four cards (Brand with cover + overlapping logo preview, upload buttons and "JPG, PNG or WebP, up to 5 MB each.", Web address with the fixed prefix "mooko.app/b/", Restaurant name, Category, Description with a "<n>/1,000" counter; Contact; Location; Google reviews with an amber star) and a sticky lime **save bar** ("You have unsaved changes" / "All changes saved" from 640px, "Discard" when changed, "Save changes"), which rests at the end of the form and, only while there are unsaved changes, sticks above the phone tab bar (16px above the bottom from 1024px).
   - **Socials**: one card, five fields (WhatsApp, Instagram, Facebook, YouTube, TikTok), same save bar.
   - **Hours**: "Opening hours" card (a switch and two time fields per day, "Closed" when off, "Save hours", "Copy Monday to all days") and "Time zone" card (select of every IANA zone, live "Local time there: <time> · <day> · <offset>", "Save time zone", "Discard" when changed).
   - **Wi-Fi**: "Guest Wi-Fi" card (network name, security, password with show/hide, "Show Wi-Fi on my page" switch, "Save Wi-Fi", "Remove Wi-Fi" when one exists).
   - **Locations**: "Each branch of your restaurant." + "Add branch", the plan-limit notice at 80 % and 100 %, branch cards (one grouped list on phones; two columns from 768px): name, "Main" / "Inactive" badges, edit pencil, address, phone, "Owners and managers[ and <n> staff]" → Team; non-main branches have an Active switch and "Remove".
   - **Page sections**: nine switches with label and hint, "Save sections".
5. **Live preview** (1280px and up, right column, sticky): the public page in a phone frame scaled to the window height (`--preview-scale`), then "Scan with your phone" with a QR code, the short link, copy and open buttons. Not live: a dashed box "Your page isn't live yet" / "The preview appears here once Mooko approves your restaurant and you publish it." Because screenshots grow the window to the page height, the 1440 images show the phone larger than on a 900px screen.

Full-page screenshots are taken with the window grown to the page height, so on phones the fixed bottom tab bar sits at the very bottom of the image (on a phone it stays at the bottom of the screen) and the dashboard sidebar runs the full height at 1440. The dashboard shell (sidebar, top bar with "Page live" / trial chips, bell and profile, phone tab bar) is described in `owner/dashboard.md` and `04-navigation.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 1145px | none | sticky header 320×53px top 0px z30; fixed nav "Quick navigation" 320×54px bottom 0px z30 | [default-320.webp](../screenshots/owner/dashboard-profile/default-320.webp) |
| 390px | 1101px | none | sticky header 390×53px top 0px z30; fixed nav "Quick navigation" 390×54px bottom 0px z30 | [default-390.webp](../screenshots/owner/dashboard-profile/default-390.webp) |
| 768px | 1049px | none | sticky header 768×53px top 0px z30; fixed nav "Quick navigation" 768×54px bottom 0px z30 | [default-768.webp](../screenshots/owner/dashboard-profile/default-768.webp) |
| 1440px | 2252px | none | sticky aside 256×900px top 0px zauto; sticky div 1184×64px top 0px z30; sticky div 771×72px bottom 16px z10; sticky aside "Live preview" 317×780px top 96px zauto | [default-1440.webp](../screenshots/owner/dashboard-profile/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/53 | aside @0/900 |
| nav "Quick navigation" @790/54 | nav "Dashboard" @120/366 |
| main @53/1048 | main @64/2188 |
|  | aside "Live preview" @96/780 |
|  | section "Share your page" @778/98 |

Text visible at 320 but not 1440: "9+", "unread)", "More", "View public page", "(opens in a new tab)", "All filled in", "4 links", "Open every day", "Cafe-Parha", "1 branch", "9 of 9 shown".

Text visible at 1440 but not 320: "owner", "new", "Orders", "Analytics", "Loyalty", "Page live", "PO", "Brand", "How guests recognise you. Your logo and cover sit at the top of your page.", "Logo", "· square", "Replace", "Remove", "Cover photo", "· wide", "JPG, PNG or WebP, up to 5 MB each.", "Web address", "mooko.app/b/", "Lowercase letters, numbers and hyphens. Changing it changes your page link; printed QR and NFC codes", "Restaurant name", "Category", "Café", "Description", "123", "/1,000".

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
| body | Caffé Praha Home Menu QR & NFC 9+ (13 un | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1101 |
| main | Settings Restaurant profile What guests | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 112px | none | 390×1048 |
| h1 | Restaurant profile | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| bodyText | What guests see when they scan your QR c | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| mutedText | What guests see when they scan your QR c | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| outlineButton | Details All filled in | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 12px 16px | none | 350×70 |
| label | Publish profile Anyone with your QR code | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 16px | none | 350×100 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×53 |

Icons (lucide, rendered size, count at 390): layout-dashboard 24px ×1, utensils 24px ×1, qr-code 24px ×1, message-square-heart 24px ×1, ellipsis 24px ×1, chevron-left 16px ×1, globe 20px ×1, arrow-up-right 16px ×1, link 16px ×1, store 20px ×1, chevron-down 20px ×6, at-sign 20px ×1, clock 20px ×1, wifi 20px ×1, map-pin 20px ×1, layout-list 20px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 63x18 | "Mooko" | lazy |
| img | /logo/logo.svg |  | 0x0 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_72,h_72,g_auto/v1796484336/mooko/restaurants/d9b | 72x72 | 0x0 | "" (decorative) |  |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/v1796484523/mooko/restaurants/<uuid>/cove | 1440x1454 | 0x0 | "" (decorative) |  |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/v1796484336/mooko/restaurants/<uuid>/logo | 1024x1024 | 0x0 | "" (decorative) |  |
| img | data:image/… | 150x150 | 0x0 | "QR code for http://localhost:3100/b/cafe-praha" |  |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1; `div.rise.mb-6.overflow-hidden` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.07s; `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.07s; `section.rise.scroll-mt-[calc(3.25rem+0.75rem+env(s` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.07s; `div.flex.flex-col.gap-(--card-gap)` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.14s; `div.flex.flex-col.gap-(--card-gap)` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.21s; `div.flex.flex-col.gap-(--card-gap)` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.28s; `div.flex.flex-col.gap-(--card-gap)` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.35s; `section.rise.scroll-mt-[calc(3.25rem+0.75rem+env(s` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.14s; `div.flex.flex-col.gap-(--card-gap)` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.14s; `section.rise.scroll-mt-[calc(3.25rem+0.75rem+env(s` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.21s; `section.rise.scroll-mt-[calc(3.25rem+0.75rem+env(s` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.28s; `section.rise.scroll-mt-[calc(3.25rem+0.75rem+env(s` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.35s; `section.rise.scroll-mt-[calc(3.25rem+0.75rem+env(s` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.42s. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (9); color, background-color, border-color, outline-color, text-d 0.2s cubic-bezier(0.4, 0, 0.2, 1) (5); color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (7); all 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1); transform, translate, scale, rotate 0.2s cubic-bezier(0.4, 0, 0.2, 1) (6). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha

**main**

- Settings
- Restaurant profile
- What guests see when they scan your QR code.
- Publish profile
- Anyone with your QR code or link can see your page.
- View public page
- (opens in a new tab)
- Details
- All filled in
- Socials
- 4 links
- Hours
- Open every day
- Wi-Fi
- Cafe-Parha
- Locations
- 1 branch
- Page sections
- 9 of 9 shown

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- manager
- PM
- Name, photos, contact and publishing
- WhatsApp, Instagram, Facebook, YouTube
- Links shown as icons on your page. Paste a link or an @handle; leave a field blank to hide its icon.
- WhatsApp
- Instagram
- Facebook
- YouTube
- TikTok
- When you're open, and your time zone
- Opening hours
- Closing after midnight? Enter it as is (e.g. 6:00 PM – 2:00 AM). Times use your restaurant's time zo
- Monday
- Tuesday
- Wednesday
- Thursday
- Friday
- Saturday
- Sunday
- Save hours
- Copy Monday to all days
- Time zone
- Your hours, “open now” and daily analytics use it.
- Local time there:
- 1:20 AM · Tue · GMT+5
- Save time zone
- Guest network and password
- Guest Wi-Fi
- The password is encrypted and only shown to guests who tap “Wi-Fi” on your page.
- Network name (SSID)
- Security
- WPA / WPA2 / WPA3
- Password
- Leave blank to keep the current password.
- Show Wi-Fi on my page
- Save Wi-Fi
- Remove Wi-Fi
- Your branches, addresses and phone numbers
- Each branch of your restaurant.
- Add branch
- Main branch
- Main
- Service Lane, Zone A - Block 7, Block 7, Clifton, Karachi
- <phone>
- Owners and managers
- Your main branch is always on and can't be removed.
- What guests see on your page
- Choose what guests see. Empty sections are hidden automatically.
- Digital menu
- The Menu button and your menu page.
- Weekly hours and an open/closed badge.
- Contact & directions
- Call, website, address and map buttons.
- Guests can reveal your Wi-Fi password.
- Guest rating
- Average stars from Mooko feedback (last 12 months), shown once you have 5 ratings. Comments stay pri
- Google review button
- Sends guests to your Google review page.
- Private feedback
- Guests can send you private feedback and ratings.
- Social links
- Instagram, Facebook, TikTok and more.
- Other branches
- List your other locations.
- Save sections
- Discard
- You have unsaved changes
- Name must be at least 2 characters.
- Coffee shop
- Restaurant
- Bakery
- Fast food
- Dessert shop
- Other hospitality
- Address and contact details for this location.
- Branch name
- Cancel
- Close
- Edit branch

**aria-labels**: `a: Dashboard home`, `nav: Quick navigation`, `a: Dashboard home`, `nav: Dashboard`, `ul: Status`, `button: 13 new feedback`, `button: Account menu`, `button: Publish profile`, `button: Copy page link`, `div: Profile sections`, `div: Details`, `button: Replace logo`, `button: Remove logo`, `button: Replace cover photo`, `button: Remove cover photo`, `div: Socials`, `div: Hours`, `button: Monday open`, `input: Monday opens`, `input: Monday closes`, `button: Tuesday open`, `input: Tuesday opens`, `input: Tuesday closes`, `button: Wednesday open`, `input: Wednesday opens`, `input: Wednesday closes`, `button: Thursday open`, `input: Thursday opens`, `input: Thursday closes`, `button: Friday open`, `input: Friday opens`, `input: Friday closes`, `button: Saturday open`, `input: Saturday opens`, `input: Saturday closes`, `button: Sunday open`, `input: Sunday opens`, `input: Sunday closes`, `div: Wi-Fi`, `button: Show password`, `button: Show Wi-Fi on my page`, `div: Locations`, `button: Edit Main branch`, `div: Page sections`, `button: Digital menu`, `button: Opening hours`, `button: Contact & directions`, `button: Wi-Fi`, `button: Guest rating`, `button: Google review button`, `button: Private feedback`, `button: Social links`, `button: Other branches`, `aside: Live preview`, `section: Share your page`, `button: Copy link`, `a: Preview`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", "", "", "", "QR code for http://localhost:3100/b/cafe-praha"

**Placeholders**: description: What makes your place special? e.g. Wood-fired pizza and fresh coffee in the heart of Gulberg.; phone: 0300 1234567; email: hello@yourcafe.pk; website: https://; city: Lahore; address: Street, area; googleMapsUrl: https://maps.app.goo.gl/…; googleReviewUrl: https://g.page/r/…/review; whatsapp: 0300 1234567; instagram: @yourcafe or instagram.com/yourcafe; facebook: facebook.com/yourcafe; youtube: @yourcafe; tiktok: @yourcafe; wifi-password: ••••••••

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Dashboard home | link | header | always | navigates to `/dashboard` | 63×18 | 92×24 |
| Home | link | other | always | navigates to `/dashboard` | 75×49 | 231×44 |
| Menu | link | other | always | navigates to `/dashboard/menu` | 75×49 | 231×44 |
| QR & NFC | link | other | always | navigates to `/dashboard/qr` | 75×49 | 231×44 |
| 9+ (13 unread) Feedback | link | other | always | navigates to `/dashboard/feedback` | 75×49 | hidden |
| More | button | other | always |  | 75×49 | hidden |
| Settings | link | main | always | navigates to `/dashboard/settings` | 87×44 | 231×44 |
| Publish profile | switch | main | always | switch: `setRestaurantPublished` saves at once; toast "Profile published." / "Profile hidden from guests." | 51×31 | 32×18 |
| View public page (opens in a new tab) | link | main | always | `/b/<slug>` in a new tab | 301×48 | hidden |
| Copy page link | button | main | always | copies `<app url>/b/<slug>` | 48×48 | hidden |
| Details All filled in | button | main | always | row (phones: `aria-expanded`) or tab (wide: `role=tab`); writes `?tab=` | 350×70 | hidden |
| Socials 4 links | button | main | always | row (phones: `aria-expanded`) or tab (wide: `role=tab`); writes `?tab=` | 350×70 | hidden |
| Hours Open every day | button | main | always | row (phones: `aria-expanded`) or tab (wide: `role=tab`); writes `?tab=` | 350×70 | hidden |
| Wi-Fi Cafe-Parha | button | main | always | row (phones: `aria-expanded`) or tab (wide: `role=tab`); writes `?tab=` | 350×70 | hidden |
| Locations 1 branch | button | main | always | row (phones: `aria-expanded`) or tab (wide: `role=tab`); writes `?tab=` | 350×70 | hidden |
| Page sections 9 of 9 shown | button | main | always | row (phones: `aria-expanded`) or tab (wide: `role=tab`); writes `?tab=` | 350×70 | hidden |
| Feedback 13 new | link | other | 1440 only | navigates to `/dashboard/feedback` | hidden | 231×44 |
| Orders | link | other | 1440 only | navigates to `/dashboard/orders` | hidden | 231×44 |
| Analytics | link | other | 1440 only | navigates to `/dashboard/analytics` | hidden | 231×44 |
| Loyalty | link | other | 1440 only | navigates to `/dashboard/loyalty` | hidden | 231×44 |
| Page live | link | other | 1440 only | navigates to `/b/cafe-praha` | hidden | 107×36 |
| 13 | button | other | 1440 only |  | hidden | 44×44 |
| PO | button | other | 1440 only |  | hidden | 44×44 |
| Details | tab | main | 1440 only | row (phones: `aria-expanded`) or tab (wide: `role=tab`); writes `?tab=` | hidden | 102×44 |
| Socials | tab | main | 1440 only | row (phones: `aria-expanded`) or tab (wide: `role=tab`); writes `?tab=` | hidden | 107×44 |
| Hours | tab | main | 1440 only | row (phones: `aria-expanded`) or tab (wide: `role=tab`); writes `?tab=` | hidden | 99×44 |
| Wi-Fi | tab | main | 1440 only | row (phones: `aria-expanded`) or tab (wide: `role=tab`); writes `?tab=` | hidden | 94×44 |
| Locations | tab | main | 1440 only | row (phones: `aria-expanded`) or tab (wide: `role=tab`); writes `?tab=` | hidden | 124×44 |
| Page sections | tab | main | 1440 only | row (phones: `aria-expanded`) or tab (wide: `role=tab`); writes `?tab=` | hidden | 153×44 |
| (no name) | input (file) | main | 1440 only |  | hidden | 1×1 |
| Replace | button | main | 1440 only | image upload buttons (Cloudinary signed upload, `/api/uploads/sign`); Remove clears the field until saved. Not configured locally: uploads fail with the uploader's error | hidden | 104×40 |
| Remove | button | main | 1440 only | image upload buttons (Cloudinary signed upload, `/api/uploads/sign`); Remove clears the field until saved. Not configured locally: uploads fail with the uploader's error | hidden | 102×40 |
| Café | combobox | main | 1440 only |  | hidden | 348×36 |
| Café Coffee shop Restaurant Bakery Fast food Dessert shop Other hospit | select | main | 1440 only |  | hidden | 1×1 |
| Save changes | button | main | 1440 only | Details: `updateRestaurantProfile` ("Profile saved."); Socials: `saveSocialLinks` ("Social links saved."); disabled until something changes | hidden | 143×48 |
| Preview | link | main | 1440 only | navigates to `/b/cafe-praha` | hidden | 32×32 |

Role required: owner or manager (both edit everything here). Keyboard: links and buttons activate with Enter (buttons also Space); the tab row is a set of buttons with `role=tab` but no arrow-key handling; each is reached with Tab.

## 7. Forms

Every save goes through a server action that re-checks owner/manager (`requireManagerOf`) and Zod, then refreshes the page and the public page cache (`invalidatePublicRestaurant`). A suspended restaurant's update matches no row: "This restaurant can't be edited right now (it may be suspended)."

**Details** (`restaurantProfileSchema`, validated on blur and on save; refused save: field errors + toast "Check the highlighted fields."):

| Field | Type / placeholder | Rules | Error |
|---|---|---|---|
| Logo, Cover photo | upload | must be an image uploaded for this restaurant | "Upload images with the uploader." / "Invalid image." |
| Web address (`slug`) | text after "mooko.app/b/"; hint "Lowercase letters, numbers and hyphens. Changing it changes your page link; printed QR and NFC codes keep working." | 3-48, lowercase letters, numbers, single hyphens, not reserved, unique | "Web address must be at least 3 characters." / "… 48 characters or fewer." / "Use lowercase letters, numbers and single hyphens." / "That web address is reserved." / "That web address is not allowed." / "Already taken." |
| Restaurant name | text | 2-80 | "Name must be at least 2 characters." |
| Category | select, "Choose a category" (Café, Coffee shop, Restaurant, Bakery, Fast food, Dessert shop, Other hospitality) | optional | "Choose a category." |
| Description | textarea, "What makes your place special? e.g. Wood-fired pizza and fresh coffee in the heart of Gulberg." | up to 1,000; counter turns red past it | the validator's message |
| Phone | tel, "0300 1234567" | optional phone | — |
| Email | email, "hello@yourcafe.pk" | optional email | — |
| Website | url, "https://" | optional https URL | — |
| City / Address | "Lahore" / "Street, area" | up to 80 / 300 | — |
| Google Maps link | url, "https://maps.app.goo.gl/…"; hint "Google Maps → your place → Share → copy link." | optional https URL | — |
| Google review link | url, "https://g.page/r/…/review"; hint "Google Business Profile → Ask for reviews → copy the link. It opens your review page, not just google.com." | optional review URL | — |

**Socials**: five fields (placeholders "0300 1234567", "@yourcafe or instagram.com/yourcafe", "facebook.com/yourcafe", "@yourcafe", "@yourcafe"); a handle or number is turned into a full link and shown back after saving; blank removes that link; up to 2,048 characters. Errors: "Enter a WhatsApp number (e.g. 0300 1234567) or a wa.me link." / "Enter a <platform> link or @handle." / "That link is too long."; toast "Check the highlighted links." Saved in one transaction (RPC `save_social_links`).

**Hours**: per day a switch (`aria-label` "<Day> open") and two `time` fields ("<Day> opens", "<Day> closes"); one interval per day; closing after midnight is entered as is. Errors come from `hoursFormSchema` (first message as a toast). **Time zone**: native select of `Intl.supportedValuesOf("timeZone")`; refused zone: "Choose a valid time zone."

**Wi-Fi** (`wifiSchema`): Network name (SSID) 1-32 ("Network name is required." / "Network names are at most 32 characters."), Security WPA / WPA2 / WPA3, WEP, Open (no password); Password up to 63, WPA at least 8 ("WPA passwords are at least 8 characters."), blank keeps the stored one ("Leave blank to keep the current password."), required the first time ("Enter the Wi-Fi password."); "Show Wi-Fi on my page" switch.

**Branch dialog** (`branchSchema`, with a request id so a double submit adds one branch): Branch name (required, up to 80, placeholder "DHA Phase 6", "Branch name is required."), Address, City, Phone ("0300 1234567"). Toasts "Branch added." / "Branch updated."

**Page sections**: nine booleans; "Page sections saved."

Browser (client only, nothing saved): a changed name shows "You have unsaved changes" and Discard (state unsaved-changes); an empty name shows "Name must be at least 2 characters." (state name-error).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /dashboard/profile | Restaurant profile | [default-320.webp](../screenshots/owner/dashboard-profile/default-320.webp), [default-390.webp](../screenshots/owner/dashboard-profile/default-390.webp), [default-768.webp](../screenshots/owner/dashboard-profile/default-768.webp), [default-1440.webp](../screenshots/owner/dashboard-profile/default-1440.webp) |
| manager | 390, 1440 | 200 /dashboard/profile | Restaurant profile | [manager-390.webp](../screenshots/owner/dashboard-profile/manager-390.webp), [manager-1440.webp](../screenshots/owner/dashboard-profile/manager-1440.webp) |
| tab-details | 390 | 200 /dashboard/profile?tab=details | Restaurant profile | [tab-details-390.webp](../screenshots/owner/dashboard-profile/tab-details-390.webp) |
| tab-socials | 390, 1440 | 200 /dashboard/profile?tab=socials | Restaurant profile | [tab-socials-390.webp](../screenshots/owner/dashboard-profile/tab-socials-390.webp), [tab-socials-1440.webp](../screenshots/owner/dashboard-profile/tab-socials-1440.webp) |
| tab-hours | 390, 1440 | 200 /dashboard/profile?tab=hours | Restaurant profile | [tab-hours-390.webp](../screenshots/owner/dashboard-profile/tab-hours-390.webp), [tab-hours-1440.webp](../screenshots/owner/dashboard-profile/tab-hours-1440.webp) |
| tab-wifi | 390, 1440 | 200 /dashboard/profile?tab=wifi | Restaurant profile | [tab-wifi-390.webp](../screenshots/owner/dashboard-profile/tab-wifi-390.webp), [tab-wifi-1440.webp](../screenshots/owner/dashboard-profile/tab-wifi-1440.webp) |
| tab-locations | 390, 1440 | 200 /dashboard/profile?tab=locations | Restaurant profile | [tab-locations-390.webp](../screenshots/owner/dashboard-profile/tab-locations-390.webp), [tab-locations-1440.webp](../screenshots/owner/dashboard-profile/tab-locations-1440.webp) |
| tab-sections | 390, 1440 | 200 /dashboard/profile?tab=sections | Restaurant profile | [tab-sections-390.webp](../screenshots/owner/dashboard-profile/tab-sections-390.webp), [tab-sections-1440.webp](../screenshots/owner/dashboard-profile/tab-sections-1440.webp) |
| unsaved-changes | 390, 1440 | 200 /dashboard/profile?tab=details | Restaurant profile | [unsaved-changes-390.webp](../screenshots/owner/dashboard-profile/unsaved-changes-390.webp), [unsaved-changes-1440.webp](../screenshots/owner/dashboard-profile/unsaved-changes-1440.webp) |
| name-error | 390, 1440 | 200 /dashboard/profile?tab=details (cleared the name and left the field (client check, nothing saved)) | Restaurant profile | [name-error-390.webp](../screenshots/owner/dashboard-profile/name-error-390.webp), [name-error-1440.webp](../screenshots/owner/dashboard-profile/name-error-1440.webp) |
| category-open | 390, 1440 | 200 /dashboard/profile?tab=details | Restaurant profile | [category-open-390.webp](../screenshots/owner/dashboard-profile/category-open-390.webp), [category-open-1440.webp](../screenshots/owner/dashboard-profile/category-open-1440.webp) |
| add-branch-dialog | 390, 1440 | 200 /dashboard/profile?tab=locations | Restaurant profile | [add-branch-dialog-390.webp](../screenshots/owner/dashboard-profile/add-branch-dialog-390.webp), [add-branch-dialog-1440.webp](../screenshots/owner/dashboard-profile/add-branch-dialog-1440.webp) |
| edit-branch-dialog | 390, 1440 | 200 /dashboard/profile?tab=locations | Restaurant profile | [edit-branch-dialog-390.webp](../screenshots/owner/dashboard-profile/edit-branch-dialog-390.webp), [edit-branch-dialog-1440.webp](../screenshots/owner/dashboard-profile/edit-branch-dialog-1440.webp) |
| two-branches | 390, 1440 | 200 /dashboard/profile?tab=locations | Restaurant profile | [two-branches-390.webp](../screenshots/owner/dashboard-profile/two-branches-390.webp), [two-branches-1440.webp](../screenshots/owner/dashboard-profile/two-branches-1440.webp) |
| remove-branch-confirm | 390, 1440 | 200 /dashboard/profile?tab=locations | Restaurant profile | [remove-branch-confirm-390.webp](../screenshots/owner/dashboard-profile/remove-branch-confirm-390.webp), [remove-branch-confirm-1440.webp](../screenshots/owner/dashboard-profile/remove-branch-confirm-1440.webp) |
| branch-limit | 390, 1440 | 200 /dashboard/profile?tab=locations | Restaurant profile | [branch-limit-390.webp](../screenshots/owner/dashboard-profile/branch-limit-390.webp), [branch-limit-1440.webp](../screenshots/owner/dashboard-profile/branch-limit-1440.webp) |
| sparse-cafe | 320, 390, 1440 | 200 /dashboard/profile | Restaurant profile | [sparse-cafe-320.webp](../screenshots/owner/dashboard-profile/sparse-cafe-320.webp), [sparse-cafe-390.webp](../screenshots/owner/dashboard-profile/sparse-cafe-390.webp), [sparse-cafe-1440.webp](../screenshots/owner/dashboard-profile/sparse-cafe-1440.webp) |
| unpublished | 390, 1440 | 200 /dashboard/profile | Restaurant profile | [unpublished-390.webp](../screenshots/owner/dashboard-profile/unpublished-390.webp), [unpublished-1440.webp](../screenshots/owner/dashboard-profile/unpublished-1440.webp) |
| awaiting-approval | 390, 1440 | 200 /dashboard/profile | Restaurant profile | [awaiting-approval-390.webp](../screenshots/owner/dashboard-profile/awaiting-approval-390.webp), [awaiting-approval-1440.webp](../screenshots/owner/dashboard-profile/awaiting-approval-1440.webp) |
| restaurant-suspended | 390, 1440 | 200 /dashboard/profile | Restaurant profile | [restaurant-suspended-390.webp](../screenshots/owner/dashboard-profile/restaurant-suspended-390.webp), [restaurant-suspended-1440.webp](../screenshots/owner/dashboard-profile/restaurant-suspended-1440.webp) |
| no-restaurant | 390, 1440 | 200 /dashboard/profile |  | [no-restaurant-390.webp](../screenshots/owner/dashboard-profile/no-restaurant-390.webp), [no-restaurant-1440.webp](../screenshots/owner/dashboard-profile/no-restaurant-1440.webp) |
| flags-off | 390, 1440 | 200 /dashboard/profile | Restaurant profile | [flags-off-390.webp](../screenshots/owner/dashboard-profile/flags-off-390.webp), [flags-off-1440.webp](../screenshots/owner/dashboard-profile/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| default (owner, Caffé Praha) | phones: all rows closed; 1440: Details tab and the live preview | browser |
| manager | identical (state manager) | browser |
| each section open | states tab-details (390), tab-socials, tab-hours, tab-wifi, tab-locations, tab-sections | browser |
| unsaved changes / name refused | states unsaved-changes, name-error | browser |
| two branches | an invented second branch with Active switch and Remove (state two-branches; deleted after) | browser |
| branch limit reached | black notice "You've used the 1 branch on your plan" / "Everything you have keeps working. To add more branches, upgrade your plan." + "Upgrade plan" (state branch-limit) | browser |
| near a limit (80 %) | amber notice "<n> <things> left on your plan" / "You're using <used> of <limit>. Upgrade any time for more room." (not rendered) | code `plan-limit-notice.tsx` |
| sparse café | "4 fields to fill in", "No links yet", Wi-Fi "Not set" (state sparse-cafe) | browser |
| unpublished | white card, "Hidden: guests can't see your page.", no View strip; preview placeholder (state unpublished) | browser |
| awaiting approval (pending restaurant) | "Your page goes live once Mooko approves your restaurant." (state awaiting-approval) | browser |
| suspended restaurant | the editor is replaced by "This restaurant is suspended. Its profile can't be edited. Contact Mooko support." (state restaurant-suspended) | browser |
| no restaurant | "No restaurant linked yet" / "Register your restaurant to get started, or wait for an invitation from your team." / "Register your restaurant" → `/onboarding` (Super Admin accounts get "Open Super Admin" instead), and no h1 (state no-restaurant) | browser |
| staff-role member | "You don't have access to this page" / "Ask the restaurant owner if you need access." / "Back to dashboard" (not rendered) | code |
| flags off | same page (state flags-off) | browser |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Tabs / rows: Details, Socials, Hours, Wi-Fi, Locations, Page sections

| Item | Value |
|---|---|
| Kind | tabs from 1024px; accordion rows below |
| Opened by | section 3 |
| Title | none |
| Text | row hints: "Name, photos, contact and publishing", "WhatsApp, Instagram, Facebook, YouTube", "When you're open, and your time zone", "Guest network and password", "Your branches, addresses and phone numbers", "What guests see on your page" |
| Fields | none |
| Buttons | none |
| Result | client switch, `?tab=` updated |
| Roles | owner and manager |
| Evidence | browser: [tab-socials-390](../screenshots/owner/dashboard-profile/tab-socials-390.webp), [tab-socials-1440](../screenshots/owner/dashboard-profile/tab-socials-1440.webp); browser: [tab-hours-390](../screenshots/owner/dashboard-profile/tab-hours-390.webp), [tab-hours-1440](../screenshots/owner/dashboard-profile/tab-hours-1440.webp); browser: [tab-wifi-390](../screenshots/owner/dashboard-profile/tab-wifi-390.webp), [tab-wifi-1440](../screenshots/owner/dashboard-profile/tab-wifi-1440.webp); browser: [tab-locations-390](../screenshots/owner/dashboard-profile/tab-locations-390.webp), [tab-locations-1440](../screenshots/owner/dashboard-profile/tab-locations-1440.webp); browser: [tab-sections-390](../screenshots/owner/dashboard-profile/tab-sections-390.webp), [tab-sections-1440](../screenshots/owner/dashboard-profile/tab-sections-1440.webp) |

#### Select: Category

| Item | Value |
|---|---|
| Kind | listbox |
| Opened by | Details → Category |
| Title | none |
| Text | Café, Coffee shop, Restaurant, Bakery, Fast food, Dessert shop, Other hospitality (from `business_categories`) |
| Fields | none |
| Buttons | none |
| Result | marks the form changed |
| Roles | owner and manager |
| Evidence | browser: [category-open-390](../screenshots/owner/dashboard-profile/category-open-390.webp), [category-open-1440](../screenshots/owner/dashboard-profile/category-open-1440.webp) |

#### Dialog: Add branch / Edit branch

| Item | Value |
|---|---|
| Kind | dialog |
| Opened by | "Add branch" / the pencil "Edit <branch>" |
| Title | "Add branch" / "Edit branch" |
| Text | "Address and contact details for this location." |
| Fields | Branch name, Address, City, Phone |
| Buttons | "Add branch" / "Save branch"; close |
| Result | "Branch added." / "Branch updated.", dialog closes |
| Roles | owner and manager |
| Evidence | browser: [add-branch-dialog-390](../screenshots/owner/dashboard-profile/add-branch-dialog-390.webp), [add-branch-dialog-1440](../screenshots/owner/dashboard-profile/add-branch-dialog-1440.webp); browser: [edit-branch-dialog-390](../screenshots/owner/dashboard-profile/edit-branch-dialog-390.webp), [edit-branch-dialog-1440](../screenshots/owner/dashboard-profile/edit-branch-dialog-1440.webp) |

#### Confirm: Remove <branch>?

| Item | Value |
|---|---|
| Kind | alert dialog |
| Opened by | "Remove" on a non-main branch |
| Title | "Remove <branch>?" |
| Text | "This can't be undone. QR and NFC codes linked to this branch keep working and still open your restaurant page. Its Wi-Fi details and staff branch assignments are removed. To hide it for now, turn it off instead." |
| Fields | none |
| Buttons | Cancel; "Remove branch" (red) |
| Result | "Branch removed." |
| Roles | owner and manager |
| Evidence | browser: [remove-branch-confirm-390](../screenshots/owner/dashboard-profile/remove-branch-confirm-390.webp), [remove-branch-confirm-1440](../screenshots/owner/dashboard-profile/remove-branch-confirm-1440.webp) |

#### Confirm: Remove the Wi-Fi network

| Item | Value |
|---|---|
| Kind | browser confirm |
| Opened by | "Remove Wi-Fi" |
| Title | none |
| Text | "Remove the Wi-Fi network from your page?" |
| Fields | none |
| Buttons | the browser's OK / Cancel |
| Result | "Wi-Fi removed." |
| Roles | owner and manager |
| Evidence | code `wifi-form.tsx:35-45` (not opened: a native dialog stops the page) |

#### Select: Security (Wi-Fi)

| Item | Value |
|---|---|
| Kind | listbox |
| Opened by | Wi-Fi → Security |
| Title | none |
| Text | "WPA / WPA2 / WPA3", "WEP", "Open (no password)" (Open hides the password field) |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | owner and manager |
| Evidence | code `wifi-form.tsx:69-80` |

## 9. Data in

`getRestaurant` (all profile columns, status, `is_published`, `opening_hours`, `section_visibility`, `timezone`, `updated_at`), `getBusinessCategories`, `getPageExtras` (social links, Wi-Fi: SSID, security, visible, whether a password is stored — never the password), `getBranches` and `getBranchStaffCounts`, `getPlanUsage` (RPC `plan_usage`). The preview reloads when a hash of `updated_at` and the extras changes.

## 10. Data out and side effects

`restaurants` (profile, `is_published`, `opening_hours`, `section_visibility`, `timezone`), `restaurant_social_links` (RPC `save_social_links`), `restaurant_wifi` (password encrypted with `APP_ENCRYPTION_KEY`, bound to the restaurant id), `restaurant_branches` (insert, update, `is_active`; delete via RPC `delete_branch`, which refuses the main branch). Each refreshes the guest page cache.

## 11. Roles

Owner and manager see and edit the same page (browser, state manager); only owners get "Upgrade plan" in the limit notice (managers read "ask the owner to upgrade the plan"). Staff-role members: forbidden (code).

## 12. Accessibility

Heading order (390): h1 "Restaurant profile" → h2 "Brand" (not visible) → h2 "Contact" (not visible) → h2 "Location" (not visible) → h2 "Google reviews" (not visible) → h2 "Socials" (not visible) → h2 "Opening hours" (not visible) → h2 "Time zone" (not visible) → h2 "Guest Wi-Fi" (not visible) → h2 "Page sections" (not visible).

Landmarks: header, nav "Quick navigation", main.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Dashboard home | outline 1px #111111 @0.5 |
| 2 | a | Home | outline 1px #111111 @0.5 |
| 3 | a | Menu | outline 1px #111111 @0.5 |
| 4 | a | QR & NFC | outline 1px #111111 @0.5 |
| 5 | a | 9+ (13 unread) Feedback | outline 1px #111111 @0.5 |
| 6 | button | More | outline 1px #111111 @0.5 |
| 7 | a | Settings | outline 1px #111111 @0.5 |
| 8 | button | Publish profile | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 9 | a | View public page (opens in a new tab) | outline 1px #111111 @0.5 |
| 10 | button | Copy page link | outline 1px #111111 @0.5 |
| 11 | button | Details All filled in | outline 1px #111111 @0.5 |
| 12 | button | Socials 4 links | outline 1px #111111 @0.5 |
| 13 | button | Hours Open every day | outline 1px #111111 @0.5 |
| 14 | button | Wi-Fi Cafe-Parha | outline 1px #111111 @0.5 |
| 15 | button | Locations 1 branch | outline 1px #111111 @0.5 |
| 16 | button | Page sections 9 of 9 shown | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.65 | yes | #6B6B6B (--muted-foreground) | #E6F6C4 (hard-coded) | 15px / 400 | Anyone with your QR code or link can see your page | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 500 | Settings | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | What guests see when they scan your QR code. | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | Home | 6 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | All filled in | 6 |
| 16.49 | yes | #111111 (brand black / --foreground) | #E6F6C4 (hard-coded) | 16px / 600 | Publish profile | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 17px / 700 | Caffé Praha | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Restaurant profile | 1 |
| 17.88 | yes | #111111 (brand black / --foreground) | #F5FBE8 (hard-coded) | 15px / 600 | View public page (opens in a new tab) | 2 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 600 | Details | 6 |

Controls under 44px in either dimension at 390: "Dashboard home" 63×18, "Publish profile" 51×31 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states, and every change was put back after its capture (invented rows marked "Spec test" or "SPEC-TEST-"). Nothing was saved through the page: forms were filled and checked on the client, dialogs were opened and closed without confirming, and "Sign out of all devices" and "Email me a code" were never pressed.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 712 ms on p "What guests see when they scan your QR code."; 1440px 892 ms on img "https://res.cloudinary.com/zd63ua5u/image/upload/v1796484523".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 2ljnh9juvzgid.js 54, 0-bv3-i-cdmfk.js 40, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 43hd2dzxqhmbh.js 27.

## 14. Tests

`tests/e2e/public-page.spec.ts` (profile edits reach the guest page), `tests/e2e/plan-limits.spec.ts`, `tests/e2e/responsive.spec.ts`, `tests/unit/profile-tab.test.ts`, `tests/unit/hours.test.ts`.

## 15. Known issues and open questions

- "Remove Wi-Fi" asks with the browser's own `window.confirm` dialog; every other removal on the dashboard uses the app's confirm dialog (code `wifi-form.tsx:36`).
- Opening hours keep one interval per day in the form, though the data allows up to three: a day stored with more intervals shows only the first, and saving the form drops the others (code `hours-form.tsx:15-21`, `:31`).
- Only Details and Socials have the save bar and unsaved-changes tracking; Hours, Time zone, Wi-Fi and Page sections have their own Save buttons and nothing tells the owner about unsaved edits when switching tabs (code).
- With no restaurant the page has no h1 (browser, state no-restaurant); the Settings hub keeps its h1 in the same state.
- The tab row uses `role=tab` without arrow-key movement between tabs (code `profile-sections.tsx:87-111`).
