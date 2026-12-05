# Design review (2026-12-05)

Branch `production-readiness`. Brand: black `#111111`, lime `#C7F36B`, white, background `#F8F9F6`, border
`#E8EAE5`, muted text `#70756D`; headings Plus Jakarta Sans, body Inter. Each change below was shown to the
owner (screenshots or mock-ups) before or right after it was built, and adjusted on their feedback.

## Principles applied

1. **Black, lime and white carry the hierarchy.**
   - Black is used for primary actions, the active nav item, and summary strips (Home header, Feedback summary).
   - Lime marks "good / live / selected" (Live badge, high ratings, active tab pill, Featured).
   - Amber is kept for "needs attention" (sold out, unread).
2. **One primary action per view.** Secondary actions sit in a `⋯` menu instead of rows of icon buttons.
3. **Phones first.**
   - Main actions are reachable by thumb: the floating "Add item" button, and sticky dialog footers with
     Cancel and Save side by side.
   - Nothing scrolls sideways at 320 px or at 200 % text.
4. **No decoration that costs speed or motion comfort.**
   - The only animation is the entrance `rise`, plus press feedback.
   - Both turn off under reduced motion. Blur turns off under reduced transparency.

## What changed, by area

### Navigation (Phase 1)

- The sidebar went from 9 items in 6 groups to 6 items: Home, Menu, QR & NFC, Feedback, Analytics, Settings.
- The phone tab bar has 5 tabs; Analytics, Settings, the restaurant switcher and sign-out sit under "More".
- A new Settings hub links Profile, Branches, Team, Notifications, Subscription, Account and Security.
- The "More" sheet on phones has no X: tapping outside or swiping closes it (owner request).

### Home

- The black header strip shows:
  - the logo (links to the profile)
  - the restaurant name, which opens the public page
  - a Live badge, the address, and a compact web-address pill with a copy button
- The last-7-days stats moved into the strip: Visitors, Scans, Menu views, Feedbacks. They show 2 × 2 on phones
  and 4 across on wider screens, with a "Full analytics" link.

### Live preview

- On wide desktop screens, Home and Menu show the real public page in an iPhone 17-sized frame, beside a QR plus
  address bar card.
- On the Menu page, the frame shows the guest menu. If the menu section is turned off, it falls back to the
  profile page.
- The frame is view-only, so it can't navigate the dashboard away.

### Menu editor

- **Layout: a guided list.**
  - A one-line summary sits at the top.
  - A pinned toolbar holds search plus category chips that jump to each category.
  - Each category card has Edit plus a `⋯` menu (move up/down, delete).
  - A dashed "Add item" button ends each category. On phones, a floating "Add item" button sits above the tab bar.
- **Item rows:**
  - 64–80 px thumbnail, then name and price on one line.
  - Badges underneath: Featured (lime), Sold out (amber), Hidden (black), "N sizes", and a details line.
  - Controls: an availability switch, Edit, and a `⋯` menu (move, duplicate, delete).
- **Item editor:** one column.
  - A photo tile sits beside Name; Category and Price share one row.
  - Pricing is a "One price | Sizes" switch (up to 6 sizes; the menu shows "from" the cheapest).
  - Description comes next, then More details (serving size, prep time, calories), then Visibility as one switch list.
- **Category editor:** quick-pick names, character counters, a "Show on public menu" option, Cancel + Save.

### Guest menu

- Redesigned after the owner's mock-up. Sized items show "from PKR X" and a "Serves 2 · 25 min · 450 kcal" line.
- The item sheet lists every size with its price.

### Feedback inbox

- **Summary card:** black, with a lime score, rating bars, and "New to read" / "Last 30 days" tiles.
- **One filter strip:** status segments, Rating and Sort dropdowns, and search. It wraps on phones.
- **Cards:** guest contact on one line, and reply buttons (e-mail / WhatsApp / call) that wrap.

### Analytics

- Cleaner tiles, date boxes, and hand-drawn SVG charts with keyboard and hover tooltips.

### Large text and accessibility

- 200 % text: 0 overflow on all dashboard pages. See `spacing-report.md`.
- Touch targets ≥ 44 px everywhere, via `hit-target`.
- Focus is visible. Esc closes dialogs and sheets and returns focus.
- Dashboard home accessibility went from 96 to 100 (Lighthouse).

## Checked against guidance

- **`ui-ux-pro-max` UX checks:**
  - touch target size and spacing
  - one primary CTA
  - destructive actions behind a confirm
  - form labels always visible (no placeholder-only fields)
  - inline field errors
- **`apple-design`:**
  - no slow idle loops
  - reduced motion and reduced transparency respected
  - press feedback on controls
  - heading tracking set per size

## Known gaps

- **Dialogs are centred on phones**, not bottom sheets. They scroll inside, with a sticky footer.
- **Tables on Super Admin pages** scroll inside their card on phones instead of becoming cards. Admin use is
  desktop-first.
- **No 768 px navigation rail.** Tablets get the phone tab bar up to 1024 px.
- **Menu reordering is one step at a time** (Move up/down), with no drag and drop. That works for keyboard and
  touch, but it's slow for long menus.
- **Dark mode** isn't offered. The brand is light-only for V1.
