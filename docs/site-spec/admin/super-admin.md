# Super Admin: Overview

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/super-admin` | admin | complete | 2026-12-29 | all V2 flags on (port 3100); no flag for the page; the Security section's "Event deliveries" entry and tab show only with `V2_EVENTS` on (flags-off state) | local test Super Admin `admin.check@example.test` (authenticator enrolled on the local database for this step; every admin capture uses an AAL2 session); local test owner of Caffé Praha (non-admin check); signed out |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/super-admin/page.tsx`; layout and gate `src/app/super-admin/layout.tsx`; two-factor screen `src/features/super-admin/components/mfa-gate.tsx`; navigation `src/features/super-admin/components/admin-nav.tsx`, sections `src/features/super-admin/sections.ts`; guest activity `src/features/super-admin/components/platform-activity.tsx` | code |
| Who can open it | signed out → the proxy redirects to `/login?next=…`; signed in without the `super_admin` role → 404 (`getAdminGate`, `src/features/super-admin/guard.ts:15-19`); admin whose session is not AAL2 → the two-factor screen replaces the page at the same address (`src/app/super-admin/layout.tsx:164-173`) | code, browser |
| Query string | `range` = 7, 30 or 90 (guest activity period; anything else → 30) | code |
| Title | "Super Admin · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

The Super Admin home: what needs action across Mooko, revenue, where every restaurant stands on plans, new restaurants, guest activity and recent audit entries. Primary action: "New restaurant".

|  |  |
|---|---|
| Arrives from | sign-in with `next=/super-admin`, the profile menu of an admin in the owner dashboard ("Open Super Admin"), the ADMIN logo on any admin page |
| Exits | attention cards → payments or a filtered restaurant list; "All subscriptions", "All restaurants", "Full audit log"; the Inbox tab; the sidebar; "Restaurant dashboard" → `/dashboard`; "Sign out" |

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
| New restaurant | /super-admin/restaurants/create | main |  |
| Inbox | /super-admin/inbox | main |  |
| All subscriptions | /super-admin/subscriptions | main |  |
| All restaurants | /super-admin/restaurants | main |  |
| 7 days | /super-admin?range=7 | main |  |
| 30 days | /super-admin | main |  |
| 90 days | /super-admin?range=90 | main |  |
| 1 Caffé Praha Islamabad · Café 14 visitors 4 scans 3.4 10 ratings | /super-admin/restaurants/<uuid>?tab=analytics | main |  |
| 2 Chai Adda Lahore 5 visitors 0 scans – no ratings | /super-admin/restaurants/<uuid>?tab=analytics | main |  |
| 3 Bc Cafe Lahore 1 visitor 0 scans – no ratings | /super-admin/restaurants/<uuid>?tab=analytics | main |  |
| Full audit log | /super-admin/audit-logs | main |  |
| Caffé Praha | /super-admin/restaurants/<uuid> | main |  |
| Bc Cafe | /super-admin/restaurants/<uuid> | main |  |
| Find a restaurant | /super-admin/restaurants | header |  |
| 1 Caffé Praha Islamabad · Café · 4 scans · ★ 3.4 14 visitors | /super-admin/restaurants/<uuid>?tab=analytics | main |  |
| 2 Chai Adda Lahore · 0 scans 5 visitors | /super-admin/restaurants/<uuid>?tab=analytics | main |  |
| 3 Bc Cafe Lahore · 0 scans 1 visitor | /super-admin/restaurants/<uuid>?tab=analytics | main |  |

## 3. Layout

**Admin shell** (every admin page, `layout.tsx:71-161`):

