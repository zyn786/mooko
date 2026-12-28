# Loyalty (owner dashboard)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/loyalty` | owner | complete | 2026-12-19 | all V2 flags on (port 3100); needs `V2_LOYALTY` (which needs EVENTS, IDENTITY, CUSTOMERS); off → 404 (state flags-off). Messages tab needs guest-message rules or `V2_BROADCASTS`; Results needs `V2_ANALYTICS` | local test owner and manager of Caffé Praha (Growth plan, active, 1 branch); local test owner of the new café "Spec Test Cafe" (created through `/register` and `/onboarding` for this step: Starter trial, no feedback, no stamp card) |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/loyalty/page.tsx`; tabs `src/features/loyalty/components/loyalty-tabs.tsx`; `stamp-card-form.tsx`, `perk-form.tsx`, `loyalty-results.tsx`; `src/features/broadcasts/components/broadcasts-panel.tsx` (+ composer, history); `src/features/notifications/components/guest-messages.tsx` | code |
| Who can open it | owners and managers (`page.tsx:40`) | code, browser |
| Tabs | `?tab=card\|treats\|messages\|results` (default card). Every panel stays mounted while hidden, so unsaved input survives switching (`loyalty-tabs.tsx:10`) | code, browser |
| Title | "Loyalty · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, must-revalidate, max-age=0 | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Set up and run the stamp card: the card's rules, extra treats (birthday, welcome), the messages guests get including owner broadcasts, and results. Primary action: "Save card" ("Start the loyalty card" for a new café).

|  |  |
|---|---|
| Arrives from | sidebar "Loyalty", Analytics "Loyalty → Results", `/dashboard/broadcasts` (308 here) |
| Exits | "Scan a guest's card" → `/dashboard/loyalty/scan`; "Change your plan" → `/dashboard/settings/billing` |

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
| Scan a guest's card Add a stamp or hand over a reward | /dashboard/loyalty/scan | main |  |
| 9+ (13 unread) Feedback | /dashboard/feedback | other |  |

## 3. Layout

Header "Loyalty" / "A stamp card guests keep on their phone, treats, the messages guests get, and how it's going.", then pill tabs (`Tabs label="Loyalty"`): Card, Treats, Messages, Results.

**Card**: when a card exists, a link card "Scan a guest's card" / "Add a stamp or hand over a reward" (lime icon). Then "Stamp card": "Card type" radio cards "Stamp per visit" — "One stamp each time a guest visits. Staff confirm it at the counter." and "Buy X, get 1 free" — "One stamp per item bought, e.g. 6 coffees then one free."; for Buy X a field "What guests buy" (hint "Plural, e.g. coffees, burgers, shakes"); "Stamps to fill the card" stepper (−, number, +; 2-30); "Reward" (hint "What a full card gets, e.g. Free coffee"); a "Rules" disclosure whose summary reads "No wait between stamps · up to 10 a day · rewards last 30 days" (Caffé Praha); buttons "Save card" + "Pause card"/"Resume card" (or "Start the loyalty card"). From 1024px a black "What guests see" preview sits on the right: "After 8 visits: Free cappuccino" (Buy X with an item: "Buy 8 coffees, get …"), stamp circles, "One stamp per visit, added by staff at the counter."

**Treats**: "Extra treats" / "For guests who joined your stamp card. Staff hand them over by scanning the guest's card."; two cards, each with an On/Off badge: "Birthday treat" ("Guests who added their birthday get this reward on the first of their birthday month, usable until the month ends."; field Reward, placeholder "e.g. Free dessert") and "Welcome reward" ("Once, when a guest with your card confirms their WhatsApp number."; Reward, placeholder "e.g. Free drink", and "Days to use it"); buttons "Turn on" (or "Save") and "Turn off".

