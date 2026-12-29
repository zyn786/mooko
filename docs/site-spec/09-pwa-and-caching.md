# PWA and caching

What the service worker caches and never caches, the offline page, the install flow, the manifest, and
the cache and security headers by route type. Branch `v2-milestones`, 2026-12-18.

**Evidence.** Code: `public/sw.js` (hand-written, version `v9`), `src/components/pwa/*`, `src/app/manifest.ts`,
`next.config.ts`. Browser/HTTP: headers read from the local production build (`next start`, port 3100, all
`V2_*` on) with `fetch` and `redirect: "manual"`, signed out unless noted (scratchpad `headers.mjs`). A local
build is not Vercel: Vercel's CDN may add or change `Cache-Control` and `Age`; production was not read.

## Service worker

Registered only in production builds, scope `/` (`src/components/pwa/service-worker.tsx:14-55`). In
development it unregisters any leftover worker and deletes `mooko-*` caches (`:15-21`). `/sw.js` itself is
served `no-cache, no-store, must-revalidate` with `Service-Worker-Allowed: /` (`next.config.ts`; browser: both headers present) so updates are always picked up.

### Caches

| Cache | Holds | Strategy | Limit | Source |
|---|---|---|---|---|
| `mooko-static-v9` | precache: `/offline`, `/icons/icon-192.png`, `/icons/icon-512.png`, `/manifest.webmanifest`; then `/_next/static/*` files served `immutable`, and `/icons/*` | cache-first | none | `sw.js:19, 23, 78-90, 157-160` |
| `mooko-images-v9` | images from `https://res.cloudinary.com` (logos, covers, menu photos) | stale-while-revalidate | 150 entries, oldest dropped | `sw.js:20, 24, 92-104, 145-148` |
| `mooko-pages-v9` | guest pages `/b/<slug>` and `/b/<slug>/menu` (navigations without a query) | network-first; the saved copy is shown when offline or when the network takes over **3.5 s** | 20 pages | `sw.js:21, 25-27, 106-125, 162-165` |

A guest page copy is dropped when the network answers with an error, a redirect or non-HTML (page gone,
unpublished, paused) (`sw.js:116-117`). On activate, every `mooko-*` cache of another version is deleted
(`sw.js:46-56`).

### Never cached

`sw.js:29-39` (`PRIVATE_PREFIXES`) and `:139-155`:

| Path | Why (comment in the file) |
|---|---|
| `/api/*` | data and side effects (the Wi-Fi password comes from `/api/wifi`) |
| `/dashboard*`, `/super-admin*` | signed-in owner and admin screens |
| `/auth/*`, `/login`, `/register`, `/onboarding`, `/forgot-password` | sign-in flows |
| `/t/*` | scan links (each scan is counted) |
| `/staff*` | V2 counter: per-device, signed-in screens |
| `/me`, `/me/*` | V2 guest profile behind the customer cookie |
| `/o/*`, `/orders/*` | V2 table menu with its cart, a guest's live order |
| `/u/*` | V2 one-tap unsubscribe pages (personal token) |
| any request with `RSC: 1` or `?_rsc=` | React Server Component payloads |
| any non-GET request | — (no offline queues) |
| other origins except Cloudinary images | — |

Other public pages (marketing, `/feedback/*`, `/privacy`) are not stored: they always go to the network and
fall back to the offline page when it fails (`sw.js:167-168`). For private paths a failed navigation also
gets the offline page (`:151-154`).

### Updates and sign-out

- The worker never activates itself (`sw.js:43`). When a new one is waiting and the page already had a
  worker, a toast "A new version of Mooko is available." with a "Refresh" action stays until used
  (`service-worker.tsx:32-44`); Refresh posts `SKIP_WAITING` and reloads once the new worker controls the page
  (`:47-51`). The app checks for an update whenever the tab becomes visible (`:64-66`).
- Sign-out posts `CLEAR_RUNTIME_CACHES`, which deletes the image and page caches (static cache kept)
  (`sw.js:58-62`, `service-worker.tsx` `clearRuntimeCaches`, `sign-out-button.tsx`).

### Web push

