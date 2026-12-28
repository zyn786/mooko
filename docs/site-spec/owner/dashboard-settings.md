# Settings (owner dashboard)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/settings` | owner | complete | 2026-12-29 | all V2 flags on (port 3100); no flag; with `V2_IDENTITY` on, the Team row reads "Team & devices" (flags-off state shows "Team") | local test owner and manager of Caffé Praha (Growth plan, grandfathered, active, 1 branch, 3 dashboard members, 4 counter tiles, 5 devices); local test owner of Bc Cafe (Starter trial, sparse profile, no Wi-Fi); local test owner of Spec Test Cafe (Starter trial, made in Step 8b); a local account with no restaurant |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/settings/page.tsx` (entries in `GROUPS`, lines 29-62); install card `src/components/pwa/install-card.tsx` | code |
| Who can open it | owners and managers (`getRestaurantAccess()` default roles); dashboard members with the `staff` role get the forbidden state; no restaurant → the no-restaurant state | code |
| Old addresses | 308 redirects in `next.config.ts`: `/dashboard/branches` → `/dashboard/profile?tab=locations`, `/dashboard/settings/notifications` → `/dashboard/profile?tab=hours`, `/dashboard/settings/security` and `/privacy` → `/dashboard/settings/account`, `/dashboard/settings/devices` → `/dashboard/staff#devices` | code |
| Title | "Settings · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

The hub for everything that is not day-to-day work: four rows that each open another page. Primary action: none; each row is a link.

|  |  |
|---|---|
| Arrives from | sidebar "Settings" (desktop), the phone tab bar "More" sheet, the profile menu in the top bar, the "Settings" back links on the four pages below |
| Exits | "Restaurant profile" → `/dashboard/profile`, "Team & devices" / "Team" → `/dashboard/staff`, "Plan & billing" → `/dashboard/settings/billing` (owners only), "Account" → `/dashboard/settings/account`, install card → `/install` or the browser's install prompt |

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
| How to install | /install | main |  |
| Restaurant profile Details, socials, hours, Wi-Fi, locations, page sec | /dashboard/profile | main |  |
| Team & devices People, counter PINs and counter devices | /dashboard/staff | main |  |
| Plan & billing Plan, payments, currency | /dashboard/settings/billing | main |  |
| Account Your details, emails, sign-in and data | /dashboard/settings/account | main |  |
| 9+ (13 unread) Feedback | /dashboard/feedback | other |  |

## 3. Layout

1. **Header**: h1 "Settings" (rendered outside the loading boundary, so it shows while the rows load).
2. **Install card** (until dismissed or when the app already runs installed): phone icon on black, "Add Mooko to your home screen", "Open your dashboard like an app — no app store needed.", one button ("Install app" when the browser offers its prompt, "Show me how (iPhone)" on iOS, otherwise "How to install" → `/install`) and an X "Dismiss".
3. **Restaurant** group (small grey h2): white rounded list with hairlines; each row a lime icon tile, bold label, grey hint and a chevron: "Restaurant profile" / "Details, socials, hours, Wi-Fi, locations, page sections"; "Team & devices" / "People, counter PINs and counter devices" (flags off: "Team" / "Invite people and choose what they can do"); "Plan & billing" / "Plan, payments, currency" (owners only).
4. **You** group: "Account" / "Your details, emails, sign-in and data".

