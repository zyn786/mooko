# Navigation

Every portal's navigation at 320, 390, 768 and 1440 px: items in order, labels, icons, badges,
conditional items and the rule that marks the current page; top bars, bottom bars, account menus and
footers; then every redirect. Branch `v2-milestones`, 2026-12-18.

**Evidence.** Browser: local flags-on build (`localhost:3100`, all `V2_*` on), Chromium through Playwright,
viewport height 844 px below 768 and 900 px from 768, each page loaded fresh with the stored session of the
role named; every visible `header`, `nav`, `footer`, `aside` and `tablist` was read, and every button
with `aria-haspopup`/`aria-expanded` inside them was opened and the dialog or menu read (scratchpad
scripts `spec-nav.mjs`, `spec-nav2.mjs`). Code: file and line as cited. Icons are lucide names read from
the rendered `svg` class. The sample data is the local Caffé Praha café; its own contact links are named,
not copied.

## Public site (marketing pages: `/`, `/pricing`, `/install`, `/privacy`, `/terms`)

### Header

`src/components/marketing/site-header.tsx:27-57`. Sticky at the top, z-index 40, 69 px tall at every
width (browser), `ed-header` styles in `editorial.css`.

| Width | Left | Middle | Right (in order) |
|---|---|---|---|
| 320, 390 | logo link "Mooko home" → `/` | none | "Get started" (arrow-right in a lime circle) → `/register`; "Open menu" button |
| 768 | logo | none | "Sign in" → `/login`; "Get started" → `/register`; "Open menu" |
| 1440 | logo | `nav` "Main": "How it works" → `/#how-it-works`, "Features" → `/#features`, "Pricing" → `/#pricing`, "Contact" → `#contact` | "Sign in"; "Get started" |

- "Sign in" is hidden below 640 px (`max-sm:hidden`, `site-header.tsx:38`). The middle links show from
  1,180 px (`min-[1180px]:flex`, `section-nav.tsx:46`); "Open menu" is the phone/tablet menu
  (`mobile-site-menu.tsx`).
- **Active rule:** on `/` the link of the section in view gets `aria-current="location"` (scroll-spy);
  a page link on its own page gets `aria-current="page"` (`section-nav.tsx:8-9, 49-56`).

### Phone menu ("Open menu")

Full-screen black dialog titled "Menu" (`src/components/marketing/mobile-site-menu.tsx`), same at 320, 390
and 768 (browser): numbered links "01 How it works" → `/#how-it-works`, "02 Features" → `/#features`, "03
Pricing" → `/#pricing`, "04 FAQ" → `/#faq`, "05 Updates" → `#updates`, "06 Contact" → `#contact` (each with
an arrow-up-right icon), then "Get started" → `/register`, "Sign in" → `/login`, a WhatsApp link "Questions?
WhatsApp us" with Mooko's number (opens WhatsApp), and "Close" (x).

### Footer

Static, the same 12 links at every width (browser); 1,064 px tall at 320, 855 at 768, 669 at 1440:
"How it works" → `/#how-it-works`, "Guest page" → `/#features`, "Owner dashboard" → `/#dashboard`, "Pricing" →
`/pricing`, "Add to home screen (optional)" → `/install`, "FAQ" → `/#faq`, "Updates" → `#updates`, "Contact" →
`#contact`, "Register your restaurant" → `/register`, "Restaurant sign in" → `/login`, "Privacy Policy" →
`/privacy`, "Terms of Service" → `/terms` (`site-header.tsx:61` onward, `COLUMNS`).

`#updates` and `#contact` open panels (dialogs) rather than scroll (`updates-sheet.tsx`, `contact-sheet.tsx`).

### Other bars on public pages

- **Legal pages** (`/privacy`, `/terms`): an "On this page" `nav` (static at 320-768 as a collapsed list,
  sticky in a 240 px side column at 1440 with six anchor links on `/privacy`) and an `aside` with "Email
  us" (mail icon, `mailto:`) and "Ask on WhatsApp" (`legal-page.tsx`). Browser.
- **Home page on phones:** a floating "Start free trial" + WhatsApp pill bar (`sticky-cta.tsx`, ≤ 640 px,
  fixed, z-index 40); recorded in Step 4.
- **Sign-in pages** (`/login`, `/register`, `/auth/verify`): no header or footer below 1024 px; at 1440 a
  655 px lime brand panel (`aside`) on the left holds the logo link "Mooko home" → `/` (browser;
  `src/components/auth-shell.tsx`).

