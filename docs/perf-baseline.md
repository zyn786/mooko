# Performance baseline (Step 0)

Measured 2026-12-17, before any UX-audit change, on commit `94158e4`.

## Setup

- **Build:** `pnpm build` + `pnpm start --port 3100` (production mode) on the developer machine.
  Supabase URL and keys were overridden in the process environment to the local stack
  (`pnpm supabase start`); `.env.local` was not changed. All V2 flags on, including `V2_BROADCASTS`.
- **Data:** Caffé Praha's menu and settings copied from `backups/paykaro-20261217-0452` into the
  local database only: restaurant, branch, menu (17 categories, 106 items, 15 featured), one QR
  code, Wi-Fi, social links, settings and the Growth subscription. No feedback, scan events, guest,
  customer or order data. Owner and staff are local test users. The featured-items trigger was paused
  for that one insert, because production holds 15 featured items saved before the limit of 6 existed.
- **Lighthouse:** Lighthouse 12, default mobile profile (simulated slow 4G, 4× CPU), performance
  category only, 3 runs, median. `/dashboard` uses the owner's session cookie.
- **Taps:** Playwright Chromium at 390 × 844 (touch), CPU throttled 4× through CDP. Interaction to
  next paint is the longest Event Timing entry for the tap. "Flip" is the time from `pointerdown`
  until the switch's `aria-checked` changed. Long tasks come from a `longtask` observer.
  Each switch was tapped twice (flip, then flip back), so the data is unchanged.
- **JS:** compressed bytes (`encodedBodySize`) of every `/_next/static/*.js` file the page loaded
  within 2 to 2.5 s of `load`, at 390 px. Next 16's build output no longer prints first-load sizes.

## Lighthouse (mobile)

| Page | Score | LCP | FCP | CLS | TBT | Speed index | LCP element |
|---|---|---|---|---|---|---|---|
| `/` | 85 | 3,896 ms | 1,361 ms | 0 | 86 ms | 4,742 ms | hero headline word (`<span style="--d:0.31s">`) |
| `/pricing` | 89 | 3,658 ms | 1,370 ms | 0 | 23 ms | 1,370 ms | plan card text |
| `/b/cafe-praha` | 81 | 4,646 ms | 1,210 ms | 0.006 | 59 ms | 4,527 ms | cover photo (Cloudinary, `fetchpriority=high`) |
| `/dashboard` | 78 | 5,655 ms | 1,681 ms | 0 | 23 ms | 1,681 ms | a `font-medium` paragraph |

`/` had 2 valid runs out of 3 (the third wrote no report). All four pages miss the 2.5 s LCP target.
On `/` the LCP is a headline word whose reveal waits on an animation delay.

## Timed sold-out taps (4× CPU, 390 px)

| Where | Tap | Flip after pointerdown | Interaction to next paint | Long tasks during tap |
|---|---|---|---|---|
| Dashboard → Menu | 1 (sold out) | 119 ms | 280 ms | 143, 129, 288 ms |
| Dashboard → Menu | 2 (back) | 42 ms | 144 ms | 71, 71, 231, 231 ms |
| Counter → Menu tab | 1 (sold out) | 199 ms | 280 ms | 201, 51 ms |
| Counter → Menu tab | 2 (back) | 126 ms | 176 ms | 126, 126, 55, 55 ms |

Target: under 200 ms, aiming for under 100 ms on the dashboard and counter, with no long task
during a tap. Both first taps miss it, and every tap has long tasks. Both pages render all 106
items at once, so each re-render touches the whole list. Chrome traces of both runs were saved
locally (`trace-dashboard-menu.json`, `trace-counter-menu.json`, outside the repo).

## JS loaded per route (compressed, 390 px)

Each route in a fresh browser context (cold cache), signed in for `/dashboard*`.

| Route | Gzipped | Uncompressed | Files |
|---|---|---|---|
| `/` | 309 KB | 756 KB | 19 |
| `/pricing` | 264 KB | 700 KB | 19 |
| `/install` | 265 KB | 706 KB | 19 |
| `/register` | 325 KB | 722 KB | 20 |
| `/login` | 301 KB | 697 KB | 19 |
| `/b/cafe-praha` | 300 KB | 784 KB | 21 |
| `/b/cafe-praha/menu` | 321 KB | 784 KB | 21 |
| `/me` | 267 KB | 735 KB | 19 |
| `/me/card/cafe-praha` | 270 KB | 851 KB | 22 |
| `/staff` (sign-in screen) | 252 KB | 749 KB | 20 |
| `/dashboard` | 441 KB | 1,010 KB | 27 |
| `/dashboard/menu` | 321 KB | 1,030 KB | 25 |
| `/dashboard/qr` | 393 KB | 996 KB | 25 |
| `/dashboard/feedback` | 259 KB | 829 KB | 21 |
| `/dashboard/analytics` | 256 KB | 821 KB | 21 |
| `/dashboard/loyalty` | 269 KB | 862 KB | 22 |
| `/dashboard/orders` | 262 KB | 840 KB | 21 |
| `/dashboard/profile` | 415 KB | 1,056 KB | 26 |
| `/dashboard/staff` | 286 KB | 891 KB | 23 |
| `/dashboard/settings` | 395 KB | 958 KB | 27 |