**Messages**: the broadcasts panel stacked (see `dashboard-broadcasts.md`: "New broadcast", "<used> of <limit> this month on your plan", composer or a note, "Sent and scheduled"), then "Guest notifications": "Messages on guests' phones when they turn on notifications from their loyalty card. Offers and reminders go only to guests who said yes to them, at most 2 a week, never between 10 pm and 8 am." and four switches, each with a phone-style preview: "One stamp to go" (badge Reminder; "Instead of "Stamp added" when one more stamp fills the card."), "Stamp added" ("Each time staff add a stamp."), "Birthday treat" (Reminder; "When the birthday perk gives a reward."), "Reward ready" ("When a full card or the welcome perk gives a reward.").

**Results**: "Today" ("So far today at all branches.": Stamps, Rewards used), "Last 30 days" (Stamps earned, Cards completed, Rewards given), "What the numbers mean", and "Guest visits, new and returning guests are on Analytics".

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 1676px | none | sticky header 320×53px top 0px z30; fixed nav "Quick navigation" 320×54px bottom 0px z30 | [default-320.webp](../screenshots/owner/dashboard-loyalty/default-320.webp) |
| 390px | 1582px | none | sticky header 390×53px top 0px z30; fixed nav "Quick navigation" 390×54px bottom 0px z30 | [default-390.webp](../screenshots/owner/dashboard-loyalty/default-390.webp) |
| 768px | 1246px | none | sticky header 768×53px top 0px z30; fixed nav "Quick navigation" 768×54px bottom 0px z30 | [default-768.webp](../screenshots/owner/dashboard-loyalty/default-768.webp) |
| 1440px | 952px | none | sticky aside 256×900px top 0px zauto; sticky div 1184×64px top 0px z30; sticky div 320×284px top 400px zauto | [default-1440.webp](../screenshots/owner/dashboard-loyalty/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/53 | aside @0/900 |
| nav "Quick navigation" @790/54 | nav "Dashboard" @120/366 |
| main @53/1529 | main @64/888 |
| section "Stamp card" @398/1072 | section "Stamp card" @356/556 |
| aside "Preview" @1180/290 | aside "Preview" @400/512 |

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
| body | Caffé Praha Home Menu QR & NFC 9+ (13 un | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1582 |
| main | Loyalty A stamp card guests keep on thei | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 112px | none | 390×1529 |
| h1 | Loyalty | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | Stamp card | Plus Jakarta Sans 18px/28px 600 ls -0.45px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×28 |
| bodyText | A stamp card guests keep on their phone, | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| mutedText | A stamp card guests keep on their phone, | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| primaryButton | Card | Inter 15px/22px 500 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 1px solid #111111 (brand black / --foreground) | 3.35544e+07px | 0px 14px | none | 64×36 |
| outlineButton | Treats | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 14px | none | 75×36 |
| input |  | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 50% | 0px | none | 13×16 |
| label | Stamp per visit One stamp each time a gu | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #111111 (brand black / --foreground) | 16px | 16px | #111111 0px 0px 0px 1px, rgba(0, 0, 0, 0) 0px 0px 0px 0px | 350×102 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×53 |
| tab | Card | Inter 15px/22px 500 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 1px solid #111111 (brand black / --foreground) | 3.35544e+07px | 0px 14px | none | 64×36 |

Icons (lucide, rendered size, count at 390): layout-dashboard 24px ×1, utensils 24px ×1, qr-code 24px ×1, message-square-heart 24px ×1, ellipsis 24px ×1, scan-line 20px ×1, chevron-right 20px ×1, minus 16px ×1, plus 16px ×1, sliders-horizontal 20px ×1, chevron-down 20px ×1, check 16px ×2.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 63x18 | "Mooko" | lazy |
| img | /logo/logo.svg |  | 0x0 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_72,h_72,g_auto/v1796484336/mooko/restaurants/d9b | 72x72 | 0x0 | "" (decorative) |  |
| img | /icons/icon-192.png | 192x192 | 0x0 | "" (decorative) |  |
| img | /icons/icon-192.png | 192x192 | 0x0 | "" (decorative) |  |
| img | /icons/icon-192.png | 192x192 | 0x0 | "" (decorative) |  |
| img | /icons/icon-192.png | 192x192 | 0x0 | "" (decorative) |  |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (13); color, background-color, border-color, outline-color, text-d 0.2s cubic-bezier(0.4, 0, 0.2, 1) (5); color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (4); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha

**main**

- Loyalty
- A stamp card guests keep on their phone, treats, the messages guests get, and how it's going.
- Card
- Treats
- Messages
- Results
- Scan a guest's card
- Add a stamp or hand over a reward
- Stamp card
- Card type
- Stamp per visit
- One stamp each time a guest visits. Staff confirm it at the counter.
- Buy X, get 1 free
- One stamp per item bought, e.g. 6 coffees then one free.
- Stamps to fill the card
- 8
- Reward
- What a full card gets, e.g. Free coffee
- Rules
- No wait between stamps · up to 10 a day · rewards last 30 days
- Save card
- Pause card
- WHAT GUESTS SEE
- After 8 visits: Free cappuccino
- One stamp per visit, added by staff at the counter.

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- manager
- PM
- Extra treats
- For guests who joined your stamp card. Staff hand them over by scanning the guest's card.
- Birthday treat
- Off
- Guests who added their birthday get this reward on the first of their birthday month, usable until t
- Turn on
- Welcome reward
- Once, when a guest with your card confirms their WhatsApp number.
- Days to use it
- New broadcast
- 0 of 8 this month on your plan
- News or an offer for guests who asked
- for offers, as a notification or an email. At most 2 offers a week, never at night.
- Notifications and email aren't set up on Mooko yet, so broadcasts can't be sent.
- Sent and scheduled
- No broadcasts yet
- Broadcasts you send or schedule show up here with how many guests got them.
- Guest notifications
- Messages on guests' phones when they turn on notifications from their loyalty card. Offers and remin
- One stamp to go
- Reminder
- Instead of "Stamp added" when one more stamp fills the card.
- One more stamp and Free cappuccino is yours.
- Stamp added
- Each time staff add a stamp.
- Stamp added: 6 of 8. 2 more for Free cappuccino.
- When the birthday perk gives a reward.
- Happy birthday from Caffé Praha
- your birthday treat is waiting for you. Show your card at the counter.
- Reward ready
- When a full card or the welcome perk gives a reward.
- Your reward is ready: Free cappuccino. Show your card at the counter.
- Today
- So far today at all branches.
- Stamps
- Rewards used
- Last 30 days
- Stamps earned
- Cards completed
- Rewards given
- What the numbers mean
- Guest visits, new and returning guests are on
- Only owners can send broadcasts. You can see what was sent below.
- 0 of 0 this month on your plan
- You've used this month's broadcasts on your plan.
- Change your plan
- for more, or wait until next month.
- Spec Test Cafe
- 4 h between stamps
- Start the loyalty card
- After 8 visits: your reward
- Free trial: 30 days left
- ST
- What guests buy
- Plural, e.g. coffees, burgers, shakes
- item
- Error 404
- Page not found
- This link doesn't go anywhere. It may have been mistyped, or the page has moved.
- Go to
- Owner dashboard

**aria-labels**: `a: Dashboard home`, `nav: Quick navigation`, `a: Dashboard home`, `nav: Dashboard`, `ul: Status`, `button: 13 new feedback`, `button: Account menu`, `div: Loyalty`, `button: One stamp fewer`, `button: One stamp more`, `aside: Preview`, `div: 2 of 8 stamps`, `button: One stamp to go: on`, `div: Preview`, `button: Stamp added: on`, `div: Preview`, `button: Birthday treat: on`, `div: Preview`, `button: Reward ready: on`, `div: Preview`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", "", "", "", "", ""

**Placeholders**: perk-bday-label: e.g. Free dessert; perk-profile-label: e.g. Free drink

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Dashboard home | link | header | always | navigates to `/dashboard` | 63×18 | 92×24 |
| Home | link | other | always | navigates to `/dashboard` | 75×49 | 231×44 |
| Menu | link | other | always | navigates to `/dashboard/menu` | 75×49 | 231×44 |
| QR & NFC | link | other | always | navigates to `/dashboard/qr` | 75×49 | 231×44 |
| 9+ (13 unread) Feedback | link | other | always | navigates to `/dashboard/feedback` | 75×49 | hidden |
| More | button | other | always |  | 75×49 | hidden |
| Card | tab | main | always | tab (`?tab=`) | 64×36 | 62×36 |
| Treats | tab | main | always | tab (`?tab=`) | 75×36 | 72×36 |
| Messages | tab | main | always | tab (`?tab=`) | 103×36 | 98×36 |
| Results | tab | main | always | tab (`?tab=`) | 82×36 | 79×36 |
| Scan a guest's card Add a stamp or hand over a reward | link | main | always | → `/dashboard/loyalty/scan` | 350×94 | 672×70 |
| template | input (radio) | main | always |  | 13×16 | 13×16 |
| One stamp fewer | button | main | always | stepper, 2-30 | 48×48 | 48×48 |
| One stamp more | button | main | always | stepper, 2-30 | 48×48 | 48×48 |
| (no name) | input (text) | main | always |  | 350×48 | 680×48 |
| Rules No wait between stamps · up to 10 a day · rewards last 30 days | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 348×92 | 678×68 |
| Save card | button | main | always | `saveStampCardAction` → RPC `loyalty_save_program`; toast "Saved." | 350×48 | 99×48 |
| Pause card | button | main | always | saves with status paused/active; "Saved. It's paused." / "Saved." | 350×48 | 109×48 |
| Feedback 13 new | link | other | 1440 only | navigates to `/dashboard/feedback` | hidden | 231×44 |
| Orders | link | other | 1440 only | navigates to `/dashboard/orders` | hidden | 231×44 |
| Analytics | link | other | 1440 only | navigates to `/dashboard/analytics` | hidden | 231×44 |
| Loyalty | link | other | 1440 only | navigates to `/dashboard/loyalty` | hidden | 231×44 |
| Settings | link | other | 1440 only | navigates to `/dashboard/settings` | hidden | 231×44 |
| Page live | link | other | 1440 only | navigates to `/b/cafe-praha` | hidden | 107×36 |
| 13 | button | other | 1440 only |  | hidden | 44×44 |
| PO | button | other | 1440 only |  | hidden | 44×44 |

Role required: owner or manager (broadcast sending: owner only). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

**Stamp card** (`stampCardSchema`, `src/features/loyalty/schemas.ts`):

| Field | Kind | Rule and message |
|---|---|---|
| Card type | radio: visit, buy_x | required |
| What guests buy (`#lp-item`, Buy X only) | text | up to 40: "Use 40 characters or fewer."; required for Buy X: "Enter what guests buy, e.g. coffees." |
| Stamps to fill the card | stepper | integer 2-30: "Use 2 to 30 stamps."; default 8 |
| Reward (`#lp-reward`) | text | required: "Enter …"; max length message "Use <n> characters or fewer." |
| Time between stamps (`#lp-cooldown`) | select: No wait, 1 hour, 2, 4, 8, 12, 24 hours | hint "Stops a second stamp for the same visit"; default 4 hours (new card) |
| Stamps per day (`#lp-cap`) | select 1-10 | hint "Most stamps one card can get in a day"; default 1 |
| Stamps expire (`#lp-expiry`) | select: Never, After 90 / 180 / 365 days without a stamp | hint "Counted from the card's last stamp"; schema allows 30-730: "Use 30 to 730 days." |
| Days to use a reward (`#lp-valid`) | number 1-365 | "Use 1 to 365 days."; default 30 |
| Branches | checkbox "All branches" + one per branch | only with more than one branch (not rendered) |

Submit "Save card" / "Start the loyalty card" → toast "Saved." or the error; field errors under the fields.

**Perks** (`perkSchema`): kind perk_birthday / perk_profile; Reward (required); Days to use it (welcome only, 1-365, "Use 1 to 365 days.").

**Broadcast composer**: see `dashboard-broadcasts.md`.

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /dashboard/loyalty | Loyalty | [default-320.webp](../screenshots/owner/dashboard-loyalty/default-320.webp), [default-390.webp](../screenshots/owner/dashboard-loyalty/default-390.webp), [default-768.webp](../screenshots/owner/dashboard-loyalty/default-768.webp), [default-1440.webp](../screenshots/owner/dashboard-loyalty/default-1440.webp) |
| manager | 390, 1440 | 200 /dashboard/loyalty | Loyalty | [manager-390.webp](../screenshots/owner/dashboard-loyalty/manager-390.webp), [manager-1440.webp](../screenshots/owner/dashboard-loyalty/manager-1440.webp) |
| tab-treats | 390, 1440 | 200 /dashboard/loyalty?tab=treats | Loyalty | [tab-treats-390.webp](../screenshots/owner/dashboard-loyalty/tab-treats-390.webp), [tab-treats-1440.webp](../screenshots/owner/dashboard-loyalty/tab-treats-1440.webp) |
| tab-messages | 390, 1440 | 200 /dashboard/loyalty?tab=messages | Loyalty | [tab-messages-390.webp](../screenshots/owner/dashboard-loyalty/tab-messages-390.webp), [tab-messages-1440.webp](../screenshots/owner/dashboard-loyalty/tab-messages-1440.webp) |
| tab-results | 390, 1440 | 200 /dashboard/loyalty?tab=results | Loyalty | [tab-results-390.webp](../screenshots/owner/dashboard-loyalty/tab-results-390.webp), [tab-results-1440.webp](../screenshots/owner/dashboard-loyalty/tab-results-1440.webp) |
| manager-messages | 390, 1440 | 200 /dashboard/loyalty?tab=messages | Loyalty | [manager-messages-390.webp](../screenshots/owner/dashboard-loyalty/manager-messages-390.webp), [manager-messages-1440.webp](../screenshots/owner/dashboard-loyalty/manager-messages-1440.webp) |
| broadcasts-used-up | 390, 1440 | 200 /dashboard/loyalty?tab=messages | Loyalty | [broadcasts-used-up-390.webp](../screenshots/owner/dashboard-loyalty/broadcasts-used-up-390.webp), [broadcasts-used-up-1440.webp](../screenshots/owner/dashboard-loyalty/broadcasts-used-up-1440.webp) |
| no-card | 320, 390, 1440 | 200 /dashboard/loyalty | Loyalty | [no-card-320.webp](../screenshots/owner/dashboard-loyalty/no-card-320.webp), [no-card-390.webp](../screenshots/owner/dashboard-loyalty/no-card-390.webp), [no-card-1440.webp](../screenshots/owner/dashboard-loyalty/no-card-1440.webp) |
| buy-x-template | 390, 1440 | 200 /dashboard/loyalty | Loyalty | [buy-x-template-390.webp](../screenshots/owner/dashboard-loyalty/buy-x-template-390.webp), [buy-x-template-1440.webp](../screenshots/owner/dashboard-loyalty/buy-x-template-1440.webp) |
| no-card-treats | 390, 1440 | 200 /dashboard/loyalty?tab=treats | Loyalty | [no-card-treats-390.webp](../screenshots/owner/dashboard-loyalty/no-card-treats-390.webp), [no-card-treats-1440.webp](../screenshots/owner/dashboard-loyalty/no-card-treats-1440.webp) |
| flags-off | 390, 1440 | 404 /dashboard/loyalty | Page not found | [flags-off-390.webp](../screenshots/owner/dashboard-loyalty/flags-off-390.webp), [flags-off-1440.webp](../screenshots/owner/dashboard-loyalty/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| card tab, card running (default) | Caffé Praha: visit card, 8 stamps, "Free cappuccino" | browser |
| manager | identical on Card (state manager); on Messages "Only owners can send broadcasts. You can see what was sent below." (state manager-messages) | browser |
| treats tab | both treats Off (state tab-treats) | browser |
| messages tab without push or email keys | "Notifications and email aren't set up on Mooko yet, so broadcasts can't be sent." (state tab-messages) | browser |
| messages tab with a push key | the composer (see `dashboard-broadcasts.md`) | browser (port 3102) |
| broadcasts used up | "0 of 0 this month on your plan" and lime "You've used this month's broadcasts on your plan. Change your plan for more, or wait until next month." (state broadcasts-used-up, `custom_limits` set to 0 for one capture and restored) | browser |
| results tab | state tab-results | browser |
| no card yet (new café) | no scan link; "Start the loyalty card"; preview "After 8 visits: your reward" (state no-card); Buy X picked (state buy-x-template); treats (state no-card-treats) | browser |
| flag off | 404 (state flags-off) | browser |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Tabs: Card / Treats / Messages / Results

| Item | Value |
|---|---|
| Kind | pill tabs (`role=tablist`) |
| Opened by | under the header |
| Title | none |
| Text | none |
| Fields | none |
| Buttons | none |
| Result | `?tab=` updated in place; panels stay mounted |
| Roles | owner and manager |
| Evidence | browser: [tab-treats-390](../screenshots/owner/dashboard-loyalty/tab-treats-390.webp), [tab-treats-1440](../screenshots/owner/dashboard-loyalty/tab-treats-1440.webp), browser: [tab-messages-390](../screenshots/owner/dashboard-loyalty/tab-messages-390.webp), [tab-messages-1440](../screenshots/owner/dashboard-loyalty/tab-messages-1440.webp), browser: [tab-results-390](../screenshots/owner/dashboard-loyalty/tab-results-390.webp), [tab-results-1440](../screenshots/owner/dashboard-loyalty/tab-results-1440.webp) |

#### Disclosure: Rules

| Item | Value |
|---|---|
| Kind | `<details>` |
| Opened by | "Rules" in the card form |
| Title | none |
| Text | summary "<cooldown> · up to <n> a day · rewards last <n> days"; fields Time between stamps, Stamps per day, Stamps expire, Days to use a reward (+ Branches with several branches) |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | owner and manager |
| Evidence | code `stamp-card-form.tsx:171-280`; browser (closed) |

#### Selects: Time between stamps / Stamps per day / Stamps expire

| Item | Value |
|---|---|
| Kind | select (listbox) |
| Opened by | inside Rules |
| Title | none |
| Text | No wait, 1 hour, 2 hours, 4 hours, 8 hours, 12 hours, 24 hours / 1-10 / Never, After 90 days without a stamp, After 180 days without a stamp, After 365 days without a stamp |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | owner and manager |
| Evidence | code `stamp-card-form.tsx:35-36, 190-233` |

#### Confirm: Send / Schedule broadcast, Cancel broadcast

| Item | Value |
|---|---|
| Kind | alert dialogs |
| Opened by | Messages tab composer and history |
| Title | none |
| Text | see `dashboard-broadcasts.md` |
| Fields | none |
| Buttons | none |
| Result | none |
| Roles | owner and manager |
| Evidence | see that file |

## 9. Data in

`getPrograms(restaurant)` (`loyalty_programs`), branches, perk programs, guest-message rules, `getBroadcastOverview` (RPC `broadcast_list`) and `getAudienceSummary`, loyalty results from the analytics rollups (`src/lib/engines/loyalty/index.ts`, `src/lib/engines/notification/broadcasts.ts`).

## 10. Data out and side effects

`saveStampCardAction` / `savePerkAction` → RPC `loyalty_save_program` (owner/manager re-checked in the action, `requireManagerOf`, and in the RPC); `setGuestRuleAction` → notification rules; broadcasts → see `dashboard-broadcasts.md`. No save was made in this capture.

## 11. Roles

Owner and manager: identical, except that only owners can create or cancel broadcasts (browser, states manager, manager-messages).

## 12. Accessibility

Heading order (390): h1 "Loyalty" → h2 "Stamp card" → h2 "Extra treats" (not visible) → h3 "Birthday treat · Off" (not visible) → h3 "Welcome reward · Off" (not visible) → h2 "New broadcast" (not visible) → h2 "Sent and scheduled" (not visible) → h2 "Guest notifications" (not visible) → h2 "Today" (not visible) → h2 "Last 30 days" (not visible).

Landmarks: header, nav "Quick navigation", main, section "Stamp card", aside "Preview".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Dashboard home | outline 1px #111111 @0.5 |
| 2 | a | Home | outline 1px #111111 @0.5 |
| 3 | a | Menu | outline 1px #111111 @0.5 |
| 4 | a | QR & NFC | outline 1px #111111 @0.5 |
| 5 | a | 9+ (13 unread) Feedback | outline 1px #111111 @0.5 |
| 6 | button | More | outline 1px #111111 @0.5 |
| 7 | button | Card | outline 2px #111111 |
| 8 | a | Scan a guest's card Add a stamp or hand over a rew | outline 1px #111111 @0.5 |
| 9 | input | template | outline 1px #111111 @0.5 |
| 10 | button | One stamp fewer | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 11 | button | One stamp more | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 12 | input |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 13 | summary | Rules No wait between stamps · up to 10 a day · re | outline 1px #111111 @0.5 |
| 14 | button | Save card | shadow #111111 @0.5 0px 0px 0px 3px, |
| 15 | button | Pause card | shadow #111111 @0.5 0px 0px 0px 3px, rgb |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | A stamp card guests keep on their phone, treats, t | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 400 | What a full card gets, e.g. Free coffee | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | Home | 6 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Add a stamp or hand over a reward | 4 |
| 9.43 | yes | #B7B7B7 (hard-coded) | #111111 (brand black / --foreground) | 13px / 600 | WHAT GUESTS SEE | 1 |
| 9.43 | yes | #B7B7B7 (hard-coded) | #111111 (brand black / --foreground) | 15px / 400 | One stamp per visit, added by staff at the counter | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 17px / 700 | Caffé Praha | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Loyalty | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 18px / 600 | Stamp card | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 16px / 500 | Card type | 1 |

Controls under 44px in either dimension at 390: "Dashboard home" 63×18, "Card" 64×36, "Treats" 75×36, "Messages" 103×36, "Results" 82×36, "template" 13×16, "template" 13×16 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 332 ms on p "A stamp card guests keep on their phone, treats, the message"; 1440px 476 ms on p "A stamp card guests keep on their phone, treats, the message".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 0r6457oxkpmpf.js 16, 3l7xyu20gtf0k.js 13, 0x1-mxt2pmfxx.js 13.

## 14. Tests

`tests/unit/loyalty.test.ts`, `tests/unit/broadcasts.test.ts`, `supabase/tests/loyalty_smoke.sql`, `supabase/tests/broadcasts_smoke.sql`.

## 15. Known issues and open questions

- The "What guests see" preview keeps "After 8 visits: your reward" after "Buy X, get 1 free" is chosen until an item is typed, while the line under it already says "One stamp per item" (browser, state buy-x-template; `stamp-card-form.tsx:69-73`).
- The "Stamp per visit" card type says "One stamp each time a guest visits", but the product rule is that a visit alone never earns a stamp: staff confirm it at the counter (the second sentence says so) (browser; CLAUDE.md V2 decisions).
- The "Birthday treat" preview text starts with a lowercase word: "your birthday treat is waiting for you. Show your card at the counter." (browser, Messages tab).
