# Click-triggered layout drift — audit & fixes

Scope: public site, guest pages, owner dashboard (incl. live preview) and Super Admin, at
320 / 360 / 390 / 768 / 1280 px. Method:

1. **Harness** (`click-drift.cjs`, Playwright, real classic scrollbars): on 24 routes × 3 roles it
   clicks every non-saving control (menus, selects, dialogs, sheets, tabs, accordions, filters,
   copy buttons — never save/delete/publish/move/availability), then measures document width,
   `clientWidth`, `scrollY`, the clicked control's position/size, the position of surrounding
   content, and every `layout-shift` entry with its sources. Escape closes, then it re-measures.
2. **Static scan** for the causes in the brief (state-dependent font-weight/border/padding,
   label swaps, `href="#"`, `scrollIntoView`, `focus()`, `autoFocus`, `100vh`, filter links,
   `router.push`, hydration-dependent placeholders).
3. **Dev logger** `src/components/dev/layout-shift-logger.tsx`: in `pnpm dev`, every layout shift
   within 1s of a click/tap/key is logged to the console with the moved elements. Production
   builds contain only a no-op (verified: `[layout-shift]` appears in 0 files under `.next/static`).

## Issues found and fixed

| # | Where (file:line) | What is clicked | Cause | Fix |
|---|---|---|---|---|
| 1 | `src/app/globals.css` (html, `body[data-scroll-locked]`) | Any dialog, sheet, select, dropdown: menu item edit, category edit, New QR/NFC, staff role/branch selects, profile category select, guest dish / Wi-Fi / feedback sheets, account menu | Radix scroll lock adds `margin-right: <scrollbar width>` to `<body>` to make up for hiding the scrollbar — but `<html>` has `overflow-x: clip`, so the scrollbar never hides. Net effect: page moved 5–15px left on every open | `scrollbar-gutter: stable` + `overflow-y: scroll` on `<html>` (Chromium reserves the root gutter only with `scroll`; track is transparent) and `html body[data-scroll-locked] { margin-right: 0 }`. Dropdown menus are also non-modal (`src/components/ui/dropdown-menu.tsx`) — no scroll lock needed |
| 2 | `src/app/globals.css` (html) | Navigating between a long and a short page (e.g. Super Admin “Suspended 0” filter, dashboard checklist → profile) | Scrollbar appeared/disappeared → `clientWidth` 1270 ↔ 1280, everything centred moved 5px | Same stable gutter (verified `clientWidth` constant on long and short pages) |
| 3 | `src/app/dashboard/feedback/page.tsx` (`Chip`, star bars, “New” card, clear search, “See all”) | Feedback status / rating / sort filters | `<Link>` default scrolls to top on search-param change (scrollY 588 → 0) | `scroll={false}`; pagination intentionally still scrolls to top |
| 4 | `src/app/dashboard/analytics/page.tsx:117` | 7 / 30 / 90-day range | Same | `scroll={false}` |
| 5 | `src/app/super-admin/{restaurants,inbox,payments,subscriptions,audit-logs}/page.tsx` | Status / action filters | Same | `scroll={false}` |
| 6 | `src/features/restaurants/components/profile-form.tsx` (save bar) | Save changes | “Save changes” → spinner + “Saving…” changed button width (desktop) | `SwapLabel` (`src/components/ui/swap-label.tsx`): both labels share one grid cell |
| 7 | `src/features/auth/components/login-form.tsx`, `src/features/onboarding/components/register-form.tsx` | Continue | “Continue” → spinner + “Sending code…” | `SwapLabel` |
| 8 | `src/components/copy-button.tsx`, `src/features/team/components/invite-dialog.tsx`, `src/features/super-admin/components/create-restaurant-form.tsx`, `src/components/dashboard/preview-frame.tsx` (ShareCard) | Copy / Copy link | “Copy” → “Copied” width change | `SwapLabel` (+ screen-reader live region on the share card) |
| 9 | `src/features/public-page/components/wifi-button.tsx` | Copy Password (guest Wi-Fi sheet) | “Copy Password” → “Password copied” | `SwapLabel` |
| 10 | `src/features/public-page/components/open-status.tsx` | (hydration) guest header | SSR placeholder 64px wide, real badge ~100px → name/rating chips shifted after load | Placeholder and badge share a fixed `6.5rem × 24px` box |
| 11 | `src/components/pwa/install-card.tsx` | Dismiss (dashboard install card) | Card removed instantly → everything below jumped up ~150px | Collapses with `grid-template-rows: 1fr → 0fr` + fade (instant under reduced motion) |
| 12 | `src/features/menu/components/public/menu-browser.tsx:46` | Search the menu | `focus()` without `preventScroll`; Escape didn't close search | `focus({ preventScroll: true })`; Escape closes search. (Title → search field swap is intended; header height constant) |
| 13 | `src/components/dashboard/preview-frame.tsx` | Clicks inside the live preview | Links navigated the frame away / opened tabs | View-only frame: link clicks inert, navigation snaps back, sandbox without popups/forms |
| 14 | `src/components/ui/sheet.tsx` | Bottom sheets | (owner request) X button replaced | Grab handle: swipe down / tap outside / Escape; sheet follows the finger, short drags spring back |
| 15 | `src/components/dashboard/live-preview.tsx` | Scrolling past the preview | Panel started at 96px and stuck at 88px (8px jump) | `top-24` = natural position; reserve keeps it inside the window |

