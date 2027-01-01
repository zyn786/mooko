# Mooko — Project Status

_Last updated: 2027-01-02_

> **2027-01-02: Guest profile (`/me`) rebuilt to the owner's design. Not deployed, no migration.** Details in `docs/DESIGN_SYSTEM.md` 9.4c.
> - Black card with the pass, counts and Mooko's tips; tabs for Rewards, Saved dishes and Account. Still behind `V2_CUSTOMERS`.
> - The dark line on the rounded corners of Today's pick and the café header card is gone.
> - **Checks:** typecheck, lint and unit tests are green; every tab and the pass walked through in Chromium on the local database at 320, 390 and 1280px.

> **2027-01-02: Layout flaws fixed and copied code merged. Not deployed, no migration.**
> - Fixed: squeezed logo on 320px phones, cut "Menu" title and dish names, stray single buttons on Home and Feedback, cut dates in Analytics, the profile save bar covering fields with nothing to save, dishes running into "Help me choose", `/me` logo alignment, cut contact details on `/b/mooko`.
> - Merged: owner/manager check (`src/features/restaurants/guard.ts`), page-number footer (`src/components/dashboard/pagination.tsx`), avatar initials (`src/lib/initials.ts`).
> - Not checked in a browser: Super Admin pages (no local authenticator sign-in).

> **2027-01-02: Orders on phones, old orders, plan date, Profile in the navigation. Not deployed, no migration.**
> - **Orders** has its own phone tab while `V2_ORDERS` is on (QR & NFC moves under More) with a count of new orders that
>   updates by itself every 15 seconds. Order sound is wanted by default; browsers need one tap first and the button says so.
> - **Old orders:** open orders over 12 hours old leave the live columns for "Left open from before", where they can be
>   moved, cancelled one by one, or cancelled together. Nothing is closed without a tap.
> - **Plan date** on Home says "no expiry" for accounts without one and "was due" for a date already passed.
> - **Profile** is in the navigation (owner request); its row in Settings is gone.
> - **Checks:** typecheck, lint and unit tests are green; checked in Chromium on the local database at 320, 390 and 1280px.