## Customer (guest) pages

### Guest page `/b/[slug]`

Browser, Caffé Praha:

- **Header card** (`header`, static on phones and 768, sticky at 1440 in a 416 px left column): "Share
  Caffé Praha" (share-2 icon) and the café's social links (WhatsApp, Instagram, Facebook, YouTube; brand
  glyphs, text labels).
- **Quick actions** (`nav` "Quick actions"): "Wi-Fi : <network>" (wifi icon) opens dialog "Guest Wi-Fi";
  "Map : <area>" (map-pin) opens "Directions" with "Copy address", "Open in Maps", "Done"; "Feedback :
  Private" (message-square-heart) opens "Private feedback". Which tiles appear depends on the café's
  data (Step 5).
- **Footer:** "Powered by" → `/` (44 px).
- No bottom bar. With V2 orders on and a table code, the table-order page adds its own bars (below).

### Guest menu `/b/[slug]/menu` and table order `/o/[code]`

- **Header** sticky, 57 px: "Back to <café>" (arrow-left) → the café's `/b/[slug]` page. At 768 and up it
  sits 25 px from the top in a centred column (574 px at 768; 1,022 px menu / 798 px order at 1440).
- **Category bar** `nav` "Menu categories", sticky under the header (48 px on phones, 56 px from 768):
  one chip per category in menu order, each an anchor to its section; the chip of the section in view
  has `aria-current="location"` (browser: "Breakfast" first). Scrolls sideways when it does not fit.
- **Footer:** "Powered by" → `/` (85 px).
- `/o/[code]` at 1440 adds an `aside` order panel with "Place order PKR 0" (empty cart); on phones the
  order bar is fixed at the bottom, z-index 40 (`table-order.tsx:151`), documented in Step 5.

## Member pages (`/me`, `/me/card/[slug]`, `/orders/[id]`)

Browser, member state: `/me` has a 54 px static `header` (logo only, no links); `/me/card/[slug]` has a
76 px static header with "My profile" → `/me`. No bottom bar, no footer. Widths only change the column
(576 px at 768, 1,024 px at 1440 for `/me`; 896 px at 1440 for the card).

## Counter staff console (`/staff`)

Browser, staff state: a 54 px static header with "<café> · <branch>" text and no links. The tabs (Orders,
Loyalty, Menu) are a sticky tab strip (z-index 20, `src/app/staff/counter-tabs.tsx:34`) shown by flag
(`08-feature-flags.md`); "End shift" and the tab contents are in Step 7.

## Owner dashboard (`/dashboard/*`)

### Items

From `src/components/dashboard/nav-config.ts:33-56` and the browser (owner and manager states, flags on):

| Order | Label | Icon | Link | Roles | Shown when |
|---|---|---|---|---|---|
| 1 | Home | layout-dashboard | `/dashboard` | owner, manager | always |
| 2 | Menu | utensils | `/dashboard/menu` | owner, manager, staff | always |
| 2b | Profile | store | `/dashboard/profile` | owner, manager | always (owner request 2027-01-01; it was a row in Settings) |
| 3 | QR & NFC | qr-code | `/dashboard/qr` | owner, manager | always |
| 4 | Feedback | message-square-heart | `/dashboard/feedback` | owner, manager, staff | always; badge = unread count |
| 5 | Orders | receipt-text | `/dashboard/orders` | owner, manager | `V2_ORDERS`; badge = new orders of the last 12 hours, all branches the user may open |
| 6 | Analytics | chart-line | `/dashboard/analytics` | owner, manager | always |
| 7 | Loyalty | gift | `/dashboard/loyalty` | owner, manager | `V2_LOYALTY` |
| 8 | Broadcasts | megaphone (`nav-links.tsx:35`) | `/dashboard/broadcasts` | owner, manager | `V2_BROADCASTS` and **not** `V2_LOYALTY` |
| 9 | Settings | settings | `/dashboard/settings` | owner, manager | always; also active on `/dashboard/staff` |

- Filter: `navForRole(role, {loyalty, orders, broadcasts})` keeps an item when the role is listed, its
  flag is on and its `hiddenWith` flag is off (`nav-config.ts:69-78`). With all flags on, Broadcasts is
  hidden (it lives under Loyalty → Messages).
- **Active rule:** `/dashboard` only on itself; any other item on its own path and below, plus the paths
  in `also` (`isNavActive`, `nav-config.ts:61-65`). The active link has `aria-current="page"`.