- Phones (below 768px): sticky black top bar 56px with the Mooko logo and a lime "ADMIN" badge (→ `/super-admin`), a search icon (→ `/super-admin/restaurants`) and a menu button that opens a drawer with the search box "Find a restaurant", the five entries, "Restaurant dashboard" and "Sign out".
- Tablets (768-1023px): a 72px black icon rail: app icon, search icon, the five entries as icons with tooltips, then dashboard and sign-out icons at the foot.
- Desktop (1024px and up): a 256px black sidebar: logo + ADMIN, the search box (a plain GET form to `/super-admin/restaurants?q=`), the entries Overview (with a lime count of new inbox messages), Restaurants, Billing, Platform settings, Security; footer "Restaurant dashboard" and "Sign out".
- Content: `max-w-7xl`, 24-40px padding. Each section page starts with its h1 (the section name), a description and a tab row (`AdminSectionTabs`, underlined active tab).
- Two-factor screen (session not AAL2): only the top bar with "Dashboard" and "Sign out", and a 448px white card: black shield icon, h1 "Two-factor verification", then either the first-time setup (text, 192px QR, "Can't scan? Enter this key: …") or "Enter the 6-digit code from your authenticator app.", a large centred 6-digit field "Authenticator code" and a full-width "Verify".

**This page**:

1. h1 "Overview", "What needs attention across Mooko.", "New restaurant" button; tabs Overview / Inbox (with a lime count when there are new messages).
2. **Needs attention**: up to four cards, only those with a count above 0 (lime background): "Payments to review", "Trials ending in 7 days", "Restaurants without a plan", "Not live yet", each with an icon tile, the count in large type, a hint and a link line. When none applies, one white line: "Nothing needs attention: no payments to review, trials ending, restaurants without a plan or waiting to go live."
3. **Revenue** (h2): a black card spanning two columns from 1024px, "Revenue this month" PKR in 36px, "This year …", "Approved payments only · Pakistan time", and a six-month bar chart (current month lime); beside it two stat tiles "Trial conversion" and "Payments approved / rejected" (each with a "What is …?" help button).
4. **Restaurants & plans** (h2, "All subscriptions" link): one stacked bar (Paid black, Free trial lime, Past due grey, No plan hatched) and a legend with counts and shares; footer counts (restaurants, active, pending when any, suspended, archived, active branches, team members) and "All restaurants". Then a "New restaurants this month" card with a six-month bar chart.
5. **Guest activity** (h2): a 7 / 30 / 90 days segmented control, a sentence like "Last 30 days · 3 of 9 restaurants had guests", four stat tiles (Visitors, QR & NFC scans, Page views, Feedback) with the change against the previous period, line charts "Visitors per day" and "Scans per day", "Most visited restaurants" ("Last 30 days. Opens the restaurant's analytics."; visitors, scans and average rating with the number of ratings per row), then "By city" and "By category" ("Restaurants, and visitors in this period.") with bars.
6. **Recent activity** card with "Full audit log" and the last audit entries.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 5850px | none | sticky header 320×56px top 0px z30 | [default-320.webp](../screenshots/admin/super-admin/default-320.webp) |
| 390px | 5165px | none | sticky header 390×56px top 0px z30 | [default-390.webp](../screenshots/admin/super-admin/default-390.webp) |
| 768px | 3865px | none | sticky aside 72×1024px top 0px zauto | [default-768.webp](../screenshots/admin/super-admin/default-768.webp) |
| 1440px | 3267px | none | sticky aside 256×900px top 0px zauto | [default-1440.webp](../screenshots/admin/super-admin/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/56 | aside @0/900 |
| main @56/5109 | nav "Super Admin" @116/228 |
| nav "Overview" @219/44 | main @0/3267 |
| section "Revenue" @435/450 | nav "Overview" @130/44 |
| nav "Date range" @1712/52 | section "Revenue" @334/211 |
| section "Totals" @1810/254 | nav "Date range" @1068/48 |
|  | section "Totals" @1132/146 |

Text visible at 320 but not 1440: "· ★ 3.4".

Text visible at 1440 but not 320: "Restaurants", "Billing", "Platform settings", "Security", "Restaurant dashboard", "Sign out", "3.4", "10 ratings", "no ratings".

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
| body | ADMIN Overview What needs attention acro | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×5165 |
| main | Overview What needs attention across Moo | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 16px | none | 390×5109 |
| h1 | Overview | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | Revenue | Plus Jakarta Sans 18px/28px 600 ls -0.45px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 72×28 |
| bodyText | What needs attention across Mooko. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| mutedText | What needs attention across Mooko. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| primaryButton | New restaurant | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 12px | none | 167×44 |
| textLink | All subscriptions | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 119×22 |
| card | Revenue this month PKR 0 This year PKR 0 | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 1px solid #E7E7E3 (--border) | 16px | 24px 0px | none | 350×316 |
| headerBar | ADMIN | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 0px | 0px | none | 390×56 |
| badge | ↓33% | Inter 13px/18px 600 (1440: 12px/16px) | #C10007 (hard-coded) | #FEF2F2 (hard-coded) | none | 3.35544e+07px | 2px 6px | none | 53×22 |

Icons (lucide, rendered size, count at 390): search 20px ×1, menu 20px ×1, plus 16px ×1, circle-check 20px ×1, info 14px ×6, credit-card 16px ×10, store 12px ×10.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /_next/image?url=%2Ficons%2Ficon-192.png&w=96&q=75 |  | 0x0 | "" (decorative) | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 0x0 | "Mooko" | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 84x24 | "Mooko" | lazy |
| svg |  |  | 316x200 | (none) |  |
| svg |  |  | 316x200 | (none) |  |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (3); background-color, color, box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1) (3). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- ADMIN