Push and notification-click handlers live in the same worker (`sw.js:171-235`); see
`07-emails-and-notifications.md`. Links in a push must be same-site paths, otherwise `/me` opens
(`sw.js:174-177`).

## Offline page `/offline`

Precached by the worker. Browser (local): heading "You're offline", text "Mooko needs an internet connection
to show menus and save changes. Nothing was sent while you were offline. Check your connection and try
again.", button "Try again". If even the precache is missing the worker answers "You are offline." with
status 503 (`sw.js:127-129`). Full page entry: `public/offline.md` (Step 4).

## Install flow

- **Manifest** `/manifest.webmanifest` (`src/app/manifest.ts`): `id` "/", name and short name "Mooko",
  description (browser) "One tap. Everything connected. Your restaurant's menu, Wi-Fi, reviews and feedback.", `start_url` `/dashboard`,
  `scope` "/", `display` standalone, `theme_color` `#111111`, `background_color` `#FFFFFF`, `lang` en,
  categories food, business, lifestyle; icons 192 and 512 px (`any`) plus maskable 192 and 512; shortcuts
  "Dashboard" → `/dashboard`, "Digital menu" → `/dashboard/menu`, "Feedback" → `/dashboard/feedback`.
- **Capture:** `install-store.ts` keeps Chromium's `beforeinstallprompt` from the first page load so a later
  click can open the native dialog; it detects iPhone/iPad (manual Share → Add to Home Screen) and
  "already installed" (`install-store.ts:3-27, 47`).
- **Install card** on the dashboard Home and Settings pages (`src/app/dashboard/page.tsx`,
  `src/app/dashboard/settings/page.tsx`): "Add Mooko to your home screen", "Open your dashboard like an app —
  no app store needed.", a button that opens the native prompt where offered, otherwise "How to install" (or
  "Show me how (iPhone)") → `/install`; dismiss with X saves `mooko-install-dismissed` (`install-card.tsx:9-33`).
  Hidden when installed or dismissed.
- **`/install`** page: step-by-step guide per device (Step 4 page file).
- **Launch:** an installed app opened at `/` is sent to `/dashboard` once per app session
  (`standalone-redirect.tsx`); signed-out users then land on `/login`.

## Headers by route type

Measured on the local build (status and headers as returned):

| Route type | Example | Status | Cache-Control | Framing (X-Frame-Options / CSP frame-ancestors) | Other |
|---|---|---|---|---|---|
| Marketing (prerendered) | `/`, `/pricing` | 200 | `s-maxage=3600, stale-while-revalidate=82800` | DENY / 'none' | `x-nextjs-cache: HIT` |
| Legal and offline (static) | `/privacy`, `/offline` | 200 | `s-maxage=31536000` | DENY / 'none' | `x-nextjs-cache: HIT` |
| Sign-in | `/login` | 200 | `private, no-cache, no-store, max-age=0, must-revalidate` | DENY / 'none' | |
| Guest page, menu, feedback | `/b/<slug>`, `/b/<slug>/menu`, `/feedback/<slug>` | 200 | `private, no-cache, no-store, max-age=0, must-revalidate` | **SAMEORIGIN / 'self'** (the dashboard preview frames them) | |
| Table order, member | `/o/<code>`, `/me` | 200 | `private, no-cache, no-store, max-age=0, must-revalidate` | DENY / 'none' | |
| Dashboard, signed out | `/dashboard` | 307 → `/login?next=%2Fdashboard` | none | DENY / 'none' | `Permissions-Policy` camera=(self) |
| Dashboard, signed in | `/dashboard`, `/dashboard/menu` | 200 | `private, no-cache, no-store, must-revalidate, max-age=0` | DENY / 'none' | camera=(self) (V2_LOYALTY on) |
| Scan link | `/t/<unknown code>` | 302 → `/t-not-found` | `no-store` | DENY / 'none' | `X-Robots-Tag: noindex` |
| API | `/api/health` | 200 | `no-store` | DENY / 'none' | |
| Build assets | `/_next/static/…` | 200 | `public, max-age=31536000, immutable` | — | |
| Icons | `/icons/icon-192.png` | 200 | `public, max-age=0` | DENY / 'none' | |
| Manifest, robots, sitemap | `/manifest.webmanifest`, `/robots.txt`, `/sitemap.xml` | 200 | `public, max-age=0, must-revalidate` | DENY / 'none' | |
| Service worker | `/sw.js` | 200 | `no-cache, no-store, must-revalidate` | DENY / 'none' | `Service-Worker-Allowed: /` |