- **Badge:** unread feedback count (`getUnreadFeedbackCount`, `nav-badges.ts`); the tab bar adds
  " (n unread)" for screen readers (`tab-bar.tsx:109`). Browser: no unread feedback locally, so no badge
  was seen.
- **Orders badge:** `newOrderCounts` on load, then `newOrderCountAction` every 15 s while the page is on screen and
  at once after a move on the board (`live-orders.tsx`).
- Owner and manager saw the same items (browser, all four widths).

### Phones and tablets (below 1024 px): top bar, tab bar, "More"

- **Top bar** (`dashboard-chrome.tsx:68`): sticky, z-index 30, 53 px, logo link "Dashboard home" →
  `/dashboard` only (browser at 320, 390, 768).
- **Tab bar** `nav` "Quick navigation" (`tab-bar.tsx:82-83`): fixed to the bottom, z-index 30, 54 px,
  white with a top border, safe-area padding. Five equal tabs: Home, Menu, QR & NFC, Feedback, More
  (ellipsis); with `V2_ORDERS` on: Home, Orders, Menu, Feedback, More (`tabHrefsFor`, `nav-config.ts`). Icons 24 px; the active tab uses a filled or bolder glyph (`tab-bar.tsx:34-45`).
- **More** (`mobile-nav.tsx:43-57`): bottom sheet titled "More" listing the items the tab bar does not
  show: Profile, QR & NFC (with orders on), Analytics, Loyalty, Settings, then "Sign out" (log-out icon) and "Close" (browser).
- A user with no restaurant yet gets a left drawer behind "Open menu" instead (`mobile-nav.tsx:14, 60-69`).

### Desktop (1024 px and up): sidebar and top bar

- **Sidebar** `aside` (`dashboard-chrome.tsx:105-114`): sticky, 256 px wide, full height; logo link
  "Dashboard home", then all items in the order above with icons (browser at 1280: Home, Menu, Profile, QR & NFC,
  Feedback, Orders, Analytics, Loyalty, Settings). A platform admin also gets an admin link at the foot
  (`dashboard-chrome.tsx:114`, `ShieldCheckIcon`).