**main**

- Overview
- What needs attention across Mooko.
- New restaurant
- Overview
- Inbox
- Nothing needs attention: no payments to review, trials ending, restaurants without a plan or waiting to go live.
- Revenue
- Revenue this month
- PKR 0
- This year PKR 0
- Approved payments only · Pakistan time
- Revenue by month: Jul PKR 0, Aug PKR 0, Sep PKR 0, Oct PKR 0, Nov PKR 0, Dec PKR 0
- Jul
- Aug
- Sep
- Oct
- Nov
- Dec
- Trial conversion
- —
- Payments approved / rejected
- 0 / 0
- Restaurants & plans
- All subscriptions
- Paid
- 111%
- Active subscription
- Free trial
- 889%
- On the 30-day trial
- Past due
- 00%
- Live until the paid period ends
- No plan
- 00%
- Public links redirect home
- 9 restaurants
- 9 active
- 0 suspended
- 0 archived
- 9 active branches
- 17 team members
- All restaurants
- New restaurants this month
- 9
- 9 in the last 6 months · sign-ups and admin-created
- New restaurants by month: Jul 0, Aug 0, Sep 0, Oct 0, Nov 0, Dec 9
- Jul
- Aug
- Sep
- Oct
- Nov
- Dec
- Guest activity
- 7 days
- 30 days
- 90 days
- Last 30 days · 3 of 9 restaurants had guests
- Visitors
- 20
- QR & NFC scans
- 4
- Page views
- 62
- Feedback
- 10
- ↓33%vs 31 Oct – 29 Nov
- Visitors per day
- All restaurants, Pakistan time.
- 0
- 5
- 10
- 15
- 30 Nov
- 14 Dec
- 29 Dec
- 0
- Visitors per day: 20 visitors over 30 days, 0 on the last day. Use the data table below for every day.
- Scans per day
- QR codes and NFC tags.
- 0
- 1
- 2
- 3
- 4
- 30 Nov
- 14 Dec
- 29 Dec
- 0
- Scans per day: 4 scans over 30 days, 0 on the last day. Use the data table below for every day.
- Most visited restaurants
- Last 30 days. Opens the restaurant's analytics.
- 1
- Caffé Praha
- Islamabad · Café · 4 scans · ★ 3.4
- 14
- visitors
- 2
- Chai Adda
- Lahore · 0 scans
- 5
- visitors
- 3
- Bc Cafe
- Lahore · 0 scans
- 1
- visitor
- By city
- Restaurants, and visitors in this period.
- Islamabad
- 1 restaurant · 14
- Lahore
- 8 restaurants · 6
- By category
- Restaurants, and visitors in this period.
- Café
- 1 restaurant · 14
- No category
- 8 restaurants · 6
- Recent activity
- Full audit log
- Subscription updated
- Caffé Praha
- 29 Dec, 01:25
- Changed custom limits
- Automatic
- ·
- subscription.update
- Subscription updated
- Caffé Praha
- 29 Dec, 01:25
- Changed custom limits
- Automatic
- ·
- subscription.update
- Subscription updated
- Caffé Praha
- 29 Dec, 01:22
- Changed custom limits
- Automatic
- ·
- subscription.update
- Subscription updated
- Caffé Praha
- 29 Dec, 01:22
- Changed custom limits
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 29 Dec, 01:18
- Changed status
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 29 Dec, 01:18
- Changed status
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 29 Dec, 01:18
- Changed status
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 29 Dec, 01:17
- Changed status
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 29 Dec, 01:17
- Changed status, paid until, price snapshot minor, price snapshot currency
- Automatic
- ·
- subscription.update
- Subscription updated
- Bc Cafe
- 29 Dec, 01:17
- Changed status, paid until, price snapshot minor, price snapshot currency
- Automatic
- ·
- subscription.update

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Payments to review
- Owners are waiting for you to verify a transfer.
- Review payments
- Trials ending in 7 days
- Good moment to check in before their page goes offline.
- See these restaurants
- Restaurants without a plan
- Trial or subscription ended; their public links redirect home.
- Not live yet
- Waiting for approval, or approved but the owner hasn't published.
- 78
- 29 Dec, 02:14
- Changed trial end
- Payment record created
- payment.insert
- Payment method added
- payment_method.insert
- Last 7 days
- 100
- vs 16 Dec – 22 Dec
- 23 Dec
- 26 Dec
- Visitors per day: 0 visitors over 7 days, 0 on the last day.
- Scans per day: 0 scans over 7 days, 0 on the last day.
- No guest activity in this period.
- 29 Dec, 02:15
- Error 404
- Page not found
- This link doesn't go anywhere. It may have been mistyped, or the page has moved.
- Go to
- Owner dashboard
- Back to site
- Sign in to Mooko
- Enter your work email. We'll send a one-time code, no password needed.
- Work email
- Continue with email
- New to Mooko?
- Register your restaurant
- One tap.
- Everything
- connected.
- Menu, codes and feedback in one place
- Analytics over 7, 30 or 90 days
- Your team, each with the right access
- Made for cafés and restaurants in Pakistan.
- Dashboard
- Two-factor verification
- Super Admin access requires an authenticator app (Google Authenticator, 1Password, Authy…). Scan thi
- Can't scan? Enter this key:
- <local TOTP key>
- Authenticator code
- Verify
- <local TOTP key>
- <local TOTP key>
- <local TOTP key>
- <local TOTP key>
- Enter the 6-digit code from your authenticator app.
- <local TOTP key>
- <local TOTP key>
- That code didn't work. Wait for a new code and try again.
- <local TOTP key>

