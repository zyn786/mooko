# Mooko marketing website: full spec

Single source of truth for **mooko.app** (landing page) and **/pricing**.
Owner brief: 2026-12-10, **revision 4 ("Direction B: editorial")**. Where rev 4 below differs from the rev 3 sections further down, rev 4 wins.
Status: implemented on the landing page. Items marked **TODO(owner)** need input from the owner.

---

## 0. Revision 4: Direction B, editorial (current)

Editorial, two26.studio-style page: very large type against small labels, hairlines, generous space, one accent (lime), restrained motion. Styles: `src/components/marketing/editorial.css` (`ed-*` classes, loaded by `MarketingShell`); hero phone loop: `hero-phone.css`.

**Tokens:** canvas #F7F7F5 · surface #FFF · ink #111 · muted #6B6B6B · lime #C7F36B (lime cards: gradient #D6FA66 → #C7F36B) · tint #F3F8E4 · olive text on lime/tint #33401A / #55604A · dark #111 → #181818 → #1F1F1F. Cards: white, 28px radius (22px on phones), 1px black/6% ring, shadow `0 12px 32px -16px rgb(17 17 17/.12)`. Label: 13px semibold muted with a 6px lime dot. H2: clamp(40px, 5vw, 64px), 800, line-height 1.02, tracking -0.04em. Container 1152px; side padding 32 / 28 (≤1024) / 20 (≤640). Section padding 96 / 80 (≤900) / 64 (≤640).

**Order and backgrounds:** header → hero (canvas) → ticker (white) → founder (canvas) → why Mooko (white) → how it works (tint) → guest page `#features` (canvas) → private feedback (white) → owner dashboard (dark) → pricing `#pricing` (canvas) → FAQ `#faq` (white) → closing `#get-started` (lime) → footer (white).

**Owner changes during the build (2026-12-10):**
- Hero label row ("Your café, one tap away" / "Built for Pakistan · Prices in PKR") removed.
- Trust row: "Set up in an afternoon" removed. It now reads No app for guests · No credit card · Built for Pakistan. It wraps as one row; on phones it is smaller (13px, 16px check discs).
- Hero phone loop does **not** pause on hover (a pause read as "stuck"). It is static under reduced motion.
- Hero phone menu page mirrors the real menu page on phones: dark header with search, category chips, a Featured strip, then one grouped white card per category (text left, 76px photo right, inset hairlines). The list scrolls in two flicks (Featured → Drinks).

**Sections (summary):**
1. **Header:** sticky, canvas at 96%, hairline. Nav links hide ≤760px (menu sheet instead). Sign in hides ≤640px.
2. **Hero:** H1 "One tap. / Everything / connected." (lines rise from a mask, then a lime highlighter draws under "connected."). Sentence, then CTAs: Start free trial (lime) and Try the live demo (only if `LIVE_DEMO_URL` is set), plus "No credit card · Cancel anytime". Then the trust row. The phone sits on one soft lime glow.
3. **Hero phone:** aria-hidden, live-coded copy of `/b/[slug]` at a 390px design width scaled by 0.805 in a 320px frame. 16s loop: intro → Wi-Fi tap → Wi-Fi sheet and "Password copied" toast → "Explore the menu" tap → menu page slides in, scrolls, slides out.
4. **Ticker:** one row, 44px (30px ≤760) words with lime dots; 45s loop; pauses on hover; static under reduced motion.
5. **Founder:** "Why I built Mooko", lime quote mark, the owner's vision quote (2026-12-10: "I built Mooko to make dining more connected, convenient, and rewarding. … Mooko brings guests and restaurants closer, one tap at a time.") with a highlighter on "one tap at a time.", ZJ tile, then "Zyn Jafri / Founder of Mooko" (`FOUNDER` in `config/site.ts`).
6. **Why Mooko:** three hairline rows (index · problem · fix pill). Hover (pointer devices only) shows a lime panel and the content glides 10px.
7. **How it works:** sticky step list on desktop; the active step follows the panel crossing the viewport middle (IntersectionObserver). The three visuals rise in once. ≤900px: no sticky, and each panel has its own header.
8. **Guest page bento:** digital menu (black, working tabs), Wi-Fi (lime, a working Copy password that copies a sample password and shows "Password copied" only on success), directions (stylised map), opening hours (pulsing Open now).
9. **Private feedback:** inbox mockup and two points. Text comes first ≤900px.
10. **Owner dashboard:** analytics browser mockup (bars grow in), live-sync strip, and a 3×2 hairline feature grid.
11. **Pricing:** DB plan cards with 4 limit rows. ≤1024px they become a scroll-snap carousel. Then the "Every plan includes" line and the "Try it free for 30 days." band.
12. **FAQ:** six rows; the + toggle rotates to × and fills lime.
13. **Closing:** flat lime, giant H2, black CTA, and three cards (WhatsApp, email, "No setup fee / Cancel anytime"). The "no contracts" claim was dropped by the owner on 2026-12-11.
14. **Footer:** logo, tagline, Product/Company/Legal columns (Company includes Updates), copyright, and the giant static logo with its bottom half cropped by the page edge; ≤1024px it runs edge to edge (.ed-foot-logo). No WhatsApp/email line.
15. **Mobile sticky bar** (≤640px, home only): floating pill 12px from the bottom with Start free trial and a WhatsApp-glyph button. It appears after the hero and hides over the footer.

