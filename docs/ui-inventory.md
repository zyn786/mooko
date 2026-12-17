# UI inventory and scoreboard (Step 0)

Taken 2026-12-17 on commit `94158e4`, before any UX-audit change. Local production build against
the local database with a copy of Caffé Praha's menu and settings (see `docs/perf-baseline.md`),
all V2 flags on. Rendered pages were read at 1440 px and 390 px. Super Admin rows come from the
code, because a local admin with an authenticator was not set up for Step 0.

Usage evidence comes from read-only row counts on production (PAYKARO), counts only, taken the same
day: 4 restaurants, 1 with a menu (106 items), 4 branches (no restaurant has a second), 2 QR codes,
2,200 guest events (1,300 page views, 647 menu views, 100 Wi-Fi reveals, 61 scans, 44 review taps,
34 social taps, 10 contact taps, 4 directions taps), 11 feedback (all reviewed, 7 with a message,
5 with contact details, 4 with highlights, 1 with a photo), 5 contact-form messages, 0 subscription
payments, 0 sold-out items. V2 tables hold a handful of test rows (1 order, 2 loyalty programs,
1 PIN profile, 1 device). V2 features are behind flags: unreleased, not unused.

Verdicts: **keep**, **merge** (into another page), **collapse** (behind an expander or tab),
**remove** (with evidence, under the removal rule) and **add**. The step that carries out each
verdict is in brackets.

## Scoreboard: before

### Page size at 390 px

Controls = visible links, buttons, inputs, selects, switches, tabs and summaries.

| Page | Height | Controls | Under 44 px | Under 32 px | Text under 12 px | Sideways scroll |
|---|---|---|---|---|---|---|
| Home `/dashboard` | 1,646 | 24 | 6 | 3 | 0 | no |
| Menu `/dashboard/menu` | 13,560 | 414 | 278 | 207 | 51 | no |
| Analytics `/dashboard/analytics` | 5,554 | 31 | 20 | 3 | 32 | no |
| Feedback `/dashboard/feedback` | 1,102 | 16 | 1 | 1 | 0 | no |
| Loyalty `/dashboard/loyalty` | 2,109 | 25 | 6 | 6 | 0 | no |
| QR & NFC `/dashboard/qr` | 1,767 | 19 | 3 | 2 | 0 | no |
| Orders `/dashboard/orders` | 1,046 | 9 | 1 | 1 | 0 | no |
| Broadcasts `/dashboard/broadcasts` | 1,995 | 20 | 10 | 10 | 0 | no |
| Team `/dashboard/staff` | 1,238 | 12 | 2 | 2 | 0 | no |
| Settings index | 1,322 | 17 | 1 | 1 | 0 | no |
| Settings → Restaurant profile | 923 | 15 | 2 | 2 | 0 | no |
| Settings → Branches | 844 | 10 | 3 | 3 | 0 | no |
| Settings → Devices | 955 | 9 | 1 | 1 | 0 | no |
| Settings → Notifications & region | 2,526 | 17 | 9 | 9 | 0 | no |
| Settings → Privacy & data | 2,095 | 9 | 3 | 3 | 0 | no |
| Settings → Subscription & billing | 1,903 | 15 | 2 | 2 | 0 | no |
| Settings → Your account | 844 | 10 | 1 | 1 | 0 | no |
| Settings → Security | 844 | 8 | 1 | 1 | 0 | no |
| Counter `/staff` → Orders tab (no orders) | 844 | 1 | 0 | – | – | no |
| Counter `/staff` → Loyalty tab | 844 | 3 | 0 | – | – | no |
| Counter `/staff` → Menu tab | 8,107 | 107 | 106 | – | – | no |
| Guest `/b/cafe-praha` | 1,210 | 24 | 2 | 1 | 19 | no |
| Guest `/b/cafe-praha/menu` | 13,791 | 143 | 17 | 0 | 121 | no |