**aria-labels**: `a: Super Admin overview`, `a: Find a restaurant`, `nav: Super Admin`, `a: Overview`, `a: Restaurants`, `a: Billing`, `a: Platform settings`, `a: Security`, `a: Restaurant dashboard`, `input: Quick search: restaurants`, `nav: Super Admin`, `a: Find a restaurant`, `button: Open menu`, `nav: Overview`, `section: Revenue`, `button: What is "Trial conversion"?`, `button: What is "Payments approved / rejected"?`, `div: Paid: 1, Free trial: 8, Past due: 0, No plan: 0`, `nav: Date range`, `section: Totals`, `button: What is "Visitors"?`, `button: What is "QR & NFC scans"?`, `button: What is "Page views"?`, `button: What is "Feedback"?`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko", "Mooko"

**Placeholders**: q: Find a restaurant

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| ADMIN | link | header | always | navigates to `/super-admin` | 157×24 | 224×24 |
| Find a restaurant | link | header | always | search box: GET `/super-admin/restaurants?q=…` | 44×44 | hidden |
| Open menu | button | header | always |  | 44×44 | hidden |
| New restaurant | link | main | always | → `/super-admin/restaurants/create` | 167×44 | 152×44 |
| Overview | link | main | always | navigates to `/super-admin` | 93×44 | 232×44 |
| Inbox | link | main | always | tab → `/super-admin/inbox` | 64×44 | 69×44 |
| What is "Trial conversion"? | button | main | always | help popover with the metric's definition | 32×32 | 32×32 |
| What is "Payments approved / rejected"? | button | main | always | help popover with the metric's definition | 32×32 | 32×32 |
| All subscriptions | link | main | always | → `/super-admin/subscriptions` | 119×22 | 111×20 |
| All restaurants | link | main | always | → `/super-admin/restaurants` | 104×22 | 97×20 |
| 7 days | link | main | always | → `/super-admin?range=…` (server render of the activity block) | 111×44 | 76×40 |
| 30 days | link | main | always | → `/super-admin?range=…` (server render of the activity block) | 111×44 | 86×40 |
| 90 days | link | main | always | → `/super-admin?range=…` (server render of the activity block) | 111×44 | 86×40 |
| What is "Visitors"? | button | main | always | help popover with the metric's definition | 32×32 | 32×32 |
| What is "QR & NFC scans"? | button | main | always | help popover with the metric's definition | 32×32 | 32×32 |
| What is "Page views"? | button | main | always | help popover with the metric's definition | 32×32 | 32×32 |
| What is "Feedback"? | button | main | always | help popover with the metric's definition | 32×32 | 32×32 |
| 1 Caffé Praha Islamabad · Café · 4 scans · ★ 3.4 14 visitors | link | main | always | navigates to `/super-admin/restaurants/<uuid>?tab=analytics` | 316×56 | hidden |
| 2 Chai Adda Lahore · 0 scans 5 visitors | link | main | always | navigates to `/super-admin/restaurants/<uuid>?tab=analytics` | 316×56 | hidden |
| 3 Bc Cafe Lahore · 0 scans 1 visitor | link | main | always | navigates to `/super-admin/restaurants/<uuid>?tab=analytics` | 316×56 | hidden |
| Full audit log | link | main | always | → `/super-admin/audit-logs` | 91×22 | 85×20 |
| Caffé Praha | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 105×22 | 99×20 |
| Bc Cafe | link | main | always | navigates to `/super-admin/restaurants/<uuid>` | 81×22 | 77×20 |
| Quick search: restaurants | input (search) | other | 1440 only |  | hidden | 224×44 |
| Restaurants | link | other | 1440 only | navigates to `/super-admin/restaurants` | hidden | 232×44 |
| Billing | link | other | 1440 only | navigates to `/super-admin/payments` | hidden | 232×44 |
| Platform settings | link | other | 1440 only | navigates to `/super-admin/brand-page` | hidden | 232×44 |
| Security | link | other | 1440 only | navigates to `/super-admin/users` | hidden | 232×44 |
| Restaurant dashboard | link | other | 1440 only | navigates to `/dashboard` | hidden | 232×44 |
| Sign out | button | other | 1440 only | signs out (`SignOutButton`), back to `/login` | hidden | 232×44 |
| 1 Caffé Praha Islamabad · Café 14 visitors 4 scans 3.4 10 ratings | link | main | 1440 only | navigates to `/super-admin/restaurants/<uuid>?tab=analytics` | hidden | 1070×56 |
| 2 Chai Adda Lahore 5 visitors 0 scans – no ratings | link | main | 1440 only | navigates to `/super-admin/restaurants/<uuid>?tab=analytics` | hidden | 1070×56 |
| 3 Bc Cafe Lahore 1 visitor 0 scans – no ratings | link | main | 1440 only | navigates to `/super-admin/restaurants/<uuid>?tab=analytics` | hidden | 1070×56 |