- **Top bar** (`top-bar.tsx`): 64 px, pinned while scrolling. Left: a "Status" list of notes from real
  data (browser: "Page live" → the café's guest page, opens in a new tab). Right: two 44 × 44 buttons:
  - **Bell** — accessible name "No new feedback" or "<n> new feedback" (`top-bar-menus.tsx:23`). Opens
    "New feedback" with the count, the five newest unread entries (stars, date, message or "No comment,
    rating only."), "You're all caught up." when none, and "Open inbox" → `/dashboard/feedback` (browser).
  - **Account menu** — initials in a circle. Opens the user's name (if set) and email, "Account" →
    `/dashboard/settings/account`, "Sign out" (browser; `top-bar-menus.tsx:90-110`).
- **Live preview** `aside` (1440, Home and Menu pages): sticky, 317 px, the guest page in a phone frame
  with "Copy link" and "Preview" → the guest page (`live-preview.tsx`).

### In-page navigation

Section tabs and segmented controls (Menu categories `tablist` with counts, Profile tabs, Loyalty tabs)
are page content and are documented on each page in Step 8.

## Super Admin (`/super-admin/*`)

**Not rendered** (local TOTP is off; see `03-auth-and-roles.md`). From the code:

- Five entries, one group (`src/features/super-admin/components/admin-nav.tsx:31-52`): Overview
  (layout-dashboard) `/super-admin`, also active on `/super-admin/inbox`, badge = new inbox messages;
  Restaurants (store) `/super-admin/restaurants`; Billing (receipt-text) `/super-admin/payments`, also
  `/payment-settings`, `/subscriptions`, `/plans`; Platform settings (sliders-horizontal)
  `/super-admin/brand-page`, also `/categories`; Security (shield-check) `/super-admin/users`, also
  `/audit-logs`, `/events`.
- **Active rule:** Overview only on `/super-admin`; others on their path and below plus `also`
  (`admin-nav.tsx:56-59`); active link lime on black.
- **Widths:** ≥ 1024 px full black sidebar (`AdminNav`, `:110-113`); 768-1023 px an icon rail with tooltips
  and a dot for the badge (`AdminRail`, `:115-147`); below 768 a menu button opening a dark drawer with search, the links and the footer (`AdminDrawer`). Top bar sticky,
  z-index 30, with a search field (`src/app/super-admin/layout.tsx:128`).
- Each section's pages are tabs under its heading (`section-header.tsx`, `section-tabs.tsx`); "Event
  deliveries" only with `V2_EVENTS` on.

## Redirects

### Configured (`next.config.ts`, `redirects()`)

| Old path | New path | Status | Why (comment in the config) |
|---|---|---|---|
| `/features` | `/#features` | 308 | one-page site |
| `/how-it-works` | `/#how-it-works` | 308 | one-page site |
| `/about` | `/#about` | 308 | one-page site |
| `/contact` | `/#contact` | 308 | one-page site |
| `/updates` | `/#updates` | 308 | one-page site |
| `/b/:slug/play` | `/b/:slug` | 308 | mini-game removed 2026-12-04 |
| `/dashboard/branches` | `/dashboard/profile?tab=locations` | 308 | Settings collapsed (UX audit Step 8) |
| `/dashboard/settings/notifications` | `/dashboard/profile?tab=hours` | 308 | same |
| `/dashboard/settings/security` | `/dashboard/settings/account` | 308 | same |
| `/dashboard/settings/privacy` | `/dashboard/settings/account` | 308 | same |
| `/dashboard/settings/devices` | `/dashboard/staff#devices` | 308 | Devices merged into Team & devices |
| `/forgot-password` | `/login` | 308 | sign-in is email-code only |
| `/index` | `/` | 301 | no duplicate home page |

### Guards and page redirects

| From | To | Status | When | Source |
|---|---|---|---|---|
| `/dashboard*`, `/super-admin*` | `/login?next=<path>` | 307 | signed out | `src/lib/supabase/proxy.ts:36-40` |
| `/login` | `/dashboard` | 307 | signed in | `src/lib/supabase/proxy.ts:43-47` |
| any owner page | `/staff` | 307 | hidden counter user | `src/features/auth/session.ts:38` |
| `/dashboard` | `/dashboard/menu` | 307 | V1 `staff` role | `src/app/dashboard/page.tsx:62` |
| `/auth/verify` | `/login` | 307 | no pending sign-in | `src/app/auth/verify/page.tsx:39` |
| `/auth/callback` | `next` or `/login?error=link` | 307 | link worked / failed | `src/app/auth/callback/route.ts:34, 37` |
| `/dashboard/broadcasts` | `/dashboard/loyalty?tab=messages` | 308 | `V2_LOYALTY` on | `src/app/dashboard/broadcasts/page.tsx:20` |
| `/dashboard/orders/tables` | `/dashboard/qr#tables` | 307 | `V2_ORDERS` on | `src/app/dashboard/orders/tables/page.tsx:7` |
| `/dashboard/orders/tables/print` | `/dashboard/qr/print?tables=…` | 307 | `V2_ORDERS` on | `src/app/dashboard/orders/tables/print/page.tsx:10` |
| `/api/unsubscribe/[token]` (GET) | `/u/[token]` | 303 | broadcasts on (POST unsubscribes and answers JSON) | `src/app/api/unsubscribe/[token]/route.ts:25-28` |
| `/api/admin/payments/[id]/proof` | a short-lived signed URL of the proof | redirect | admin AAL2 | `src/app/api/admin/payments/[id]/proof/route.ts:19` |
| installed app start | owner area | client-side | standalone launch | `src/components/pwa/standalone-redirect.tsx` |

Status 307/308 for `redirect()`/`permanentRedirect()` in Next's App Router. Flag-off pages answer 404
instead (`08-feature-flags.md`).

## Known issues

- **`/about` points to a missing section.** The config sends `/about` to `/#about`, but the home page
  has no `id="about"`: its section ids are `how-it-works`, `features`, `dashboard`, `pricing`, `faq`
  (`src/components/marketing/home.tsx:274, 447, 621, 714, 763`). `#contact` and `#updates` are not sections
  either; they open the contact and updates panels when the hash changes (`contact-sheet.tsx`,
  `updates-sheet.tsx`). So `/about` lands on the top of the home page.
- **Owner Home at 1440 never went network-idle** in the sweep (the live preview and auto-refresh keep
  requests open), so its regions were read from `/dashboard/menu` and the manager's Home instead.
- **Two "menu" names.** The marketing phone menu button and the no-restaurant dashboard drawer are both
  called "Open menu".