These figures include chunks fetched after first paint (link prefetches, lazy parts), so they are
upper bounds for first load. Step 18 compares the same method. Measure the counter after PIN sign-in then too: the
sign-in screen above is not the working view.

## Re-run

The scripts live outside the repo. To repeat a measurement: production build against the local
stack as above, then the same three passes (Lighthouse, timed taps, JS per route). Step 18
re-runs this page and puts the new numbers beside these.

## Step 18 re-run (2026-12-18)

Same machine, same local stack and Caffé Praha copy, same three passes and settings as above, on
commit `e37afa8` plus the intro-logo fix in this step (the home intro's logo loaded lazily; it now
loads eagerly with high fetch priority). Lighthouse 12.8.2 from the local npm cache.

### Lighthouse (mobile), before → after

| Page | Score | LCP | FCP | TBT | Speed index | LCP element now |
|---|---|---|---|---|---|---|
| `/` | 85 → 86 | 3,896 → 3,955 ms | 1,361 → 1,364 ms | 86 → 55 ms | 4,742 → 3,430 ms | hero headline word (unchanged) |
| `/pricing` | 89 → 89 | 3,658 → 3,678 ms | 1,370 → 1,367 ms | 23 → 34 ms | 1,370 → 1,367 ms | plan card text (unchanged) |
| `/b/cafe-praha` | 81 → 81 | 4,646 → 4,632 ms | 1,210 → 1,220 ms | 59 → 90 ms | 4,527 → 4,333 ms | Cloudinary image |
| `/dashboard` | 78 → 80 | 5,655 → 5,237 ms | 1,681 → 1,691 ms | 23 → 32 ms | 1,681 → 1,691 ms | a team-list line |

CLS stays 0 everywhere. **LCP still misses 2.5 s on all four pages.** Lighthouse's simulated
throttling barely counts animation delays, so the shorter home intro (Step 17) shows up in a real
browser (headline ~1.1 s earlier at 4× CPU), not here. The shared cause found in Step 17 remains:
the root `app/loading.tsx` wraps every page, so large pages arrive as a hidden chunk behind the
loading spinner and are swapped in by script (`/pricing` has no intro and still sits at 3.7 s).
Moving the loading screen off the static marketing pages needs an owner decision.

### Timed sold-out taps (4× CPU, 390 px), before → after

| Where | Tap | Flip after pointerdown | Interaction to next paint | Long tasks during tap |
|---|---|---|---|---|
| Dashboard → Menu | 1 (sold out) | 119 → 30 ms | 280 → 64 ms | 3 → none |
| Dashboard → Menu | 2 (back) | 42 → 24 ms | 144 → 56 ms | 4 → none |
| Counter → Menu tab (after PIN sign-in) | 1 (sold out) | 199 → 24 ms | 280 → 56 ms | 2 → none |
| Counter → Menu tab (after PIN sign-in) | 2 (back) | 126 → 7 ms | 176 → 32 ms | 4 → none |

All four taps now meet the under-100 ms aim with no long task. The menu lists are now split by
category tab, so a tap no longer re-renders all 106 items. The counter run used a local test device
("Perf check") and a local test staff tile ("Perf Check"); the local scratchpad env now sets
`STAFF_PIN_PEPPER`, which the earlier local runs lacked.

### JS loaded per route (compressed, 390 px), before → after

| Route | Gzipped | Files |
|---|---|---|
| `/` | 309 → 314 KB | 19 → 20 |
| `/pricing` | 264 → 271 KB | 19 → 20 |
| `/install` | 265 → 274 KB | 19 → 20 |
| `/register` | 325 → 335 KB | 20 → 21 |
| `/login` | 301 → 309 KB | 19 → 20 |
| `/b/cafe-praha` | 300 → 344 KB | 21 → 22 |
| `/b/cafe-praha/menu` | 321 → 365 KB | 21 → 22 |
| `/me` | 267 → 272 KB | 19 |
| `/me/card/cafe-praha` | 270 → 355 KB | 22 |
| `/staff` (sign-in screen) | 252 → 257 KB | 20 |
| `/dashboard` | 441 → 264 KB | 27 → 22 |
| `/dashboard/menu` | 321 → 323 KB | 25 |
| `/dashboard/qr` | 393 → 397 KB | 25 |
| `/dashboard/feedback` | 259 → 264 KB | 21 |
| `/dashboard/analytics` | 256 → 257 KB | 21 |
| `/dashboard/loyalty` | 269 → 277 KB | 22 |
| `/dashboard/orders` | 262 → 263 KB | 21 |
| `/dashboard/profile` | 415 → 423 KB | 26 |
| `/dashboard/staff` | 286 → 275 KB | 23 → 22 |
| `/dashboard/settings` | 395 → 358 KB | 27 → 25 |

Mostly flat (+5 to 10 KB shared). Down: `/dashboard` (-177 KB), Settings (-37 KB), Team (-11 KB).
Up: the guest page and its menu (+44 KB), and `/me/card` (+85 KB). These are upper bounds as
before (they include prefetches and lazy parts loaded within the window). Worth a look next:
what the guest page and the card page now load.