Role required: Super Admin (AAL2). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

**Two-factor screen** (`mfa-gate.tsx`, client only):

| Field | Type | Rules | Error |
|---|---|---|---|
| Authenticator code (`#mfa-code`) | text, `inputmode=numeric`, `autocomplete=one-time-code`, max 6, autofocus | exactly 6 digits (checked in the browser) | "Enter the 6-digit code from your authenticator app." |

Wrong code: "That code didn't work. Wait for a new code and try again." (browser, state mfa-wrong-code). On first visit the screen removes earlier unverified enrolments and starts a new one (`mfa.enroll`, friendly name "Mooko admin"); a load failure shows "Could not load your security settings." or "Could not start authenticator setup." (code).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /super-admin | Overview | [default-320.webp](../screenshots/admin/super-admin/default-320.webp), [default-390.webp](../screenshots/admin/super-admin/default-390.webp), [default-768.webp](../screenshots/admin/super-admin/default-768.webp), [default-1440.webp](../screenshots/admin/super-admin/default-1440.webp) |
| attention | 320, 390, 768, 1440 | 200 /super-admin | Overview | [attention-320.webp](../screenshots/admin/super-admin/attention-320.webp), [attention-390.webp](../screenshots/admin/super-admin/attention-390.webp), [attention-768.webp](../screenshots/admin/super-admin/attention-768.webp), [attention-1440.webp](../screenshots/admin/super-admin/attention-1440.webp) |
| range-7 | 390, 1440 | 200 /super-admin?range=7 | Overview | [range-7-390.webp](../screenshots/admin/super-admin/range-7-390.webp), [range-7-1440.webp](../screenshots/admin/super-admin/range-7-1440.webp) |
| not-admin | 390, 1440 | 200 /super-admin | Page not found | [not-admin-390.webp](../screenshots/admin/super-admin/not-admin-390.webp), [not-admin-1440.webp](../screenshots/admin/super-admin/not-admin-1440.webp) |
| signed-out | 390, 1440 | 200 /login?next=%2Fsuper-admin | Sign in to Mooko | [signed-out-390.webp](../screenshots/admin/super-admin/signed-out-390.webp), [signed-out-1440.webp](../screenshots/admin/super-admin/signed-out-1440.webp) |
| flags-off | 390, 1440 | 200 /super-admin | Overview | [flags-off-390.webp](../screenshots/admin/super-admin/flags-off-390.webp), [flags-off-1440.webp](../screenshots/admin/super-admin/flags-off-1440.webp) |
| mfa-enroll | 320, 390, 768, 1440 | 200 /super-admin (first visit: authenticator setup (local test admin)) | Two-factor verification | [mfa-enroll-320.webp](../screenshots/admin/super-admin/mfa-enroll-320.webp), [mfa-enroll-390.webp](../screenshots/admin/super-admin/mfa-enroll-390.webp), [mfa-enroll-768.webp](../screenshots/admin/super-admin/mfa-enroll-768.webp), [mfa-enroll-1440.webp](../screenshots/admin/super-admin/mfa-enroll-1440.webp) |
| mfa-short-code | 390, 1440 | 200 /super-admin (typed 2 digits and pressed Verify) | Two-factor verification | [mfa-short-code-390.webp](../screenshots/admin/super-admin/mfa-short-code-390.webp), [mfa-short-code-1440.webp](../screenshots/admin/super-admin/mfa-short-code-1440.webp) |
| mfa-wrong-code | 390, 1440 | 200 /super-admin (typed a wrong 6-digit code) | Two-factor verification | [mfa-wrong-code-390.webp](../screenshots/admin/super-admin/mfa-wrong-code-390.webp), [mfa-wrong-code-1440.webp](../screenshots/admin/super-admin/mfa-wrong-code-1440.webp) |

