# Scan a card (owner dashboard)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/loyalty/scan` | owner | complete | 2026-12-19 | all V2 flags on (port 3100); needs `V2_LOYALTY`; off → 404 (state flags-off) | local test owner and manager of Caffé Praha (Growth plan, active, 1 branch); local test owner of the new café "Spec Test Cafe" (created through `/register` and `/onboarding` for this step: Starter trial, no feedback, no stamp card); a local test guest's card page (read in a second browser to get a fresh counter code; no stamp added) |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/loyalty/scan/page.tsx`; `src/features/loyalty/components/counter-loyalty.tsx`, `card-scanner.tsx` (the same components as the counter's Loyalty tab, `staff/staff.md`) | code |
| Who can open it | owners and managers | code, browser |
| Branch | a "Branch" select (placeholder "Choose the branch you're at"); with one branch it is preselected | code, browser |
| Title | "Scan a card · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, must-revalidate, max-age=0 | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Lets an owner or manager stamp a guest's card or hand over a reward from the dashboard, without a counter PIN session. Primary action: "Add stamp".

|  |  |
|---|---|
| Arrives from | Loyalty → Card "Scan a guest's card" |
| Exits | back link "Loyalty" → `/dashboard/loyalty` |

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
| 9+ (13 unread) Feedback | /dashboard/feedback | other |  |

## 3. Layout

Back link "Loyalty", h1 "Scan a card", "Scan the QR on the guest's phone, or type the code under it.", then one white card (max 448px): "Branch" select, an error box when needed, "Scan card" (camera; opens a `video` "Camera view"), "Or type the code" with a monospace field (placeholder shown uppercase "E.G. K7M2QX") and "Open". An opened card replaces the scanner: "Guest card", "<n> of <m> stamps", close X ("Close card"), stamp circles, "Reward: <reward> · one stamp per visit", "Add stamp" (or a grey block message), and "Rewards ready" with "Redeem" per reward. Behaviour and messages are the counter's: see `staff/staff.md` (Loyalty tab).

