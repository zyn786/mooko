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