| State | What shows | Source |
|---|---|---|
| nothing needs attention | one white status line instead of cards (default) | browser |
| needs attention | four lime cards: 1 payment to review, 1 trial ending in 7 days, 1 restaurant without a plan, 1 not live (state attention, local rows) | browser |
| 7-day range | activity block for 7 days (state range-7) | browser |
| first visit without an authenticator | setup card with QR and key (state mfa-enroll; the key belongs to a discarded local enrolment) | browser |
| code too short | "Enter the 6-digit code from your authenticator app." (state mfa-short-code) | browser |
| wrong code | "That code didn't work. Wait for a new code and try again." (state mfa-wrong-code) | browser |
| authenticator already set up | "Enter the 6-digit code from your authenticator app." and the field, no QR | code `mfa-gate.tsx:39-40` |
| signed-in owner (not an admin) | 404 page (state not-admin) | browser |
| signed out | redirect to `/login?next=%2Fsuper-admin` (state signed-out) | browser |
| flags off | no "Event deliveries" in Security (state flags-off) | browser |
| loading | admin shell with `AdminOverviewSkeleton` | code |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Drawer: admin menu (phones)

| Item | Value |
|---|---|
| Kind | sheet |
| Opened by | menu button in the black top bar |
| Title | none |
| Text | search box, Overview / Restaurants / Billing / Platform settings / Security, Restaurant dashboard, Sign out |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | Super Admin |
| Evidence | code `admin-nav.tsx` |

