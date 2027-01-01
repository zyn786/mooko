# Home (owner dashboard)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard` | owner | partial | 2026-12-19 | all V2 flags on (port 3100); no flag; flags-off build renders the same page (state flags-off) | local test owner and manager of Caffé Praha (Growth plan, active); local test owner of the new café "Bc Cafe" (Starter trial, empty menu); a signed-in account with no restaurant |

**Status:** partial


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`. Status note: the pending-payment banner is from code only here; it is captured with Billing in part 8c.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/page.tsx`; layout `src/app/dashboard/layout.tsx` (chrome, top bar, error boundary `error.tsx` with "Back to dashboard"); components `src/components/dashboard/home-hero.tsx`, `live-preview.tsx`, `feedback-bars.tsx`, `auto-refresh.tsx`, `src/components/pwa/install-card.tsx` | code |
| Who can open it | any signed-in account (the dashboard layout sends anonymous visitors to `/login?next=…`, 307, browser). Owners and managers get the overview; a dashboard member with the `staff` role is sent to `/dashboard/menu` (`page.tsx:62`); an account with no restaurant sees "Welcome to Mooko" | code, browser |
| Refresh | `AutoRefresh`: `router.refresh()` every 15 s while the tab is visible, and once when the tab becomes visible again (`auto-refresh.tsx:11-30`) | code |
| Loading | `DashboardHomeSkeleton` inside Suspense | code |
| Title | "Home · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

The owner's first screen: is the page live, how did the last 7 days go, what is the one thing to do next (plan banner or setup step), feedback at a glance, and plan usage. Primary action: the lime "Next step" link in the setup card (or the banner's button when a plan problem exists).

|  |  |
|---|---|
| Arrives from | sign-in (`/auth/callback` → `/dashboard`), the sidebar "Home", the tab bar "Home" |
| Exits | Edit profile / Finish your profile → `/dashboard/profile`; setup steps; "Full analytics" → `/dashboard/analytics`; "Open inbox" → `/dashboard/feedback`; plan row and banners → `/dashboard/settings/billing`; usage rows → menu, locations, QR |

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
| Edit profile | /dashboard/profile | main |  |
| Full analytics | /dashboard/analytics | main |  |
| Next step Add your Google review link | /dashboard/profile | main |  |
| Add your Google review link (to do) | /dashboard/profile | main |  |
| Open inbox 1 new | /dashboard/feedback | main |  |
| Plan Growth · renews 3 Dec | /dashboard/settings/billing | main |  |
| Menu items 106 of 150 menu items | /dashboard/menu | main |  |
| Branches 1 of 3 branches | /dashboard/profile?tab=locations | main |  |
| QR / NFC codes 1 of 25 QR / NFC codes | /dashboard/qr | main |  |
| Preview | /b/cafe-praha | main | new tab |
| 1 (1 unread) Feedback | /dashboard/feedback | other |  |
| localhost:3100/b/cafe-praha (opens your page in a new tab) | /b/cafe-praha | main | new tab |

## 3. Layout

Main column, then a sticky live preview on the right from 1280px (`live-preview.tsx:30`, `hidden … xl:block`).

1. **Hero** (black card, `aria-label="Your restaurant"`): logo or lime initial tile, small "HOME" h1, café name, status pill, address (one line), a note when not live, a link pill with copy (below 1280px), "Edit profile" (live; phones show "Edit", beside the link pill) or "Finish your profile" (otherwise), then "Last 7 days" with four tiles (Visitors, QR & NFC scans, Menu views, Feedback; each sums the last 7 daily rows of the 30-day analytics series, `page.tsx:114-120`), an info button with the metric definitions, and "Full analytics".
2. **Plan banner** (owners only; one at a time, `planBanner`, `page.tsx:248-343`), first match wins:

