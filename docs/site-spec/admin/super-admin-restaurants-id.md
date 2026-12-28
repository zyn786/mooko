# Super Admin: Restaurant

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/super-admin/restaurants/<uuid>` | admin | complete | 2026-12-29 | all V2 flags on (port 3100); no flag | local test Super Admin `admin.check@example.test` (authenticator enrolled on the local database for this step; every admin capture uses an AAL2 session); local test owner of Caffé Praha (non-admin check); signed out |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/super-admin/restaurants/[id]/page.tsx`; tabs `src/features/super-admin/components/restaurant-detail/{analytics,profile,menu,codes}-tab.tsx`, `billing-section.tsx`; panels `src/features/super-admin/components/restaurant-admin-panels.tsx` | code |
| Who can open it | signed out → the proxy redirects to `/login?next=…`; signed in without the `super_admin` role → 404 (`getAdminGate`, `src/features/super-admin/guard.ts:15-19`); admin whose session is not AAL2 → the two-factor screen replaces the page at the same address (`src/app/super-admin/layout.tsx:164-173`); an id that is not a UUID or not found → 404 | code, browser |
| Query string | `tab` = overview (default), analytics, profile, menu, codes, team, plan, activity; `range` = 7/30/90 on Analytics | code |
| Tab title | the restaurant's name (`generateMetadata`, after the admin gate), e.g. "Caffé Praha · Mooko Admin" | code |
| Title | "Caffé Praha · Mooko Admin" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Everything about one restaurant for support and billing: health, analytics, its public profile, menu, codes, team, plan and payments, and its audit trail. Primary actions: change status, set the subscription, add an owner.

|  |  |
|---|---|
| Arrives from | the restaurant list, Subscriptions (`?tab=plan`), payment review ("Open … in admin"), the Overview |
| Exits | "All restaurants", WhatsApp, "Email owner", "Public page" (new tab), payments → `/super-admin/payments/<id>`, "Full audit log for <name>" → `/super-admin/audit-logs?restaurant=<id>`, QR downloads `/api/qr/<id>?format=svg\|png` |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| ADMIN | /super-admin | other |  |
| Overview | /super-admin | other |  |
| Restaurants | /super-admin/restaurants | other |  |
| Billing | /super-admin/payments | other |  |
| Platform settings | /super-admin/brand-page | other |  |
| Security | /super-admin/users | other |  |
| Restaurant dashboard | /dashboard | other |  |
| All restaurants | /super-admin/restaurants | main |  |
| WhatsApp | https://wa.me/<phone> | main | new tab |
| Email owner | mailto:praha.owner@example.test | main |  |
| Public page | /b/cafe-praha | main | new tab |
| Overview | /super-admin/restaurants/<uuid> | main |  |
| Analytics | /super-admin/restaurants/<uuid>?tab=analytics | main |  |
| Profile | /super-admin/restaurants/<uuid>?tab=profile | main |  |
| Menu 106 | /super-admin/restaurants/<uuid>?tab=menu | main |  |
| QR & NFC 1 | /super-admin/restaurants/<uuid>?tab=codes | main |  |
| Team 7 | /super-admin/restaurants/<uuid>?tab=team | main |  |
| Plan & payments | /super-admin/restaurants/<uuid>?tab=plan | main |  |
| Activity | /super-admin/restaurants/<uuid>?tab=activity | main |  |
| <phone> | tel:<phone> | main |  |
| info@caffepraha.com | mailto:info@caffepraha.com | main |  |
| Find a restaurant | /super-admin/restaurants | header |  |

## 3. Layout