#### Popover: What is "…"?

| Item | Value |
|---|---|
| Kind | popover |
| Opened by | the help button on a stat tile |
| Title | none |
| Text | the metric's definition, e.g. "Paying restaurants ÷ restaurants past their free trial (paying, past due or without a plan). Archived and free accounts are left out." |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | Super Admin |
| Evidence | code `page.tsx:344-354` |

## 9. Data in

`getPlatformOverview` (`src/features/super-admin/queries.ts`): payments pending, trials ending in 7 days, restaurants without a plan / not live, revenue (approved payments, Pakistan months), trial conversion, approved/rejected counts, subscription mix, restaurant and member counts, six-month sign-ups, recent audit rows. `getPlatformAnalytics(preset)` for guest activity (feedback as counts only: messages are never loaded). `countContactRequests` for the inbox count.

## 10. Data out and side effects

Nothing on this page. The two-factor screen talks to Supabase Auth from the browser (`mfa.listFactors`, `unenroll` of unverified factors, `enroll`, `challengeAndVerify`).

## 11. Roles

Only Super Admins with an AAL2 session see the page. Admins without AAL2 see the two-factor screen; everyone else gets 404 or the sign-in redirect.

## 12. Accessibility

Heading order (390): h1 "Overview" → h2 "Revenue" → h2 "Restaurants & plans" → h2 "Guest activity" → h2 "Visitors per day" → h2 "Scans per day" → h2 "Most visited restaurants" → h2 "By city" → h2 "By category" → h2 "Recent activity".