844 px means the page fits one screen. Local Analytics has no guest events (none were copied), so
its charts are empty; the audit's production figure is 1,884 px at 1920 px. The counter tabs were
measured inside the open tab panel.

### Navigation and tabs

| Item | Count |
|---|---|
| Dashboard sidebar, every flag on | 10: Home, Menu, QR & NFC, Feedback, Orders\*, Analytics, Loyalty\*, Broadcasts\*, Team, Settings (cap 8) |
| Dashboard sidebar, flags off | 7 |
| Dashboard phone bottom bar | 4 + More: Home, Menu, QR & NFC, Feedback |
| Super Admin sidebar | 10 in 4 groups (cap 5) |
| Marketing header | 7 links (How it works, Features, Pricing, FAQ, Updates, Contact, Sign in) + Get started (cap 4 + 1) |
| Real tab sets (`role="tab"`) | Profile 5 (Details, Hours, Wi-Fi, Social, Page sections), counter 3 (Orders, Loyalty, Menu), marketing hero mock 4 |
| Tab-like controls without tab semantics | Feedback status links 4 (New, Reviewed, Archived, All); Analytics range links 3 (7, 30, 90 days); Install buttons 3 (iPhone, Android, Computer); Menu category anchor chips 17; guest menu category chips 17 |

\* V2 flag.

### Taps from Home (phone)

| Job | Taps | Path |
|---|---|---|
| Mark an item sold out | 2 + scrolling | Menu → scroll or search (13,560 px page) → switch |
| See today's scans | not possible | Home shows "Last 7 days"; Analytics shows 7, 30 and 90-day ranges and per-day charts, no today figure (More → Analytics = 2 taps) |
| Reply to feedback | not possible | No reply action; Feedback shows the message only |
| Change the Wi-Fi password | 3 + typing | "Edit profile" tile → Wi-Fi tab → Save changes (5 by navigation: More → Settings → Restaurant profile → Wi-Fi → Save) |
| Print QR codes | 3 | QR & NFC → Print cards → Print cards |
| Add a staff PIN | 4 + typing + emailed code | More → Team → Email me a code (enter the code) → Add counter staff → Add. The counter device is registered separately (Settings → Devices, its own emailed code). |

## Routes

Columns: path · browser title · H1 · the page's one job · primary button · how a person gets there ·
who uses it · verdict.

### Marketing and auth

| Path | Title | H1 | Job | Primary button | Reached by | Users | Verdict |
|---|---|---|---|---|---|---|---|
| `/` | Mooko · One tap. Everything connected. | One tap. Everything connected. | Get an owner to start a trial | "Get 1 month free trial" | direct, logo | prospects | **keep** [1, 10, 17]: header has 7 links (cap 4); "1 month" vs "30-day"; hero LCP waits on an animation delay; 19 text nodes under 12 px at 390 |
| `/pricing` | Pricing · Mooko | Simple plans. No surprises. | Compare plans | "Start free trial on Growth" | header, footer | prospects | **keep** [1]: plan cards in a sideways row on phones |
| `/install` | Install Mooko on your phone · Mooko | Mooko on your home screen. | Add Mooko to the home screen | none (iPhone / Android / Computer switch) | footer "Install the app", Home and Settings banners | owners, staff | **keep** [1]: platform switch becomes the shared Tabs; footer label becomes "Add to home screen (optional)" |
| `/register` | Get Your Restaurant on Mooko \| Register Free | Register your restaurant | Create an owner account | "Continue" | header CTA, every "Start free trial" | prospects | **keep** [1, 2]: title breaks the "Page · Mooko" pattern; terms checkbox and link under 44 px |
| `/login` | Sign in · Mooko | Sign in to Mooko | Sign in with an emailed code | "Continue with email" | header, footer | owners, staff, admins | **keep** |
| `/forgot-password` | Forgot password · Mooko | No password to forget | Explain there is no password | none | **nothing**: no link in `src`, emails or `supabase/templates`; only a `robots.ts` disallow | – | **remove** [Phase A removal commit]: unreachable; sign-in is email-code only and the page says so. 308 → `/login` |
| `/onboarding` | Set up your restaurant · Mooko | Set up your restaurant | Create the first restaurant after sign-up | "Create my restaurant" | `/register`, `page-states` | new owners | **keep** |
| `/auth/verify`, `/auth/callback` | – | – | Finish email sign-in | – | emails | all | **keep** |
| `/privacy`, `/terms` | Privacy Policy · Mooko, Terms of Service · Mooko | same | Policy text | none | footer, register, guest pages | everyone | **keep** |
| `/offline` | You're offline · Mooko | You're offline | Offline fallback | "Try again" | service worker (`public/sw.js`) | everyone | **keep** |
| `/unavailable` | Temporarily unavailable · Mooko | This page is taking a short break | Suspended restaurant notice | "Sign in to bring it back" | `features/access-points/scan.ts` | guests, owners | **keep**: "Go to" link has no visible destination label |
| `/t-not-found` | Code not active · Mooko | This code isn't active | Inactive code notice | "Go to" | `scan.ts` | guests | **keep**: same "Go to" label |

