# Phase 8 — Speed (2026-12-05)

Branch `production-readiness`. Measured on a local production build (`pnpm build && pnpm start`)
against the **staging** database (Supabase, Tokyo). One database round trip from this machine is
~250 ms; production (Vercel + Mumbai DB, same region) will be a few ms per trip, so server timings
below are pessimistic.

## Targets vs results

| Target | Result | Status |
| --- | --- | --- |
| Guest page LCP < 2.5 s, mid-range Android on 4G | 0.67–0.69 s warm, 2.27 s first cold run (9 Mbps, 85 ms, 2× CPU) | ✅ |
| Guest menu LCP < 2.5 s, same profile | 0.44–1.18 s | ✅ |
| Dashboard LCP < 1.5 s, desktop broadband | 0.95–0.99 s | ✅ |
| Public pages LCP < 1.5 s, desktop | guest 0.76–0.78 s, pricing 0.72–0.77 s | ✅ |
| INP < 200 ms | TBT 0–44 ms on every page (Lighthouse mobile); no long tasks on input | ✅ (TBT proxy) |
| CLS < 0.1 | ≤ 0.019 everywhere | ✅ |
| API p95 < 300 ms | events 10 ms, wifi 205 ms, scan redirect 412 ms (2 DB trips to Tokyo) | ✅ / ⚠️ local only, see below |
| Page switches feel instant | URL + loading skeleton within 35–96 ms; content 0.9–1.5 s (DB distance) | ✅ feedback / ⚠️ content on staging |

Lighthouse's low-end preset (Moto G Power, slow 4G 1.6 Mbps / 562 ms RTT, 4× CPU) remains
2.4–2.7 s for the guest page with DevTools throttling (3.5 s simulated). LCP equals FCP there:
the time is the HTML → CSS (25 KB gz) round trips, not JavaScript or images.

## What changed

| Change | Why | Effect |
| --- | --- | --- |
| `/api/events` records in `after()` | beacon reply waited on 3 DB trips | p95 787 → 10 ms |
| `/t/<code>`: rate limit ∥ lookup, scan recorded in `after()` | 4 sequential DB trips before the redirect | p95 779 → 412 ms |
| `/api/wifi`: rate limit, restaurant, entitlement and Wi-Fi row in one `Promise.all` | 4 sequential trips. All checks still run before decrypting; denied requests reveal nothing | p95 800 → 205 ms |
| Service worker caches `/b/<slug>` and `/b/<slug>/menu` (network-first, 3.5 s fallback, 20 pages, v2 cache) | brief: menu usable on slow/offline networks | guest page seen once opens offline (E2E) |
| Restaurant switcher: `useTransition` + spinner; sign-out: `useFormStatus` busy state | the only two server-action controls with no pending feedback | feedback < 100 ms |

Service worker safety (SECURITY_MODEL §9 updated): guest HTML is identical for every visitor
(anonymous vs logged-in owner compared byte-for-byte: only per-request random IDs differ), it sets
no cookies, and the Wi-Fi password comes from `/api/wifi`, which is never cached. Redirects (lapsed
subscription) and errors delete the saved copy. Logout clears the page cache.

## Checked, no change needed

- **Caching of guest pages:** `"use cache"` + `cacheTag` per restaurant/slug (60 s revalidate,
  24 h expire); every menu/profile/settings action calls `invalidatePublicRestaurant` → read-your-own-writes.
- **Streaming:** every dashboard, admin and guest page renders behind a `<Suspense>` skeleton;
  `partialPrefetching` prefetches those shells for links in the viewport.
- **Images:** all go through Cloudinary `f_auto,q_auto` with `srcSet`/`sizes`; the guest cover is
  `fetchPriority="high"`, below-the-fold images `loading="lazy"`. (`next/image` would add a second
  optimizer in front of Cloudinary; not used on purpose.)
- **Fonts:** `next/font` (self-hosted, `display: swap`, latin subset).
- **Client JS:** no heavy dependencies (no chart/date/lodash libs). The 265 KB Supabase browser
  client loads only on the Super Admin MFA screen. Guest pages ship ~220–245 KB of JS (transfer),
  almost all React + Next runtime.
- **CSS:** 144 KB raw / 25 KB gz; ~1,500 class selectors, nearly all used in `src` — not bloat.

## Tried and reverted

- `experimental.inlineCss`: guest LCP 2.4 → 1.6 s on slow 4G, but the stylesheet was inlined
  ~4 times (style tag + RSC payload) — guest HTML 85 → 694 KB raw, 122 KB transferred (was ~46 KB
  HTML + CSS), repeated on every visit and navigation. Not worth it on metered mobile data.

## Re-run 2026-12-07 (Phase 11)

After the dashboard profile/feedback rework the gate (`scripts/perf/lighthouse.mjs`) now also
covers `/dashboard/profile` and `/dashboard/feedback`. Local production build, staging DB,
3 runs, median. **All 13 within targets.**

| Page | Profile | LCP | CLS | TBT |
| --- | --- | --- | --- | --- |
| `/b/e2e-cafe` | mobile / desktop | 606 / 787 ms | 0 | 0 ms |
| `/b/e2e-cafe/menu` | mobile / desktop | 473 / 723 ms | 0 | 2 / 0 ms |
| `/pricing` | mobile / desktop | 512 / 782 ms | 0 | 15 / 0 ms |
| `/` | mobile / desktop | 829 / 788 ms | 0 | 0 ms |
| `/dashboard` | desktop | 1120 ms | 0.011 | 7 ms |
| `/dashboard/menu` | desktop | 934 ms | 0.004 | 0 ms |
| `/dashboard/profile` | desktop | 1138 ms | 0.009 | 0 ms |
| `/dashboard/feedback` | desktop | 921 ms | 0 | 0 ms |

Dashboard LCP rose from 0.95–0.99 s to 1.12 s (`/dashboard`) — still under 1.5 s; most of it is
the ~250 ms-per-trip distance to the Tokyo staging DB (see Open).

### One trip fewer on overview, analytics and QR (2026-12-07)

Auth was already local: `getSessionUser` uses `getClaims()` and the project signs with ES256
(JWKS), so the token is verified without an Auth round trip. The real third trip was the
restaurant row, fetched only for its time zone before analytics/weekly-scan queries could start.
`getMyRestaurants` now selects `timezone` with the membership (same RLS-scoped row), so those
queries run in the first data batch. Full response, local build → Tokyo staging, median of 7:

| Page | Before | After |
| --- | --- | --- |
| `/dashboard` | 907 ms | 766 ms |
| `/dashboard/analytics` | 898 ms | 709 ms |
| `/dashboard/qr` | 689 ms | 498 ms |

## Open

- Re-measure API p95 and page switches on the production region after deploy (`pnpm smoke`).