Full-page screenshots at 320 and 390 show the fixed bottom tab bar part-way down the image: the bar is `position: fixed` and the screenshot stitches the whole page, so it lands where the first screen ended. On a phone it stays at the bottom of the screen.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 844px | none | sticky header 320×53px top 0px z30; fixed nav "Quick navigation" 320×54px bottom 0px z30 | [default-320.webp](../screenshots/owner/dashboard-loyalty-scan/default-320.webp) |
| 390px | 844px | none | sticky header 390×53px top 0px z30; fixed nav "Quick navigation" 390×54px bottom 0px z30 | [default-390.webp](../screenshots/owner/dashboard-loyalty-scan/default-390.webp) |
| 768px | 1024px | none | sticky header 768×53px top 0px z30; fixed nav "Quick navigation" 768×54px bottom 0px z30 | [default-768.webp](../screenshots/owner/dashboard-loyalty-scan/default-768.webp) |
| 1440px | 900px | none | sticky aside 256×900px top 0px zauto; sticky div 1184×64px top 0px z30 | [default-1440.webp](../screenshots/owner/dashboard-loyalty-scan/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/53 | aside @0/900 |
| nav "Quick navigation" @790/54 | nav "Dashboard" @120/366 |
| main @53/547 | main @64/472 |

Text visible at 320 but not 1440: "9+", "unread)", "More".

Text visible at 1440 but not 320: "owner", "new", "Orders", "Analytics", "Settings", "Page live", "PO".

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
| body | Caffé Praha Home Menu QR & NFC 9+ (13 un | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| main | Loyalty Scan a card Scan the QR on the g | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 112px | none | 390×547 |
| h1 | Scan a card | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| bodyText | Scan the QR on the guest's phone, or typ | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| mutedText | Scan the QR on the guest's phone, or typ | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| primaryButton | Scan card | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 12px | none | 316×48 |
| outlineButton | Main branch | Inter 16px/24px 400 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | 1px solid #D4D4CE (--input) | 12px | 8px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 316×48 |
| input | e.g. K7M2QX | JetBrains Mono 16px/24px 400 ls 1.6px (1440: 14px/21px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | 1px solid #D4D4CE (--input) | 12px | 4px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 232×48 |
| label | Branch | Inter 15px/15px 500 (1440: 14px/14px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 316×15 |
| card | Branch Main branch Scan card Or type the | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 24px | 16px | none | 350×256 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×53 |

Icons (lucide, rendered size, count at 390): layout-dashboard 24px ×1, utensils 24px ×1, qr-code 24px ×1, message-square-heart 24px ×1, ellipsis 24px ×1, chevron-left 16px ×1, chevron-down 16px ×1, camera 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 63x18 | "Mooko" | lazy |
| img | /logo/logo.svg |  | 0x0 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_72,h_72,g_auto/v1796484336/mooko/restaurants/d9b | 72x72 | 0x0 | "" (decorative) |  |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (9); color, background-color, border-color, outline-color, text-d 0.2s cubic-bezier(0.4, 0, 0.2, 1) (5); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (2). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha

**main**

- Loyalty
- Scan a card
- Scan the QR on the guest's phone, or type the code under it.
- Branch
- Main branch
- Scan card
- Or type the code
- Open

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- manager
- PM
- Guest card
- of
- stamps
- Reward:
- Free cappuccino
- · one stamp per visit
- Add stamp
- That code isn't valid or has expired. Ask the guest to open their card again.
- Spec Test Cafe
- No stamp card yet
- Set up your stamp card on the Loyalty page first.
- Free trial: 30 days left
- ST
- Error 404
- Page not found
- This link doesn't go anywhere. It may have been mistyped, or the page has moved.
- Go to
- Owner dashboard

**aria-labels**: `a: Dashboard home`, `nav: Quick navigation`, `a: Dashboard home`, `nav: Dashboard`, `ul: Status`, `button: 13 new feedback`, `button: Account menu`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", ""

**Placeholders**: card-code: e.g. K7M2QX

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Dashboard home | link | header | always | navigates to `/dashboard` | 63×18 | 92×24 |
| Home | link | other | always | navigates to `/dashboard` | 75×49 | 231×44 |
| Menu | link | other | always | navigates to `/dashboard/menu` | 75×49 | 231×44 |
| QR & NFC | link | other | always | navigates to `/dashboard/qr` | 75×49 | 231×44 |
| 9+ (13 unread) Feedback | link | other | always | navigates to `/dashboard/feedback` | 75×49 | hidden |
| More | button | other | always |  | 75×49 | hidden |
| Loyalty | link | main | always | → `/dashboard/loyalty` | 88×44 | 231×44 |
| Main branch | combobox | main | always |  | 316×48 | 398×36 |
| Scan card | button | main | always | opens the camera scanner | 316×48 | 398×48 |
| (no name) | input (text) | main | always |  | 232×48 | 320×48 |
| Open | button | main | always | `counterOpenAction` with the typed code | 76×48 | 70×48 |
| Feedback 13 new | link | other | 1440 only | navigates to `/dashboard/feedback` | hidden | 231×44 |
| Orders | link | other | 1440 only | navigates to `/dashboard/orders` | hidden | 231×44 |
| Analytics | link | other | 1440 only | navigates to `/dashboard/analytics` | hidden | 231×44 |
| Settings | link | other | 1440 only | navigates to `/dashboard/settings` | hidden | 231×44 |
| Page live | link | other | 1440 only | navigates to `/b/cafe-praha` | hidden | 107×36 |
| 13 | button | other | 1440 only |  | hidden | 44×44 |
| PO | button | other | 1440 only |  | hidden | 44×44 |

Role required: owner or manager. Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

Code field: required, 1-80 characters ("Scan or type the code."); branch required ("Choose the branch first." / "Choose a branch of this restaurant.") (`counterOpenSchema`).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /dashboard/loyalty/scan | Scan a card | [default-320.webp](../screenshots/owner/dashboard-loyalty-scan/default-320.webp), [default-390.webp](../screenshots/owner/dashboard-loyalty-scan/default-390.webp), [default-768.webp](../screenshots/owner/dashboard-loyalty-scan/default-768.webp), [default-1440.webp](../screenshots/owner/dashboard-loyalty-scan/default-1440.webp) |
| manager | 390, 1440 | 200 /dashboard/loyalty/scan | Scan a card | [manager-390.webp](../screenshots/owner/dashboard-loyalty-scan/manager-390.webp), [manager-1440.webp](../screenshots/owner/dashboard-loyalty-scan/manager-1440.webp) |
| card-open | 390, 768, 1440 | 200 /dashboard/loyalty/scan (code read from a local test guest's card page and typed into the field (not stamped)) | Scan a card | [card-open-390.webp](../screenshots/owner/dashboard-loyalty-scan/card-open-390.webp), [card-open-768.webp](../screenshots/owner/dashboard-loyalty-scan/card-open-768.webp), [card-open-1440.webp](../screenshots/owner/dashboard-loyalty-scan/card-open-1440.webp) |
| bad-code | 390, 1440 | 200 /dashboard/loyalty/scan (typed an unknown code) | Scan a card | [bad-code-390.webp](../screenshots/owner/dashboard-loyalty-scan/bad-code-390.webp), [bad-code-1440.webp](../screenshots/owner/dashboard-loyalty-scan/bad-code-1440.webp) |
| no-card | 390, 1440 | 200 /dashboard/loyalty/scan | Scan a card | [no-card-390.webp](../screenshots/owner/dashboard-loyalty-scan/no-card-390.webp), [no-card-1440.webp](../screenshots/owner/dashboard-loyalty-scan/no-card-1440.webp) |
| flags-off | 390, 1440 | 404 /dashboard/loyalty/scan | Page not found | [flags-off-390.webp](../screenshots/owner/dashboard-loyalty-scan/flags-off-390.webp), [flags-off-1440.webp](../screenshots/owner/dashboard-loyalty-scan/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| ready (default) | browser | browser |
| manager | identical (state manager) | browser |
| card open | "1 of 8 stamps", "Add stamp" (state card-open, 390/768/1440) | browser |
| unknown code | red box "That code isn't valid or has expired. Ask the guest to open their card again." (state bad-code) | browser |
| no stamp card yet | "No stamp card yet" / "Set up your stamp card on the Loyalty page first." (state no-card) | browser |
| blocks | "The loyalty card is paused, so no stamps can be added.", "This card doesn't collect stamps at this branch.", "This card got a stamp a short while ago. Try again later.", "This card has had today's stamps already.", "Stamp added for this code. For another visit, ask the guest to show their card again.", "This card is no longer active." (`counter-loyalty.tsx:15-20`); "Too many scans. Please wait a minute."; "The guest must confirm their WhatsApp number in Mooko before using a reward." (engine `LOYALTY_ERRORS`) | code; staff.md has the browser captures |
| flag off | 404 (state flags-off) | browser |

## 9. Data in

branches; programs (to show "No stamp card yet"); on Open, RPC `loyalty_counter_open`.

## 10. Data out and side effects

`loyalty_counter_stamp` / `loyalty_counter_redeem` write `loyalty_transactions` rows with an idempotency key (the ledger); with a branch given the caller must be an owner or manager (`actions.ts:103-107`). Not pressed in this capture.

## 11. Roles

Owner and manager: identical. Counter staff use `/staff` with a PIN.

## 12. Accessibility

Heading order (390): h1 "Scan a card".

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
| 7 | a | Loyalty | outline 1px #111111 @0.5 |
| 8 | button | Main branch | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 9 | button | Scan card | shadow #111111 @0.5 0px 0px 0px 3px, |
| 10 | input |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 11 | button | Open | shadow #111111 @0.5 0px 0px 0px 3px, rgb |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 500 | Loyalty | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Scan the QR on the guest's phone, or type the code | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | Home | 6 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 17px / 700 | Caffé Praha | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Scan a card | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 16px / 600 | Open | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 500 | Branch | 2 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 400 | Main branch | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 16px / 600 | Scan card | 1 |

Controls under 44px in either dimension at 390: "Dashboard home" 63×18 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 392 ms on p "Scan the QR on the guest's phone, or type the code under it."; 1440px 296 ms on p "Scan the QR on the guest's phone, or type the code under it.".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 0r6457oxkpmpf.js 16, 3l7xyu20gtf0k.js 13, 0x1-mxt2pmfxx.js 13.

## 14. Tests

`tests/unit/loyalty.test.ts`, `supabase/tests/loyalty_smoke.sql`.

## 15. Known issues and open questions

- The code field's placeholder is "e.g. K7M2QX" in code but shows as "E.G. K7M2QX" because the field is uppercased by CSS (browser).