### Guest

| Path | Title | H1 | Job | Primary button | Reached by | Users | Verdict |
|---|---|---|---|---|---|---|---|
| `/b/[slug]` | Caffé Praha · Mooko | Caffé Praha | Give a guest the menu, Wi-Fi, review and feedback | "Explore the menu" card | QR/NFC scan, links | guests | **keep** [7, 14]: Reviews tile points at `https://g.google.com` when no review link is saved; 19 text nodes under 12 px; becomes the table-order landing (Step 14 addition) |
| `/b/[slug]/menu` | Menu · Caffé Praha · Mooko | Caffé Praha · Menu · 106 items | Browse the full menu | category chips | "Explore the menu", "See all", Featured items | guests | **keep** [7]: 13,791 px at 390; 121 text nodes under 12 px (the PKR prefixes); add dietary chips |
| `/b/[slug]/[code]` | route | – | Count a scan, redirect to the page | – | printed QR/NFC | guests | **keep** |
| `/t/[code]` | route | – | Old short scan path | – | printed codes | guests | **keep** [14]: must keep resolving |
| `/b/mooko` | Mooko: your restaurant, one scan away | **empty** | Mooko's own guest page | "Start your free trial" | Super Admin → Mooko page | prospects | **keep**: H1 is empty (wayfinding fail) |
| `/feedback/[slug]` | Feedback · Caffé Praha · Mooko | How was your visit? | Send private feedback | "Send Private Feedback" | guest page Feedback, dashboard "Feedback form" link | guests | **keep** [7]: Google review link points at `g.google.com` when none is saved; check against the feedback sheet in Step 7 so feedback has one path |
| `/me` | My profile · Mooko | Your Mooko profile | Create or manage a guest profile | "Create my profile" | loyalty card, email offers | guests | **keep** (V2) |
| `/me/card/[slug]` | Loyalty card · Mooko | No loyalty card right now | Show the stamp card and QR | – | guest page teaser, wallet, push | guests | **keep** (V2): empty state has no next step beyond the café link |
| `/o/[code]` | – | – | Order from a table | order button (not rendered in Step 0: no table yet) | table QR/NFC tag | guests | **merge** [14 addition]: into `/b/[slug]` with the table set; 308 from `/o/<code>` |
| `/orders/[id]` | – | – | Follow an order | "Cancel" while new | after ordering, push | guests | **keep** (V2) |
| `/u/[token]` | – | – | One-tap unsubscribe | "Stop offers" | broadcast emails | guests | **keep** (V2) |

### Owner dashboard