1. "All restaurants" back link.
2. **Identity header** (black card): logo or lime initials tile, h1 the restaurant name, pills (status: lime active / amber pending / red suspended; Published or Not published; plan and status with its end, e.g. "Growth · active · no expiry", or a red "No plan"; category), a line with `/b/slug`, city, "Joined …", "Owner <email>". Buttons: WhatsApp (when a phone is on file), "Email owner", "Public page" (only when live) and the status "…" menu.
3. **Tab pills** (scroll sideways on phones): Overview, Analytics, Profile, Menu (count), QR & NFC (count), Team (count), Plan & payments, Activity.
4. **Overview**: four tiles for the last 30 days (Visitors, Scans, Menu views, Rating "/ 5"); "Setup health" checklist with a progress bar (Published, Logo added, Menu has items, QR or NFC code created, Phone or email on file, Scanned in the last 30 days); "Contact" (phone, email, address); "Branches" with Main / Inactive marks.
5. **Analytics**: 7/30/90 days, six tiles with change and sparkline, two line charts, "Guest actions", "Top QR codes & NFC tags", "Feedback ratings" (numbers only: "Messages stay private to the restaurant.").
6. **Profile** (read-only): cover and logo, description, phone, email, website, address, Google Maps, Google reviews, time zone; "Page sections" ticks; "Opening hours"; "Wi-Fi" (network names only: "Passwords are encrypted and never shown here."); "Social links".
7. **Menu** (read-only): "N categories · N items", one card per category with items, Hidden / Sold out / Featured / sizes flags and prices.
8. **QR & NFC**: phones cards, from 768px a table (Code, Branch, Scans, Last scan, Status Active/Paused, SVG/PNG downloads for QR codes).
9. **Team**: everyone with dashboard access (role and status pills, "since …"; counter staff by tile name, never their hidden address) and an "Add an owner" card ("If the restaurant has lost access.").
10. **Plan & payments**: "Plan" card (current plan line, a row with the plan and "Cancel", the subscription form, "Extend trial" while trialing, the manual-billing note), "History" when there is more than one subscription; "Usage" bars against the limits and "Payments" (newest first, each a link).
11. **Activity**: "Recent activity" (last 25 audit entries) and "Full audit log for <name>".