| Condition | Title / body | Button | Tone |
|---|---|---|---|
| a payment is pending or under review | "Your payment is being reviewed" / "We'll activate your plan as soon as it's verified." | View billing | white, `role=status` |
| not entitled, subscription suspended | "Your page is offline" / "Your subscription is suspended, so guests see a 'temporarily unavailable' page. Submit a payment or contact us to reactivate." | Choose a plan | red, `role=alert` |
| not entitled, otherwise | "Your page is offline" / "Your trial or subscription has ended. Choose a plan to bring your QR codes and page back." | Choose a plan | red |
| active or past due and the period has ended (inside the 7-day grace) | "Your payment is overdue" / "Your page stays online until <period end + 7 days>. Pay now to avoid any interruption." | Pay now | red |
| trial with 3 days or fewer left | black card "Free trial ending soon", "<n> days left ends <date>", lime progress bar "Trial used" | Choose a plan | black |
| paid, period ends within 7 days | "<plan> renews in <n> days" / "Paid through <date>. Submit your next payment to stay online." | Pay now | white |

   "Entitled" = RPC `has_active_subscription`: trialing before `trial_ends_at`, or active/past due until `current_period_end` + 7 days, or active/past due with no period end (migration function body, read from the local database).
3. **Setup checklist** (2027-01-01, replaces "Set up your profile"; `SetupHome`): café details, menu, Wi-Fi and hours, test scan, table cards, Google review link, staff (owners), loyalty (when on), and publishing when the page is off. While a core item is open and the café has under 20 scans it replaces the hero: "Salam, <café>.", "<n>/<total>", the open items, finished ones as lime chips, and scans and feedback of the last 7 days. After that it is one card, "<n> quick things left", hidden when all is done (on phones also when a banner shows). Items open a step of `/onboarding` and come back; the review link and the loyalty reward are filled in right in the list.
4. **Install card** only when there is no banner and setup is done.
5. Two cards (one column below 768px): **Feedback** (30-day average to one decimal with stars and "from <n> rating(s) · last 30 days", a 30-day bar chart, "Open inbox" with a lime "<n> new" count, 99+ cap) and **Plan & usage** ("Account" badge when the restaurant is not active; "Plan" row for owners: "Free trial · ends <date>", "<plan> · renews <date>" or "No active plan"; meters Menu items, Branches, QR / NFC codes as "<used> of <limit>" with a bar that turns amber from 80% and red at the limit; unlimited shows the count only).
6. **Live preview** (1280px+): the public page in a phone frame and "Scan with your phone" with a QR code and the link; when not live, "Your page isn't live yet" / "The preview appears here once Mooko approves your restaurant and you publish it."

Status pill (`page.tsx:40-48, 105-112`): Live (lime) when approved, published and entitled; Paused (amber) when approved and published but not entitled; otherwise the restaurant status: Pending approval, Approved, Suspended (amber), Archived. Hero note when not live: the status text, or "Your trial or subscription has ended, so guests see a 'temporarily unavailable' page." when paused.