Content is at most 672px wide (`max-w-2xl`) at every width. The dashboard shell (sidebar, top bar with "Page live" / trial chips, bell and profile, phone tab bar) is described in `owner/dashboard.md` and `04-navigation.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 989px | none | sticky header 320×53px top 0px z30; fixed nav "Quick navigation" 320×54px bottom 0px z30 | [default-320.webp](../screenshots/owner/dashboard-settings/default-320.webp) |
| 390px | 901px | none | sticky header 390×53px top 0px z30; fixed nav "Quick navigation" 390×54px bottom 0px z30 | [default-390.webp](../screenshots/owner/dashboard-settings/default-390.webp) |
| 768px | 1024px | none | sticky header 768×53px top 0px z30; fixed nav "Quick navigation" 768×54px bottom 0px z30 | [default-768.webp](../screenshots/owner/dashboard-settings/default-768.webp) |
| 1440px | 900px | none | sticky aside 256×900px top 0px zauto; sticky div 1184×64px top 0px z30 | [default-1440.webp](../screenshots/owner/dashboard-settings/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/53 | aside @0/900 |
| nav "Quick navigation" @790/54 | nav "Dashboard" @120/366 |
| main @53/848 | main @64/674 |
| section "Restaurant" @350/286 | section "Restaurant" @332/236 |
| section "You" @668/122 | section "You" @600/98 |

Text visible at 320 but not 1440: "9+", "unread)", "More".

Text visible at 1440 but not 320: "owner", "new", "Orders", "Analytics", "Loyalty", "Page live", "PO".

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
| body | Caffé Praha Home Menu QR & NFC 9+ (13 un | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×901 |
| main | Settings Add Mooko to your home screen O | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 112px | none | 390×848 |
| h1 | Settings | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | Restaurant | Plus Jakarta Sans 13px/19.5px 600 ls -0.325px (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px 4px | none | 350×20 |
| bodyText | Add Mooko to your home screen | Inter 16px/24px 500 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 208×48 |
| mutedText | Open your dashboard like an app — no app | Inter 15px/22px 400 (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 208×44 |
| primaryButton | How to install | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 16px | none | 136×44 |
| card | Add Mooko to your home screen Open your | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 16px | none | 350×182 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×53 |

Icons (lucide, rendered size, count at 390): layout-dashboard 24px ×1, utensils 24px ×1, qr-code 24px ×1, message-square-heart 24px ×1, ellipsis 24px ×1, smartphone 20px ×1, x 16px ×1, store 20px ×1, chevron-right 20px ×4, users 20px ×1, credit-card 20px ×1, user 20px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 63x18 | "Mooko" | lazy |
| img | /logo/logo.svg |  | 0x0 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_72,h_72,g_auto/v1796484336/mooko/restaurants/d9b | 72x72 | 0x0 | "" (decorative) |  |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (12); color, background-color, border-color, outline-color, text-d 0.2s cubic-bezier(0.4, 0, 0.2, 1) (5). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha

**main**

- Settings
- Add Mooko to your home screen
- Open your dashboard like an app — no app store needed.
- How to install
- Restaurant
- Restaurant profile
- Details, socials, hours, Wi-Fi, locations, page sections
- Team & devices
- People, counter PINs and counter devices
- Plan & billing
- Plan, payments, currency
- You
- Account
- Your details, emails, sign-in and data

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- manager
- PM
- No restaurant linked yet
- Register your restaurant to get started, or wait for an invitation from your team.
- Register your restaurant
- SN
- Team
- Invite people and choose what they can do

**aria-labels**: `a: Dashboard home`, `nav: Quick navigation`, `a: Dashboard home`, `nav: Dashboard`, `ul: Status`, `button: 13 new feedback`, `button: Account menu`, `button: Dismiss`, `section: Notifications alt+T`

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
| How to install | link | main | always | `/install`, or the browser's own install prompt ("Install app") | 136×44 | 123×44 |
| Dismiss | button | main | always | hides the install card (kept by the install store, so it stays hidden on later visits) | 44×44 | 40×40 |
| Restaurant profile Details, socials, hours, Wi-Fi, locations, page sec | link | main | always | → `/dashboard/profile` | 348×92 | 670×68 |
| Team & devices People, counter PINs and counter devices | link | main | always | → `/dashboard/staff` | 348×92 | 670×68 |
| Plan & billing Plan, payments, currency | link | main | always | → `/dashboard/settings/billing` | 348×70 | 670×68 |
| Account Your details, emails, sign-in and data | link | main | always | → `/dashboard/settings/account` | 348×92 | 670×68 |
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

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /dashboard/settings | Settings | [default-320.webp](../screenshots/owner/dashboard-settings/default-320.webp), [default-390.webp](../screenshots/owner/dashboard-settings/default-390.webp), [default-768.webp](../screenshots/owner/dashboard-settings/default-768.webp), [default-1440.webp](../screenshots/owner/dashboard-settings/default-1440.webp) |
| manager | 390, 1440 | 200 /dashboard/settings | Settings | [manager-390.webp](../screenshots/owner/dashboard-settings/manager-390.webp), [manager-1440.webp](../screenshots/owner/dashboard-settings/manager-1440.webp) |
| install-dismissed | 390, 1440 | 200 /dashboard/settings | Settings | [install-dismissed-390.webp](../screenshots/owner/dashboard-settings/install-dismissed-390.webp), [install-dismissed-1440.webp](../screenshots/owner/dashboard-settings/install-dismissed-1440.webp) |
| no-restaurant | 390, 1440 | 200 /dashboard/settings | Settings | [no-restaurant-390.webp](../screenshots/owner/dashboard-settings/no-restaurant-390.webp), [no-restaurant-1440.webp](../screenshots/owner/dashboard-settings/no-restaurant-1440.webp) |
| flags-off | 390, 1440 | 200 /dashboard/settings | Settings | [flags-off-390.webp](../screenshots/owner/dashboard-settings/flags-off-390.webp), [flags-off-1440.webp](../screenshots/owner/dashboard-settings/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| owner (default) | install card + 3 Restaurant rows + Account | browser |
| manager | no "Plan & billing" row (state manager) | browser |
| install card dismissed | the card is gone, the groups move up (state install-dismissed) | browser |
| app installed (standalone) | no install card | code `install-card.tsx:15` |
| no restaurant | h1 "Settings" stays; "No restaurant linked yet" / "Register your restaurant to get started, or wait for an invitation from your team." / "Register your restaurant" → `/onboarding` (Super Admin accounts get "Open Super Admin" instead) (state no-restaurant) | browser |
| staff-role dashboard member | h1 "Settings" + "You don't have access to this page" / "Ask the restaurant owner if you need access." / "Back to dashboard" (not rendered: no local member with the staff role signs in) | code |
| flags off | row reads "Team" / "Invite people and choose what they can do" (state flags-off) | browser |

## 9. Data in

Only the signed-in user's membership and role (`getRestaurantAccess`) and whether `V2_IDENTITY` is on (`isIdentityEnabled`). No other query.

## 10. Data out and side effects

Nothing. "Dismiss" on the install card is stored in the browser by `installStore` (`src/components/pwa/install-store`), not on the server.

## 11. Roles

Owner: four rows. Manager: three (no Plan & billing; the billing page itself tells managers "Only the owner manages billing."). Staff-role member: forbidden state (code).

## 12. Accessibility

Heading order (390): h1 "Settings" → h2 "Restaurant" → h2 "You".

Landmarks: header, nav "Quick navigation", main, section "Restaurant", section "You".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Dashboard home | outline 1px #111111 @0.5 |
| 2 | a | Home | outline 1px #111111 @0.5 |
| 3 | a | Menu | outline 1px #111111 @0.5 |
| 4 | a | QR & NFC | outline 1px #111111 @0.5 |
| 5 | a | 9+ (13 unread) Feedback | outline 1px #111111 @0.5 |
| 6 | button | More | outline 1px #111111 @0.5 |
| 7 | a | How to install | shadow #111111 @0.5 0px 0px 0px 3px, |
| 8 | button | Dismiss | shadow #111111 @0.5 0px 0px 0px 3px, |
| 9 | a | Restaurant profile Details, socials, hours, Wi-Fi, | outline 1px #111111 @0.5 |
| 10 | a | Team & devices People, counter PINs and counter de | outline 1px #111111 @0.5 |
| 11 | a | Plan & billing Plan, payments, currency | outline 1px #111111 @0.5 |
| 12 | a | Account Your details, emails, sign-in and data | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 600 | Restaurant | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | Home | 6 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Open your dashboard like an app — no app store nee | 5 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 17px / 700 | Caffé Praha | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Settings | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 500 | Add Mooko to your home screen | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 16px / 600 | How to install | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 600 | Restaurant profile | 4 |

Controls under 44px in either dimension at 390: "Dashboard home" 63×18 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states, and every change was put back after its capture (invented rows marked "Spec test" or "SPEC-TEST-"). Nothing was saved through the page: forms were filled and checked on the client, dialogs were opened and closed without confirming, and "Sign out of all devices" and "Email me a code" were never pressed.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 372 ms on span "Your details, emails, sign-in and data"; 1440px 584 ms on p "Open your dashboard like an app — no app store needed.".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 04aikeb2p1c_n.js 36, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 3gd202kmygwbk.js 27, 397xaspscj0yq.js 25.

## 14. Tests

`tests/e2e/dashboard.spec.ts` (settings navigation), `tests/e2e/responsive.spec.ts` (320-1440 sweep), `tests/e2e/pwa.spec.ts` (install card), `tests/unit/nav-config.test.ts`.

## 15. Known issues and open questions

- A dashboard member with the `staff` role gets "You don't have access to this page" here, so has no way to reach Account, although `/dashboard/settings/account` itself opens for any signed-in user (code `page.tsx:76-78`, `account/page.tsx:79-81`).