**Owner changes 2026-12-10:**
- Tablet (≤1024): the hero stays two columns down to 861px and is centred below that. Pricing shows 3 cards down to 861px and becomes a carousel below. Dashboard feature titles sit on one line.
- Founder quote: "I built Mooko to bring restaurants and guests closer…one tap at a time." The visible label was removed (sr-only h2). The quote mentions loyalty and repeat visits, which are V2 features; the owner chose this wording.
- Hero (2026-12-11): the lead line was removed. Under the H1 sits a physics tag pile (`FeaturePile`, after Framer's PhysicsTagPile): 8 feature tags in a box exactly as wide as "connected." (both sized from one `--h1fs` variable, width 5.245em) with no card and no shadows. It loads as a static resting pile with no drop-in. matter-js (dependency, dynamically imported when in view) takes over each tag in place, asleep. Tags can be dragged and thrown, stay locked inside the box (ceiling and walls, speed cap, containment), and self-right past ~50°. The loop stops when asleep or off-screen; reduced motion stays static. It replaced the earlier feature wheel. Above the H1 is a lime badge, "QR + NFC for cafés and restaurants". The NFC waves over the "p" are green only and pulse in turn. The hero phone opener is a black curtain: "Welcome to", the name and the lime bar fade up, then the curtain lifts off the top while the page blocks rise in; it closes from the bottom at loop end. The footer logo runs edge to edge at every width. The hero CTA reads "Start 30-day free trial", the same phrase as everywhere else (UX audit Step 10). The founder quote was rewritten by the owner on 2026-12-11 (Wi-Fi password / feel heard); it no longer mentions loyalty. The founder quote stays on the light canvas and uses the full container width (max 1160px). On desktop (≥861) the hero fills the first screen: min-height 100svh minus the header, headline capped by viewport height, phone preview zoomed down on short screens.
- Hero: the trust row was removed and the H1 is centred ≤640px. NFC waves sit just right of and above the "p" of "tap", tilted so the smallest arc faces the p. They emit on load, then flicker inner→outer (static under reduced motion). The dotted connection line was removed. The phone has the caption "Real guest page preview · sample café".
- Site intro (`site-intro.tsx`): first visit per session only, skipped under reduced motion. About 2.8s in all. The logo rises out of a mask, a tagline and a 00→100 counter run with a lime progress hairline, then a two-layer wipe (black, then lime) reveals the page. Hero animations wait for it (start at 2.45s). The overlay never blocks input.
- Header: links follow the page order (How it works, Features, Pricing → /#pricing, FAQ, Updates → dialog, Contact → dialog) in a hairline pill, from 1180px (the menu button covers below that; header buttons never wrap). The section in view is a black pill with a lime dot; feedback and dashboard count as Features. Then a black "Get started" pill with a lime arrow. Sign in is hidden ≤640px.
- Mobile menu: full-screen black sheet with the white/lime logo (`Logo onDark`), numbered links including Updates, CTAs and a WhatsApp row.
- Updates: a dialog (`UpdatesSheet`), not a page. Every "Updates" link is `#updates` and `/updates` 308-redirects to `/#updates`. It shows a timeline of entries from `src/config/updates.ts`.
- Section labels became hairline pills. The bento menu card shows 4 compact rows on phones.
- Contact sheet: "Talk to us." title with a reply-time pill, WhatsApp and email quick cards, then the form in a white card.
- `/register` and `/login` share `AuthShell`: a lime brand panel ≥1024px (logo on a black pill, 3 true points), the form on canvas, "Back to site", and a Step 1 of 2 bar on register. Form logic is unchanged.
- Page transition (`src/components/page-transition*.tsx`, mounted in the root layout): when you click a link between public pages, a black layer rises while Mooko's two lime rings trace (at least 750ms), then it lifts off the new page. Plain `<a>` full loads use a sessionStorage flag so the next page starts covered. Off inside the app, guest pages, new-tab clicks and reduced motion. The home intro logo is now static and is skipped when arriving through a transition.
- White logo files: `public/logo/logo-white.svg` and `logo-white-static.svg`.

**Sample images (2026-12-11):** flat SVG illustrations in `/public/marketing/` (owner: "put any images or use SVGs"): `cover.svg`, `logo.svg` (lantern mark, phone header + map pin) and `dish-*.svg` for all 6 dishes (`SampleDish.photo` is a path). Swap in real photos by changing the paths in `sample.ts`. **Hero phone opener (2026-12-11):** lime screen (not black) with a "Table 4" QR/NFC card, a fingertip tap and wave ripple, "Welcome to Lantern Lane Café" and a filling bar; it then shrinks into the lime "Explore the menu" card and melts into it.

---

## 1. Product in one paragraph

Mooko gives cafés and restaurants one mobile page behind a QR code or NFC tap. The page holds the menu, Wi-Fi, directions, opening hours, a Google review button and private guest feedback. Owners get a dashboard with a menu editor, analytics, QR/NFC codes and team access. Market: Pakistan. Prices in PKR. 30-day free trial, no credit card.

**Tagline:** One tap. Everything connected. (`TAGLINE` in `src/config/site.ts`)

**Tone:** professional, restrained B2B SaaS.
- Confident, precise, aligned grids.
- Lucide icons only.
- No emoji, no exclamation marks, no gimmicks.
- Headings in sentence case.

---

## 2. Facts sheet (only use these; never invent)

| Topic | Fact |
|---|---|
| Trial | 30 days, everything included, no credit card |
| Payment | Bank transfer or mobile wallet in PKR. The owner uploads the receipt in Billing and it is verified, usually within one working day |
| Late payment | 7-day grace period, the page keeps working |
| Setup fee | None. Cancel anytime |
| Guest app | None needed. Opens in any phone browser |
| Hardware | None. QR prints on any printer; any standard NFC sticker works |
| Feedback | Private, never published. Every guest sees the same optional Google review button, whatever they rated (no review gating) |
| Feedback form | "How was your visit?"; 1–5 stars; highlights **Food, Service, Vibe, Space**; note "Note for the team (optional)"; guest name and phone required |
| Feedback inbox | Each entry has WhatsApp and Call buttons |
| Analytics | 7 / 30 / 90 day ranges. Visitors, QR & NFC scans, Menu views, Wi-Fi shown, Google review taps. Top code by scans |
| Menu | Search, categories, photos, discounts (compare-at price), sold out, hidden, featured |
| Roles | Owner (everything incl. billing), Manager (menu, page, codes, feedback, team), Staff (sold out + read-only feedback, optional branch scope) |
| Live preview | Desktop-only phone preview while editing the profile and menu |
| Limit reached | Can't add more of that item; nothing is hidden or switched off; warning shown at 80% |

### Plans (from the `plans` table, staging; the DB is the source)

| | Starter | **Growth** (highlighted) | Chain |
|---|---|---|---|
| Price | PKR 1,499 / month | PKR 2,999 / month | Custom (contact us) |
| Branches | 1 | 3 | As many as needed |
| Menu items | 50 | 150 | Agreed with you |
| Team members | 5 | 15 | Agreed with you |
| QR/NFC codes | 15 | 50 | Agreed with you |

Line under the cards, shown once: **Every plan includes:** your restaurant page, digital menu with photos, Wi-Fi, location and hours, private guest feedback, print-ready QR table cards.

### Contact

- WhatsApp **+92 324 9294234** (`SUPPORT_WHATSAPP_URL`)
- Email **support@mooko.app** (`SUPPORT_EMAIL`)

---

## 3. Design system

### Palette

| Token | Hex | Use |
|---|---|---|
| Canvas | #F7F7F5 | Default page background |
| Surface | #FFFFFF | Cards, alternate sections |
| Ink | #111111 | Text, icon tiles, selected chips |
| Lime | #C7F36B | Main CTA, live states ("Open now", discounts), key numbers in the dark section, final CTA band. At most 1–2 per screen |
| Tint | #F3F8E4 | How it works band only |
| Muted text | #6B6B6B | Body secondary |
| Dark elevation | #111 → #181818 → #1F1F1F | Owner dashboard section only |

### Surfaces

- **Cards:** white; `rounded-3xl` (large) or `rounded-2xl` (small); 1px ring at black/6%; soft layered shadow `0 1px 2px rgb(17 17 17/.04), 0 12px 32px -16px rgb(17 17 17/.12)`.
- **Dark cards:** `#181818` with a 1px white/8 ring and a faint top highlight `inset 0 1px 0 rgb(255 255 255/.06)`. Inner rows are `#1F1F1F`.
- **Never use:** thick outlines, hard offset shadows, dots, grids, hatching, floating shapes, giant decorative numbers, backdrop blur.

### Signature pieces (same everywhere)

1. Black header bar with a lime monogram tile (guest page mockups).
2. Black rounded icon tiles with a lime glyph.
3. Pill chips: selected is black with lime text; unselected is white with a ring.
4. Segmented controls (7 / 30 / 90 days; hero tabs).
5. White list rows (`rounded-2xl`, ring).
6. A lime "live" pill with a black dot ("Open now").
7. Tabular numbers for every price and stat.

### Type

- **Headings:** Plus Jakarta Sans, extrabold, sentence case.
- **Body:** Inter, 16px or larger. Nothing under 12px in real content.
- **Hero:** very large stacked headline against small labels, for strong scale contrast.
- **Copy limits:** headlines under 10 words; descriptions under 20.

### Layout and rhythm

- 12-column grid, max width 1152px (`max-w-6xl`).
- Every section: eyebrow, headline, one line of copy, then content.
- Section padding: 64px on mobile, 96px on desktop (`py-16 lg:py-24`).
- Backgrounds: one idea per section, never stacked.
- Only two device frames on the site: a **phone** for the guest page and a minimal **browser window** for the dashboard.
- Alternate text and visual left and right.

### Motion

- Scroll reveal: 12px fade-up, once only (`.reveal-once` + `RevealOnce`).
- Hover lift: at most 2px, 200ms.
- No idle loops, except the ticker, which is slow and pauses on hover.
- `prefers-reduced-motion`: everything is static and nothing stays hidden.

---

## 4. Sample data (all mockups)

No real businesses, ratings, review counts or customer stats used as proof. Caffé Praha and its screenshot are removed everywhere.

- **Café:** Lantern Lane Café (monogram LL), Café, Lahore
- **Address:** 12 Garden Road, Lahore
- **Hours:** 9 AM – 11 PM, shown with the "Open now" live pill
- **Wi-Fi:** LanternLane-Guest
- **Categories:** Breakfast, Mains, Drinks
- **Photos:** neutral photo tiles with a Lucide glyph (no emoji)

| Dish | Note | Price (PKR) |
|---|---|---|
| Masala Omelette Toast | Two eggs, green chilli, sourdough | 850 |
| Chicken Tikka Sandwich | Mint mayo, pickled onion | 1,150 |
| Garden Caesar Salad | Romaine, parmesan, croutons | **1,248** ~~1,560~~ −20% |
| Chicken Corn Soup | Slow-cooked, white pepper | 690, **Sold out** |
| Iced Spanish Latte | Double shot, condensed milk | 790 |
| Karak Chai | Cardamom, slow-brewed | 350 |

Dashboard numbers are labelled "Sample data for a fictional café": Visitors 1,284 · Scans 932 · Menu views 1,047 · Wi-Fi shown 418.

Code: `src/components/marketing/sample.ts`.

**Live demo:** `LIVE_DEMO_URL` in `src/config/site.ts`. **TODO(owner): fill in.** While it is `null`, every demo button and the demo card are hidden.

---

## 5. Global elements

### Header (sticky, canvas background, 1px bottom border)

`Logo (eager, static)` · **Features** · **Pricing** · **FAQ** · **Contact** · `Sign in` · `Get started` (black pill)

- **Features** → `/#features`; scroll-spy active state on the home page.
- **Pricing** → `/pricing`; active state on that page (black pill, lime text, `aria-current="page"`).
- **FAQ** → `/#faq`.
- **Contact** → `#contact`; opens the contact panel on any page.
- **Mobile:** menu button opens a right sheet with the same links, Register and Sign in.

### Contact panel (replaces the Contact section)

- Full screen on mobile; right-side sheet (max 448px) on desktop.
- Contents:
  - Title "Talk to us".
  - "Questions before you start? We usually reply the same day."
  - WhatsApp row.
  - Email row.
  - "Or send a message", a 4-field form: Your name · Email · Restaurant (optional) · How can we help?
- Behaviour:
  - Esc closes; focus is trapped and returns on close (Radix Dialog).
  - Opens on the `#contact` hash. The hash is cleared on close.
  - Old `/contact` links redirect to `/#contact`.
- Success state: black icon tile with a lime check, then "Thanks, we got your message."

Files: `contact-sheet.tsx`, `features/marketing/contact-form.tsx`.

### Mobile sticky bar (home only, < 768px)

- Appears after the hero scrolls away and hides while the footer is in view.
- Contents: **Start free trial** (lime, full width) plus a WhatsApp icon button (black, lime glyph).

File: `sticky-cta.tsx`.

### Footer (white)

- Logo, tagline line, **WhatsApp support: +92 324 9294234**, and **support@mooko.app** next to it.
- Columns:
  - **Product:** How it works · Guest page · Owner dashboard · Pricing · Install the app
  - **Company:** FAQ · Contact · Register your restaurant · Restaurant sign in
  - **Legal:** Privacy Policy · Terms of Service
- Bottom line: © Mooko · Made for cafés and restaurants in Pakistan.

---

## 6. Landing page (`/`): 9 sections plus one band

Background order: canvas → (ticker) → white → tint → canvas → white → **dark** → canvas → white → **lime**.

### 1. Hero (`#hero`, canvas, one soft lime radial glow behind the phone)

- **Eyebrow:** QR and NFC guest pages for cafés and restaurants
- **H1 (stacked, 2–3 lines, very large):** One tap. / Everything / connected.
- **Sentence:** Menu, Wi-Fi, directions, opening hours, Google reviews and private feedback, on one page.
- **CTAs:** `Start free trial →` (lime) · `Try the live demo` (outline, only if `LIVE_DEMO_URL` is set)
- **Next to the CTAs:** No credit card · Cancel anytime
- **Trust strip:** ✓ No app for guests · ✓ No credit card · ✓ Set up in an afternoon · ✓ Built for Pakistan
- **Demo card:**
  - Label "Demo"; "Lantern Lane Café".
  - Desktop: QR code with "Scan with your phone to open the guest page."
  - Mobile: an `Open demo ↗` button instead.
  - Hidden until `LIVE_DEMO_URL` is set.
- **Visual:** interactive phone with a segmented control **Menu | Wi-Fi | Feedback** (WAI-ARIA tabs, arrow keys). All three screens are live-coded:
  - **Menu:** black header with the LL tile, search, chips, dish rows (discount, sold out).
  - **Wi-Fi:** network name, hidden password, `Copy password`.
  - **Feedback:** stars, Food/Service/Vibe/Space chips, note, `Send private feedback`, and a Google review row.
- **Optional later:** a muted looping demo video inside the phone frame.
  - Under 1.5 MB, with a poster and a separate mobile source.
  - Static under reduced motion.
  - Never a full-bleed background.

### Band: ticker (thin, full width, under the hero)

`Menu · Wi-Fi · Directions · Hours · Google reviews · Private feedback · QR · NFC`

- Slow loop; pauses on hover.
- Static under reduced motion.
- `aria-hidden`.
- Muted text between hairline borders.

### 2. Problem triad (white)

- **Eyebrow:** Why Mooko
- **H2:** Small moments that cost you guests.
- **Line:** Three things every café owner knows.

Three equal columns, each with an icon tile and a two-line statement (no statistics):

| Icon | Statement |
|---|---|
| Wifi | Guests ask staff for the Wi-Fi. / Every table, every shift. |
| MessageCircleOff | Unhappy guests stay quiet. / Then they tell the internet. |
| FileX | Printed menus go out of date. / Prices change, paper doesn't. |

### 3. How it works (`#how-it-works`, pale lime tint band)

- **Eyebrow:** How it works
- **H2:** Live in an afternoon.
- **Line:** No hardware to buy and nothing for guests to install.

Steps (white cards, black number disc with lime numerals):
1. **Register.** Two minutes. Your page goes live with a 30-day free trial.
2. **Add your menu and details.** Logo, dishes, opening hours, Wi-Fi and links.
3. **Place your codes.** Print QR table cards or write any NFC sticker.

Strip, one card with 3 rows:

| Without Mooko | With Mooko |
|---|---|
| ✕ Guests ask staff for the Wi-Fi password | ✓ Wi-Fi in one tap |
| ✕ Printed menus go out of date | ✓ Change a dish once, it updates everywhere |
| ✕ Unhappy guests leave without a word | ✓ They tell you privately first |

### 4. Guest page (`#features`, canvas): mosaic of 4 cards

- **Eyebrow:** Guest page
- **H2:** Everything a guest reaches for.
- **Line:** One page in their phone's browser. Nothing to install.

Mixed-size mosaic: one large card, two medium, one wide. Each card holds real product UI.
- **Large, Digital menu:** "Search, categories, photos, discounts and sold-out labels." Chips plus all 6 sample dishes (discount and sold-out visible).
- **Medium, Wi-Fi in one tap:** "Network name and a one-tap copy of the password." Network row with `Copy password`.
- **Medium, Directions and contact:** "Open in Maps, call or WhatsApp, one tap each." Address plus Maps / Call / WhatsApp pills.
- **Wide, Opening hours:** "Today's hours and a live open or closed status." `● Open now` lime pill and "Today 9 AM – 11 PM".

### 5. Private feedback (`#feedback`, white)

- **Eyebrow:** Private feedback
- **H2:** Hear it before the internet does.
- **Line:** Guests rate, pick what stood out and leave a note. Only your team reads it.
- **Visual (left):** feedback inbox entry with a "New" chip, 3/5 stars, selected chips Service and Space, "Guest name and phone number included", and `WhatsApp` / `Call` buttons.
- **Text (right):**
  - **Reply the same day.** Each note includes the guest's name and number, for WhatsApp or a call.
  - **Every guest sees your Google review button.** Whatever they rated. We never filter who is asked.

### 6. Owner dashboard (`#dashboard`, **the only dark section**)

- **Eyebrow (lime):** Owner dashboard
- **H2:** Run it from one calm dashboard.
- **Line:** See what guests use, update the menu, print codes and bring your team in.
- **Browser-window mockup** (`mooko.app/dashboard/analytics`):
  - Analytics header and a 7 / 30 / 90 days segmented control (30 selected).
  - 4 KPI tiles with lime tabular numbers.
  - A 7-bar chart with one lime bar.
  - "Sample data for a fictional café".
- **Live sync visual:**
  - Dashboard row "Chicken Corn Soup" with the Sold out switch ON.
  - Arrow to the guest phone row, which shows the **Sold out** label.
  - Caption: "Mark a dish sold out. Guests see it the next time the menu loads."
- **3×2 grid of simple blocks.** Each has a two-line title and one sentence; lime used only for icons.

| Title | Sentence |
|---|---|
| Menu / editor | Mark dishes sold out, hidden or featured in a tap. |
| QR & NFC / codes | One per table, counter or door. See which is scanned most. |
| Feedback / inbox | Every note with the guest's name and number. Reply on WhatsApp. |
| Analytics | Visitors, scans, menu views, Wi-Fi and review taps over 7, 30 or 90 days. |
| Team / & branches | Owners, managers and staff, each with the right access. |
| Live / preview | See your guest page update as you edit. |

### 7. Pricing (`#pricing`, canvas) plus the mid-page CTA

- **Eyebrow:** Pricing
- **H2:** Simple plans in PKR.
- **Line:** Every plan starts with a 30-day free trial. No setup fee, cancel anytime.
- **Cards:**
  - Three compact cards: Starter, **Growth** (black card, "Most popular" chip), Chain.
  - Each shows only the differing limits (branches, menu items, team members, QR/NFC codes), price and per-branch hint.
  - CTAs: `Start free trial` on Starter and Growth; `Contact us` on Chain, which opens the contact panel.
- **"Every plan includes:"** line, shown once.
- **Link:** Compare plans and billing → `/pricing`
- **Mid-page CTA band** (next to the pricing cards, white card):
  - "Try it free for 30 days."
  - `Start free trial` (lime) and `Ask on WhatsApp`.
  - Objection line beside it: **No credit card · Cancel anytime**.

### 8. FAQ (`#faq`, white, 6 questions)

- **Eyebrow:** FAQ
- **H2:** Questions owners ask.
- **Line:** Short answers. Anything else, ask us on WhatsApp.

1. **Do guests need an app?** No. Your page opens in any phone browser.
2. **Do I need special hardware?** No. QR codes print on any printer, and any standard NFC sticker works.
3. **Is feedback published?** No. It goes only to you. Every guest sees the same optional Google review button.
4. **How do I pay?** By bank transfer or mobile wallet, in PKR. Upload the receipt in Billing; we verify it, usually within one working day.
5. **What happens after the free trial?** Choose a plan before the 30 days end to stay online. Late payments get a 7-day grace period.
6. **Can my staff use it?** Yes. Staff can mark dishes sold out and read feedback, and nothing else.

### 9. Closing CTA and founder note (`#get-started`, flat lime, no ornaments)

- **Eyebrow:** Get started
- **H2:** Your guest page, live today.
- **Line:** 30-day free trial, no credit card. Questions first? Message us.
- **CTA:** `Start free trial →` (black button on lime); WhatsApp and email links below it.
- **Founder note**, in the owner's own words (brief #1):
  > I'm an introvert. I couldn't tell a restaurant the food was bad, or even ask for the Wi-Fi.
  > Mooko lets guests say it with a tap.
- **Signature:** photo, name, "Founder, Mooko". **TODO(owner):** set `FOUNDER = { name, photo }` in `src/config/site.ts` and add the photo at `/public/marketing/founder.jpg`.

Then the footer.

**Removed from the landing page:**
- "Guests tap / Owners see" summary
- About card and principles
- Separate Contact section
- Separate Analytics section
- "Menu of 100+ dishes" line
- Caffé Praha screenshot and data
- Decorative index numbers, patterns, bordered tint boxes

---

## 7. `/pricing` page

Same header (Pricing active) and footer.

1. **Intro:**
   - Eyebrow "Pricing".
   - H1 "Simple plans. No surprises."
   - Line "Every plan includes the full guest page. Plans differ by branches, menu items, team members and QR/NFC codes."
2. **Plan cards:** the same component as the home page, limits only, plus the "Every plan includes" line.
3. **Soft note** (tint background, no border, no café reference): *Menu of 100+ dishes? Growth fits up to 150 menu items.*
   - Plan name and limit come from the DB: the cheapest priced plan with ≥ 100 menu items.
4. **How billing works.** One merged block that replaces the 3-step explainer plus the "How does invoicing work?" FAQ:
   1. **Sign up and go live.** Your page is live straight away with a 30-day free trial. No card needed.
   2. **Choose your plan.** Pick Starter or Growth in Billing when you're ready. Chain is priced with you and invoiced by our team.
   3. **Pay and upload the receipt.** Billed monthly in PKR by bank transfer or mobile wallet. Billing shows the exact amount and our details. Verified, usually within one working day.
   - Footer line: No setup fee · Cancel anytime · 7-day grace period on late payments.
5. **Questions** (3; the invoicing question is merged into step 4):
   - **What happens when I reach a limit?** You can't add more of that item until you upgrade or remove one. Nothing already live is hidden or switched off. You'll see a heads-up at 80%.
   - **Can I switch plans?** Yes, any time from Billing. Upgrades apply once payment is verified. Moving down never removes anything; you just can't add more until you're under the limit.
   - **What happens after the free trial?** Your 30-day trial includes everything. Choose a plan before it ends to stay online. Late payments get a 7-day grace period.
6. **Closing band:**
   - White card with `{TAGLINE}` and "30-day free trial, no credit card."
   - `Register your restaurant` (lime) and `Ask on WhatsApp`.

---

## 8. Quality bar and checks

- **Accessibility:**
  - AA contrast; muted text stays opaque (no faded text left behind by reveals).
  - Visible focus rings on every interactive element.
  - Mockups are `aria-hidden`; the tabs and the contact panel are fully keyboard-operable.
- **Motion:**
  - Hover lift ≤ 2px over 200ms.
  - Everything respects `prefers-reduced-motion`.
  - Ticker pauses on hover.
- **Performance:**
  - Hero is live-coded with no image, so the LCP is text.
  - Logo eager; any image has a trimmed `sizes` / srcset.
  - Lighthouse 90+ in all four categories. SEO reads 66 locally only because non-production `robots.ts` blocks crawling.
- **Responsive:**
  - Mobile first. Check **390, 768, 1440**.
  - 0px horizontal overflow; also check 320px.
  - Floating decorative chips hidden on mobile.
- **Rules:**
  - Each new element takes space from something else; no extra sections.
  - Nothing repeats another section.
  - Keep `pnpm typecheck`, `pnpm lint` and `pnpm build` green.

---

## 9. File map

| File | Role |
|---|---|
| `src/app/page.tsx` | Landing page: section order, `RevealOnce`, `StickyCta` |
| `src/app/pricing/page.tsx` | /pricing |
| `src/components/marketing/home.tsx` | Landing sections |
| `src/components/marketing/product-ui.tsx` | Live-coded product UI: IconTile, Chip, LivePill, PhotoTile, GuestHeader, PhoneFrame, BrowserFrame, MenuRow, guest screens |
| `src/components/marketing/hero-phone.tsx` | Tabbed hero phone (client) |
| `src/components/marketing/sample.ts` | Sample café and dishes |
| `src/components/marketing/sections.tsx` | PlanCards, BillingExplainer, PricingFaq |
| `src/components/marketing/blocks.tsx` | `CARD`, `LIME_CTA`, MarketingShell, PageIntro, CtaBand |
| `src/components/marketing/site-header.tsx` | Header links and footer |
| `src/components/marketing/section-nav.tsx` | Desktop nav, scroll-spy and page active state |
| `src/components/marketing/contact-sheet.tsx` | Contact panel |
| `src/components/marketing/sticky-cta.tsx` | Mobile sticky bar |
| `src/components/marketing/reveal-once.tsx` | 12px fade-up, once |
| `src/config/site.ts` | `TAGLINE`, `LIVE_DEMO_URL`, `FOUNDER`, support contacts |

## 10. Owner TODOs

1. `LIVE_DEMO_URL`: the demo guest page URL. Ideally a demo restaurant set up with the sample café data.
2. `FOUNDER`: name and square photo.
3. Optional: a hero phone demo video (< 1.5 MB, poster, mobile source).
4. Confirm the sample café name "Lantern Lane Café" is acceptable. It is invented; check there is no local trademark clash.