| Path | Title | H1 | Job | Primary button | Reached by | Users | Verdict |
|---|---|---|---|---|---|---|---|
| `/dashboard` (Home) | Dashboard · Mooko | Caffé Praha (a link to the public page) | See what needs doing today | none | sidebar Home | owner, manager | **collapse** [4]: H1 and title don't say Home; web address shows 3 times (H1 link, address link, Copy page link / Copy link); 4 quick-action tiles repeat the sidebar; Plan & usage says "1 of 25 QR / NFC code" |
| `/dashboard/menu` | Digital menu · Mooko Dashboard | Digital menu | Edit the menu and mark items sold out | "Add item" | sidebar Menu, phone bar | owner, manager, staff | **collapse** [3]: H1 ≠ nav "Menu"; 13,560 px and 414 controls at 390; 17 category anchor chips become tabs; "Add category" form open |
| `/dashboard/qr` | QR & NFC · Mooko Dashboard | QR & NFC | Make, share and print codes | "New QR / NFC" | sidebar | owner, manager | **keep** [16, 14 addition]: "Scans this week" board with one code; NFC guide open; "Print cards" and "Print card for Main QR"; gains the Tables group |
| `/dashboard/qr/print` | Print QR codes · Mooko Dashboard | Print table cards | Print code cards | "Print cards" | QR page | owner, manager | **keep** [16, 14]: title and H1 disagree; becomes the one print view |
| `/dashboard/feedback` | Feedback · Mooko Dashboard | Feedback | Read and sort private feedback | none | sidebar, phone bar | owner, manager, staff | **keep** [6, 11]: Rating and Sort dropdowns become Filters; status links become the shared Tabs; the "0 New to read" stat repeats the New tab count (**remove**: duplicate); link `/api/feedback/export`; add Email alerts and Reply on WhatsApp |
| `/dashboard/orders` | Orders · Mooko Dashboard | Orders | Run table orders | none ("Tables" link) | sidebar (V2) | owner, manager | **keep** [14]: "Add tables" and "Tables" both open the tables page; phone switcher with counts |
| `/dashboard/orders/tables` | Tables · Mooko Dashboard | Tables | Add and rename tables | "Add" | Orders | owner, manager | **merge** [14 addition]: into QR & NFC → Tables; 308 |
| `/dashboard/orders/tables/print` | Print table tags · Mooko Dashboard | Print table tags | Print table tags | browser print | Tables | owner, manager | **merge** [14 addition]: into the one QR print view; 308 |
| `/dashboard/analytics` | Analytics · Mooko Dashboard | Analytics | See page traffic | "Download CSV" | sidebar | owner, manager | **collapse** [5, 13]: 12 sections, 15 "What is …?" buttons; loyalty and orders blocks move; daily table collapses |
| `/dashboard/loyalty` | Loyalty · Mooko Dashboard | Loyalty | Set up the stamp card and treats | "Start the loyalty card" | sidebar (V2) | owner, manager | **keep** [13]: becomes tabs Card, Treats, Messages, Results |
| `/dashboard/loyalty/scan` | Scan a card · Mooko Dashboard | Scan a card | Stamp or redeem a guest card | camera / typed code | Loyalty (one link) | owner, manager | **keep** |
| `/dashboard/broadcasts` | Broadcasts · Mooko Dashboard | Broadcasts | Send an offer to a guest group | "Send to 0 guests" | sidebar (V2) | owner | **merge** [13]: into Loyalty → Messages behind `V2_BROADCASTS` (owner decision 5); 308 |
| `/dashboard/staff` (Team) | Team · Mooko Dashboard | Team | Invite people, add counter PINs | "Invite" | sidebar, Settings | owner | **merge** [8, 12]: with Devices into Settings → Team & devices; leaves the sidebar; back link says "Settings" while the sidebar highlights Team |
| `/dashboard/profile` | Restaurant profile · Mooko Dashboard | Restaurant profile | Edit the guest page content | "Save changes" (+ "Publish profile") | Settings, Home tile | owner, manager | **keep** [8, 9]: already 5 tabs (Details, Hours, Wi-Fi, Social, Page sections), so the Locations tab would make 6, over the cap of 5 (**needs a decision in Step 8**); "Copy page link" repeats the address |
| `/dashboard/branches` | Branches · Mooko Dashboard | Branches | Edit locations | "Add branch" | Settings, Home meter | owner | **merge** [8]: Locations tab in Profile; no restaurant has a second branch (0 of 4); "No staff assigned" disagrees with Team |
| `/dashboard/settings` | Settings · Mooko Dashboard | Settings | Find a setting | none | sidebar | owner, manager | **collapse** [8]: 9 entries → 4 |
| `/dashboard/settings/account` | Account · Mooko Dashboard | Your account | Edit name and contact | "Save account" | Settings | everyone | **merge** [8]: with Security into Account; title and H1 disagree |
| `/dashboard/settings/security` | Security · Mooko Dashboard | Security | Sign out everywhere | "Sign out of all devices" | Settings, account menu | everyone | **merge** [8]: into Account |
| `/dashboard/settings/billing` | Subscription & billing · Mooko Dashboard | Subscription & billing | See the plan and pay | "Submit for verification" | Settings, Home Plan link | owner | **keep** [8]: rename Plan & billing; "Choose a plan" and "How to pay" open while the subscription is active |
| `/dashboard/settings/devices` | Devices · Mooko Dashboard | Devices | Register counter devices | "Email me a code", then "Register" | Settings, Team, `/staff` | owner, manager | **merge** [12]: into Team & devices; asks for its own emailed code |
| `/dashboard/settings/notifications` | Notifications & region · Mooko Dashboard | Notifications & region | Email switches, time zone, guest messages | "Save settings" | Settings | owner | **merge** [6, 8, 13]: split out (time zone → Profile Hours, feedback emails → Feedback, guest messages → Loyalty Messages, currency → Plan & billing, weekly summary → Account Emails); 308 |
| `/dashboard/settings/privacy` | Privacy & data · Mooko Dashboard | Privacy & data | Explain guest data; data requests | none | Settings | owner | **merge** [8]: footer Privacy link + data download under Account; 308 |