The admin shell (black top bar and drawer on phones, icon rail at 768-1023px, black sidebar with search from 1024px) and the access gate are described in `admin/super-admin.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 1874px | none | sticky header 320×56px top 0px z30 | [default-320.webp](../screenshots/admin/restaurants-id/default-320.webp) |
| 390px | 1702px | none | sticky header 390×56px top 0px z30 | [default-390.webp](../screenshots/admin/restaurants-id/default-390.webp) |
| 768px | 1203px | none | sticky aside 72×1024px top 0px zauto | [default-768.webp](../screenshots/admin/restaurants-id/default-768.webp) |
| 1440px | 900px | none | sticky aside 256×900px top 0px zauto | [default-1440.webp](../screenshots/admin/restaurants-id/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/56 | aside @0/900 |
| main @56/1646 | nav "Super Admin" @116/228 |
| nav "Restaurant sections" @561/44 | main @0/860 |
| section "Last 30 days" @629/219 | nav "Restaurant sections" @298/44 |
|  | section "Last 30 days" @366/110 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "Restaurants", "Billing", "Platform settings", "Security", "Restaurant dashboard", "Sign out".

Header controls by width:

| Width | Items in order (w×h px) |
|---|---|
| 320px | ADMIN → /super-admin (157×24); Find a restaurant → /super-admin/restaurants (44×44); Open menu (44×44) |
| 390px | ADMIN → /super-admin (157×24); Find a restaurant → /super-admin/restaurants (44×44); Open menu (44×44) |
| 768px | none |
| 1440px | none |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | ADMIN All restaurants Caffé Praha Active | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1702 |
| main | All restaurants Caffé Praha Active Publi | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 16px | none | 390×1646 |
| h1 | Caffé Praha | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #FFFFFF (white / --card) | #000000 @0 (transparent) | none | 0px | 0px | none | 238×35 |
| h2 | Setup health 6/6 | Plus Jakarta Sans 17px/23.375px 600 ls -0.425px (1440: 16px/22px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 316×23 |
| bodyText | /b/cafe-praha Islamabad Joined 1 Dec 202 | Inter 15px/22px 400 (1440: 14px/20px) | #FFFFFF @0.6 (hard-coded) | #000000 @0 (transparent) | none | 0px | 0px | none | 238×96 |
| primaryButton | Overview | Inter 15px/22px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 3.35544e+07px | 0px 16px | none | 101×44 |
| outlineButton | Analytics | Inter 15px/22px 600 (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 16px | none | 102×44 |
| textLink | <phone> | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 131×19 |
| card | Visitors · 30 days 14 | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 1px solid #E7E7E3 (--border) | 16px | 12px 0px | none | 169×104 |
| headerBar | ADMIN | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 0px | 0px | none | 390×56 |
| badge | Active | Inter 13px/18px 600 (1440: 12px/16px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 3.35544e+07px | 4px 10px | none | 60×26 |

Icons (lucide, rendered size, count at 390): search 20px ×1, menu 20px ×1, arrow-left 16px ×1, message-circle 16px ×1, mail 16px ×2, external-link 16px ×1, ellipsis 16px ×1, info 14px ×4, check 12px ×6, phone 16px ×1, map-pin 16px ×1, store 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /_next/image?url=%2Ficons%2Ficon-192.png&w=96&q=75 |  | 0x0 | "" (decorative) | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 0x0 | "Mooko" | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 84x24 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_128,h_128,g_auto/v1796484336/mooko/restaurants/d | 128x128 | 56x56 | "" (decorative) |  |

Motion at 390 (computed after load): no running CSS animations. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (14). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- ADMIN

**main**

- All restaurants
- Caffé Praha
- Active
- Published
- Growth · active · no expiry
- Café
- /b/cafe-praha
- Islamabad
- Joined 1 Dec 2026
- Owner praha.owner@example.test
- WhatsApp
- Email owner
- Public page
- Overview
- Analytics
- Profile
- Menu
- 106
- QR & NFC
- 1
- Team
- 7
- Plan & payments
- Activity
- Visitors · 30 days
- 14
- Scans · 30 days
- 4
- Menu views · 30 days
- 99
- Rating · 30 days
- 3.4 / 5
- Setup health
- 6/6
- What this restaurant has in place. Useful before a support call.
- Published
- : done
- Logo added
- : done
- Menu has items
- : done
- QR or NFC code created
- : done
- Phone or email on file
- : done
- Scanned in the last 30 days
- : done
- Contact
- Phone
- <phone>
- Email
- info@caffepraha.com
- Address
- Ground Floor, Shop 2, Plot 18 Agha Khan Rd, F-6 Markaz F 6 Markaz F-6, Islamabad, 04403, Pakistan, Islamabad
- Branches
- 1
- Main branch
- Karachi
- Main

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- days
- 30
- 90
- Last 30 days
- · times in
- Asia/Karachi
- Visitors
- QR & NFC scans
- Page views
- 52
- Menu views
- Wi-Fi shown
- Average rating
- Visitors per day
- Distinct phones or computers that opened your page, menu or a QR/NFC link, counted once per day. A g
- 10
- 30 Nov
- 14 Dec
- 29 Dec
- Visitors per day: 14 visitors over 30 days, 0 on the last day.
- Use the data table below for every day.
- QR & NFC scans per day
- Times a Mooko QR code or NFC tag was opened.
- QR and NFC scans per day: 4 scans over 30 days, 0 on the last day.
- Guest actions
- With the change
- vs 31 Oct – 29 Nov
- Google review taps
- Directions taps
- Contact taps
- Social taps
- Top QR codes & NFC tags
- Scans per code in this period.
- Main QR
- qr
- Feedback ratings
- responses
- . Messages stay private to the restaurant.
- %)
- 20
- Description
- Experience European café culture at Caffè Praha, Islamabad. Enjoy great coffee, delicious food, and
- Website
- https://www.caffepraha.com/
- Google Maps
- Open in Maps
- Google reviews
- Review page
- Time zone
- Page sections
- What guests see on the public page (switched by the owner).
- Digital menu
- : shown
- Opening hours
- Contact & directions
- Wi-Fi
- Guest rating
- Google review button
- Private feedback
- Social links
- Other branches
- Monday
- 9:00 AM – 10:00 PM
- Tuesday
- (today)
- Wednesday
- Thursday
- Friday
- Saturday
- Sunday
- Passwords are encrypted and never shown here.
- Cafe-Parha
- WPA
- Instagram
- Open
- Facebook
- YouTube
- 17
- categories
- items

**aria-labels**: `a: Super Admin overview`, `a: Find a restaurant`, `nav: Super Admin`, `a: Overview`, `a: Restaurants`, `a: Billing`, `a: Platform settings`, `a: Security`, `a: Restaurant dashboard`, `input: Quick search: restaurants`, `nav: Super Admin`, `a: Find a restaurant`, `button: Open menu`, `button: Change status of Caffé Praha`, `nav: Restaurant sections`, `section: Last 30 days`, `button: What is "Visitors · 30 days"?`, `button: What is "Scans · 30 days"?`, `button: What is "Menu views · 30 days"?`, `button: What is "Rating · 30 days"?`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko", "Mooko", ""

**Placeholders**: q: Find a restaurant

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| ADMIN | link | header | always | navigates to `/super-admin` | 157×24 | 224×24 |
| Find a restaurant | link | header | always | navigates to `/super-admin/restaurants` | 44×44 | hidden |
| Open menu | button | header | always |  | 44×44 | hidden |
| All restaurants | link | main | always | → `/super-admin/restaurants` | 126×44 | 119×44 |
| WhatsApp | link | main | always | `https://wa.me/<digits>` (new tab) | 129×44 | 119×44 |
| Email owner | link | main | always | `mailto:<owner email>` | 142×44 | 130×44 |
| Public page | link | main | always | `/b/<slug>` in a new tab (live restaurants only) | 139×44 | 127×44 |
| Change status of Caffé Praha | button | main | always | status menu (see Restaurants) | 16×44 | 16×44 |
| Overview | link | main | always | tab → `?tab=…` | 101×44 | 96×44 |
| Analytics | link | main | always | tab → `?tab=…` | 102×44 | 98×44 |
| Profile | link | main | always | tab → `?tab=…` | 81×44 | 78×44 |
| Menu 106 | link | main | always | tab → `?tab=…` | 110×44 | 106×44 |
| QR & NFC 1 | link | main | always | tab → `?tab=…` | 120×44 | 115×44 |
| Team 7 | link | main | always | tab → `?tab=…` | 90×44 | 86×44 |
| Plan & payments | link | main | always | tab → `?tab=…` | 155×44 | 147×44 |
| Activity | link | main | always | tab → `?tab=…` | 90×44 | 86×44 |
| What is "Visitors · 30 days"? | button | main | always |  | 32×32 | 32×32 |
| What is "Scans · 30 days"? | button | main | always |  | 32×32 | 32×32 |
| What is "Menu views · 30 days"? | button | main | always |  | 32×32 | 32×32 |
| What is "Rating · 30 days"? | button | main | always |  | 32×32 | 32×32 |
| <phone> | link | main | always | navigates to `tel:<phone>` | 131×19 | 123×17 |
| info@caffepraha.com | link | main | always | navigates to `mailto:info@caffepraha.com` | 155×19 | 145×17 |
| Quick search: restaurants | input (search) | other | 1440 only |  | hidden | 224×44 |
| Overview | link | other | 1440 only | navigates to `/super-admin` | hidden | 232×44 |
| Restaurants | link | other | 1440 only | navigates to `/super-admin/restaurants` | hidden | 232×44 |
| Billing | link | other | 1440 only | navigates to `/super-admin/payments` | hidden | 232×44 |
| Platform settings | link | other | 1440 only | navigates to `/super-admin/brand-page` | hidden | 232×44 |
| Security | link | other | 1440 only | navigates to `/super-admin/users` | hidden | 232×44 |
| Restaurant dashboard | link | other | 1440 only | navigates to `/dashboard` | hidden | 232×44 |
| Sign out | button | other | 1440 only |  | hidden | 232×44 |