Landmarks: header, main, nav "Overview", section "Revenue", nav "Date range", section "Totals".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | ADMIN | outline 1px #111111 @0.5 |
| 2 | a | Find a restaurant | outline 1px #111111 @0.5 |
| 3 | button | Open menu | outline 1px #111111 @0.5 |
| 4 | a | New restaurant | shadow #111111 @0.5 0px 0px 0px 3px, |
| 5 | a | Overview | outline 1px #111111 @0.5 |
| 6 | a | Inbox | outline 1px #111111 @0.5 |
| 7 | button | What is "Trial conversion"? | outline 1px #111111 @0.5 |
| 8 | button | What is "Payments approved / rejected"? | outline 1px #111111 @0.5 |
| 9 | a | All subscriptions | outline 1px #111111 @0.5 |
| 10 | a | All restaurants | outline 1px #111111 @0.5 |
| 11 | a | 7 days | outline 1px #111111 @0.5 |
| 12 | a | 30 days | outline 1px #111111 @0.5 |
| 13 | a | 90 days | outline 1px #111111 @0.5 |
| 14 | button | What is "Visitors"? | outline 1px #111111 @0.5 |
| 15 | button | What is "QR & NFC scans"? | outline 1px #111111 @0.5 |
| 16 | button | What is "Page views"? | outline 1px #111111 @0.5 |
| 17 | button | What is "Feedback"? | outline 1px #111111 @0.5 |
| 18 | svg |  | shadow #111111 0px 0px 0px 2px, |
| 19 | svg |  | shadow #111111 0px 0px 0px 2px, |
| 20 | a | 1 Caffé Praha Islamabad · Café · 4 scans · ★ 3.4 1 | outline 1px #111111 @0.5 |
| 21 | a | 2 Chai Adda Lahore · 0 scans 5 visitors | outline 1px #111111 @0.5 |
| 22 | a | 3 Bc Cafe Lahore · 0 scans 1 visitor | outline 1px #111111 @0.5 |
| 23 | a | Full audit log | outline 1px #111111 @0.5 |
| 24 | a | Caffé Praha | outline 1px #111111 @0.5 |
| 25 | a | Caffé Praha | outline 1px #111111 @0.5 |
| 26 | a | Caffé Praha | outline 1px #111111 @0.5 |
| 27 | a | Caffé Praha | outline 1px #111111 @0.5 |
| 28 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 29 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 30 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 31 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 32 | a | Bc Cafe | outline 1px #111111 @0.5 |
| 33 | a | Bc Cafe | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.67 | yes | #6B6B6B (--muted-foreground) | #F0F0ED (soft / --muted) | 15px / 600 | 7 days | 2 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | What needs attention across Mooko. | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 600 | Inbox | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 400 | Last 30 days · 3 of 9 restaurants had guests | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Trial conversion | 37 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | Active subscription | 44 |
| 5.36 | yes | #888888 (hard-coded) | #111111 (brand black / --foreground) | 13px / 400 | Approved payments only · Pakistan time | 1 |
| 5.87 | yes | #C10007 (hard-coded) | #FEF2F2 (hard-coded) | 13px / 600 | ↓33% | 1 |
| 7.44 | yes | #3F4A28 (hard-coded) | #C7F36B (brand lime) | 15px / 400 | Visitors | 1 |
| 9.43 | yes | #B7B7B7 (hard-coded) | #111111 (brand black / --foreground) | 15px / 400 | Revenue this month | 2 |

Controls under 44px in either dimension at 390: "ADMIN" 157×24, "What is "Trial conversion"?" 32×32, "What is "Payments approved / rejected"?" 32×32, "All subscriptions" 119×22, "All restaurants" 104×22, "What is "Visitors"?" 32×32, "What is "QR & NFC scans"?" 32×32, "What is "Page views"?" 32×32, "What is "Feedback"?" 32×32, "Full audit log" 91×22, "Caffé Praha" 105×22, "Caffé Praha" 105×22, "Caffé Praha" 105×22, "Caffé Praha" 105×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22, "Bc Cafe" 81×22 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states (rows with ids starting `5bec0000-` and "Spec test" text, or recorded values changed and put back after each capture). Nothing was saved through the page: error states send input the server refuses before any write, menus and selects were opened and closed. Local two-factor was switched on in `supabase/config.jsonc` for this step only and switched off again afterwards.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 552 ms on p "Nothing needs attention: no payments to review, trials endin"; 1440px 532 ms on p "Nothing needs attention: no payments to review, trials endin".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 1qhkq9j_jo1ux.js 70, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 1d5mkuhq46e-o.js 27, 2nmk3uxedle-9.js 25.

## 14. Tests

`tests/e2e/super-admin.spec.ts` (every admin page without horizontal overflow; access control: two-factor first, owners get 404); `tests/unit/admin-sections.test.ts`, `tests/unit/platform-analytics.test.ts`, `tests/unit/navigation.test.ts`.

## 15. Known issues and open questions

- Every "404" in the admin area (non-admins, unknown restaurant ids, Event deliveries with `V2_EVENTS` off) shows "Page not found" with HTTP status 200: `notFound()` runs inside the layout's Suspense boundary, after the response has started streaming (browser, states not-admin here, not-found and flags-off on the restaurant and events pages). The area is `noindex`, so the harm is limited to monitoring and tests that check the status.
- The two-factor screen starts a new enrolment, and discards the previous unverified one, on every visit until the first code is verified, so a QR scanned on an earlier visit stops working (code `mfa-gate.tsx:42-45`).
