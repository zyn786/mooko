# Broadcasts (owner dashboard)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/broadcasts` | owner | partial | 2026-12-19 | all V2 flags on (port 3100); needs `V2_BROADCASTS` (EVENTS, CUSTOMERS, NOTIFICATIONS); with `V2_LOYALTY` on the address 308s to `/dashboard/loyalty?tab=messages`; flags off → 404 | local test owner and manager of Caffé Praha (Growth plan, active, 1 branch); local test owner of the new café "Spec Test Cafe" (created through `/register` and `/onboarding` for this step: Starter trial, no feedback, no stamp card). Captures are of the same panel on Loyalty → Messages, on a local server (port 3102) running the flags-on build with a locally generated web-push key pair so the composer renders; no push subscriptions exist locally and nothing was sent |

**Status:** partial


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`. Status note: the standalone page (loyalty off) is not rendered: the route is prerendered at build time, and both local builds have loyalty on or broadcasts off. Its panel is the same component, captured on Loyalty → Messages.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/broadcasts/page.tsx`; `src/features/broadcasts/components/broadcasts-panel.tsx`, `broadcast-composer.tsx`, `broadcast-history.tsx`, `cancel-broadcast-button.tsx`; actions `src/features/broadcasts/actions.ts`; engine `src/lib/engines/notification/broadcasts.ts`, `broadcast-core.ts` | code |
| Response | the route is prerendered at build (`.next/server/app/dashboard/broadcasts.meta`: status 308, `location: /dashboard/loyalty?tab=messages` in the flags-on build). A server started from that build with `V2_LOYALTY=off` still redirects, then the loyalty page 404s | browser (local builds) |
| Who can open it | owners and managers; only owners can send or cancel (`NOT_OWNER` "Only owners can send broadcasts.") | code, browser |
| Standalone layout | header "Broadcasts" / "Send news or an offer to guests who asked you for offers."; the panel side by side from 1024px (`wide`) | code (not rendered) |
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

An owner writes a short offer or news item and sends it now, or at a set time within 14 days, as a web push notification and/or an email to one guest group that opted in to offers. Primary action: "Send to <n> guests".

|  |  |
|---|---|
| Arrives from | Loyalty → Messages; old links to `/dashboard/broadcasts` |
| Exits | "Change your plan" → `/dashboard/settings/billing` |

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

**New broadcast** (h2) with "<used> of <limit> this month on your plan" (unlimited: "<n> sent this month") and "News or an offer for guests who asked <café> for offers, as a notification or an email. At most 2 offers a week, never at night." Then one of: manager note "Only owners can send broadcasts. You can see what was sent below."; lime used-up note; "Notifications and email aren't set up on Mooko yet, so broadcasts can't be sent."; or the composer:

1. "Who gets it": five radio cards with a count on the right — "Everyone who said yes" ("All guests who asked you for offers"), "Visited in the last 30 days" ("Came in, collected a stamp or ordered recently"), "Not visited in 30 days" ("Guests you haven't seen for a month or more"), "Reward waiting" ("Have a reward they haven't used yet"), "Birthday this month" ("Guests whose birthday falls in this month").
2. "Send by": checkboxes "Notification" and "Email", each with "<n> guests in this group" or "Not set up on Mooko yet" (disabled).
3. "Title" (placeholder "Weekend special", counter "0/60"), "Message" (textarea, placeholder "Two pizzas for the price of one, Friday to Sunday.", "0/200").
4. "Preview": a notification mock "<café> · <title or Title>" / "<message or Your message>".
5. "When": segmented "Now" / "Later" (`aria-pressed`); Later adds "Date and time" (`datetime-local`, min now, max now + 14 days). Note: "Sent between 22:00 and 08:00, it waits until 08:00. Guests who already got 2 offers from you this week are skipped."
6. Black full-width "Send to <n> guests" / "Schedule for <n> guests".