Role required: Super Admin (AAL2). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

**Subscription** (`SubscriptionControl`, server action, `noValidate`):

| Field | Type | Rules | Error |
|---|---|---|---|
| Plan | select of active plans (plus the current one, marked "(inactive)") | required | "Choose a plan." |
| Status | select Trial / Active / Past due / Suspended, with a hint under it | — | — |
| Trial ends on / Payment was due on / Renews on | date (disabled for Suspended) | required for Trial and Past due | "Set when the trial ends." / "Set when payment was due (grace runs 7 days from it)." |
| Note (optional) | text, max 500, placeholder "e.g. invoice #104, paid by bank transfer" | ≤ 500 | "Keep the note under 500 characters." |
| Custom limits for this restaurant (Chain or a special deal) | checkbox; shows Branches, Menu items, Team members, QR / NFC codes (number, placeholder = the plan's limit or ∞) | whole numbers ≥ 0; at least one when ticked | "Whole numbers only." / "Can't be negative." / "Enter at least one custom limit, or turn custom limits off." |

Status hints: Trial "Live until the trial end date."; Active "Live until the renewal date, then 7 days' grace. Leave the date empty for no end."; Past due "Live for 7 days after the due date, then 'temporarily unavailable'."; Suspended "Offline now. Guests see 'temporarily unavailable'." With no active plan at all: "Create an active plan first."

**Extend trial**: Days (default 7, 1-365) and "Reason (documented)" (3-500 characters, "Document the reason."). No active trial → "This restaurant has no active trial."

**Add an owner**: "Owner email" (valid email, "Enter a valid email.").

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /super-admin/restaurants/<uuid> | Caffé Praha | [default-320.webp](../screenshots/admin/restaurants-id/default-320.webp), [default-390.webp](../screenshots/admin/restaurants-id/default-390.webp), [default-768.webp](../screenshots/admin/restaurants-id/default-768.webp), [default-1440.webp](../screenshots/admin/restaurants-id/default-1440.webp) |
| analytics | 390, 1440 | 200 /super-admin/restaurants/<uuid>?tab=analytics | Caffé Praha | [analytics-390.webp](../screenshots/admin/restaurants-id/analytics-390.webp), [analytics-1440.webp](../screenshots/admin/restaurants-id/analytics-1440.webp) |
| profile | 390, 1440 | 200 /super-admin/restaurants/<uuid>?tab=profile | Caffé Praha | [profile-390.webp](../screenshots/admin/restaurants-id/profile-390.webp), [profile-1440.webp](../screenshots/admin/restaurants-id/profile-1440.webp) |
| menu | 390, 1440 | 200 /super-admin/restaurants/<uuid>?tab=menu | Caffé Praha | [menu-390.webp](../screenshots/admin/restaurants-id/menu-390.webp), [menu-1440.webp](../screenshots/admin/restaurants-id/menu-1440.webp) |
| codes | 390, 1440 | 200 /super-admin/restaurants/<uuid>?tab=codes | Caffé Praha | [codes-390.webp](../screenshots/admin/restaurants-id/codes-390.webp), [codes-1440.webp](../screenshots/admin/restaurants-id/codes-1440.webp) |
| team | 390, 1440 | 200 /super-admin/restaurants/<uuid>?tab=team | Caffé Praha | [team-390.webp](../screenshots/admin/restaurants-id/team-390.webp), [team-1440.webp](../screenshots/admin/restaurants-id/team-1440.webp) |
| plan | 320, 390, 768, 1440 | 200 /super-admin/restaurants/<uuid>?tab=plan | Caffé Praha | [plan-320.webp](../screenshots/admin/restaurants-id/plan-320.webp), [plan-390.webp](../screenshots/admin/restaurants-id/plan-390.webp), [plan-768.webp](../screenshots/admin/restaurants-id/plan-768.webp), [plan-1440.webp](../screenshots/admin/restaurants-id/plan-1440.webp) |
| plan-custom-limits | 390, 1440 | 200 /super-admin/restaurants/<uuid>?tab=plan (ticked custom limits (not saved)) | Caffé Praha | [plan-custom-limits-390.webp](../screenshots/admin/restaurants-id/plan-custom-limits-390.webp), [plan-custom-limits-1440.webp](../screenshots/admin/restaurants-id/plan-custom-limits-1440.webp) |
| activity | 390, 1440 | 200 /super-admin/restaurants/<uuid>?tab=activity | Caffé Praha | [activity-390.webp](../screenshots/admin/restaurants-id/activity-390.webp), [activity-1440.webp](../screenshots/admin/restaurants-id/activity-1440.webp) |
| status-menu | 390, 1440 | 200 /super-admin/restaurants/<uuid> | Caffé Praha | [status-menu-390.webp](../screenshots/admin/restaurants-id/status-menu-390.webp), [status-menu-1440.webp](../screenshots/admin/restaurants-id/status-menu-1440.webp) |
| sparse-overview | 390, 1440 | 200 /super-admin/restaurants/<uuid> | Bc Cafe | [sparse-overview-390.webp](../screenshots/admin/restaurants-id/sparse-overview-390.webp), [sparse-overview-1440.webp](../screenshots/admin/restaurants-id/sparse-overview-1440.webp) |
| trial-plan | 390, 1440 | 200 /super-admin/restaurants/<uuid>?tab=plan | Bc Cafe | [trial-plan-390.webp](../screenshots/admin/restaurants-id/trial-plan-390.webp), [trial-plan-1440.webp](../screenshots/admin/restaurants-id/trial-plan-1440.webp) |
| empty-codes | 390, 1440 | 200 /super-admin/restaurants/<uuid>?tab=codes | Bc Cafe | [empty-codes-390.webp](../screenshots/admin/restaurants-id/empty-codes-390.webp), [empty-codes-1440.webp](../screenshots/admin/restaurants-id/empty-codes-1440.webp) |
| not-found | 390, 1440 | 200 /super-admin/restaurants/<uuid> | Page not found | [not-found-390.webp](../screenshots/admin/restaurants-id/not-found-390.webp), [not-found-1440.webp](../screenshots/admin/restaurants-id/not-found-1440.webp) |
| flags-off | 390, 1440 | 200 /super-admin/restaurants/<uuid> | Caffé Praha | [flags-off-390.webp](../screenshots/admin/restaurants-id/flags-off-390.webp), [flags-off-1440.webp](../screenshots/admin/restaurants-id/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| Caffé Praha overview | Growth · active · no expiry, setup health, contact, 1 branch (default) | browser |
| analytics / profile / menu / QR & NFC / team / activity | one state each | browser |
| plan tab | plan form with Growth / Active and "Renews on" prefilled 12/03/2126 (the ~100-year "no expiry" date), usage bars (Branches 1/3, Menu Items 106/150, Team Members 7/10, QR / NFC Codes 1/25), "No payments submitted." (state plan) | browser |
| custom limits ticked | four limit fields with the plan's limits as placeholders (state plan-custom-limits) | browser |
| sparse restaurant | Bc Cafe: initials tile, checklist mostly crossed, "Not added" contact rows (state sparse-overview) | browser |
| trial with payments | Extend trial form and a payments list (state trial-plan, local rows) | browser |
| no codes | "No QR codes or NFC tags yet." (state empty-codes) | browser |
| unknown id | 404 (state not-found) | browser |
| status menu open | Suspend / Archive (state status-menu) | browser |
| flags off | same page (state flags-off) | browser |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Menu: Change status of <restaurant>

| Item | Value |
|---|---|
| Kind | dropdown menu |
| Opened by | "…" in the identity header |
| Title | none |
| Text | Suspend, Archive (active) |
| Fields | none |
| Buttons | none |
| Result | browser confirm for Suspend/Archive, then toast |
| Roles | Super Admin |
| Evidence | browser: [status-menu-390](../screenshots/admin/restaurants-id/status-menu-390.webp), [status-menu-1440](../screenshots/admin/restaurants-id/status-menu-1440.webp) |

#### Select: Plan / Status

| Item | Value |
|---|---|
| Kind | listbox |
| Opened by | the Plan and Status fields |
| Title | none |
| Text | active plans; Trial, Active, Past due, Suspended |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | Super Admin |
| Evidence | code `restaurant-admin-panels.tsx` |

## 9. Data in

`getRestaurantDetailForAdmin(id)` (restaurant, branches, team with profiles, subscriptions with plans, counts, plans); tabs load their own data: `getAnalytics` (owner RPCs; RLS lets admins read), `getAdminRestaurantProfile` (socials, Wi-Fi names and whether a password exists, never the password), `getMenuForDashboard`, `getAdminRestaurantCodes`, `getAdminRestaurantBilling` (usage, payments), `getAuditLog({ restaurantId })`.

## 10. Data out and side effects

`setRestaurantStatus`, `setSubscription` (RPC `admin_set_subscription`, renewal date ends 23:59:59 Pakistan time), `endSubscription`, `extendTrial` (RPC `admin_extend_trial`), `addOwner` (RPC `admin_add_owner` + invite email). Each re-checks the AAL2 admin; the RPCs and triggers write the audit log and the public cache is dropped.

## 11. Roles

Super Admin only. Feedback appears as counts and the rating only; guest messages and contacts are never loaded.

## 12. Accessibility

Heading order (390): h1 "Caffé Praha" → h2 "Setup health 6/6" → h2 "Contact" → h2 "Branches 1".

Landmarks: header, main, nav "Restaurant sections", section "Last 30 days".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | ADMIN | outline 1px #111111 @0.5 |
| 2 | a | Find a restaurant | outline 1px #111111 @0.5 |
| 3 | button | Open menu | outline 1px #111111 @0.5 |
| 4 | a | All restaurants | outline 1px #111111 @0.5 |
| 5 | a | WhatsApp | shadow #111111 @0.5 0px 0px 0px 3px, |
| 6 | a | Email owner | shadow #111111 @0.5 0px 0px 0px 3px, |
| 7 | a | Public page | shadow #111111 @0.5 0px 0px 0px 3px, |
| 8 | button | Change status of Caffé Praha | shadow #111111 @0.5 0px 0px 0px 3px, |
| 9 | a | Overview | outline 1px #111111 @0.5 |
| 10 | a | Analytics | outline 1px #111111 @0.5 |
| 11 | a | Profile | outline 1px #111111 @0.5 |
| 12 | a | Menu 106 | outline 1px #111111 @0.5 |
| 13 | a | QR & NFC 1 | outline 1px #111111 @0.5 |
| 14 | a | Team 7 | outline 1px #111111 @0.5 |
| 15 | a | Plan & payments | outline 1px #111111 @0.5 |
| 16 | a | Activity | outline 1px #111111 @0.5 |
| 17 | button | What is "Visitors · 30 days"? | outline 1px #111111 @0.5 |
| 18 | button | What is "Scans · 30 days"? | outline 1px #111111 @0.5 |
| 19 | button | What is "Menu views · 30 days"? | outline 1px #111111 @0.5 |
| 20 | button | What is "Rating · 30 days"? | outline 1px #111111 @0.5 |
| 21 | a | <phone> | outline 1px #111111 @0.5 |
| 22 | a | info@caffepraha.com | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 2.91 | **no** | #979797 (hard-coded) | #FFFFFF (white / --card) | 15px / 600 | 106 | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | All restaurants | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F6 (hard-coded) | 13px / 400 | Karachi | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 600 | Analytics | 7 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Scans · 30 days | 4 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 16px / 600 | / 5 | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | Phone | 3 |
| 7.2 | yes | #A0A0A0 (hard-coded) | #111111 (brand black / --foreground) | 15px / 400 | Islamabad | 3 |
| 7.44 | yes | #3F4A28 (hard-coded) | #C7F36B (brand lime) | 15px / 400 | Visitors · 30 days | 1 |
| 11.36 | yes | #C7F36B (brand lime) | #292929 (hard-coded) | 13px / 600 | Published | 1 |

Controls under 44px in either dimension at 390: "ADMIN" 157×24, "Change status of Caffé Praha" 16×44, "What is "Visitors · 30 days"?" 32×32, "What is "Scans · 30 days"?" 32×32, "What is "Menu views · 30 days"?" 32×32, "What is "Rating · 30 days"?" 32×32, "<phone>" 131×19, "info@caffepraha.com" 155×19 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states (rows with ids starting `5bec0000-` and "Spec test" text, or recorded values changed and put back after each capture). Nothing was saved through the page: error states send input the server refuses before any write, menus and selects were opened and closed. Local two-factor was switched on in `supabase/config.jsonc` for this step only and switched off again afterwards.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 140 ms on span "Owner praha.owner@example.test"; 1440px 452 ms on span "Ground Floor, Shop 2, Plot 18 Agha Khan Rd, F-6 Markaz F 6 M".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 1qhkq9j_jo1ux.js 70, 2ljnh9juvzgid.js 54, 0-bv3-i-cdmfk.js 40, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31.

## 14. Tests

`tests/e2e/super-admin.spec.ts` (every admin page without horizontal overflow; access control: two-factor first, owners get 404); "search and open a restaurant's team", "manual billing: past due keeps a 7-day grace, suspended shows 'unavailable', reactivating restores; audited".

## 15. Known issues and open questions

- "Cancel" on the current subscription uses the browser's `window.confirm`, not the app's alert dialog ("Cancel this subscription?") and ends it at once (code `restaurant-admin-panels.tsx:213-225`).
- The Plan tab says "Limits are enforced on new items only" while the Plans page says "Limits are recorded for reference, not enforced yet." The owner dashboard does enforce them (Step 8a), so the Plans page text is out of date (code `page.tsx` Plan tab, `plans/page.tsx`).
- Saving the subscription has no confirmation, although Suspended takes the page offline at once (code `restaurant-admin-panels.tsx:SubscriptionControl`).
- Horizontal overflow at 390px on the Menu tab (category cards grow to 465px: long item names do not shrink inside the grid) and on a trial's Plan & payments tab with payments (the column grows to 544px: the payment line with method, reference and date does not truncate) (browser, states menu and trial-plan). The tab pills scrolling sideways is intended.
- The status "…" button in the black identity header is 16px wide (44px tall) at every width: the header's `[&_button]:h-11` override squeezes the icon button, so the tap target is far under 44×44 (browser, measured at 390 and 1440).
- Unknown restaurant ids show "Page not found" with HTTP status 200 (see `admin/super-admin.md`) (browser, state not-found).
- Contrast 2.91:1 for 15px text "106" (#979797 on #FFFFFF), below AA (browser, 390).