### Counter view

| Path / tab | Title | H1 | Job | Primary button | Reached by | Users | Verdict |
|---|---|---|---|---|---|---|---|
| `/staff` (signed out) | Counter sign-in · Mooko | Who's working? | Pick a name, enter a PIN | name tile | registered device | counter staff | **keep** [12]: add "Ask a manager to reset your PIN"; the 15-minute lock after 5 wrong PINs already exists and stays |
| `/staff` → Orders tab | Counter sign-in · Mooko | Counter A (the person's name) | Run orders at the counter | "Sound off" when idle | default tab | counter staff | **keep** [14]: phone status switcher with counts |
| `/staff` → Loyalty tab | same | same | Stamp or redeem a card | scan / type code | tab | counter staff | **keep** |
| `/staff` → Menu tab | same | same | Mark items sold out | switch per item | tab | counter staff | **collapse** [3]: 8,107 px, 107 controls, 106 under 44 px; category tabs and Sold out filter |

The browser title stays "Counter sign-in" after sign-in (wayfinding fail).

### Super Admin (from code)

| Path | Title | H1 | Job | Nav | Verdict |
|---|---|---|---|---|---|
| `/super-admin` | – | Platform overview | What needs attention | Overview | **keep** [15]: one "Nothing needs attention" line, Not live yet card |
| `/super-admin/inbox` | Inbox | Inbox | Contact-form messages (5) | Inbox | **merge** [15]: count on Overview nav item |
| `/super-admin/brand-page` | Mooko page | Mooko page | Edit `/b/mooko` | Mooko page | **merge** [15]: Platform settings; phone preview; collapse empty link slots |
| `/super-admin/categories` | Categories | Business categories | Edit business categories (8) | Categories | **merge** [15]: Platform settings; collapse the add form |
| `/super-admin/restaurants` (+`[id]`, `create`) | Restaurants / New restaurant | Restaurants | Find and manage restaurants | Restaurants | **keep** [15]: Never scanned and Trial ending filters; `[id]` page's code title reads "New restaurant" (check when rendered) |
| `/super-admin/payments` (+`[id]`) | Payment verifications | Payments | Verify payment proofs (0) | Payments | **merge** [15]: Billing tab; pills only once a payment exists |
| `/super-admin/payment-settings` | Payment methods | Payments | Bank and wallet details shown to owners | Payments (also) | **merge** [15]: Billing |
| `/super-admin/subscriptions` | Subscriptions | Subscriptions | Restaurant plans and trials | Subscriptions | **merge** [15]: Billing tab; blank filter pill |
| `/super-admin/plans` | Plans | Subscriptions | Edit plans and limits | Subscriptions (also) | **merge** [15]: Billing tab; H1 ≠ title |
| `/super-admin/users` | Admins | Platform admins | Invite admins | Admins | **merge** [15]: Security |
| `/super-admin/audit-logs` | Audit log | Audit log | Read the audit trail (3,229 entries) | Audit log | **merge** [15]: Security; filter chips, Hide automatic, paging |
| `/super-admin/events` | Event deliveries | Event deliveries | Retry dead deliveries | Event deliveries | **merge** [15]: Security; drop "V2" |

### API and route handlers (no UI)

`/api/*` (14 handlers), `/auth/callback`, `/b/[slug]/[code]`, `/t/[code]`: out of UI scope; kept.
`/api/feedback/export` already serves the owner and manager CSV export (owner decision
2026-12-15); Step 6 links it instead of building a new one.

## Remove (evidence)

| What | Evidence | Step |
|---|---|---|
| `/forgot-password` page | No link from any page, component, email or auth template; only `robots.ts` names it. Sign-in has no password. | Phase A removal commit, 308 → `/login` |
| Feedback "0 New to read" stat link | Repeats the New tab's count on the same screen and links to the same URL | 6 |
| Home quick-action tiles Edit menu, QR codes, Feedback | Same destinations as the sidebar on the same screen | 4 |
| Home H1 link and address link to the public page | Same URL shown 3 times on Home; the QR card keeps copy and open | 4 |
| Orders "Add tables" link when "Tables" is also shown | Two controls to the same page on one screen | 14 (moot once Tables moves to QR & NFC) |

Nothing else met the removal rule. `src/lib/utils.ts` has no importer, but it is the shadcn CLI
alias named in `components.json`, so it stays.

## Remove if unused (for the owner)

Collapsed rather than removed, because production data is too thin to prove they are unused.

| What | What I saw | Proposed |
|---|---|---|
| Menu item fields: serving size, prep minutes, calories, compare-at price, featured badge, sizes (variants) | 0 of 106 items use any of them; only 1 of 4 restaurants has a menu. Menu scan can fill sizes. | Collapse under "More details" in the item editor (Step 3); remove the unused ones later if still empty |
| Home and Settings "How to install" banner | Dismissible; no data on dismissals or installs | Leave as is; decide after launch |

## Wayfinding: problems found

- Browser titles mix "· Mooko" (Home, marketing) and "· Mooko Dashboard" (other dashboard pages); the
  target is "Page · Mooko". `/register` uses "Get Your Restaurant on Mooko | Register Free".
- H1 ≠ navigation label: Home (H1 is the restaurant name), Menu ("Digital menu"), Your account
  (title "Account"), QR print ("Print table cards" vs title "Print QR codes"), Plans (H1 "Subscriptions"),
  `/b/mooko` (empty H1), counter (title stays "Counter sign-in" after sign-in).
- Team and Branches link back to "Settings" while Team is also a sidebar item.
- Pages with no primary button: Home, Feedback, Orders, Settings index, Privacy & data.