Security headers on every path (`next.config.ts`): `Strict-Transport-Security: max-age=63072000;
includeSubDomains; preload`, `X-Content-Type-Options: nosniff`, `Referrer-Policy:
strict-origin-when-cross-origin`, `Permissions-Policy` (camera, microphone, geolocation, payment, usb,
interest-cohort all off; camera on for `/staff*` and `/dashboard*` while `V2_LOYALTY=on`),
`Cross-Origin-Opener-Policy: same-origin`, and a Content-Security-Policy: `default-src 'self'`; scripts
`'self' 'unsafe-inline'` (plus `'unsafe-eval'` in development and Cloudflare Turnstile when configured);
images `'self' data: blob:`, Cloudinary and the Supabase origin; connections `'self'`, Supabase, Cloudinary
API and images; `object-src 'none'`; `form-action 'self'`; `frame-ancestors 'none'` except `'self'` on
`/b/*` and `/feedback/*`; `upgrade-insecure-requests` only when the app URL is https. The comment explains
why there is no nonce: a nonce would make every page dynamic.

## Metadata routes

Probed on the flags-on build (port 3100), 2026-12-29. All answer without a session; the proxy matcher
skips the static ones (`src/proxy.ts`).

| Route | Source | Local answer | Cache-Control | What it is |
|---|---|---|---|---|
| `/favicon.ico` | `src/app/favicon.ico` | 200 `image/x-icon` | `public, max-age=0, must-revalidate` | browser tab icon |
| `/icon.png` | `src/app/icon.png` | 200 `image/png` | same | app icon link for browsers |
| `/opengraph-image` | `src/app/opengraph-image.tsx` | 200 PNG 1200×630, black with the lime mark, "Mooko" and the tagline | same | default share image for every page without its own |
| `/b/<slug>/opengraph-image` | `src/app/b/[slug]/opengraph-image.tsx` | 200 PNG: the café's name and a QR code of `https://www.mooko.app/b/<slug>`; a missing, unpublished, lapsed or suspended café (and any lookup error) gets the generic card with no name or QR | live café `public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400`; generic `public, max-age=300, s-maxage=300` | link preview for WhatsApp, Facebook, X; the QR uses the canonical page, not a counted table code, so previews never add scans |
| `/robots.txt` | `src/app/robots.ts` | on the canonical host: allow `/`, disallow `/api/`, `/auth/`, `/dashboard`, `/super-admin`, `/onboarding`, `/login`, `/feedback/`, `/t/`, `/t-not-found`, `/offline`, `/unavailable`, `/u/`, plus the sitemap; on any other host (previews, localhost) `Disallow: /` (seen locally) | `public, max-age=0, must-revalidate` | decided by the request host, not by `NEXT_PUBLIC_APP_URL` |
| `/sitemap.xml` | `src/app/sitemap.ts` | 7 URLs: `/`, `/pricing`, `/register`, `/b/mooko`, `/install`, `/privacy`, `/terms` | same | restaurant pages are left out on purpose (listing them would publish the customer list) |
| `/manifest.webmanifest` | `src/app/manifest.ts` | 200 `application/manifest+json` | same | see Install flow |

## Known issues

- **Guest pages are not cacheable by the CDN.** `/b/<slug>`, its menu and `/feedback/<slug>` answer
  `private, no-store` on the local build with flags on, although the CSP comment says nonces were avoided to
  keep guest pages cached. Whether the flags-off build or Vercel differ is **unknown** (not measured here;
  Step 5 checks the flags-off build). Only the service worker's own page cache helps repeat visitors.
- **Icons are `max-age=0`** from the server but cache-first forever in the worker (until the worker
  version changes).
- **CLAUDE.md lists `/wallet` and `/terminal`** as never-cached routes; neither route exists, and the worker
  does not list them (the V2 routes it lists are `/staff`, `/me`, `/o`, `/orders`, `/u`).
