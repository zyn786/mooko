# PWA

## What ships (Phase 9)
- `src/app/manifest.ts` → `/manifest.webmanifest`: standalone, `/` start + scope, theme
  `#111111`, background `#FFFFFF`, any + maskable icons (192/512), dashboard shortcuts.
- Icons: `public/icons/*` + `src/app/icon.png`, generated from one SVG by
  `node scripts/generate-icons.mjs` (Playwright Chromium; no image library).
- `public/sw.js` (hand-written, auditable):
  - precache: `/offline`, icons, manifest
  - cache-first: `/_next/static/*` (hashed), `/icons/*`
  - stale-while-revalidate: Cloudinary images (public food photos), max 150
  - never cached: `/api`, `/dashboard`, `/super-admin`, `/auth`, `/login`,
    `/forgot-password`, `/t/`, RSC payloads, non-GET requests
  - navigation that fails → `/offline` (public HTML is not stored)
  - no background sync, no queued mutations
- Update flow: new worker waits → toast "A new version of Mooko is available" → Refresh
  sends `SKIP_WAITING` → reload. First install never reloads the page.
- Sign-out (`SignOutButton`) asks the worker to clear runtime caches on that device.
- Install: Chromium `beforeinstallprompt` captured early (`install-store.ts`); dashboard
  install card (dismissible); `/install` with iPhone (Share → Add to Home Screen),
  Android and desktop steps.
- iOS: `apple-mobile-web-app-capable`, title, status bar style, 180px apple-touch-icon,
  `viewport-fit=cover` + `safe-*` utilities.

## Tests (`tests/e2e/pwa.spec.ts`, production build on :3100)
Manifest fields; every icon's real PNG size; head links; `sw.js` no-cache; worker activates
and controls the page without reloading; offline fallback; **cache isolation**: after an
owner browses dashboard pages, no private URL and no HTML other than `/offline` is in any
cache; private page offline shows the offline screen.

## Manual device checks (still required before launch)
iPhone Safari Add to Home Screen → standalone launch, safe areas, session persists after
relaunch; Android Chrome install prompt; Samsung Internet. Automated tests use Chromium
only.

## Optional web push (designed, not built)
No VAPID keys yet (removed from `.env.example` 2026-12-11, unused). If enabled later: generate keys, `push_subscriptions` table (user_id, endpoint,
p256dh, auth), permission asked only from a user action in the dashboard, used for new
feedback alerts; iOS requires the installed PWA (iOS 16.4+). Never required for any feature.