## Checked, no issue

| Cause from the brief | Result |
|---|---|
| Size change on hover/active/focus/selected | Static scan: no state-dependent font-weight, border width, padding or font size. Active chips/tabs keep weight and border (`border` always present, colour changes only). Focus rings use `ring`/`outline` (box-shadow/outline, no layout) |
| Pressed transforms | Single `pressable` utility: `transform: scale(0.97)` on `:active`, transform-only, disabled under reduced motion; inside overflow-clipped `<html>`, so it can't create scrollbars |
| Toasts | Sonner, fixed portal (top-center) — never in flow |
| `href="#"` | none |
| Buttons without `type` inside forms | harness skipped none unexpectedly; all non-submit buttons in forms have `type="button"` |
| `100vh` / `h-screen` | none left (`min-h-dvh`, `h-dvh`) |
| Input font < 16px | none (sweep: 0) |
| Tap highlight / double-tap delay | `-webkit-tap-highlight-color: transparent` and `touch-action: manipulation` on `<html>` |
| Nested scroll areas | preview sheet body, sidebar rail, item sheet: `overscroll-behavior: contain` |
| Fonts | `next/font` (Inter, Plus Jakarta Sans, Noto Sans Arabic) with metric-adjusted fallbacks (default `adjustFontFallback`) |
| Profile tabs | already `scroll={false}` |
| Live preview reload | reload keeps the frame's own scroll; nothing in the parent page moves (fixed-size screen) |

## Intended movement (not drift)

Expanding sections push the content below them down — that's their job. All of them animate
height (`details::details-content` with `interpolate-size`, 320ms, off under reduced motion):
FAQ (home, pricing), opening hours, branches, location (guest page), “Rate more details”
(feedback form), “Daily table” (analytics).

## Verification (final harness run, production build, 2026-12-04)

Before fixes (1280 + 390): 28 flagged clicks, including every dialog/select/sheet shifting the
page 5–15px, filter links resetting scroll (588 → 0), Super Admin “Suspended” page width
1270 ↔ 1280, install-card Dismiss CLS 0.137.

After fixes, all five widths:

| Width | Clicks flagged | Width change | Unintended scrollY change | Non-intended shift |
|---|---|---|---|---|
| 320 | 15 | 0 | 0 | 0 |
| 360 | 15 | 0 | 0 | 0 |
| 390 | 17 | 0 | 0 | 0 |
| 768 | 15 | 0 | 0 | 0.003 (feedback page, sub-pixel) |
| 1280 | 14 | 0 | 0 | 0.001 (feedback page, sub-pixel) |

Every remaining flagged click is in “Intended movement” above: an accordion opening, the menu
search replacing the title (header height constant), a checklist link that navigates, or the
install card collapsing (animated; 0.005 at 1280).

Also verified:
- Live preview pinned at 96px with no slide at 1280×720, 1366×650, 1440×900, 1920×1080.
- Preview view-only: link click and forced navigation both stay on `/b/<slug>` (home and menu).
- Account menu opens with no shift; Escape closes it.
- `clientWidth` identical on long and short pages (stable gutter).
- Dev logger absent from the production bundle.