**Sent and scheduled** (h2): empty "No broadcasts yet" / "Broadcasts you send or schedule show up here with how many guests got them."; otherwise one card per broadcast: title, message, status (Scheduled, Sending, Sent, Cancelled, "Not sent"), "For <time>" / "Sent <time>" / time, channel icons, counts Delivered, Skipped, Failed (sent ones), a reason for failures ("Your restaurant wasn't active.", "This group wasn't available."), and "Cancel broadcast" on scheduled ones (owners).

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 3629px | none | sticky header 320×53px top 0px z30; fixed nav "Quick navigation" 320×54px bottom 0px z30 | [default-320.webp](../screenshots/owner/dashboard-broadcasts/default-320.webp) |
| 390px | 3174px | none | sticky header 390×53px top 0px z30; fixed nav "Quick navigation" 390×54px bottom 0px z30 | [default-390.webp](../screenshots/owner/dashboard-broadcasts/default-390.webp) |
| 768px | 2700px | none | sticky header 768×53px top 0px z30; fixed nav "Quick navigation" 768×54px bottom 0px z30 | [default-768.webp](../screenshots/owner/dashboard-broadcasts/default-768.webp) |
| 1440px | 2597px | none | sticky aside 256×900px top 0px zauto; sticky div 1184×64px top 0px z30 | [default-1440.webp](../screenshots/owner/dashboard-broadcasts/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/53 | aside @0/900 |
| nav "Quick navigation" @790/54 | nav "Dashboard" @120/366 |
| main @53/3121 | main @64/2533 |
| section "New broadcast" @272/1421 | section "New broadcast" @254/1221 |
| section "Sent and scheduled" @1725/284 | section "Sent and scheduled" @1506/280 |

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
| body | Caffé Praha Home Menu QR & NFC 9+ (13 un | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×3174 |
| main | Loyalty A stamp card guests keep on thei | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 112px | none | 390×3121 |
| h1 | Loyalty | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | New broadcast | Plus Jakarta Sans 18px/28px 600 ls -0.45px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 128×28 |
| bodyText | A stamp card guests keep on their phone, | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| mutedText | A stamp card guests keep on their phone, | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| primaryButton | Messages | Inter 15px/22px 500 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 1px solid #111111 (brand black / --foreground) | 3.35544e+07px | 0px 14px | none | 103×36 |
| outlineButton | Card | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 14px | none | 64×36 |
| input |  | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 50% | 0px | none | 16×16 |
| label | Everyone who said yes All guests who ask | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F0F0ED (soft / --muted) | 1px solid #111111 (brand black / --foreground) | 12px | 12px | none | 308×68 |
| card | No broadcasts yet Broadcasts you send or | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 0px | none | 350×240 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×53 |
| tab | Card | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 14px | none | 64×36 |
| badge | Reminder | Inter 13px/18px 400 (1440: 12px/16px) | #6B6B6B (--muted-foreground) | #F0F0ED (soft / --muted) | none | 3.35544e+07px | 2px 8px | none | 74×20 |

Icons (lucide, rendered size, count at 390): layout-dashboard 24px ×1, utensils 24px ×1, qr-code 24px ×1, message-square-heart 24px ×1, ellipsis 24px ×1, check 14px ×1, bell 16px ×1, mail 16px ×1, send 16px ×1, megaphone 20px ×1, bell-ring 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 63x18 | "Mooko" | lazy |
| img | /logo/logo.svg |  | 0x0 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_72,h_72,g_auto/v1796484336/mooko/restaurants/d9b | 72x72 | 0x0 | "" (decorative) |  |
| img | /icons/icon-192.png | 192x192 | 32x32 | "" (decorative) |  |
| img | /icons/icon-192.png | 192x192 | 32x32 | "" (decorative) |  |
| img | /icons/icon-192.png | 192x192 | 32x32 | "" (decorative) |  |
| img | /icons/icon-192.png | 192x192 | 32x32 | "" (decorative) |  |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (7); color, background-color, border-color, outline-color, text-d 0.2s cubic-bezier(0.4, 0, 0.2, 1) (5); color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (9); box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (2); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (2); background-color, color, box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1) (2); all 0.15s cubic-bezier(0.4, 0, 0.2, 1) (4); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (4). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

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
- New broadcast
- 0 of 8 this month on your plan
- News or an offer for guests who asked Caffé Praha for offers, as a notification or an email. At most 2 offers a week, never at night.
- Who gets it
- Everyone who said yes
- All guests who asked you for offers
- 0
- Visited in the last 30 days
- Came in, collected a stamp or ordered recently
- 0
- Not visited in 30 days
- Guests you haven't seen for a month or more
- 0
- Reward waiting
- Have a reward they haven't used yet
- 0
- Birthday this month
- Guests whose birthday falls in this month
- 0
- Send by
- Notification
- 0 guests in this group
- Email
- Not set up on Mooko yet
- Title
- 0/60
- Message
- 0/200
- Preview
- M
- Caffé Praha · Title
- Your message
- When
- Now
- Later
- Sent between 22:00 and 08:00, it waits until 08:00. Guests who already got 2 offers from you this week are skipped.
- Send to 0 guests
- Sent and scheduled
- No broadcasts yet
- Broadcasts you send or schedule show up here with how many guests got them.
- Guest notifications
- Messages on guests' phones when they turn on notifications from their loyalty card. Offers and reminders go only to guests who said yes to them, at most 2 a week, never between 10 pm and 8 am.
- One stamp to goReminder
- Instead of "Stamp added" when one more stamp fills the card.
- Caffé Praha
- One more stamp and Free cappuccino is yours.
- Stamp added
- Each time staff add a stamp.
- Caffé Praha
- Stamp added: 6 of 8. 2 more for Free cappuccino.
- Birthday treatReminder
- When the birthday perk gives a reward.
- Happy birthday from Caffé Praha
- your birthday treat is waiting for you. Show your card at the counter.
- Reward ready
- When a full card or the welcome perk gives a reward.
- Caffé Praha
- Your reward is ready: Free cappuccino. Show your card at the counter.

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Only owners can send broadcasts. You can see what was sent below.
- manager
- PM
- Write a short title.
- Write the message.
- Nobody in this group can get it yet. Pick another group or channel.
- 15
- Two pizzas for the price of one, Friday to Sunday.
- 50
- Weekend special
- Date and time
- Up to 14 days ahead. You can cancel it before it goes out.
- Schedule for 0 guests
- 0 of 0 this month on your plan
- You've used this month's broadcasts on your plan.
- Change your plan
- for more, or wait until next month.
- Spec Test Cafe
- 0 of 2 this month on your plan
- One more stamp and your reward is yours.
- Stamp added: 6 of 8. 2 more for your reward.
- Happy birthday from Spec Test Cafe
- Your reward is ready: your reward. Show your card at the counter.
- Free trial: 30 days left
- ST
- 2 of 8 this month on your plan
- Spec test: new menu
- Our winter menu is here.
- Scheduled
- For
- 22 Dec, 04:24
- Cancel broadcast
- Spec test: weekend special
- Sent
- 17 Dec, 04:24
- Delivered
- Skipped
- Failed
- Spec test: we miss you
- Come back for a free chai.
- Cancelled
- 14 Dec, 04:24
- Cancel “
- ”?
- It won't go out, and it no longer counts toward your monthly broadcasts.
- Keep it

**aria-labels**: `a: Dashboard home`, `nav: Quick navigation`, `a: Dashboard home`, `nav: Dashboard`, `ul: Status`, `button: 13 new feedback`, `button: Account menu`, `div: Loyalty`, `button: One stamp fewer`, `button: One stamp more`, `aside: Preview`, `div: 2 of 8 stamps`, `button: One stamp to go: on`, `div: Preview`, `button: Stamp added: on`, `div: Preview`, `button: Birthday treat: on`, `div: Preview`, `button: Reward ready: on`, `div: Preview`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", "", "", "", "", ""

**Placeholders**: perk-bday-label: e.g. Free dessert; perk-profile-label: e.g. Free drink; broadcast-title: Weekend special; broadcast-body: Two pizzas for the price of one, Friday to Sunday.

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Dashboard home | link | header | always | navigates to `/dashboard` | 63×18 | 92×24 |
| Home | link | other | always | navigates to `/dashboard` | 75×49 | 231×44 |
| Menu | link | other | always | navigates to `/dashboard/menu` | 75×49 | 231×44 |
| QR & NFC | link | other | always | navigates to `/dashboard/qr` | 75×49 | 231×44 |
| 9+ (13 unread) Feedback | link | other | always | navigates to `/dashboard/feedback` | 75×49 | hidden |
| More | button | other | always |  | 75×49 | hidden |
| Card | tab | main | always |  | 64×36 | 62×36 |
| Treats | tab | main | always |  | 75×36 | 72×36 |
| Messages | tab | main | always |  | 103×36 | 98×36 |
| Results | tab | main | always |  | 82×36 | 79×36 |
| segment | input (radio) | main | always |  | 16×16 | 16×16 |
| (no name) | checkbox | main | always |  | 16×16 | 16×16 |
| Now | button | main | always | when toggle | 148×44 | 357×40 |
| Later | button | main | always | when toggle | 148×44 | 357×40 |
| Send to 0 guests | button | main | always | client checks, then the confirm dialog | 308×48 | 726×48 |
| One stamp to go: on | switch | main | always |  | 51×31 | 32×18 |
| Stamp added: on | switch | main | always |  | 51×31 | 32×18 |
| Birthday treat: on | switch | main | always |  | 51×31 | 32×18 |
| Reward ready: on | switch | main | always |  | 51×31 | 32×18 |
| Feedback 13 new | link | other | 1440 only | navigates to `/dashboard/feedback` | hidden | 231×44 |
| Orders | link | other | 1440 only | navigates to `/dashboard/orders` | hidden | 231×44 |
| Analytics | link | other | 1440 only | navigates to `/dashboard/analytics` | hidden | 231×44 |
| Loyalty | link | other | 1440 only | navigates to `/dashboard/loyalty` | hidden | 231×44 |
| Settings | link | other | 1440 only | navigates to `/dashboard/settings` | hidden | 231×44 |
| Page live | link | other | 1440 only | navigates to `/b/cafe-praha` | hidden | 107×36 |
| 13 | button | other | 1440 only |  | hidden | 44×44 |
| PO | button | other | 1440 only |  | hidden | 44×44 |

Role required: owner (managers see the history only). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

`createBroadcastSchema` (`src/features/broadcasts/schemas.ts`), checked in the browser first (`broadcast-composer.tsx:81-88`) and again on the server:

| Field | Rule and message |
|---|---|
| segment | one of all, visited_30d, lapsed_30d, reward_waiting, birthday_month; when the chosen group and channels reach nobody: "Nobody in this group can get it yet. Pick another group or channel." (browser, state filled-send) |
| channels | push and/or email, at least one: "Choose how to send it." |
| title (`#broadcast-title`) | 1-60: "Write a short title." / "Keep the title under 60 characters." (browser, state empty-send) |
| body (`#broadcast-body`) | 1-200: "Write the message." / "Keep the message under 200 characters." |
| when / sendAt | Later needs a time: "Pick a date and time."; server: "Pick a time in the future.", "Pick a time within the next 14 days." (`broadcast-core.ts:170-172`) |

Server results: "Check the highlighted fields.", "Too many broadcasts at once. Please try again later.", "Broadcasts aren't available.", "Only owners can send broadcasts."; success "Broadcast is on its way. It goes out within a minute or two." or "Broadcast scheduled." (`actions.ts:20-66`).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /dashboard/loyalty?tab=messages | Loyalty | [default-320.webp](../screenshots/owner/dashboard-broadcasts/default-320.webp), [default-390.webp](../screenshots/owner/dashboard-broadcasts/default-390.webp), [default-768.webp](../screenshots/owner/dashboard-broadcasts/default-768.webp), [default-1440.webp](../screenshots/owner/dashboard-broadcasts/default-1440.webp) |
| manager | 390, 1440 | 200 /dashboard/loyalty?tab=messages | Loyalty | [manager-390.webp](../screenshots/owner/dashboard-broadcasts/manager-390.webp), [manager-1440.webp](../screenshots/owner/dashboard-broadcasts/manager-1440.webp) |
| empty-send | 390, 1440 | 200 /dashboard/loyalty?tab=messages (pressed send with an empty form (client check, nothing sent)) | Loyalty | [empty-send-390.webp](../screenshots/owner/dashboard-broadcasts/empty-send-390.webp), [empty-send-1440.webp](../screenshots/owner/dashboard-broadcasts/empty-send-1440.webp) |
| filled-send | 390, 1440 | 200 /dashboard/loyalty?tab=messages (filled title and message, pressed send (nothing sent)) | Loyalty | [filled-send-390.webp](../screenshots/owner/dashboard-broadcasts/filled-send-390.webp), [filled-send-1440.webp](../screenshots/owner/dashboard-broadcasts/filled-send-1440.webp) |
| later | 390, 1440 | 200 /dashboard/loyalty?tab=messages (chose Later (nothing scheduled)) | Loyalty | [later-390.webp](../screenshots/owner/dashboard-broadcasts/later-390.webp), [later-1440.webp](../screenshots/owner/dashboard-broadcasts/later-1440.webp) |
| used-up | 390, 1440 | 200 /dashboard/loyalty?tab=messages | Loyalty | [used-up-390.webp](../screenshots/owner/dashboard-broadcasts/used-up-390.webp), [used-up-1440.webp](../screenshots/owner/dashboard-broadcasts/used-up-1440.webp) |
| new-cafe | 390, 1440 | 200 /dashboard/loyalty?tab=messages | Loyalty | [new-cafe-390.webp](../screenshots/owner/dashboard-broadcasts/new-cafe-390.webp), [new-cafe-1440.webp](../screenshots/owner/dashboard-broadcasts/new-cafe-1440.webp) |
| history | 390, 1440 | 200 /dashboard/loyalty?tab=messages (three invented broadcast rows, removed after the capture) | Loyalty | [history-390.webp](../screenshots/owner/dashboard-broadcasts/history-390.webp), [history-1440.webp](../screenshots/owner/dashboard-broadcasts/history-1440.webp) |
| cancel-confirm | 390, 1440 | 200 /dashboard/loyalty?tab=messages (opened the confirm; nothing cancelled) | Loyalty | [cancel-confirm-390.webp](../screenshots/owner/dashboard-broadcasts/cancel-confirm-390.webp), [cancel-confirm-1440.webp](../screenshots/owner/dashboard-broadcasts/cancel-confirm-1440.webp) |
| manager-history | 390, 1440 | 200 /dashboard/loyalty?tab=messages | Loyalty | [manager-history-390.webp](../screenshots/owner/dashboard-broadcasts/manager-history-390.webp), [manager-history-1440.webp](../screenshots/owner/dashboard-broadcasts/manager-history-1440.webp) |

| State | What shows | Source |
|---|---|---|
| composer, nobody reachable | push key set, 0 guests in every group; "Send to 0 guests" (default) | browser (port 3102) |
| manager | "Only owners can send broadcasts. You can see what was sent below." (state manager); with history, no Cancel buttons (state manager-history) | browser |
| empty send | field errors (state empty-send) | browser |
| filled, nobody in group | "Nobody in this group can get it yet. …" above the groups (state filled-send; the error is above the visible area in the screenshot) | browser |
| later | "Date and time" field, button "Schedule for 0 guests" (state later) | browser |
| used up | "0 of 0 this month on your plan" + lime note (state used-up) | browser |
| history | three invented local rows: Scheduled with "Cancel broadcast", Sent with Delivered 9 / Skipped 2 / Failed, Cancelled; "2 of 8 this month" (the cancelled one does not count) (state history; rows deleted after the capture) | browser |
| cancel confirm | state cancel-confirm | browser |
| no push or email keys | "Notifications and email aren't set up on Mooko yet, so broadcasts can't be sent." (`dashboard-loyalty.md`, state tab-messages) | browser |
| new café | state new-cafe | browser |
| confirm send | not rendered: it only opens when the group reaches at least one guest, and no local guest has push or email set up | code `broadcast-composer.tsx:281-305` |
| standalone page | not rendered (see Identity) | code |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Confirm: Send to <n> guests now? / Schedule for <n> guests?

| Item | Value |
|---|---|
| Kind | alert dialog |
| Opened by | "Send to <n> guests" / "Schedule for <n> guests" with a valid form and at least one guest |
| Title | "Send to <n> guests now?" / "Schedule for <n> guests?" |
| Text | "<group label>, by notification and email." + " It can't be stopped once it's sent." (now) or " It counts toward the month it goes out in. You can cancel it until then." (later) |
| Fields | none |
| Buttons | Back; Send / Schedule |
| Result | "Broadcast is on its way. It goes out within a minute or two." / "Broadcast scheduled."; the form clears |
| Roles | owner |
| Evidence | code `broadcast-composer.tsx:281-305` (not rendered: no reachable guest locally) |

#### Confirm: Cancel “<title>”?

| Item | Value |
|---|---|
| Kind | alert dialog |
| Opened by | "Cancel broadcast" on a scheduled broadcast |
| Title | "Cancel “Spec test: new menu”?" |
| Text | "It won't go out, and it no longer counts toward your monthly broadcasts." |
| Fields | none |
| Buttons | Keep it; Cancel broadcast |
| Result | "Broadcast cancelled." |
| Roles | owner |
| Evidence | browser: [cancel-confirm-390](../screenshots/owner/dashboard-broadcasts/cancel-confirm-390.webp), [cancel-confirm-1440](../screenshots/owner/dashboard-broadcasts/cancel-confirm-1440.webp) |

#### Field: Date and time (Later)

| Item | Value |
|---|---|
| Kind | inline field |
| Opened by | "Later" |
| Title | none |
| Text | none |
| Fields | `datetime-local` "Date and time", min now, max now + 14 days, in the restaurant's time zone |
| Buttons | none |
| Result | none |
| Roles | owner and manager |
| Evidence | browser: [later-390](../screenshots/owner/dashboard-broadcasts/later-390.webp), [later-1440](../screenshots/owner/dashboard-broadcasts/later-1440.webp) |

## 9. Data in

`getBroadcastOverview` (RPC `broadcast_list`: items, used, limit, `canSend`), `getAudienceSummary` (counts per group and channel, owners only), push key (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`) and email provider presence.

## 10. Data out and side effects

`createBroadcastAction` → RPC `broadcast_create` (row in `broadcasts`, status scheduled); the tick (`startDueBroadcasts`) sends it later through the notification engine; `cancelBroadcastAction` → `broadcast_cancel` ("Broadcast cancelled."). Monthly limit from the plan (`broadcasts_per_month`: Starter 2, Growth 8, Chain 30). Nothing was created, sent or cancelled in this capture; the three history rows were inserted and deleted directly in the local database.

## 11. Roles

Owner: compose, send, schedule, cancel. Manager: sees the counter and history only (browser).

## 12. Accessibility

Heading order (390): h1 "Loyalty" → h2 "Stamp card" (not visible) → h2 "Extra treats" (not visible) → h3 "Birthday treat · Off" (not visible) → h3 "Welcome reward · Off" (not visible) → h2 "New broadcast" → h2 "Sent and scheduled" → h2 "Guest notifications" → h2 "Today" (not visible) → h2 "Last 30 days" (not visible).

Landmarks: header, nav "Quick navigation", main, section "New broadcast", section "Sent and scheduled".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Dashboard home | outline 1px #111111 @0.5 |
| 2 | a | Home | outline 1px #111111 @0.5 |
| 3 | a | Menu | outline 1px #111111 @0.5 |
| 4 | a | QR & NFC | outline 1px #111111 @0.5 |
| 5 | a | 9+ (13 unread) Feedback | outline 1px #111111 @0.5 |
| 6 | button | More | outline 1px #111111 @0.5 |
| 7 | button | Messages | outline 2px #111111 |
| 8 | input | segment | outline 1px #111111 @0.5 |
| 9 | button |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 10 | input |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 11 | textarea |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 12 | button | Now | outline 1px #111111 @0.5 |
| 13 | button | Later | outline 1px #111111 @0.5 |
| 14 | button | Send to 0 guests | shadow #111111 @0.5 0px 0px 0px 3px, |
| 15 | button | One stamp to go: on | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 16 | button | Stamp added: on | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 17 | button | Birthday treat: on | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 18 | button | Reward ready: on | shadow #111111 @0.5 0px 0px 0px 3px, rgb |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.67 | yes | #6B6B6B (--muted-foreground) | #F0F0ED (soft / --muted) | 13px / 400 | All guests who asked you for offers | 3 |
| 4.67 | yes | #6B6B6B (--muted-foreground) | #F0F0ED (soft / --muted) | 15px / 600 | Later | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | A stamp card guests keep on their phone, treats, t | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | 0 of 8 this month on your plan | 6 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | Home | 6 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | Came in, collected a stamp or ordered recently | 9 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Broadcasts you send or schedule show up here with | 6 |
| 16.54 | yes | #111111 (brand black / --foreground) | #F0F0ED (soft / --muted) | 16px / 500 | Everyone who said yes | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 17px / 700 | Caffé Praha | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Loyalty | 1 |

Controls under 44px in either dimension at 390: "Dashboard home" 63×18, "Card" 64×36, "Treats" 75×36, "Messages" 103×36, "Results" 82×36, "segment" 16×16, "segment" 16×16, "segment" 16×16, "segment" 16×16, "segment" 16×16, "" 16×16, "" 16×16, "" 16×16, "" 16×16, "One stamp to go: on" 51×31, "Stamp added: on" 51×31, "Birthday treat: on" 51×31, "Reward ready: on" 51×31 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 308 ms on p "A stamp card guests keep on their phone, treats, the message"; 1440px 608 ms on p "News or an offer for guests who asked Caffé Praha for offers".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 0r6457oxkpmpf.js 16, 3l7xyu20gtf0k.js 13, 0x1-mxt2pmfxx.js 13.

## 14. Tests

`tests/unit/broadcasts.test.ts`, `supabase/tests/broadcasts_smoke.sql`.

## 15. Known issues and open questions

- `/dashboard/broadcasts` is prerendered at build time, so its redirect follows the flags of the build, not of the running server: started with `V2_LOYALTY=off` the flags-on build still answers 308 to Loyalty, which then 404s. The standalone page can only be reached with a build made with loyalty off (browser, `.next/server/app/dashboard/broadcasts.meta`).
- With no guest reachable the button still reads "Send to 0 guests" and is enabled; pressing it shows an error instead of being prevented (browser, states default, filled-send).
- The intro says offers go out "never at night"; the note under When says they wait between 22:00 and 08:00, and Guest notifications says "never between 10 pm and 8 am": three wordings, two time formats (browser).