> **2027-01-01: New owner setup. Not deployed, no migration.** Details in `docs/site-spec/public/onboarding.md`.
> - `/onboarding` is now six short steps: name, menu (photo, typed or sample), Wi-Fi and hours, a real test scan that
>   the page notices by itself, and A6 table cards as a PDF with one code per table.
> - The dashboard greets a new café with what is left to do; it replaces the "Set up your profile" card.
> - **Checks:** typecheck, lint and unit tests are green. The whole setup was walked through in Chromium on the local
>   database at 390px, and every screen checked at 320 and 1280px. The codes in the PDF were read back and match.
>   Not tested: reading a real menu photo in this flow (the AI's answer was simulated) and a logo upload that works.

> **2027-01-01: Public pages, Mooko, Wi-Fi sheet and stamp card polished. Not deployed, no migration.**
> - **Scrolling:** no scrollbars on public pages. A reload stays in place and nothing slides in.
> - **Mooko:** follows the pointer smoothly, reacts to hover, press and typing; the light seam under it is gone.
> - **Wi-Fi sheet** follows the owner's design. **Stamp card** on the café page looks like the full card, and a
>   tap on it opens that. Mooko's bubble points at Mooko, with the reward on lime on its own line.
> - **Checks:** typecheck, lint and unit tests are green. Public specs on phone and desktop: 93 pass, 34 skipped,
>   1 fails: the contact inbox spec needs the Super Admin two-factor sign-in, which the local database can't set up.

> **2027-01-01: DeepSeek reads scanned menus and answers in "Help me choose". Not deployed, no migration.**
> - **Menu scan** uses DeepSeek instead of Claude. New env `DEEPSEEK_API_KEY`; `ANTHROPIC_API_KEY` and
>   `MENU_IMPORT_MODEL` are no longer used. Account problems no longer blame the owner's photo.
> - **Help me choose:** guests can type a wish ("something cold and fruity under 500"). Behind `V2_AI_PICKS`,
>   default off. Tapping through the questions works as before, without AI.
> - **Privacy:** DeepSeek stores data in China and may train on it. The privacy page and scan dialog say so; the
>   picker's results say "Picked by AI" (its note under the text field was removed, owner request).
> - **Checks:** typecheck, lint and unit tests are green; both flows checked in Chromium on the local database at
>   320, 390 and 1280px (the scan route with a photo and a PDF) with DeepSeek's answers simulated. The owner then
>   tried it with a real key and it works; speed and accuracy were not measured.

> **2027-01-01: Scan menu improved. Not deployed, no migration.** Details in `docs/menu-import.md`.
> - Six detailed photos now fit in one scan (they could exceed the 4 MB upload and be refused).
> - Dishes already on the menu start unticked, so scanning again no longer adds them twice.
> - New check screen: one row per dish, a "To check" filter, the scanned photo to compare with.
> - More pages can be added to a scan, and a page that failed can be read again, without losing edits.
> - **Checks:** typecheck, lint and unit tests are green. The whole flow was checked in Chromium on the
>   local database at 320, 390 and 1280px with the AI's answer simulated. Reading accuracy
>   was not measured.

> **2026-12-31: Playwright specs brought up to date, two bugs fixed. Not deployed, no migration.**
> - **Keyboard focus:** closing a dialog, sheet or confirm box that was opened from code or a ⋯ menu now
>   puts the focus back on the control that opened it (`src/components/ui/use-return-focus.ts`).
> - **Guest page menu bar:** on a busy phone it could stay hidden after scrolling. Fixed in `menu-bar.tsx`.
> - **`/about`** now goes to the founder section (`/#founder`); the old target no longer existed.
> - **Specs:** updated for the current screens, with new ones for the focus and menu bar fixes. All seven device setups on
>   the local database, V2 flags off: 530 passed, 209 skipped (mostly checks that run on one device only),
>   1 failed: the Wi-Fi and hours spec in Firefox ran out of time under load. It then passed 4 of 4 on its
>   own and now has 60 seconds; the full run was not repeated after that.
> - **Checks:** typecheck, lint, 598 unit tests and a production build of a copy are green.
> - **Guest event limit:** 1,500 an hour per internet address and café, was 120. Guests on the café's own
>   Wi-Fi share one address, so a busy café lost page views. The 60 a minute limit is now per café too.
>   Counting stays cookie-free, as the privacy page says.
> - **Open:** guests with the same phone model on one Wi-Fi count as one in **Visitors**. Telling them
>   apart needs a cookie and a privacy page change (owner's decision).

> **2026-12-31: stamp card page rebuilt to the owner's design, better Help me choose picks. Not deployed,
> no migration.** Details in `docs/DESIGN_SYSTEM.md` 9.3 and 9.4b.
> - **Stamp card (V2_LOYALTY):** tappable stamps, pass sheet, rewards, recent stamps, a celebration when staff
>   add a stamp, a picture to share, open table order.
> - **Help me choose:** what a dish is and tastes of now comes from its name and description. The small
>   button beside the order button says "Help".
> - **Left out of the design:** SMS sign-in (guests confirm on WhatsApp), a permanent member number and an
>   offline pass (codes live five minutes), reward photos (owners can't add one), asking for a stamp from
>   the table and reporting a missing one (new staff features, need the owner's approval).
> - **Checks:** typecheck, lint, 598 unit tests and a production build of a copy are green. Join, eight
>   stamps by PIN staff, WhatsApp check (simulated message), redeeming, offline, paused and reduced motion
>   checked in Chromium on the local database at 320, 390 and 1280px. The Playwright specs were not run.
>   Not tested: Safari, a real phone, sharing through a phone's own share menu.

> **2026-12-31: guest menu, table order and order page rebuilt to the owner's final menu design. Not
> deployed, no migration.** Details in `docs/DESIGN_SYSTEM.md` 9.3 and `docs/v2/M8-orders.md`.
> - **Mooko** no longer stretches; its eyes follow the pointer across the whole page (all guest pages).
> - **Table orders (V2_ORDERS):** + on every dish, edit in the order sheet, bag kept three hours, open
>   order on the bottom button, "Order again", "Change my order". The desktop side panel is gone: one
>   layout for all sizes. Losing the connection while sending now says so and keeps the order.
> - **Help me choose** improved after the design (owner's request): photo tiles, "Surprise me", a reason on
>   every pick, "Show others", change one answer, answers kept while on the menu.
> - **Left out of the design:** Call staff / Ask for bill (nothing on the staff side receives them; needs
>   the owner's approval), allergens, taste questions (no such data).
> - **Checks:** typecheck, lint, 581 unit tests and a production build of a copy are green; menu, table
>   order, cancel, sold out and paid checked in Chromium on the local database at 320 to 1440px. The
>   Playwright specs were updated but not run. Not tested: Safari, a real phone.

> **2026-12-31: restaurant page rebuilt to the owner's final design. Code not deployed; migration
> applied to PAYKARO.** Details in `docs/DESIGN_SYSTEM.md` 7.3 and 9.2. `/b/[slug]` has the new layout, Mooko the
> mascot, a new Wi-Fi sheet and a new feedback form (also on `/feedback/[slug]`).
> - **PAYKARO (owner approved, 2026-12-31):** backup `backups/paykaro-20261231-0618/` (schema + data,
>   complete; restore not tested), then `20261231120000_feedback_topics.sql`. It only allows more topics on
>   `feedback.highlights`. Version and constraint verified, all 11 feedback rows unchanged.
> - **Changed for guests:** name and phone are optional on feedback; the Wi-Fi password shows as soon as
>   the sheet opens. **For owners:** feedback cards and the CSV say "Topics" instead of "What stood out".
> - **Guest limits fixed:** guests on one café Wi-Fi shared one feedback limit (5 an hour) and one Wi-Fi
>   limit (20 an hour). Each browser now has its own, through a one-hour `mooko_guest` cookie; per address
>   the caps are 30 and 300. The privacy page says so. No migration.
> - **Left out of the design:** table mode, Call staff / Ask for bill, order in progress and add-to-order
>   buttons on this page (orders live on `/o/[code]`), booking, parking note.
> - **Checks:** typecheck, lint, 564 unit tests and a production build of a copy are green; checked in
>   Chromium at 320, 390, 768, 1024, 1280 and 1440px on the local database. The Playwright specs were
>   updated but not run. Not tested: Safari, a real phone.

> **2026-12-30: guest menu redesigned to the owner's mock. Local only, no migration.** Details in
> `docs/DESIGN_SYSTEM.md` 9.3. New: filter row (Vegetarian, Spicy, a price cap from the menu),
> favourites on the guest's device, "Help me choose", "You might also like", a close button on the dish
> sheet. The table page `/o/[code]` uses the same browser and keeps its cart.
> - **Left out of the mock:** cart and "Place order" on the public menu (V1 has no ordering and no table
>   is known there); taste, size and combo questions (Mooko has no such data).
> - **Checks:** typecheck, lint, unit tests and a production build of a copy are green; checked in
>   Chromium at 320, 390, 768, 1280 and 1440px on the local database, including a table order. The
>   Playwright specs were updated but not run. Not tested: Safari, a real phone.

> **2026-12-30: guest journey tested in a browser, three fixes. Local only, no migration.** Join, three
> stamps, verify with a hidden number, redeem, next card and a second phone, against the local database.
> - **Visit bug (M7):** opening the card never counted as a visit, because the page read the guest's
>   cookie inside `after()`. The visit now starts during the render.
> - **Live card (M5):** the open card shows a new stamp, a full card or a used reward without a reload.
> - **Save your card (M5):** unverified guests are asked to confirm WhatsApp from the first stamp.
> - **Checks:** typecheck, lint, 531 unit tests and a production build of a copy are green. Not tested:
>   a real WhatsApp message, camera scanning, Safari, push.

> **2026-12-30: WhatsApp verification for guests with a hidden number. Migration applied to PAYKARO.**
> WhatsApp usernames let Meta leave the phone number out of the webhook, so those guests could never
> verify. Migration `20261230120000_customer_whatsapp_user_id.sql` stores Meta's user id beside the
> number and either one verifies (`docs/v2/M4-customers.md`). `/me` and the privacy text cover it.
> - **PAYKARO (owner approved):** backup `backups/paykaro-20261230-2054/` (schema + data; restore not
>   tested), then the migration. Version, constraints and function grants verified, row counts
>   unchanged, smoke test 20/20. The code itself is not deployed.
> - **Owner:** Meta app, a new number and the four `WHATSAPP_*` values are still to be set up. Not
>   tested with a real WhatsApp message yet.
> - **Checks:** typecheck, lint, 528 unit tests, build green; all 18 SQL tests pass with leftover local
>   rows hidden in a rolled-back transaction. The new `/me` state was not checked in a browser.

> **2026-12-30: two migrations applied to PAYKARO (owner approved).** Backup first:
> `backups/paykaro-20261230-1815/` (schema + data, complete; restore not tested). Applied with
> `pnpm supabase db push --remote`:
> - `20261219100000_menu_category_availability`: RPC `set_menu_category_availability`.
> - `20261229100000_cron_base_url_from_vault`: the `subscriptions-emails` job calls
>   `app.run_subscriptions_cron()`, which reads the Vault secret `app-base-url` (seeded with
>   `https://www.mooko.app`). Copies of the database without both secrets no longer call production.
> - **Verified on PAYKARO:** both versions recorded, function grants, job command and schedule; smoke
>   test 20/20. The new job's first hourly run was not observed.
> - **Open (owner):** the job's last five hourly calls (06:00 to 10:00 UTC, before this change) all got
>   403. The Vault secret `app-cron-secret` most likely differs from `CRON_SECRET` on Vercel; until they
>   match, the subscription email sweep does not run.
> - `pnpm test:db`: 10/18 on the local database because of leftover rows; the other 8 pass with those
>   rows hidden in a rolled-back transaction.

> **2026-12-29: fixes for the site-spec findings, committed.** No database change. The spec in
> `docs/site-spec/` documents the code before this pass (`cf0297f`); `docs/site-spec/FIXES.md` maps
> each finding to its fix.
> - **Status codes:** signed-in non-admins get a real 404 on `/super-admin*` (was a 200 soft 404),
>   decided in the proxy; `/super-admin/events` 404s with `V2_EVENTS` off. Signed-out `/onboarding`
>   is a 307 to sign-in (was 200 + streamed redirect). Signed-out CSV exports, payment proof and menu
>   scan answer 401 / JSON instead of redirecting to the sign-in page.
> - **Security:** both cron routes check the bearer secret in constant time (`src/lib/security/secret.ts`);
>   the subscriptions cron answers 500 when its sweep fails. Rate limits on `/api/events` (120/h per
>   visitor per café, dropped silently), analytics export (30/h) and QR download (120/h); the admin
>   brand-upload signer has its own bucket. Payment-proof replies are all `no-store`. The camera header
>   reads `V2_LOYALTY` with the app's own rule (`src/config/flag-rules.ts`, shared with the proxy).
> - **UI:** every `window.confirm` replaced by `ConfirmDialog`; approving a payment and granting admin
>   now confirm too. Overflow fixed on the Mooko page editor (320/390) and two restaurant tabs (390);
>   restaurant status button no longer squeezed to 16px; Menu card header at 320 gives the name its own
>   line. Written Zod messages on Categories and Plans; Plans page no longer says limits aren't enforced;
>   the live preview names the real reason a page isn't live (suspended, archived, unpublished, plan ended).
> - **Amplify build:** `pnpm-workspace.yaml` sets `nodeLinker: hoisted` (flat `node_modules`); the Amplify
>   Next.js adapter refused next's linked `@swc/helpers` when packaging the proxy. Not deployed.
> - **Open (owner):** branch Wi-Fi is never served to guests (`/api/wifi` serves main location only);
>   the local database's `subscriptions-emails` pg_cron job posts to the production URL; the event tick
>   job is still off in production.
> - **Checks:** typecheck, lint, 526 unit tests, build green. Local build against local Supabase: signed
>   out `/super-admin` and `/onboarding` 307, exports 401; owner on `/super-admin*` 404 with the app's
>   "Page not found" page; admin at AAL1 200 (two-factor screen). E2E not run (PAYKARO).

> **2026-12-18: UX audit close-out (scoreboard after, leftover inventory items, drift), committed.** No database
> change. Figures beside the Step 0 ones in `docs/ui-scoreboard-after.md` (`docs/ui-inventory.md`
> stays the "before" snapshot).
> - **Home intro:** the 00→100 counter removed (owner); logo, tagline, hairline and wipe stay.
> - **Text under 12 px:** Analytics chart axis labels and Menu count badges 11 px → 12/13 px; zero
>   sub-12 px text on every measured page (was 51 on Menu, 32 Analytics, 140 on guest pages).
> - **Removed:** `/forgot-password` (unreachable; sign-in is email-code only) → 308 to `/login`;
>   robots.txt entry dropped; e2e foundation test checks the redirect instead.
> - **Wayfinding:** `/unavailable` and `/t-not-found` button reads "Go to mooko.app" (was the logo
>   image); the empty loyalty card page links to "See your other cards" (`/me`).
> - **Sideways drift sweep:** 43 pages at 320 and 390 px with the root `overflow-x: clip` turned
>   off, sampled during entry animations and after; plus the phone menu, guest menu search, the
>   dashboard More sheet and the Add item dialog open. No element sticks past the screen edge.
>   The drift source was iOS focus-zoom: six fields under 16 px on phones (Analytics From/To dates,
>   two Super Admin brand-page link fields, the Super Admin search, and the profile slug field from
>   768 px). All now 16 px below 1024 px, compact on desktop.
> - **Found, not changed:** at 320 px the Menu card header truncates the category name ("B…") and
>   the price runs into "Available"; existed before this pass.
> - **Checks:** typecheck, lint, 506 unit tests, build (75 pages) green; local 320 px screenshots of
>   `/unavailable` and Menu, no sideways scroll. Local test data: device "Scoreboard check" and staff
>   tile "Score Check" on the local Caffé Praha copy. E2E not run (PAYKARO).

> **2026-12-18: UX audit Step 18 (performance re-run), committed.** No database change. Results beside
> the Step 0 numbers in `docs/perf-baseline.md`.
> - **Taps (4× CPU):** sold-out taps on Dashboard → Menu and the counter's Menu tab (after PIN
>   sign-in) now flip in 7-30 ms with the slowest event at 32-64 ms and no long tasks (was 42-199 ms,
>   144-280 ms, long tasks on every tap).
> - **Lighthouse:** scores flat (home 86, pricing 89, guest page 81, dashboard 80); LCP still misses
>   2.5 s on all four. Remaining shared cause: the root loading screen wraps every page (owner
>   decision open, see Step 17).
> - **JS:** mostly flat; `/dashboard` -177 KB; guest page and menu +44 KB, `/me/card` +85 KB (to look at).
> - **Fix in this step:** the home intro's logo loaded lazily and could be the LCP element; it now
>   loads eagerly with high fetch priority (`Logo eager`).
> - **Checks:** typecheck, lint, 506 unit tests, build green. Local test data added: device
>   "Perf check" and staff tile "Perf Check" on the local Caffé Praha copy.

> **2026-12-18: UX audit Step 17 (home hero speed, small text), committed `e37afa8`.** No database change.
> - **Intro shortened (owner choice "~1.2s"):** the first-visit-of-session brand intro runs ~1.3s
>   instead of ~2.9s (same logo, 00→100 counter and wipe), and the hero starts at 1s instead of
>   2.45s. Local filmstrip at 390px, 4× CPU: the headline starts moving at ~2.1-2.4s from
>   navigation instead of ~3.5s. Lighthouse is re-run in Step 18.
> - **Text under 12px:** the 19 nodes were all in the decorative hero phone mock (aria-hidden);
>   11px → 12px. Count now 0; the mock still fits at 320.
> - **Found, not changed (needs an owner decision):** the root `app/loading.tsx` wraps every page,
>   so React sends large pages (home, 270KB HTML) as a hidden chunk behind the loading spinner and
>   swaps them in by script. First paint on `/` is the spinner (~1s at 4× CPU), then the intro.
>   Fix would be moving the loading screen off the static marketing pages, which changes route
>   transitions app-wide.
> - **Checks:** typecheck, lint, 506 unit tests green; intro frames checked at normal speed.

> **2026-12-18: UX audit Steps 1-2 (marketing pages, register), committed `ed06da3`.** No database change.
> - **Header:** 4 section links in the bar (How it works, Features, Pricing, Contact); FAQ and
>   Updates stay in the phone menu and footer. Footer "Install the app" reads "Add to home screen
>   (optional)".
> - **/pricing:** plans stacked on phones (one column, two at 641-860px) instead of a sideways
>   carousel; the home page keeps its carousel.
> - **/install:** the device switch is the shared `Tabs` (tablist, arrow keys, panel linked).
> - **/register:** the terms row is a 44px tap area (the checkbox's old `hit-target` did nothing on
>   an `<input>`); Terms and Privacy links get the 44px hit area. Title was already fixed in Step 10.
> - Left for Step 17 (tagged [17] in the inventory): home hero LCP delay and text under 12px.
> - **Checks:** typecheck, lint, 506 unit tests green. Local: `/`, `/pricing`, `/install`,
>   `/register` at 320/390/1440 with no sideways scroll; stacked plans; install tabs by click and
>   arrow key; tapping the terms text ticks the box.

> **2026-12-18: UX audit Step 15 (Super Admin), committed `7df5aee` without a browser check (owner: "next").** No database
> change, no address change (D46).
> - **Sidebar: 5 entries.** Overview (badge = new inbox messages), Restaurants, Billing, Platform
>   settings, Security. Each section's pages are link tabs under one H1 (`features/super-admin/
>   sections.ts`, `AdminSectionHeader`): Overview | Inbox; Payments | Payment methods |
>   Subscriptions | Plans; Mooko page | Categories; Admins | Audit log | Event deliveries (V2
>   events only). Browser titles name the open tab; Payments is "Payments" (was "Payment
>   verifications"); a restaurant's page is titled with its name.
> - **Overview:** only the action cards with something to do, plus a new "Not live yet" card
>   (pending, or approved but unpublished); one "Nothing needs attention" line when all are zero.
> - **Restaurants:** "Follow up" chips: Not live yet, Never scanned (no QR/NFC scan ever), Trial
>   ending, No plan.
> - **Billing:** payment status pills only once any payment exists (clear empty state before);
>   the blank Subscriptions pill was `suspended` with no label (now "Suspended").
> - **Platform settings:** Mooko page gets the iPhone live preview at xl (reloads after save);
>   links and features fold to one line each (open when added, tapped or invalid); the empty
>   "Made by" card folds to one button. Categories: the add form is folded behind its button.
> - **Security:** audit log "Hide automatic" (entries with no actor); Event deliveries text no
>   longer says "V2".
> - **Checks:** typecheck, lint, 506 unit tests (new `admin-sections.test.ts`), build green. E2E
>   specs updated for the new headings and folded forms (not run: PAYKARO). **Not checked in a
>   browser:** local auth has TOTP off (`supabase/config.jsonc`), so no local admin reaches AAL2.

> **2026-12-18: Restaurant profile layout and Socials tab (owner request, D45), committed `9d8bf2b`.** No
> database change.
> - **Socials tab** after Details (6 tabs; lifts the D44 cap of 5): WhatsApp, Instagram, Facebook,
>   YouTube, plus TikTok (saving deletes any platform not sent). Removed from Page sections.
>   Same save bar, dirty tracking and Discard as Details (shared `SaveBar`); handles and numbers
>   are normalised on save; blank hides the icon. `?tab=social` opens it.
> - **Full width:** Details and Socials fill the content column (885px at 1920, the same as the
>   Publish banner and tabs; was 768). Other tabs keep 768px. The tab row wraps when needed.
> - **Save bar:** page bottom padding, so the last field's hint is never under the bar.
> - **Found and fixed while checking:** with socials in the Details form, an invalid saved review
>   link (`https://g.google.com`) blocked saving socials; the separate tab avoids it. Socials
>   inputs now carry their value in the server HTML, so nothing looks empty before hydration.
> - **Checks:** typecheck, lint, 503 unit tests, build green. Local: save, normalise, reload and
>   Discard on Socials; widths at 1920; tabs at 1024-1366; 320/390 no sideways scroll, last
>   hint above the bar. Local Caffé Praha social links restored afterwards.

> **2026-12-18: UX audit Step 14 (Orders, tables, print), committed `8619405`.** No database
> change. Owner choices: keep `/o` (uncached) but make it open like `/b`'s menu; move Tables.
> - **Tables → QR & NFC:** a "Table ordering tags" section (V2_ORDERS only) on `/dashboard/qr#tables`.
>   `/dashboard/orders/tables` 308s there (404 with orders off, as before).
> - **One print view:** `/dashboard/qr/print?tables=<branch>` prints a branch's table tags;
>   `/dashboard/orders/tables/print` 308s there.
> - **Orders page:** one way to tables: "Add tables" while the branch has none switched on, else
>   "Table tags" in the board toolbar (was both). Phones get a New / Preparing / Served switcher
>   with counts and show one column; from md all three columns as before. The counter (`/staff`)
>   uses the same board.
> - **`/o/<code>`:** the "Ordering for <table>" line moves under the menu bar, so it opens like
>   `/b/<slug>/menu`. Printed `/o` and `/t` links keep working (no route change).
> - **Checks:** typecheck, lint, 503 unit tests, build green. Local, V2 on, 320px: both 308s, Orders
>   empty and with a table, QR Tables, the print page, `/o` (no sideways scroll). The local test
>   table was deleted after.

> **2026-12-18: UX audit Step 13 (Loyalty tabs, Broadcasts merge), committed `6dc2904`.** No
> database change.
> - **Loyalty is four tabs** (`?tab=`): Card (scan link + stamp card), Treats, Messages, Results.
>   Panels stay mounted, so unsaved edits survive a tab switch. Messages shows only when guest
>   messages or broadcasts are on; Results only with V2_ANALYTICS.
> - **Broadcasts → Loyalty → Messages** (owner decision 5): with V2_LOYALTY on, the Broadcasts
>   sidebar item hides and `/dashboard/broadcasts` 308s to `/dashboard/loyalty?tab=messages`;
>   broadcasts come first there, then the automatic guest messages. Broadcasts don't need loyalty,
>   so with loyalty off they keep their own page. Sidebar with every flag on: 8 items.
> - **Results:** stamps and rewards today, then last 30 days vs the 30 before (stamps earned, cards
>   completed, rewards given, rewards used). Analytics' guest block is now "Guests" (visits, new,
>   returning) with a link to Results.
> - **Not moved:** the table-orders block stays on Analytics. It needs Analytics' date range and
>   branch picker, and the Orders page is the live board (Step 14 territory).
> - **Checks:** typecheck, lint, 503 unit tests, build green. Local, V2 on, 320/390px: every tab, no
>   sideways scroll (the tab row itself scrolls at 320, as designed); the 308; sidebar 8 items with
>   Loyalty highlighted.

> **2026-12-18: UX audit Step 12 (Team & devices, counter), committed `0e94438`.** No database
> change. Step 11 (Feedback) was covered by Step 6; owner agreed to skip it.
> - **Devices merged into Team:** with V2 identity on, Team is "Team & devices" (title, H1 and
>   Settings entry) with Counter staff, then Devices (register this device, the device list).
>   `/dashboard/settings/devices` 308 → `/dashboard/staff#devices`; the counter's "not registered"
>   screen links there.
> - **One emailed code:** a single "Confirm it's you" notice at the top of the counter part now
>   unlocks adding staff, changing PINs and registering this device (it was two notices, one per
>   page, each asking for its own code).
> - **Counter PIN screen:** "Forgot your PIN? Ask a manager to reset it in Team." The 15-minute
>   lock after 5 wrong PINs is unchanged.
> - **Local checks were wrong before:** my scratch env set V2 flags to "true", but flags need "on",
>   so the Step 8 checks covered the V1 view only. Re-checked with V2 on: Team & devices, Settings,
>   Account (Emails shows), Loyalty (guest messages show), Profile Hours at 320/390px, no sideways
>   scroll; the 308; the sidebar has 9 items with every flag on (Step 13 takes it to 8).
> - **Gates:** typecheck, lint, 502 unit tests, build green.

> **2026-12-18: UX audit Step 10 (wayfinding and trial wording), committed `016208b`.** No database
> change. Scope chosen by the owner (the step plan isn't in the repo).
> - **Titles "Page · Mooko":** dashboard pages drop "· Mooko Dashboard"; `/register` is "Register
>   your restaurant · Mooko"; the counter is "Counter · Mooko" before and after sign-in (reading
>   the session for a per-state title would touch its idle timer twice). QR print's title now
>   matches its H1, "Print table cards". Every dashboard title now matches its H1.
> - **Trial wording:** "Get 1 month free trial" (hero and sticky phone CTA) → "Start 30-day free
>   trial", the phrase used everywhere else.
> - **Left as is:** Super Admin keeps "· Mooko Admin" and the Plans tab under the Subscriptions H1
>   (Step 15 reshapes Super Admin); `/b/mooko`'s H1 is the logo image with alt "Mooko", so it
>   has a name. Header links, small text and the hero's paint stay with Steps 1 and 17.
> - **Checked locally:** `/`, `/register`, `/staff` at 320 and 390px: no sideways scroll; titles.
> - **Gates:** typecheck, lint, 502 unit tests, build green.

> **2026-12-18: UX audit Step 9 (Profile page link), committed `28b338a`.** No database change.
> - The page link showed twice on wide screens: the Publish card's "View public page" + copy, and
>   the Live preview's QR, Copy link and Preview. From xl (1280px, where the preview shows) the
>   card's link row hides, as on Home (Step 4). Below xl the card keeps it.
> - The inventory's other Profile item (6 tabs) was settled in Step 8 (D44).
> - **Gates:** typecheck, lint, 502 unit tests, build green. e2e journey now checks the link in
>   the preview at 1280px and up (not run).

> **2026-12-18: UX audit Step 8 (Settings), committed `7f1732a`.** No database change. Owner
> decisions D44.
> - **Settings: 9 entries → 4.** Restaurant profile · Team · Plan & billing · Account. Team left the
>   sidebar; Settings highlights on Profile and Team.
> - **Profile tabs:** Details · Hours (now with the time zone, its own Save) · Wi-Fi · Locations (the
>   branch list and Add branch, owners and managers) · Page sections (now with social links).
>   `?tab=social` and `?tab=branches` still open the right tab.
> - **Account** (title and H1 both "Account"): details, Emails (weekly summary, owners, V2), Sign-in
>   (how you sign in, 2FA for admins, sign out everywhere), Your data (copy or delete by email), and
>   a link to the public privacy policy, which already explains the guest data.
> - **Plan & billing** (was Subscription & billing): while the plan is paid up, "Choose a plan" and
>   "How to pay" fold under "Renew or change your plan". Currency and country (locked) moved here.
> - **Guest messages** (V2 notifications) moved to the bottom of Loyalty until Step 13's Messages tab.
> - **308s:** `/dashboard/branches` → Profile Locations, `/settings/notifications` → Profile Hours,
>   `/settings/security` and `/settings/privacy` → Account. Account menu: "Account" (Security gone).
> - **Branch card:** "No staff assigned" now reads "Owners and managers" (they cover every branch),
>   or "Owners, managers and N staff", so it agrees with Team.
> - **Checked locally (local stack, local test owner):** Settings, Account, Plan & billing, Profile
>   Locations/Hours/Page sections and Team at 320 and 390px: no sideways scroll; the 308s; billing
>   folds when paid up. Only the phone tab bar labels are 11px at ≤340px (deliberate fit).
> - **Gates:** typecheck, lint, 502 unit tests (nav test rewritten for D44, 2 new), build green.
>   e2e specs updated for the new addresses (not run).

> **2026-12-18: UX audit Step 7 (guest pages), committed `0cfe4af`.** No database change.
> - **Review link:** a Google review link must be https and open a page (a path or query), so a
>   bare `https://g.google.com` is refused with a fix-it message on Profile. Saved bare links are
>   treated as "no link": the guest page hides the Reviews tile and Home keeps the setup step open.
> - **Dietary chips:** the guest menu shows "Vegetarian" and "Spicy" toggles under search, only for
>   tags some item carries. They combine with search and hide the category chips while on.
> - **Small text:** guest-page text under 12px raised to 12px (action tile hints, open/closed pill,
>   currency prefix, hero greeting). The open pill lost its blur and pulsing dot (house rules).
> - **Feedback:** `/feedback/[slug]` and the guest-page sheet already share one form; unchanged.
> - **Checked:** `/b`, `/b/…/menu`, `/feedback/…` at 320 and 390px on the local stack: no sideways
>   scroll, no text under 12px. Profile shows the review-link error for a bare domain.
> - **Gates:** typecheck, lint, 500 unit tests (11 new), build green.

> **2026-12-18: UX audit Step 6 (Feedback), committed `c3b2df0`.** No database change.
> - **Status tabs:** New (with its count) · Reviewed · Archived · All are the shared Tabs; the list
>   is their tab panel. The tab switches at once and the list follows the URL as before.
> - **One Filters button:** Rating and Sort are two groups in one menu; the button shows how many
>   differ from the default. Search sits beside it.
> - **Removed duplicates:** the "New to read" tile (same as the New tab's count) and the "Last 30
>   days" tile (same as "N ratings · 30 days" under the average).
> - **Email alerts:** the two feedback-email switches moved from Settings → Notifications & region
>   to an "Email alerts" sheet on Feedback (owners and managers). Each switch saves at once with
>   the new `saveFeedbackAlerts` action; `saveRestaurantSettings` now saves the time zone only. The
>   Settings page points to the new place.
> - **Header:** Mark all reviewed · Email alerts · ⋯ (Download CSV, which already used
>   `/api/feedback/export`, and the guest feedback form).
> - **Reply on WhatsApp:** the WhatsApp button is now "Reply on WhatsApp" and opens the owner's own
>   WhatsApp with a greeting filled in. Mooko sends nothing (no outbound WhatsApp).
> - **Gates:** typecheck, lint, 489 unit tests (4 new), build green. e2e settings test now flips
>   the switch on Feedback (not run).

> **2026-12-18: UX audit Step 5 (Analytics), committed `6970ff9`.** No database change.
> - **Today:** a "Today" preset (`range=1`) beside 7, 30 and 90 days, compared with yesterday. Today
>   hides the per-day charts, the daily table and "Busiest day" (one point each). CSV export follows.
>   Super Admin keeps its 7/30/90 presets (`PRESETS`); the owner page uses `RANGE_PRESETS`. A single
>   custom day is labelled "20 Nov", not "20 Nov – 20 Nov".
> - **Fewer numbers twice:** totals 6 → 4 tiles (Visitors, Scans, Menu views, Average rating). Wi-Fi
>   and review taps stay in "Guest actions", which already lists every guest action with its meaning.
> - **15 "What is …?" buttons → 1 expander:** "What the numbers mean" at the bottom lists each
>   definition once (core, guest and order numbers when their flags are on). `StatTile`'s
>   `definition` is now optional; Super Admin still passes it.
> - **Gates:** typecheck, lint, 485 unit tests (2 new), build green. e2e `journeys` reads Wi-Fi and
>   review taps from Guest actions now (not run). Loyalty and order blocks move in Step 13.

> **2026-12-18: UX audit Step 4 (Home), committed `300bf2c`.** No database change.
> - **Wayfinding:** Home's H1 and browser title now say "Home" (small label in the black strip);
>   the restaurant name is the strip's h2 and no longer a link.
> - **Page link once:** below xl the strip's pill (open, copy, share); from xl the live preview's
>   QR card (Copy link, Preview), so the pill hides there. Removed the H1 link and the "Web address"
>   row in Plan & usage.
> - **Removed the 4 shortcut tiles:** Menu, QR & NFC and Feedback repeat the sidebar; their
>   numbers already sit in Plan & usage and the Feedback card ("Open inbox · N new"). "Edit
>   profile" is now a button in the strip (the logo is no longer a second link to it).
>   `countActiveAccessPoints` lost its only caller and is gone; the Home skeleton lost its tiles.
> - **Wording:** the usage meter's screen-reader noun follows the limit ("1 of 25 QR / NFC codes").
> - **Gates:** typecheck, lint, 483 unit tests, build green. The e2e Home test was updated (not
>   run: e2e needs the owner's OK). Steps 3 and 4 still need the 320 px browser check.

> **2026-12-17: UX audit Step 3 (menu), committed `dddd561`.** See `docs/ui-inventory.md` rows
> for `/dashboard/menu` and the counter Menu tab.
> - **Dashboard Menu:** the 17 anchor chips are now real tabs (shared `src/components/ui/tabs.tsx`):
>   All, Sold out (filter) and one tab per category, kept in `?tab=`. It opens on the first category.
>   Search looks through every category. "+ Category" opens the Add category sheet. Browser title
>   and H1 are now both "Menu".
> - **Category sold out:** "Mark category sold out" (asks first) and "Mark all available" in the
>   category ⋯ menu now make one database call: new RPC `set_menu_category_availability`
>   (owner, manager, staff, re-checked in the action and in the RPC, audited). The toast offers an
>   undo that restores exactly the items that changed.
> - **Staff Menu and counter Menu tab (`AvailabilityBoard`):** category tabs and a Sold out filter
>   instead of one long list. An item switched back on stays in Sold out until the tab changes,
>   so a mis-tap can be undone in place. No bulk action on the counter: a PIN session is not a
>   membership, so the category RPC doesn't apply there.
> - **Gates:** typecheck, lint, 483 unit tests (6 new), build green. `test:db` 11/17 on the local
>   stack: the new `menu_category_availability_smoke.sql` passes; the 6 failures (broadcasts,
>   events, loyalty, menu_import, notifications, rls_foundation) come from data left in the local
>   database (Step 0's Caffé Praha copy and rows from earlier smoke runs), not from this change. A
>   clean `supabase db reset` would clear them but also the copy Step 18 needs. Not yet checked
>   in a browser at 320 px. Migration `20261219100000_menu_category_availability.sql` is
>   **local only; production untouched.** (Applied to production 2026-12-30.)

> **2026-12-17: V2 screen polish (no database change, all behind the existing V2 flags).**
> - **Counter (`/staff`):** Orders, Loyalty and Menu are now tabs instead of one long page. Every
>   tab stays loaded, so the order board keeps refreshing and chiming on the other tabs.
> - **Order boards:** show how long an order has waited ("Just now", "5 min", "1 h 05 min"; new
>   `waitLabel` in the order engine, unit tested).
> - **Other V2 screens:** reworked table ordering (`/o/<tag>`, wider on desktop), order status,
>   tables manager, guest profile and card pages, stamp card form, broadcast history and the
>   email offers switch.
> - **Install page:** step-by-step guide for iPhone, Android and desktop, picked from the
>   device (`install-guide.tsx` replaces `install-button.tsx`).
> - **Privacy and terms pages:** new shared legal page layout.
> - **Error logger:** logs `timeMs` (epoch ms) instead of an ISO `time`, because even
>   `new Date(number)` is refused during prerender.
> - **Gates green:** typecheck, lint, 477 unit tests, build. Lint passes only with the scratch copy
>   `.e2e-ui-tmp/` excluded, because that folder holds a copy of the project with its own `.next`
>   output. Not yet rechecked in a browser at 320 px.

> **2026-12-17: V2 database changes applied to production (PAYKARO).** Owner approved. Backup
> first: `backups/paykaro-20261217-0452/` (schema + data, complete). Applied 12 migrations:
> `20261212100000_fix_cron_secret_and_url` and the V2 set `20261216120000` … `20261218100000`.
> Checked: nothing pending, every public table has RLS, V2 tables and `loyalty_public_offer`
> exist. The every-minute tick (`app.events_cron`) is **not** switched on yet. V2 flags in
> Vercel are still off, so the live site is unchanged.

> **2026-12-17: V2 milestone M9 (broadcasts) built, behind `V2_BROADCASTS` (needs `V2_EVENTS`,
> `V2_CUSTOMERS`, `V2_NOTIFICATIONS`).** The owner approved web push and email only: no WhatsApp,
> nothing automatic.
> - **Owners** (Dashboard → Broadcasts) write a title and a message and pick a group: everyone
>   who said yes, visited in 30 days, not visited in 30 days, reward waiting, or birthday this
>   month. They see how many guests each group reaches, counts only. They send now or schedule
>   up to 14 days ahead, and can cancel a scheduled one. A new plan quota
>   `broadcasts_per_month` applies: Starter 2, Growth 8, Chain 30. Managers see the history only.
> - **Guests** get broadcasts only from restaurants they said yes to: by notification, or by
>   email through a new "Offers by email" switch, off by default, on the card and order pages.
>   The weekly cap of 2 is counted per message, and messages sent between 22:00 and 08:00 wait
>   until 08:00. Every message has a one-tap way to stop offers: a "Stop offers" action on the
>   notification, and in email a link plus `List-Unsubscribe` headers.
> - **Also fixed:**
>   - Saving a plan in Super Admin dropped M8's `tables` limit; it now keeps limits the form
>     doesn't show.
>   - The error logger used `new Date()` during prerender, which hid the real error.
>   - The dev server ran against PAYKARO with V2 flags on but without the V2 migrations;
>     `.env.local` now has the V2 flags off.
> - **Gates green:** typecheck, lint, 477 unit tests, `test:db` 16/16, production build of a
>   local copy. Checked in a browser on the local stack at 320 px and desktop, including quiet
>   hours. Migration `20261218100000_v2_broadcasts.sql` (local only). **Production untouched.**
>   New env: `V2_BROADCASTS`. See `docs/v2/M9-broadcasts.md`.> **2026-12-17: V2 milestone M8 (table orders) built, behind `V2_ORDERS` (needs `V2_EVENTS`,
> `V2_IDENTITY`, `V2_CUSTOMERS`).** Owners and managers add tables per branch (Orders → Tables),
> each with its own QR/NFC tag, and print a tag sheet; new plan limit `tables` (Starter 15,
> Growth 50, Chain unlimited). Guests scan, add items with options and notes, and place the
> order; no payment, they pay at the counter. The first order quietly creates their Mooko
> profile so the paid order earns one stamp. Guests follow the order live and can cancel while it
> is new. Staff run the board on the counter (`/staff`): new, preparing, served, refreshed every
> 5 seconds, with a chime, a late highlight after 2 minutes and new-order push alerts per device.
> Owners and managers get the same board on Dashboard → Orders and alone can void a paid order
> (stamp taken back, audited). Analytics gains "Table orders": paid revenue, paid and placed
> orders, orders per day, top items. Privacy page updated. Gates green: typecheck, lint, 453
> unit tests, build (local production copy), `test:db` 15/15. Checked in a browser on the local
> stack at 320 px, tablet and desktop. Migration `20261217100000_v2_orders.sql` (local only).
> **Production untouched.** New env: `V2_ORDERS`. See `docs/v2/M8-orders.md`.
> **2026-12-16: V2 milestone M7 (analytics) built, behind `V2_ANALYTICS` (needs `V2_EVENTS`).**
> Guests with a Mooko profile count as a visit when they open the page, menu or their card, or
> get a stamp (once a day). Daily and hourly rollups are rebuilt per restaurant-day from the
> event log, so retries and late events give the same numbers. Analytics now has a "Guests &
> loyalty" section: today, guest visits, new and returning guests, stamps, cards completed,
> rewards used, visits per day and busiest times, with a branch filter. Owners can limit a
> manager to branches on the Team page; that manager then sees only those branches. Owners get a
> weekly summary email on Mondays (on by default, own switch in Settings → Notifications &
> region). Gates green: typecheck, lint, 434 unit tests, build, `test:db` 14/14. Checked in a
> browser on the local stack at 320 px and desktop. Migration
> `20261216180000_v2_analytics.sql` (local only). **Production untouched.** New env:
> `V2_ANALYTICS`. See `docs/v2/M7-analytics.md`.
> **2026-12-16: V2 milestone M6 (notifications) built, behind `V2_NOTIFICATIONS` (needs
> `V2_EVENTS` and the three `VAPID_*` values).** Guests turn on notifications from their loyalty
> card after the first stamp. They get "Stamp added", "One stamp to go", "Reward ready" and the
> birthday treat as web push. Offers and reminders need a separate yes, are capped at 2 a week
> per restaurant and wait until 08:00 if they fall at night. Owners get an email when a staff
> PIN locks. New owners get the welcome email: `register_restaurant` now publishes
> `owner.signed_up`. Owners switch each guest message on or off with a preview in Settings →
> Notifications & region. Rules and push text are config rows, and the push provider sits behind
> an interface. Gates green: typecheck, lint, 423 unit tests, build, `test:db` 13/13. Checked in a
> browser on the local stack at 320 px; headless Chromium has no push service, so a real push to
> a phone is still to do. Migration `20261216170000_v2_notifications.sql` (local only).
> **Production untouched.** New env: `V2_NOTIFICATIONS`, `VAPID_PUBLIC_KEY`,
> `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. New dependency: `web-push` (MPL-2.0). See
> `docs/v2/M6-notifications.md`.
> **2026-12-16: Menu scan (AI menu import) built, hidden until `ANTHROPIC_API_KEY` is set.**
> Owners and managers press **Scan menu** on Dashboard → Menu, take photos or upload up to 6
> photos or a PDF, check the draft Claude reads (names, prices, sizes, tags, flags for
> missing or unclear prices), and add the ticked items. Add only: same-named categories are
> reused, nothing existing changes, plan limits apply. 10 scans per restaurant per day.
> Migration `20261216160000_menu_import.sql` (local only, not on PAYKARO yet). Details:
> `docs/menu-import.md`. Same session, dashboard UI: the desktop top bar stays pinned and shows
> the page status plus one next step (payment review, trial days left, next setup step). The
> phone preview is measured to fit the window. "+ Category" stays pinned on desktop. The home
> page shows a cleaner feedback summary with an Open inbox button, and "At a glance" became
> "Plan & usage" (usage bars, copyable web address). Gates green: typecheck, lint, 394 unit
> tests, build, `test:db` 12/12; checked in a browser on the local stack at 320 px and desktop
> (scan answer stubbed, so no live AI call yet).

> **2026-12-16: V2 milestone M5 (loyalty) built, behind `V2_LOYALTY` (needs `V2_EVENTS`,
> `V2_IDENTITY`, `V2_CUSTOMERS`).** Owners set up a stamp card (stamp per visit or buy X get 1,
> 2–30 stamps, cooldown, daily cap, optional expiry, branches) and birthday / welcome perks at
> Dashboard → Loyalty, with a live preview and pause. Guests get the card from a teaser on their
> restaurant page (`/me/card/<slug>`, profile created on that tap) and show a 5-minute QR + code;
> counter staff (`/staff`) and owners/managers (`/dashboard/loyalty/scan`, branch picked) scan it
> with the camera or type the code, add a stamp, and redeem rewards (verified guests only).
> Ledger `loyalty_transactions` is append-only with idempotency keys; perks, merges and expiry run
> on events. Wallet on `/me`. Gates green: typecheck, lint, 368 unit tests, build, `test:db`
> 11/11; whole flow checked in a browser on the local stack at 320 px (camera tested by typed
> code). **Production untouched.** New env: `V2_LOYALTY`. New dependency: `jsqr`. See
> `docs/v2/M5-loyalty.md`.
> **2026-12-16: V2 milestone M4 (customer identity) built, behind `V2_CUSTOMERS` (needs
> `V2_EVENTS`).** Opt-in guest profile at `/me` (httpOnly cookie only after "Create my profile"):
> name, email, birthday (day + month), WhatsApp number verified by the guest sending a code to
> Mooko's number (Meta webhook `/api/whatsapp/webhook`, signature checked, no reply ever sent).
> Same number from another browser merges profiles (`customer.merged`). Consents per restaurant
> (profile data platform-wide); self-service delete. Customer tables have no grants: restaurants
> can't see them. Privacy policy and Settings → Privacy get a guest-profile section while the flag
> is on. Gates green: typecheck, lint, 337 unit tests, build, `test:db` 10/10; flow checked in a
> browser on the local stack with a signed fake webhook. **Production untouched.** New env:
> `V2_CUSTOMERS`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`,
> `WHATSAPP_BUSINESS_NUMBER`. See `docs/v2/M4-customers.md`.

> **2026-12-16: V2 milestone M3 (business identity) built, behind `V2_IDENTITY` (needs
> `V2_EVENTS`).** Counter staff sign in with a name tile + 4-digit PIN on a registered device:
> hidden Supabase user per person, session minted server-side and bound to a `staff_sessions`
> row; 30 min idle, 12 h max, End shift; 5 wrong PINs lock 15 min (`staff.pin_locked`).
> PIN = HMAC with `STAFF_PIN_PEPPER`. New role `pin_staff` gets nothing from V1 policies; M3
> grants only menu availability. `role_permissions` + `app.can` + `my_permissions`; recent
> sign-in (15 min, JWT `amr`) for adding staff, PINs and devices. Screens: Team → Counter staff,
> Settings → Devices, `/staff`. Gates green: typecheck, lint, 312 unit tests, build, `test:db`
> 9/9; full flow checked in a browser on the local stack at 320 px. **Production untouched.**
> New env: `V2_IDENTITY`, `STAFF_PIN_PEPPER`. See `docs/v2/M3-identity.md`.

> **2026-12-16: V2 milestone M2 (mailer) done.** `src/lib/mailer`: provider interface (Resend),
> `sendMail` (never throws, idempotency key → Resend `Idempotency-Key`), one escaped layout that
> renders HTML + plain text, templates for sign-in, welcome, staff lockout and weekly digest.
> V1 `sendEmail` delegates to it unchanged (V1 email tests pass as before). Owner decisions:
> sign-in stays on Supabase SMTP; typed HTML shell, no React Email. `pnpm email:auth-templates`
> builds `supabase/templates/magic_link.html` (code + one-tap token-hash link); checked end to
> end on the local stack via Mailpit (code and link both sign in) and at 320 px (no overflow).
> No DB change. Owner: paste the template into Supabase (Magic Link). Gates green: typecheck,
> lint, 288 unit tests, build, `test:db` 8/8. See `docs/v2/M2-mailer.md`.

> **2026-12-16: V2 milestone M1 (event engine) built, behind `V2_EVENTS` (default off).**
> Docker Desktop works; local Supabase runs all migrations. New: `events`, `event_subscriptions`,
> `event_deliveries` (RLS: Super Admin AAL2 read only), transactional-outbox publish
> (`app.publish_event` in SQL, `events.publish` in the app), claim with lease + `SKIP LOCKED`,
> retries 1m/5m/30m/2h/12h then dead, scheduler (`schedule.daily` 00:05 / `schedule.weekly`
> Monday 07:00 local), 13-month retention, `/api/cron/tick`, Super Admin → Event deliveries
> (replay, audited). Tick and purge jobs start only with `app.set_event_tick(true, …)`.
> `pnpm test:db` runs the SQL smoke tests on the local DB (8/8; `rls_tenant_matrix` and
> `staff_smoke` had stale fixtures since plan limits landed and are fixed). Gates green:
> typecheck, lint, 275 unit tests, build. **Production untouched:** migration not pushed. Before
> pushing: confirm which project is production (CLI is linked to `mihajvxpedzdtkdofuoz`
> "mooko-production", docs say PAYKARO `kriyplhzbsveafxbutew`), dump, repair `20261212100000`,
> fix the cron secret. Details: `docs/v2/M1-events.md`.

> **2026-12-16: V2 milestone M0 (audit) done**, see `docs/v2/M0-audit.md`. Spec moved to
> `docs/v2/SPEC.md`. No loyalty or booking code exists (design docs only), so M5 and M8 are
> new builds; rate limiter and idempotency helpers are reused. **M1 is blocked** until: a
> local database is possible (Docker not installed, so no `supabase start` or `db dump`),
> backups are solved (Supabase org is on the free plan), and the Vault `app-cron-secret`
> matches Vercel's `CRON_SECRET` (hourly subscription cron gets 403 on every run, so trial
> and renewal reminders are not sent). Also: production migration history lacks
> `20261212100000` though its effects are live (repair before the next push). Docs only; no
> code, schema or data changed.

> **2026-12-15: feedback CSV export (owner approved).** Feedback → "Download CSV"
> (`/api/feedback/export`) exports the list as filtered (status, rating, sort, search), every
> page, max 10,000 rows (button says so when there are more). Columns: received and reviewed
> time (restaurant time zone), status, ratings, what stood out, comment, name, phone (PK numbers
> as `0300 1234567`), email, photo yes/no. Owners and managers only (staff never see contacts;
> Super Admin unchanged); RLS applies; private/no-store; 20 downloads/hour per user. Guest text
> is guarded against spreadsheet formula injection (`src/lib/csv.ts`, shared with the analytics
> CSV). Privacy policy and Settings → Privacy & data now say owners/managers can download it,
> and that name + phone are required (the old "optional" wording was out of date). Not audit
> logged (would need a migration on the live DB). Gates green (typecheck, lint, 250 tests, build).

> **2026-12-12: guest page tablet + desktop (`/b/[slug]`, 7e24a66).** Phones unchanged
> (320/390/640 screenshots pixel-identical). Tablet: wider column, two-column featured grid,
> hours and contact side by side. Desktop (1024+): identity card pinned left, menu/actions/
> featured/hours right, in `max-w-6xl`. Gates green (typecheck, lint, 236 tests, build).
>
> **2026-12-12: link previews (Open Graph).** Static 1200×630 cards for `/`, `/register`,
> `/pricing`, `/install`, `/privacy`, `/terms`, `/b/mooko` in `public/og/` (copy in
> `src/lib/og/pages.tsx`; rebuild with `pnpm og:build`, then bump `OG_IMAGE_VERSION` in
> `src/lib/seo/site.ts`). Page metadata from `src/lib/seo/pages.ts`. `/b/[slug]` gets a
> generated card (name + QR of the public URL, generic card when not active). Home keeps its
> own `<link rel="canonical">` with trailing slash. Gates green (typecheck, lint, 225 tests, build;
> 236 tests after the Super Admin work below).
>
> **2026-12-12: dashboard fixes.** Super Admin: trial conversion is now paying ÷ restaurants past
> their trial (was ÷ all restaurants); "Trials ending in 7 days" and "Restaurants without a plan"
> open Restaurants filtered by `?plan=trial-ending|none` (before: an unfiltered Subscriptions list
> that couldn't show plan-less restaurants). Owner: Feedback form button hidden when the plan has
> lapsed; Analytics explains a rejected or clamped custom range; Home loads 3 feedback rows
> without contact details. Then: Feedback "Mark all read" (owner/manager), Analytics "Download
> CSV" (aggregate counts only). Feedback export: see 2026-12-15 above.
>
> **2026-12-12: Super Admin overhaul.** Shell: phone top bar + dark drawer, tablet icon rail,
> desktop sidebar (a6beb88). Restaurant page tabs: Overview, Analytics (owner charts, 7/30/90),
> Profile (Wi-Fi password column never read), Menu, QR & NFC, Team, Plan & payments (usage vs
> limits, payment history), Activity; each tab loads its own data. Overview: "Guest activity"
> (visitors, scans, page views, feedback vs previous period, daily charts, most visited
> restaurants, by city/category) streamed separately; the remaining counts run in one round
> trip. Restaurants: table from tablet up (logo, owner, location, page & plan, all-time code
> scans, joined), cards on phones, sort newest/oldest/A–Z. Feedback is numbers only for Super
> Admin (owner decision). Platform activity fans out the owners' RPCs per restaurant (~0.6s for
> 13); add a platform-wide RPC when there are hundreds. The test data that skewed it (`demo-cafe`,
> `e2e-cafe` etc.) was deleted the same day. Menu editor (desktop): wider
> price column, labels in their own column, no per-category "Add item" (use ⋯ or the main
> button). Note: commit 6e471c3 is the menu change but carries the Super Admin message by
> mistake (not rewritten: it was already pushed).

> **2026-12-10: marketing site rev 4 ("Direction B: editorial")**, see `docs/WEBSITE.md` §0.
> - Home rebuilt: hero with the animated phone, an NFC mark on "tap" and an interactive
>   feature wheel. Then the ticker, founder note, Why Mooko, sticky How it works, guest page
>   bento, feedback, dashboard, a pricing carousel, FAQ and the lime closing section.
> - First-visit intro (~2.8s), page transition between public pages (lime rings), Updates and
>   Contact as dialogs (`/updates` → `/#updates`), new header/mobile menu, white logo files.
> - `/register` and `/login` share `AuthShell` (form logic unchanged).
> - Gates: typecheck, lint, 225 tests and build are green. No horizontal overflow at
>   320/390/768/1024/1440 on `/`, `/pricing`, `/register`, `/login` and both dialogs
>   (Playwright sweep).
> - Open: sample images are SVG illustrations, swap for real photos any time ("no contracts" claim dropped 2026-12-11); guest scan intro tightened to 1.9–3s (perf, 2026-12-11). The founder quote
>   mentions loyalty (V2) by owner choice.
> - Cleanup + perf pass 2026-12-11 on branch `chore/cleanup-perf` (see `cleanup-report.md`):
>   unused files/assets/deps/CSS removed (`/public` 287→101 KB), off-screen loops paused, mono
>   font no longer preloaded. Lighthouse mobile 99–100, CLS 0. `pnpm analyze` = bundle analyzer.

> **2026-12-10: public profile redesign (`/b/[slug]`)**, see `docs/restaurant-profile-page.md`.
> - Dark identity card: the cover fades into the card, with a small status pill and a Share button.
>   The socials row has WhatsApp first.
> - Lime "Explore the menu" card (whole card tappable, real dish/category count) replaces the
>   welcome block and the View menu button.
> - 4-slot Quick actions: Wi-Fi, Map, Feedback, Reviews.
> - Featured menu: max 6 items, optional Signature / Chef's pick / Popular badge, migration
>   `20261209164409` applied to staging only. Its cards are the menu page's cards.
> - New Contact accordion (phone/email/website) under Opening hours; contacts are no longer in
>   the Map sheet or the socials row.
> - The service worker no longer caches non-immutable static files (stale dev CSS bug).
> - Gates: typecheck, lint and 225 tests are green. `pnpm build` has not been re-run since the
>   final edits (the dev server was running). Production DB still needs the migration (Phase 14).

> **2026-12-08:** UI/UX gaps 1–7 closed (`docs/UI_UX_GAP_ANALYSIS.md`): desktop top bar, Home
> feedback bars, Settings → Privacy & data, staff per branch, admin sign-up chart + branches,
> admin create-restaurant contact/approve, audit request reference (migration
> `20261207165428`). QR links now `/b/<slug>/<code>` (D38). Site stays one-page (no `/features`).

> **Profile page (2026-12-07):** Publish switch moved out of the Details form into its own
> card (saves at once via `setRestaurantPublished`, shows View/copy link when live). Sections:
> tabs on wide screens, collapsible rows with status on phones; `?tab=` opens one. Feedback
> card reworked (score header, contact + actions footer). Static logo in phone header.

> **UI (2026-12-06):** phone UI refinement (`docs/UI_REFINEMENT.md`) phases 1–6 done on
> `production-readiness`, then aligned with the owner's base design `docs/DESIGN_BASE.md`
> (no frosted glass, borders over shadows, new colours/radii/motion, JetBrains Mono).
> Guest Wi-Fi tile shows the network name (RPC `restaurant_wifi_ssid`). Reference:
> `docs/DESIGN_SYSTEM.md`; skipped items in its §19.

## Current phase

**Phase 11 — Performance & production: next** (Phase 10 done 2026-12-07; Phase 1 still awaits owner config; see phase log).

> Scope change 2026-12-01: loyalty, rewards, terminal, customer accounts/wallet moved
> to V2. DoD items below for those areas are V2 and not tracked for V1.
>
> **New in V1 (2026-12-03): subscription system — 30-day free trial + manual payment
> verification, implemented end-to-end (Phase 12).** Details:
> `docs/SUBSCRIPTION_SYSTEM_AUDIT_AND_PLAN.md`, worklog: `docs/WORKLOG_2026-12-02_to_03.md`.
> Registration now auto-publishes with a trial (D26); expired public links redirect to
> the homepage; payments are manual, verified by SUPER_ADMIN, activation is atomic.

## Phase 0 audit findings

| Area | Finding |
|---|---|
| Repository | `D:\Zuoyi` was empty (no files, no git). Greenfield build confirmed by owner. `git init` done on `main`. |
| Existing code / schema / tests / deploy | None. |
| Toolchain | Node 24.14.1, npm 11.11, pnpm 10.33, git 2.56, Vercel CLI 58.4 present. **Supabase CLI missing. Docker missing** (needed for local Supabase + pgTAP). |
| Supabase | Account has one unrelated project ("PAYKARO") — must not be touched. Dedicated Mooko project to be created. |
| Shell | Git Bash fails to fork on this machine; PowerShell used for commands. |

## Blockers / needs from owner

- [x] Staging DB: new project creation hit free-tier limit; owner chose to reuse the
      empty **PAYKARO** project (`kriyplhzbsveafxbutew`, ap-northeast-1 Tokyo).
      **2026-12-11: owner decided PAYKARO is also production** (no Mumbai project). Data is
      live; clean test data (E2E Café etc.) before launch; no E2E runs without asking.
- [x] **Test data cleanup (done 2026-12-12, owner approved):** ran
      `scripts/ops/2026-12-11-delete-test-data.sql`: 10 test restaurants + 11 test accounts gone.
      Left: Caffé Praha, Cafe, Kaspas dessert; 9 accounts; 1 super admin. Backup in private
      schema `backup_20261211` (verified complete before the delete); drop it a few weeks after
      launch. Their 34 Storage files (feedback photos) were removed via the Storage API too.
- [ ] **Cron secret (2026-12-12, owner will do later):** fix migration `20261212100000` was run
      by hand in the SQL editor (Vault row now named `app-cron-secret`, job posts to www). Still
      to do: set its real value with `vault.update_secret` (docs/deployment.md step 3, same as
      Vercel `CRON_SECRET`); until then every hourly subscription-email call gets 403. Then mark
      it applied: `pnpm supabase migration repair --status applied 20261212100000`.
- [ ] **Cloudflare proxy in front of Vercel (found 2026-12-12):** set DNS records to "DNS only".
      Behind the proxy, per-IP rate limits see Cloudflare IPs (users share buckets); it also
      injects Web Analytics (blocked by CSP) and email-decode.min.js (render-blocking).
- [ ] Leaked-password protection off (Supabase advisor).
- [ ] Docker Desktop (for local DB + pgTAP RLS tests) — optional if we test against a
      Supabase branch instead. Supabase CLI will be added as a dev dependency.
- [x] Cloudinary, Resend, Turnstile keys in `.env.local` (2026-12-11). Turnstile keys still to
      be added in Vercel Production, then redeploy.
- [ ] mooko.app DNS access (Phase 14)

## Definition of Done tracker

### Customer
- [ ] Public profiles · [ ] QR & NFC · [ ] Menus · [ ] Registration · [ ] Auth
- [ ] Wallet · [ ] Stamps · [ ] Points · [ ] Rewards unlock · [ ] Redemption · [ ] Feedback

### Restaurant
- [ ] Owner management · [ ] Manager access · [ ] Menu mgmt · [ ] Loyalty rules
- [ ] Customers view · [ ] Rewards mgmt · [ ] Staff mgmt · [ ] QR generation
- [ ] Feedback review · [ ] Real analytics

### Staff
- [ ] Lookup · [ ] Stamp award · [ ] Point award · [ ] Redemption · [ ] Audited

### Super Admin
- [ ] Dashboard · [ ] Create restaurants · [ ] Manage restaurants · [ ] Categories
- [ ] Users · [ ] Audit logs

### PWA
- [ ] iPhone install · [ ] Android install · [ ] Standalone · [ ] Icons
- [ ] Offline fallback · [ ] No sensitive cache · [ ] Auth behaviour · [ ] Responsive

### Security
- [x] RLS verified · [x] Cross-tenant blocked · [x] Unauthorised rejected
- [ ] Duplicates prevented · [ ] Secrets protected

### Quality
- [ ] Typecheck · [ ] Lint · [ ] Build · [ ] Critical tests · [ ] E2E journey
- [ ] Mobile + desktop · [ ] Deployment docs

## Phase log

| Phase | Status | Date | Notes |
|---|---|---|---|
| 0 Audit | ✅ Done | 2026-12-01 | Greenfield; docs created |
| 1 Foundation | 🟡 Code complete, awaiting owner config | 2026-12-01 | See Phase 1 report below |
| 2 Onboarding & team | ✅ Done | 2026-12-01 | See Phase 2 report below |
| 3 Public profile | ✅ Done | 2026-12-01 | See Phase 3 report below |
| 4 Digital menu | ✅ Done | 2026-12-01 | See Phase 4 report below |
| 5 QR / NFC + events | ✅ Done | 2026-12-01 | See Phase 5 report below |
| 6 Private feedback | ✅ Done | 2026-12-01 | See Phase 6 report below |
| 7 Overview, analytics, settings | ✅ Done | 2026-12-01 | See Phase 7 report below |
| 8 Super Admin | ✅ Done | 2026-12-01 | See Phase 8 report below |
| 9 PWA | ✅ Done | 2026-12-01 | See Phase 9 report + `docs/pwa.md` |
| UI/UX spec | 🟡 Received | 2026-12-01 | `docs/UI_UX_SPEC.md`, gaps in `docs/UI_UX_GAP_ANALYSIS.md` |
| 12 Subscriptions | ✅ Done | 2026-12-03 | Trial + manual payments; hardened in Phase 10 |
| 10 Security / E2E | ✅ Done | 2026-12-07 | See Phase 10 report below |
| 11 Production | 🟡 Pre-deploy checks done, deploy awaits owner | 2026-12-07 | Lighthouse gate 13/13 pass incl. dashboard profile/feedback (`docs/audit/performance.md`); `pnpm smoke` staging 20/20; advisors: no new findings (SECURITY DEFINER warnings accepted D30/D32, 19 "unused index" INFO kept — staging traffic too low to judge, FK indexes on purpose; leaked-password protection = prod checklist). Needs Mumbai project, cron secrets, domain |
| Readiness 8 Speed | ✅ Done | 2026-12-05 | Branch `production-readiness`; `docs/audit/performance.md` |
| Readiness 9 Testing | ✅ Done | 2026-12-05 | Cross-browser, responsive, journeys, stress; `docs/audit/testing.md` |

## Phase 10 report (2026-12-03, completed 2026-12-07)

**Subscription audit fixes (owner: "A–D, strict amount, leave password off")**
- Migration `20261203132124_subscription_hardening`: strict amount per plan + interval
  (D29), currency check, free prices not purchasable, one open payment request per
  restaurant, renewals extend from the current paid end, admin-created restaurants get a
  trial, plan `features` list, stale RPC overloads dropped, FK indexes, entitlement RPC
  service-role only, `pg_net` moved to `extensions`.
- Repo migrations renamed to match remote versions exactly (D31).
- App: fixed-amount billing form with monthly/yearly choice; admin alert email on
  submission; "renewed" email; revenue tiles fixed (were showing paisa as PKR, 100×);
  subscriptions table shows owner, trial end, last payment, paid-through.
- Security fix: owner-supplied values in billing emails were injected unescaped (HTML
  injection) — now escaped, unit-tested.
- Fixture-domain emails are never sent (D33).

**Bugs found by the full E2E run and fixed**
- `super-admin/actions.ts` exported a Zod schema from a `"use server"` file → every
  admin page with that module crashed in production builds.
- Billing form crashed after submit (`e.currentTarget` is null after `await`).
- `public/icons/icon-192.png` had been renamed to `icon-192s.png` → 404, which broke the
  service-worker precache (all PWA tests). All icons were also 1px off their declared
  sizes; resized exactly.
- Onboarding copy and E2E still described the pre-D26 approval flow; updated.
- Login E2E used the old button label.

**Verification**
- `supabase/tests/rls_tenant_matrix.sql` (new): all 16 tenant tables — outsider owner
  can't read/update/delete/insert; anon sees nothing while unpublished and only menu,
  branches and social links once published (never Wi-Fi secrets, feedback, team,
  billing, settings, events, audit); owner positive control. **ALL_PASSED.** The test
  fails if a new `restaurant_id` table isn't added to the matrix.
- `subscriptions_smoke.sql`: 13 checks ALL_PASSED. `rpc_team_smoke.sql`: ALL_PASSED.
- Advisors: remaining warnings accepted by design (D30, D32; SECURITY DEFINER RPCs
  re-check the caller).
- Unit 166/166 · typecheck · lint green.
- E2E: first full run 255 passed / 30 failed (causes above). Final full run
  **279 passed, 0 failed** (58 skipped = single-project tests on other viewports).
- Test hygiene: `subscription-lifecycle` now runs on desktop only (parallel projects
  were flipping one shared fixture); stale "Subscription updated." / login-label
  assertions fixed.
- Note: many full local runs within an hour exhaust the real per-IP limits (contact
  5/h, feedback) on staging — the limiter working, not a bug. Clear `app.rate_limits`
  buckets on staging if a rerun hits "try again later".
- V1 journey coverage: admin → owner (`super-admin`, `self-signup`), profile + menu
  (`public-page`, `menu`), QR create/scan (`qr`), Wi-Fi + Google review + feedback
  (`guest-experience`, `feedback`), owner triage + analytics (`feedback`,
  `analytics-settings`), billing (`billing`), all on 4 viewports incl. 320px.

**2026-12-07:** V1 critical journey now one chained spec (`tests/e2e/journeys.spec.ts`,
"V1 journey…", desktop): admin creates + approves → owner signs in → profile, publish,
Wi-Fi → menu → QR → guest scans → menu → Wi-Fi reveal → Google review → feedback sheet →
owner marks reviewed → analytics show scan, visitors, menu view, Wi-Fi, review tap, 4.0
rating. Fresh restaurant per run, deleted afterwards (verified no leftovers). Passed 3/3.

**Rate-limit review (2026-12-07):**
- `app.rate_limits` was never purged (1,906 rows since 11-30; scans add one per IP per minute).
  Migration `20261206210043_rate_limits_purge`: `app.purge_rate_limits()` + window index +
  hourly pg_cron job `rate-limits-purge` (keeps 1 day). Applied to staging; 1,512 rows purged.
- QR scans (`/t/[code]`) now fail open if the limiter itself errors (`rateLimit(..., { failOpen })`);
  writes (OTP, feedback, contact, uploads) still fail closed. Unit-tested.
- Feedback per-IP cap is per restaurant (30/h) + 100/h across restaurants: guests on a
  restaurant's Wi-Fi or carrier NAT share one IP.
- `docs/deployment.md`: no proxy in front of Vercel (`getClientIp` trusts `x-forwarded-for`).
- Advisors: no new findings.

**Phase 10 done.** Next: Phase 11 (performance & production deploy).

## Phase 9 report (2026-12-01)

**Built**: manifest, brand icons (any + maskable + Apple), hand-written service worker
(public assets only, offline fallback, no mutation queues), update prompt, install card +
`/install` guide, cache clearing on sign-out, refined brand tokens from the UI spec
(secondary text kept WCAG-AA: `#6B7066` instead of `#777C73`).

**Verified**: typecheck ✅ · lint ✅ · unit 135/135 ✅ · build ✅ · E2E 167/167 ✅ on a
dedicated production server (:3100).

**Bugs found & fixed**
- E2E had been reusing a developer `pnpm dev` server on :3000 → now always its own
  production server on :3100
- First visit reloaded the page when the service worker took control → reload only after
  the user accepts an update

**Not verified**: real iPhone / Android installs (manual check, see `docs/pwa.md`).

## Phase 8 report (2026-12-01)

**Built**
- Migration `super_admin`: admin-managed business categories, `plans` (manual pricing +
  recorded limits, two seeded), `restaurant_subscriptions` (one current per restaurant),
  `admin_add_owner`, `admin_set_platform_admin`, generic audit trigger
- Super Admin area (MFA-gated): overview (restaurants by status, 30-day platform
  activity, recent audit), restaurants (search, status filter, pagination, status menu),
  restaurant detail (usage, team + add owner for access recovery, plan assign/cancel,
  branches, contact, audit trail), categories, plans, platform admins (grant/revoke,
  never self or last), audit log (area filter, pagination)
- E2E harness now performs a real TOTP enrolment through the MFA screen (RFC 6238 code
  generator in tests) to obtain an AAL2 admin session

**Verified**
- typecheck ✅ · lint ✅ · unit 135/135 ✅ · build ✅ · E2E 143/143 ✅ (21 intentional
  single-project skips)
- E2E: no overflow on all admin pages at 4 sizes; search/detail/assign+cancel plan with
  audit trail; suspend → public page offline immediately → reactivate restores it;
  categories/plans added; grant + revoke admin, no self-revoke; admin without MFA sees
  the MFA gate only; owners get 404 everywhere
- SQL (staging): non-admins and admins without MFA blocked from every admin write;
  one current subscription; self-revoke blocked; all operations audited

**Deferred / V2**: `/super-admin/customers` (no customer accounts in V1), platform
settings page, plan-limit enforcement, automated billing.

## Phase 7 report (2026-12-01)

**Built**
- Migration `analytics_settings`: SECURITY INVOKER aggregation RPCs (daily events +
  unique visitors per local day, scans per QR/NFC code, feedback per day/rating) —
  RLS still scopes them; days bucketed in the restaurant's own time zone read from the
  row; ranges capped at 366 days. Time zone editable by owners/managers, validated by
  trigger (invalid IANA names rejected)
- `/dashboard/analytics`: presets 7/30/90 + custom dates (one filter row, works without
  JS), 6 stat tiles with plain-language definitions, two single-series daily line
  charts (crosshair + tooltip, arrow-key navigation, end-value label, screen-reader
  summary), top QR/NFC codes, rating distribution, guest-action totals, full daily table,
  note that sales/revenue/retention aren't claimed
- Overview: "Last 7 days" snapshot tiles + setup checklist
- Settings: Restaurant (time zone, read-only currency/country, feedback email prefs),
  Account (name, phone), Security (passwordless explanation, MFA status for admins,
  sign out of all devices)
- Notifications: sidebar unread-feedback badge; email to active owners/managers on new
  feedback via `after()`, respecting prefs (all / 1–3 star only), no guest contact
  details in email; nothing is sent (and the UI says so) until Resend is configured
- Card titles are now real `<h2>` headings (were `<div>`)
- Installed `.claude/skills/ui-ux-pro-max` (owner request; reviewed: local-only scripts)

**Verified**
- typecheck ✅ · lint ✅ · unit 135/135 ✅ · build ✅ · E2E 129/129 ✅ (6 intentionally
  desktop-only skips)
- E2E: real guest visit appears in analytics; keyboard chart readout; custom + junk
  ranges; outsider analytics show 0; settings + account persist; invalid phone rejected;
  "sign out of all devices" revokes the session
- SQL (staging): local-day bucketing across midnight in Asia/Karachi, range cap,
  invalid time zone rejected, outsiders get no rows

**Bugs found & fixed**
- Missing `TooltipProvider` crashed dashboard pages using stat tiles (reported by owner)
- Card titles weren't headings (accessibility)

**Not verified**: real email delivery (Resend key not set).

## Phase 6 report (2026-12-01)

**Built**
- Migration `feedback`: ratings 1–5 (overall required; food/service/atmosphere
  optional), message ≤ 2000, optional contact (email/phone validated), status
  new/reviewed/archived; clients may only change `status`; reviewer + time stamped by
  trigger; no client insert (server inserts after checks)
- Public `/feedback/[restaurantSlug]` (+ "Feedback" tile on the restaurant page):
  accessible star ratings (native radios), optional contact details, honeypot,
  per-visitor (5/h/restaurant) and per-IP (30/h) limits, only for live restaurants with
  the Feedback section on. Thank-you screen offers the same optional Google review link
  to **every** guest regardless of rating (Google prohibits review gating)
- Dashboard `/dashboard/feedback`: new / 30-day count / 30-day average, filters (status,
  rating band, sort) in the URL, pagination (20), cards with sub-ratings, contact
  links, Mark reviewed / Archive / Mark as new
- "Private feedback" page-section toggle

**Verified**
- typecheck ✅ · lint ✅ · unit 122/122 ✅ · build ✅ · E2E 119/119 ✅
- E2E: rating required; 2-star submission with contact → thank-you with Google prompt →
  owner sees it under New → reviewed → archived; other restaurant's owner can't see it;
  unpublished restaurant has no form
- SQL (staging): anon can't read/insert; other owners can't read/update; owners can't
  edit message or spoof `reviewed_by`; stamp set by trigger

**Deferred to Phase 7**: email/in-app notification of new feedback (needs Resend), unread
badge in the sidebar.

## Phase 5 report (2026-12-01)

**Built**
- Migration `access_points_events`: `access_points` (10-char unambiguous random codes,
  QR/NFC kind, label, destination profile/menu, active flag, scan counter),
  `engagement_events` (anonymous, append-only), `record_scan()` (service role only)
- `/t/<code>`: universal QR/NFC entry; rate limited; counts the scan atomically; 302 to
  the restaurant page or menu; inactive/unknown/unpublished → "code isn't active" page;
  `no-store` so every scan is counted
- Dashboard `/dashboard/qr`: restaurant link with copy, create QR/NFC entries, live QR
  preview, PNG (1024px) + SVG downloads (authenticated, RLS-checked), copy NFC link,
  switch destination, deactivate lost tags, scan counts + last scan, NFC how-to,
  warning when the app URL isn't https (don't print dev codes)
- Anonymous engagement tracking for Phase 7 analytics: profile/menu views, review /
  directions / contact / social clicks (client beacon, `keepalive`), Wi-Fi reveals
  (server-side, via `after()`); visitor key = keyed hash of IP + user agent + date,
  rotates daily, no cookies, rate limited, only for live restaurants

**Verified**
- typecheck ✅ · lint ✅ · unit 118/118 ✅ · build ✅ · E2E 111/111 ✅
- E2E: create → download PNG (signature checked) / SVG → outsider gets 404 → guest scan
  redirects + counts → retarget to menu → deactivate shows "not active"; malformed codes
  rejected; profile view recorded with only an opaque 32-char hash
- SQL (staging): owners can't fake scan counts or insert events, can't call
  `record_scan`; other owners can't see/edit codes; anon has no access

**Follow-ups**
- Privacy page (`/privacy`) must describe the anonymous analytics — Phase 11 public site
- Before printing: production URL must be https://mooko.app (dashboard warns)

## Phase 4 report (2026-12-01)

**Built**
- Migration `menu`: menus → menu_categories → menu_items; prices as integer minor units
  (`bigint`, ≥ 0); composite FKs so a category/item can never point into another
  restaurant; column-level grants (no `restaurant_id` changes); public RLS shows only
  visible rows of live restaurants; reorder RPCs are SECURITY INVOKER (RLS applies)
- Money helpers: string-based parsing of "1,250.50" / "Rs 1,250" (no floating point),
  `Rs 1,250` formatting without trailing `.00`
- Dashboard `/dashboard/menu`: categories (add/edit/hide/delete/reorder), items (photo
  upload, price, description, category move, availability toggle, hide, reorder, delete),
  limits 50 categories / 500 items, preview link; setup checklist "Build your menu"
- Public `/b/[slug]/menu`: sticky category chips with scroll-spy, item rows with
  Cloudinary images (lazy except first rows), "Unavailable" badge, empty state; profile
  page gets a highlighted **Menu** tile; "Digital menu" page-section toggle
- Spec routes `/dashboard/menu/categories` and `/dashboard/menu/items` are served by the
  single `/dashboard/menu` editor (decision D15)

**Verified**
- typecheck ✅ · lint ✅ · unit 109/109 ✅ · build ✅ · E2E 99/99 ✅
- E2E: owner builds category + items → guest sees `Rs 650.50`, hidden item absent,
  unavailable badge after toggle, deletion removes it; manager can edit; invalid price
  rejected
- SQL (staging): cross-restaurant FK blocked, negative price blocked, anon sees only
  visible items, other owners can't edit/delete/reorder, `restaurant_id` not updatable

**Bugs found & fixed**
- Opening-hours rows overflowed by 1px at 320px
- Long "Add item to <category>" button was unreachable/cut off at 320px
- Stale `tsconfig.tsbuildinfo` hid a TS target change (target now ES2022)

## Phase 3 report (2026-12-01)

**Built**
- Migration `public_profile`: `restaurant_social_links` (public read for live restaurants),
  `restaurant_wifi` (encrypted, no anon access), `restaurant_has_wifi()`,
  `app.is_public_restaurant()`
- Public page `/b/[slug]`: cover + logo (Cloudinary-resized, responsive srcset), name,
  category/city, description, open-now badge, action tiles (Wi-Fi, Review us, Directions,
  Call, WhatsApp, Website), opening hours with today highlighted, contact, other branches,
  socials, friendly not-found; Open Graph metadata; mobile-first with safe areas
- Caching: public data `'use cache'` (hours profile) tagged by slug + restaurant id;
  every owner/admin change expires it immediately (incl. slug renames and suspensions)
- Open/closed computed client-side in the restaurant's time zone (handles past-midnight)
- Wi-Fi reveal: encrypted at rest, decrypted per request via rate-limited route
- Dashboard profile: opening hours editor, Wi-Fi, social links (URL/@handle/phone →
  canonical URL on the platform's own domain), page section toggles; "View public page"

**Verified**
- typecheck ✅ · lint ✅ · unit 86/86 ✅ · build ✅ · E2E 91/91 ✅
- E2E: visitor sees live page without login; unknown/unpublished → not available; owner
  sets Wi-Fi + hours in dashboard → anonymous visitor sees hours and reveals Wi-Fi;
  password absent from page HTML; Wi-Fi API refuses unpublished restaurants (404) and
  cross-site requests (403)
- SQL smoke (staging): anon can't read `restaurant_wifi`; plaintext rejected by
  constraint; cross-tenant social/Wi-Fi writes blocked
- DB spot-check: stored Wi-Fi password is `v1:` ciphertext only

**Bugs found & fixed**
- `APP_ENCRYPTION_KEY` in hex format was rejected → now accepts hex or base64
- Supabase session read during Next's runtime prefetch (`Date.now()` warnings) →
  `connection()` before session checks
- Test flake: fills racing hydration under parallel load → `fillStable` helper

**Known limitations**
- Unknown slugs render the not-found UI with HTTP 200 (streamed); robots `noindex` is set.
  Revisit with Phase 5 `/t/[code]` routing.
- One Wi-Fi network per restaurant in the UI (schema supports per-branch).

## Phase 2 report (2026-12-01)

**Built**
- Migrations `onboarding_and_team` (admin create restaurant → main branch + settings +
  owner invite; admin status changes; add/role/deactivate members; invite acceptance on
  sign-in; all audited) and `audit_logs_plain_ids` (fix: append-only audit rows can no
  longer block user/restaurant deletion)
- Invite model: server ensures an invite-only account exists → DB RPC enforces who may
  add whom (owners: anyone; managers: staff only, which is V2) → membership activates on
  the invitee's first email-code sign-in. Without Resend, UI shows a shareable sign-in
  link instead of claiming an email was sent
- Dashboard shell: desktop sidebar, mobile drawer, restaurant switcher (HttpOnly cookie,
  re-validated every request), role-filtered nav (only built pages listed)
- Pages: overview (real setup checklist + status), restaurant profile (Cloudinary
  signed logo/cover upload, slug, category, contact, Google links, publish toggle),
  branches (add/edit/deactivate; main branch protected), team (invite, role, remove/
  restore access with confirm; managers read-only)
- Super Admin: hidden (404) for non-admins, TOTP MFA enrol/verify gate (AAL2), restaurant
  list with approve/suspend/reactivate/archive, create restaurant + invite owner
- `pnpm admin:grant <email>` bootstrap script for the first Super Admin

**Verified**
- typecheck ✅ · lint ✅ · unit 41/41 ✅ · build ✅ · E2E 75/75 ✅ (4 viewports, real
  sign-in via `/auth/callback`, owner/manager/outsider roles, cross-tenant isolation,
  upload-signing authorisation, no horizontal overflow)
- `supabase/tests/rpc_team_smoke.sql` on staging: MFA required for admin RPCs, invited
  owner powerless until sign-in, managers can't touch owners, last owner protected,
  anon blocked — all pass
- Security advisor: only intentional findings (documented in SECURITY_MODEL §10a)

**Bugs found & fixed during the phase**
- Login form inside a Suspense fallback lost typed input on stream swap
- Audit FK `on delete set null` conflicted with append-only trigger

**Not verified yet**
- Super Admin MFA flow end-to-end in a browser (needs a real authenticator; run
  `pnpm admin:grant you@…`, sign in, scan QR)
- Real email delivery (Resend not configured)

## Phase 1 report (2026-12-01)

**Built**
- Next.js 16.4 (App Router, Cache Components, Turbopack), React 19.3, TS strict, Tailwind 4,
  shadcn/ui (Radix), brand theme (light-only), Inter + Plus Jakarta Sans, safe-area utilities
- Supabase: migrations `foundation` + `consolidate_select_policies` applied to staging —
  profiles (auto-created from auth.users), platform roles, business categories (seeded),
  restaurants, branches, members (+ last-owner guard), member_branches, settings,
  append-only audit log, Postgres rate limiter, SECURITY DEFINER auth helpers in private
  `app` schema, least-privilege grants + RLS on every table
- `@supabase/ssr` clients (server / browser / cookieless public / service-role admin),
  `src/proxy.ts` session refresh + optimistic route guard, `getSessionUser` DAL
- Auth: email one-time code (invite-only, no account enumeration, rate limited),
  `/login`, `/auth/verify`, `/auth/callback` (PKCE + token-hash links), `/forgot-password`,
  sign out; `/dashboard` landing with real memberships; `/`, `/contact`
- Baseline security headers; env validation (Zod)

**Verified**
- `pnpm typecheck` ✅ · `pnpm lint` ✅ · `pnpm test` 41/41 ✅ · `pnpm build` ✅ ·
  `pnpm test:e2e` 36/36 ✅ (320–1440px, no horizontal overflow)
- RLS smoke test on live staging (`supabase/tests/rls_foundation_smoke.sql`): anon isolation,
  cross-tenant read/write blocked, no self-grant of super_admin, status column locked,
  last-owner protection, rate limiter — all pass, fully rolled back
- Supabase security advisor: clean (only expected info on private `app.rate_limits`)

**Not yet verified — needs owner action**
- End-to-end real sign-in (email delivery): requires the Auth email template + URL config
  below, and an invited user (Phase 2 creates invites / first super admin)

**Owner actions**
1. Supabase → Authentication → URL Configuration: Site URL `http://localhost:3000`;
   add redirect URL `http://localhost:3000/auth/callback`
2. Supabase → Authentication → Email Templates → *Magic Link*: include the code, e.g.
   `<p>Your Mooko sign-in code: <strong>{{ .Token }}</strong></p>` (keep the link too)
3. Put the **service_role / secret key** in `.env.local` (not `.env.example`) — needed for
   rate limiting and Phase 2 invites
4. Default Supabase email sender is heavily rate-limited; configure Resend SMTP before
   real testing (Phase 2)