Full-page screenshots at 320 and 390 show the fixed bottom tab bar part-way down the image: the bar is `position: fixed` and the screenshot stitches the whole page, so it lands where the first screen ended. On a phone it stays at the bottom of the screen. Cards with the `rise` entry animation can look faded in some screenshots: the animation (opacity from 0.3) was still running when the image was taken (measured: opacity 0.3 at 300 ms, 1 at 1,500 ms).

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 1668px | none | sticky header 320×53px top 0px z30; fixed nav "Quick navigation" 320×54px bottom 0px z30 | [default-320.webp](../screenshots/owner/dashboard/default-320.webp) |
| 390px | 1584px | none | sticky header 390×53px top 0px z30; fixed nav "Quick navigation" 390×54px bottom 0px z30 | [default-390.webp](../screenshots/owner/dashboard/default-390.webp) |
| 768px | 1132px | none | sticky header 768×53px top 0px z30; fixed nav "Quick navigation" 768×54px bottom 0px z30 | [default-768.webp](../screenshots/owner/dashboard/default-768.webp) |
| 1440px | 1075px | none | sticky aside 256×900px top 0px zauto; sticky div 1184×64px top 0px z30; sticky aside "Live preview" 317×780px top 96px zauto | [default-1440.webp](../screenshots/owner/dashboard/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/53 | aside @0/900 |
| nav "Quick navigation" @790/54 | nav "Dashboard" @120/366 |
| main @53/1531 | main @64/1011 |
| section "Your restaurant" @77/422 | section "Your restaurant" @96/262 |
|  | aside "Live preview" @96/780 |
|  | section "Share your page" @778/98 |

Text visible at 320 but not 1440: "unread)", "More", "(opens your page in a new tab)".

Text visible at 1440 but not 320: "owner", "Orders", "Analytics", "Loyalty", "Settings", "Page live", "PO", "Scan with your phone".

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
| body | Caffé Praha Home Menu QR & NFC 1 (1 unre | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1584 |
| main | HOME Caffé Praha Live Ground Floor, Shop | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 112px | none | 390×1531 |
| h1 | HOME | Plus Jakarta Sans 13px/18px 600 ls 0.325px (1440: 12px/16px) | #FFFFFF @0.6 (hard-coded) | #000000 @0 (transparent) | none | 0px | 0px | none | 254×18 |
| h2 | Caffé Praha Live | Plus Jakarta Sans 20px/25px 700 ls -0.5px (1440: 24px/30px) | #FFFFFF (white / --card) | #000000 @0 (transparent) | none | 0px | 0px | none | 168×25 |
| bodyText | Ground Floor, Shop 2, Plot 18 Agha Khan | Inter 15px/22px 400 (1440: 14px/20px) | #FFFFFF @0.6 (hard-coded) | #000000 @0 (transparent) | none | 0px | 0px | none | 254×22 |
| mutedText | from 1 rating · last 30 days | Inter 13px/18px 400 (1440: 12px/16px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 165×18 |
| primaryButton | Open inbox 1 new | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 12px | none | 316×48 |
| limeButton | Next step Add your Google review link | Inter 15px/22px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 12px | 0px 16px | none | 316×56 |
| textLink | localhost:3100/b/cafe-praha (opens your | Inter 13px/18px 500 | #FFFFFF @0.8 (hard-coded) | #000000 @0 (transparent) | none | 0px | 0px | none | 195×18 |
| card | Set up your profile 8/9 done Next step A | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 20px 0px | none | 350×281 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×53 |
| badge | Live | Plus Jakarta Sans 13px/18px 700 ls -0.5px (1440: 12px/16px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 3.35544e+07px | 2px 8px | none | 52×22 |

Icons (lucide, rendered size, count at 390): layout-dashboard 24px ×1, utensils 24px ×1, qr-code 24px ×1, message-square-heart 24px ×1, ellipsis 24px ×1, map-pin 14px ×1, arrow-up-right 14px ×1, link 16px ×1, info 16px ×1, arrow-right 14px ×1, arrow-right 16px ×2, circle 20px ×1, circle-check 20px ×1, chevron-down 16px ×1, star 16px ×5, chevron-right 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 63x18 | "Mooko" | lazy |
| img | /logo/logo.svg |  | 0x0 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_72,h_72,g_auto/v1796484336/mooko/restaurants/d9b | 72x72 | 0x0 | "" (decorative) |  |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_112,h_112,g_auto/v1796484336/mooko/restaurants/d | 112x112 | 48x48 | "" (decorative) |  |
| img | data:image/… | 150x150 | 0x0 | "QR code for http://localhost:3100/b/cafe-praha" |  |

Motion at 390 (computed after load): `section.rise.relative.overflow-hidden` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1; `div.flex.flex-col.gap-(--card-gap)` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.07s; `div.rise.grid.grid-cols-1` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.21s. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (11); color, background-color, border-color, outline-color, text-d 0.2s cubic-bezier(0.4, 0, 0.2, 1) (5); width 0.7s cubic-bezier(0.2, 0, 0, 1) (1); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1); color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha

**main**

- HOME
- Caffé Praha
- Live
- Ground Floor, Shop 2, Plot 18 Agha Khan Rd, F-6 Markaz F 6 Markaz F-6, Islamabad, 04403, Pakistan
- localhost:3100/b/cafe-praha
- (opens your page in a new tab)
- Edit profile
- Last 7 days
- Full analytics
- Visitors
- 14
- QR & NFC scans
- 4
- Menu views
- 99
- Feedback
- 1
- Set up your profile
- 8/9 done
- Next step
- Add your Google review link
- Add your Google review link
- (to do)
- 8 done
- Feedback
- 5.0
- out of 5 on average
- from 1 rating · last 30 days
- 1 feedback in the last 30 days
- 20 Nov
- Last 30 days
- 19 Dec
- Open inbox
- 1 new
- Plan & usage
- Plan
- Growth
- · renews 3 Dec
- Menu items
- 106 of 150
- menu items
- Branches
- 1 of 3
- branches
- QR / NFC codes
- 1 of 25
- QR / NFC codes

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- manager
- PM
- Bc Cafe
- localhost:3100/b/bc-cafe-1797451831912
- Upload your logo
- Add a cover photo
- Write a short description
- Add your address
- Set opening hours
- Build your menu
- No feedback in the last 30 days. It appears here as guests send it.
- Free trial
- ends 16 Jan
- 50
- branch
- Free trial: 28 days left
- B1
- Add contact details
- (done)
- Publish your profile
- Welcome to Mooko
- No restaurant linked yet
- Register your restaurant to get started, or wait for an invitation from your team.
- Register your restaurant
- SN
- Free trial ending soon
- left
- ends
- 21 Dec
- Choose a plan
- ends 21 Dec
- Free trial: 2 days left
- Paused
- Your trial or subscription has ended, so guests see a 'temporarily unavailable' page.
- Finish your profile
- Your page is offline
- Your trial or subscription has ended. Choose a plan to bring your QR codes and page back.
- ends 18 Dec
- Page offline: plan ended
- Next: Upload your logo
- Your page isn't live yet
- The preview appears here once Mooko approves your restaurant and you publish it.
- Your subscription is suspended, so guests see a 'temporarily unavailable' page. Submit a payment or
- No active plan
- Your payment is overdue
- Your page stays online until 24 Dec. Pay now to avoid any interruption.
- Pay now
- renews 17 Dec
- Growth renews in 5 days
- Paid through 24 Dec. Submit your next payment to stay online.
- renews 24 Dec
- Suspended
- Your public page is offline. Contact Mooko support.
- Account
- Page offline: suspended by Mooko
- QR / NFC code
- Estimated number of phones and computers that opened your page, menu or a QR/NFC link each day. Gues
- Times a Mooko QR code or NFC tag was opened.
- Times your digital menu was opened.
- Private feedback forms submitted by guests.

**aria-labels**: `a: Dashboard home`, `nav: Quick navigation`, `a: Dashboard home`, `nav: Dashboard`, `ul: Status`, `button: 1 new feedback`, `button: Account menu`, `section: Your restaurant`, `button: Copy page link`, `button: Share page link`, `button: What do these numbers mean?`, `div: Profile setup progress`, `span: Menu items used`, `span: Branches used`, `span: QR / NFC codes used`, `aside: Live preview`, `section: Share your page`, `button: Copy link`, `a: Preview`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", "", "", "QR code for http://localhost:3100/b/cafe-praha"

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Dashboard home | link | header | always | navigates to `/dashboard` | 63×18 | 92×24 |
| Home | link | other | always | navigates to `/dashboard` | 75×49 | 231×44 |
| Menu | link | other | always | navigates to `/dashboard/menu` | 75×49 | 231×44 |
| QR & NFC | link | other | always | navigates to `/dashboard/qr` | 75×49 | 231×44 |
| 1 (1 unread) Feedback | link | other | always | navigates to `/dashboard/feedback` | 75×49 | hidden |
| More | button | other | always |  | 75×49 | hidden |
| localhost:3100/b/cafe-praha (opens your page in a new tab) | link | main | always | navigates to `/b/cafe-praha` (new tab) | 195×18 | hidden |
| Copy page link | button | main | always | copies the public link (`CopyButton`) | 44×36 | hidden |
| Edit profile | link | main | always | → `/dashboard/profile` | 110×36 | 105×36 |
| What do these numbers mean? | button | main | always |  | 44×44 | hidden |
| Full analytics | link | main | always | → `/dashboard/analytics` | 116×36 | 110×36 |
| Next step Add your Google review link | link | main | always | → the first unfinished step's page | 316×56 | 721×56 |
| Add your Google review link (to do) | link | main | always | navigates to `/dashboard/profile` | 316×44 | 358×44 |
| 8 done | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 316×44 | 721×44 |
| Open inbox 1 new | link | main | always | → `/dashboard/feedback` | 316×48 | 327×44 |
| Plan Growth · renews 3 Dec | link | main | always | navigates to `/dashboard/settings/billing` | 316×44 | 327×20 |
| Menu items 106 of 150 menu items | link | main | always | navigates to `/dashboard/menu` | 316×44 | 327×32 |
| Branches 1 of 3 branches | link | main | always | navigates to `/dashboard/profile?tab=locations` | 316×44 | 327×32 |
| QR / NFC codes 1 of 25 QR / NFC codes | link | main | always | navigates to `/dashboard/qr` | 316×44 | 327×32 |
| Feedback 1 new | link | other | 1440 only | navigates to `/dashboard/feedback` | hidden | 231×44 |
| Orders | link | other | 1440 only | navigates to `/dashboard/orders` | hidden | 231×44 |
| Analytics | link | other | 1440 only | navigates to `/dashboard/analytics` | hidden | 231×44 |
| Loyalty | link | other | 1440 only | navigates to `/dashboard/loyalty` | hidden | 231×44 |
| Settings | link | other | 1440 only | navigates to `/dashboard/settings` | hidden | 231×44 |
| Page live | link | other | 1440 only | navigates to `/b/cafe-praha` | hidden | 107×36 |
| 1 | button | other | 1440 only |  | hidden | 44×44 |
| PO | button | other | 1440 only |  | hidden | 44×44 |
| Copy link | button | main | 1440 only | copies the public link (`CopyButton`) | hidden | 32×32 |
| Preview | link | main | 1440 only | navigates to `/b/cafe-praha` | hidden | 32×32 |

Role required: owner or manager of the restaurant (managers see no plan banner and no Plan row). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /dashboard | HOME | [default-320.webp](../screenshots/owner/dashboard/default-320.webp), [default-390.webp](../screenshots/owner/dashboard/default-390.webp), [default-768.webp](../screenshots/owner/dashboard/default-768.webp), [default-1440.webp](../screenshots/owner/dashboard/default-1440.webp) |
| manager | 390, 1440 | 200 /dashboard | HOME | [manager-390.webp](../screenshots/owner/dashboard/manager-390.webp), [manager-1440.webp](../screenshots/owner/dashboard/manager-1440.webp) |
| trial-setup | 320, 390, 1440 | 200 /dashboard | HOME | [trial-setup-320.webp](../screenshots/owner/dashboard/trial-setup-320.webp), [trial-setup-390.webp](../screenshots/owner/dashboard/trial-setup-390.webp), [trial-setup-1440.webp](../screenshots/owner/dashboard/trial-setup-1440.webp) |
| setup-done-list-open | 390, 1440 | 200 /dashboard | HOME | [setup-done-list-open-390.webp](../screenshots/owner/dashboard/setup-done-list-open-390.webp), [setup-done-list-open-1440.webp](../screenshots/owner/dashboard/setup-done-list-open-1440.webp) |
| no-restaurant | 390, 1440 | 200 /dashboard | Welcome to Mooko | [no-restaurant-390.webp](../screenshots/owner/dashboard/no-restaurant-390.webp), [no-restaurant-1440.webp](../screenshots/owner/dashboard/no-restaurant-1440.webp) |
| trial-ending | 390, 1440 | 200 /dashboard | HOME | [trial-ending-390.webp](../screenshots/owner/dashboard/trial-ending-390.webp), [trial-ending-1440.webp](../screenshots/owner/dashboard/trial-ending-1440.webp) |
| trial-ended | 390, 1440 | 200 /dashboard | HOME | [trial-ended-390.webp](../screenshots/owner/dashboard/trial-ended-390.webp), [trial-ended-1440.webp](../screenshots/owner/dashboard/trial-ended-1440.webp) |
| subscription-suspended | 390, 1440 | 200 /dashboard | HOME | [subscription-suspended-390.webp](../screenshots/owner/dashboard/subscription-suspended-390.webp), [subscription-suspended-1440.webp](../screenshots/owner/dashboard/subscription-suspended-1440.webp) |
| payment-overdue | 390, 1440 | 200 /dashboard | HOME | [payment-overdue-390.webp](../screenshots/owner/dashboard/payment-overdue-390.webp), [payment-overdue-1440.webp](../screenshots/owner/dashboard/payment-overdue-1440.webp) |
| renews-soon | 390, 1440 | 200 /dashboard | HOME | [renews-soon-390.webp](../screenshots/owner/dashboard/renews-soon-390.webp), [renews-soon-1440.webp](../screenshots/owner/dashboard/renews-soon-1440.webp) |
| restaurant-suspended | 390, 1440 | 200 /dashboard | HOME | [restaurant-suspended-390.webp](../screenshots/owner/dashboard/restaurant-suspended-390.webp), [restaurant-suspended-1440.webp](../screenshots/owner/dashboard/restaurant-suspended-1440.webp) |
| plan-at-limit | 390, 1440 | 200 /dashboard | HOME | [plan-at-limit-390.webp](../screenshots/owner/dashboard/plan-at-limit-390.webp), [plan-at-limit-1440.webp](../screenshots/owner/dashboard/plan-at-limit-1440.webp) |
| flags-off | 390, 1440 | 200 /dashboard | HOME | [flags-off-390.webp](../screenshots/owner/dashboard/flags-off-390.webp), [flags-off-1440.webp](../screenshots/owner/dashboard/flags-off-1440.webp) |
| stat-definitions | 390 | 200 /dashboard | HOME | [stat-definitions-390.webp](../screenshots/owner/dashboard/stat-definitions-390.webp) |

| State | What shows | Source |
|---|---|---|
| owner, active paid plan | default (Caffé Praha, Growth, renews far in the future): no banner, setup 8/9 | browser |
| manager | same page without the Plan row; no plan banner (billing rows are owner-only, `page.tsx:74-75`) (state manager) | browser |
| new café on a trial | "Free trial · ends 15 Jan", setup 2/9 with "Next step Upload your logo" (state trial-setup); finished steps opened (state setup-done-list-open) | browser |
| trial ending (2 days left) | black banner "Free trial ending soon" / "2 days left ends 21 Dec" (state trial-ending) | browser |
| trial ended | red "Your page is offline"; hero pill "Paused"; top bar "Page offline: plan ended" (state trial-ended) | browser |
| subscription suspended | red "Your page is offline" with the suspended text; Plan "No active plan" (state subscription-suspended) | browser |
| payment overdue (inside grace) | "Your payment is overdue" / "Your page stays online until 24 Dec. …" (state payment-overdue) | browser |
| renews soon | "Growth renews in 5 days" / "Paid through 24 Dec. …" (state renews-soon) | browser |
| restaurant suspended by Mooko | pill "Suspended", note "Your public page is offline. Contact Mooko support.", Account "Suspended", top bar "Page offline: suspended by Mooko" (state restaurant-suspended) | browser |
| plan at its limit | menu items 106 of 106 and QR / NFC codes 1 of 1 in red (state plan-at-limit) | browser |
| payment under review | white "Your payment is being reviewed" banner; not rendered here (no local payment method to submit against); see `dashboard-settings-billing.md` | code `page.tsx:253-262` |
| no restaurant | h1 "Welcome to Mooko", "No restaurant linked yet", "Register your restaurant" (state no-restaurant) | browser |
| staff-role member | redirect to `/dashboard/menu` (not rendered: no local dashboard member has the staff role) | code `page.tsx:60-63` |
| error | `RouteError` with "Back to dashboard" (not rendered) | code `src/app/dashboard/error.tsx` |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Panel: What do these numbers mean?

| Item | Value |
|---|---|
| Kind | inline panel (below 1024px; desktop shows the same text as hover titles on the tiles) |
| Opened by | the (i) button "What do these numbers mean?" next to "Last 7 days" (`aria-expanded`, `aria-controls="stat-defs"`) |
| Title | none |
| Text | a definition list: each tile's label and its definition from `src/features/analytics/metrics.ts` (e.g. "QR & NFC scans" — "Times a Mooko QR code or NFC tag was opened.", "Menu views" — "Times your digital menu was opened.", "Feedback" — "Private feedback forms submitted by guests.") |
| Fields | none |
| Buttons | the same (i) button closes it |
| Result | none |
| Roles | owner and manager |
| Evidence | browser: [stat-definitions-390](../screenshots/owner/dashboard/stat-definitions-390.webp); code `src/components/dashboard/hero-week.tsx:12-70` |

#### Disclosure: <n> done

| Item | Value |
|---|---|
| Kind | `<details>` in the setup card |
| Opened by | "<n> done" under the open steps |
| Title | none |
| Text | the finished steps, struck through, each still a link |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | owner and manager |
| Evidence | browser: [setup-done-list-open-390](../screenshots/owner/dashboard/setup-done-list-open-390.webp), [setup-done-list-open-1440](../screenshots/owner/dashboard/setup-done-list-open-1440.webp) |

## 9. Data in

`getRestaurantAccess()`; then in parallel `getRestaurant`, `getMenuForDashboard` (item count for the setup step), `getFeedbackSummary` (30-day average, count, unread), `getEntitlement` (RPC `has_active_subscription` with the service-role client; any error counts as not entitled), `getBillingData` (owners only), `getAnalytics` (30-day range in the restaurant's time zone), `getPlanUsage` (RPC `plan_usage`) (`page.tsx:66-79`).

## 10. Data out and side effects

not applicable (the page writes nothing; it refreshes itself every 15 s)

## 11. Roles

Owner: everything above. Manager: no plan banner, no Plan row (owner-only billing data); everything else the same (browser, state manager). Staff-role dashboard member: redirected to the menu availability board. Account with no restaurant: the welcome state. Super Admin without a restaurant: the same welcome state with admin wording (`NoRestaurantState isAdmin`, not rendered).

## 12. Accessibility

Heading order (390): h1 "HOME" → h2 "Caffé Praha Live" → h2 "Last 7 days" → h2 "Set up your profile 8/9 done" → h2 "Feedback" → h2 "Plan & usage".

Landmarks: header, nav "Quick navigation", main, section "Your restaurant".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Dashboard home | outline 1px #111111 @0.5 |
| 2 | a | Home | outline 1px #111111 @0.5 |
| 3 | a | Menu | outline 1px #111111 @0.5 |
| 4 | a | QR & NFC | outline 1px #111111 @0.5 |
| 5 | a | 1 (1 unread) Feedback | outline 1px #111111 @0.5 |
| 6 | button | More | outline 1px #111111 @0.5 |
| 7 | a | localhost:3100/b/cafe-praha (opens your page in a | outline 1px #111111 @0.5 |
| 8 | button | Copy page link | outline 1px #111111 @0.5 |
| 9 | a | Edit profile | outline 1px #111111 @0.5 |
| 10 | button | What do these numbers mean? | outline 2px #C7F36B |
| 11 | a | Full analytics | outline 1px #111111 @0.5 |
| 12 | a | Next step Add your Google review link | outline 1px #111111 @0.5 |
| 13 | a | Add your Google review link (to do) | outline 1px #111111 @0.5 |
| 14 | summary | 8 done | outline 1px #111111 @0.5 |
| 15 | a | Open inbox 1 new | shadow #111111 @0.5 0px 0px 0px 3px, |
| 16 | a | Plan Growth · renews 3 Dec | outline 1px #111111 @0.5 |
| 17 | a | Menu items 106 of 150 menu items | outline 1px #111111 @0.5 |
| 18 | a | Branches 1 of 3 branches | outline 1px #111111 @0.5 |
| 19 | a | QR / NFC codes 1 of 25 QR / NFC codes | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | Menu | 5 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 500 | 8/9 done | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | 8 done | 9 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | from 1 rating · last 30 days | 1 |
| 6.37 | yes | #47542C (hard-coded) | #C7F36B (brand lime) | 13px / 500 | Next step | 1 |
| 6.72 | yes | #A5A5A5 (hard-coded) | #1F1F1F (hard-coded) | 13px / 400 | Visitors | 4 |
| 7.2 | yes | #A0A0A0 (hard-coded) | #111111 (brand black / --foreground) | 13px / 600 | HOME | 1 |
| 7.2 | yes | #A0A0A0 (hard-coded) | #111111 (brand black / --foreground) | 15px / 400 | Ground Floor, Shop 2, Plot 18 Agha Khan Rd, F-6 Ma | 1 |
| 9.43 | yes | #B7B7B7 (hard-coded) | #111111 (brand black / --foreground) | 13px / 600 | Last 7 days | 1 |
| 9.8 | yes | #D4D4D4 (hard-coded) | #292929 (hard-coded) | 13px / 500 | localhost:3100/b/cafe-praha | 2 |

Controls under 44px in either dimension at 390: "Dashboard home" 63×18, "localhost:3100/b/cafe-praha (opens your page in a new tab)" 195×18, "Copy page link" 44×36, "Edit profile" 110×36, "Full analytics" 116×36 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 732 ms on span "Ground Floor, Shop 2, Plot 18 Agha Khan Rd, F-6 Markaz F 6 M"; 1440px 564 ms on span "Ground Floor, Shop 2, Plot 18 Agha Khan Rd, F-6 Markaz F 6 M".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 397xaspscj0yq.js 25, 0r6457oxkpmpf.js 16, 3l7xyu20gtf0k.js 13.

## 14. Tests

`tests/e2e/dashboard.spec.ts`, `tests/e2e/subscription-lifecycle.spec.ts`, `tests/e2e/plan-limits.spec.ts`, `tests/unit/subscriptions.test.ts`, `tests/unit/plan-limits.test.ts`, `supabase/tests/plan_limits_smoke.sql`.

## 15. Known issues and open questions

- After a trial ends by date, the Plan row still says "Free trial · ends 18 Dec" (a past date) next to the red "Your page is offline" banner (browser, state trial-ended). `planLabel` only says "No active plan" once the status itself changes (`page.tsx:235-240, 526-531`).
- Since 2027-01-02 the Plan row says "was due 17 Dec" once the date has passed, and "no expiry" for accounts without an end (`plan-date.ts`).
- When the page is not live for any reason (plan ended, suspended), the live preview says "The preview appears here once Mooko approves your restaurant and you publish it.", which is the wrong reason for an approved, published café (browser, states trial-ended, restaurant-suspended).
- The hero offers "Finish your profile" in every state that is not live, including an ended plan and a suspension, where finishing the profile does not bring the page back (browser).
- With a suspended subscription the hero note says "Your trial or subscription has ended…" while the banner below says it is suspended (browser, state subscription-suspended).
- On the Starter plan (1 branch) the Branches meter shows "1 of 1" in red, the at-limit colour, for every single-branch café in its normal state (browser, state trial-setup).
