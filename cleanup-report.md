# Cleanup and performance report

Branch `chore/cleanup-perf`, 2026-12-11. Rule followed: nothing is deleted without proof it is unused
(whole-repo search incl. dynamic imports, string paths, `next.config.ts`, CSS `url()`, docs, tests,
scripts, env files, migrations). Anything uncertain is under **Needs review**.

## Phase 0: baseline (before any change)

Measured on a local production build (`pnpm build && pnpm start -p 3100`), same machine for before/after.

**Note on tooling.** Next 16 no longer prints "First Load JS" in the build table, and
`@next/bundle-analyzer` only hooks webpack while this app builds with Turbopack. So:
- First-load JS = compressed bytes of every script a route downloads on load (Playwright + CDP).
- Module sizes come from Next's built-in Turbopack analyzer (`next analyze`, added as `pnpm analyze`);
  no new dependency needed.

### First-load JS per route (compressed)

| Route | First-load JS (KB) | Total transfer (KB) |
|---|---|---|
| / | 249.3 | 475.3 |
| /pricing | 214.7 | 417.2 |
| /login | 194.2 | 393.0 |
| /register | 195.1 | 401.0 |
| /b/[slug] | 235.6 | 414.9 |
| /b/[slug]/menu | 232.3 | 424.2 |
| /dashboard | 85.0* | 163.6 |
| /dashboard/menu | 145.6* | 228.6 |
| /dashboard/qr | 297.3 | 510.1 |
| /dashboard/feedback | 281.8 | 489.4 |
| /dashboard/analytics | 279.6 | 486.0 |
| /dashboard/staff | 295.5 | 493.2 |
| /dashboard/settings | 278.6 | 519.4 |
| /dashboard/profile | 123.7* | 196.8 |

Shared by all routes: **196.7 KB** in 14 chunks. *Streamed dashboard pages report partial numbers
with this method (same method is used for "after", so the comparison holds).

### Largest client modules (raw / compressed KB, routes using it)

| Module | Raw | Gz | Routes |
|---|---|---|---|
| react-dom client (Next) | 198.6 | 62.4 | 48 |
| `src/app/globals.css` (Tailwind output) | 196.2 | 32.4 | 48 |
| Next nomodule polyfills (old browsers only, not loaded by modern ones) | 110.0 | 38.5 | 48 |
| matter-js (home tag pile, already lazy-loaded) | 81.1 | 25.1 | 1 |
| @supabase/auth-js GoTrueClient | 64.4 | 13.6 | 14 |
| next/image props | 62.6 | 31.0 | 47 |
| next/image component | 45.0 | 21.0 | 47 |
| react-hook-form | 38.9 | 13.1 | 1 |
| menu-browser.tsx (guest menu) | 35.7 | 11.0 | 2 |
| @radix-ui/react-switch | 35.5 | 14.8 | 10 |

By package: zod 109 KB raw (29 routes), lucide-react 85 KB (47), `cn` 50 KB (47), Supabase client
~180 KB across auth/realtime/storage (14 routes).

### Lighthouse mobile (median of 3; 4G 9 Mbps / 85 ms, 2x CPU)

| Page | Score | LCP (ms) | TBT (ms) | CLS | Transfer (KB) |
|---|---|---|---|---|---|
| / | 99 | 1118 | 13 | 0.000 | 460 |
| /pricing | 100 | 639 | 0 | 0.000 | 428 |
| /b/[slug] | 100 | 850 | 10 | 0.000 | 417 |

(/b/[slug] was 2.3–4.1 s LCP before today's scan-intro fix, which is in the baseline commit.)

Other baseline numbers: `/public` = 60 files, 287 KB. Dependencies: 19 + 23 dev.

## Phase 1: findings

Legend: **DELETE** = proven unused, proposed for Phase 2 · **KEEP** = tool false positive ·
**REVIEW** = your call.

### 1. Unused files

| File | Size | Verdict |
|---|---|---|
| `src/components/ui/avatar.tsx` | 2.8 KB | DELETE (shadcn, never imported) |
| `src/components/ui/separator.tsx` | 0.7 KB | DELETE (shadcn, never imported) |
| `src/components/ui/table.tsx` | 2.2 KB | DELETE (shadcn, never imported) |
| `src/components/dashboard/view-public-page.tsx` | 1.3 KB | DELETE (never imported) |
| `src/lib/utils.ts` | 1 line | REVIEW: nothing imports it (all 83 files import `cn` from the `cn` package), but `components.json` points shadcn's CLI at `@/lib/utils`, so a future `shadcn add` would import it. Recommend keep. |
| `public/sw.js` | 6 KB | KEEP (registered by string path, headers in next.config) |
| `tests/e2e/auth.setup.ts`, `tests/e2e/support/totp.ts` | | KEEP (Playwright "setup" project) |
| `scripts/generate-icons.mjs` | | KEEP (documented PWA icon tool, docs/pwa.md) |

No unused pages, routes or API handlers: every route under `src/app` is reachable.

### 2. Unused exports and types

- **Dead code (declared, never used anywhere, DELETE):** `limitManageHref` (subscriptions/limits.ts),
  `requireServerEnv` (config/server-env.ts), `isCloudinaryConfigured` (lib/cloudinary.ts),
  `OpenStatusText` (public-page/open-status.tsx), `TURNSTILE_FIELD` (security/turnstile.ts).
- **Used inside their own file, only the `export` keyword is extra (30 items, e.g. `daysBetween`,
  `CODE_PATTERN`, `SITE_LINKS`, `NAV_GROUPS`):** REVIEW. Removing `export` has no bundle effect
  (unused exports are already tree-shaken). Recommend leave.
- **shadcn sub-exports** (DropdownMenuSub, SelectGroup, DialogClose, CardFooter, ...): KEEP; part of
  the shadcn component API, tree-shaken, no bundle cost.
- **36 unused exported types:** KEEP; types do not ship to the browser. `database.ts` is generated.
- `billingEmailHtml/Subject`, `EYEBROW`: KEEP (used by tests).
- `SUPPORT_WHATSAPP` (site.ts): KEEP (referenced in site.ts; your rule).

### 3. Dependencies

| Package | Verdict |
|---|---|
| `@testing-library/react` (dev) | DELETE: no test imports it |
| `@testing-library/user-event` (dev) | DELETE: no test imports it |
| `@testing-library/dom` (dev) | DELETE with the two above (only their peer dependency; nothing imports it) |
| `prettier-plugin-tailwindcss` (dev) | DELETED 2026-12-11 (owner): no Prettier config loaded it, so it did nothing. |
| `prettier` (dev) | KEEP (formatter used by hand; no script) |
| `@tailwindcss/turbopack` (dev) | KEEP (CSS loader in next.config.ts; knip false positive) |
| `shadcn` (dev) | KEEP: `globals.css` imports `shadcn/tailwind.css` |
| `cn` | KEEP: shadcn's single replacement for clsx + tailwind-merge (no duplicate library). See Phase 3 note. |

Duplicates: none found (one class merger, one icon set, one Radix package, one form library, one
validation library, one DnD library).

### 4. Unused assets in /public

| Asset | Size | Verdict |
|---|---|---|
| `public/marketing/cafe-praha-profile.jpg` | 159.1 KB | DELETE (Caffé Praha leftover, zero references) |
| `public/svg/*_svg/screen.svg` (40 icons, incl. V2 loyalty/bookings/customers) | 26.8 KB | DELETE (zero references, incl. dynamic paths; the app uses Lucide) |
| `public/logo/*` (4 logo variants + loader) | | KEEP (`logo.tsx` builds the file name dynamically; loader used by `loading.tsx`) |
| `public/icons/*` | | KEEP (manifest, apple-touch-icon, tests) |
| `public/marketing/*.svg` (new sample images) | | KEEP |

Saving: **186 KB of 287 KB (65%)** of `/public`.

### 5. Dead code inside used files

- Commented-out code: none found.
- `console.*`: 35 calls, all `console.error/warn` with a `[tag]` on real failure paths (server logs).
  KEEP; none is debug output.
- Always-on/off flags, unreachable branches: none found.
- Mock/demo data: only the marketing sample café (`components/marketing/sample.ts`), intentional and
  labelled fictional. KEEP. `DEMO_PAGE` in site.ts is a real setting (null hides the demo button).

### 6. Unused CSS

| Item | Verdict |
|---|---|
| `globals.css`: `@keyframes draw, ripple, float-slow, pulse-soft, grow-line` + their `@utility` blocks + reduced-motion entries | DELETE (no class uses them; Tailwind still emits the keyframes) |
| `editorial.css`: `.ed-check`, `.ed-trust` (+ nested rules) | DELETE (no markup uses them) |
| `editorial.css`: `.ed-white/.ed-tint/.ed-dark/.ed-limebg` | KEEP (built dynamically: `ed-${tone}`) |
| hero-phone.css, page-transition.css, sheet-mobile.css | clean |

Duplicate utilities: none found. Tailwind v4 scans sources automatically (no content config needed).

### 7. Environment variables and config

| Item | Verdict |
|---|---|
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` in `.env.example` | DELETE from `.env.example` (web push was never built; no code reads them). `.env.local` not touched. |
| All other keys | used |
| `next.config.ts` | No unused options. Missing: an `images` block (Phase 3: trim sizes, add AVIF). |

### 8. Database (report only, nothing touched)

- Tables 24/24, functions 35/36, enums 3/4 named in app code. `restaurant_has_wifi` and
  `platform_role` are used inside SQL (RLS / functions), so not dead.
- Columns never named in TypeScript (most are written by SQL RPCs/triggers, so likely NOT dead):
  `audit_logs.ip_hash`, `business_categories.default_settings/starter_template`,
  `contact_requests.handled_at/handled_by`, `member_branches.member_id`, `profiles.avatar_url`,
  `restaurant_members.deactivated_at/invite_token_hash/invited_by`, `restaurant_settings.privacy_prefs`,
  `restaurant_subscriptions.activated_by/plan_id`, `restaurants.approved_at/archived_at/suspended_at`,
  `subscription_notifications.sent_at`, `subscription_payments.payment_method_id/plan_id/subscription_id`,
  `user_roles.granted_by`.
- **Checked against all 43 migrations (2026-12-11, read-only):** 16 of 19 are written by SQL
  functions/triggers (e.g. `set_restaurant_status` stamps `approved_at/suspended_at/archived_at`,
  a trigger fills `contact_requests.handled_at/by`), so they are live. `subscription_notifications.sent_at`
  fills itself (`default now()`), also live. **Dead (never written anywhere, always NULL):**
  `audit_logs.ip_hash` and `restaurant_members.invite_token_hash` (invites use email OTP +
  `accept_pending_invites`, not tokens). Candidates for a future `drop column` migration plus
  `pnpm db:types`; not done here (database untouched by rule).
- No seed file in `supabase/`, so no demo rows to report from code.

### Supabase advisors (staging, read-only, 2026-12-11)

**Performance:** only "unused index" (INFO, 19). No unindexed foreign keys, no RLS init-plan or
duplicate-policy warnings. Staging has very little data, so Postgres prefers sequential scans and
most indexes show as "unused"; several cover foreign keys (`granted_by`, `created_by`, `invited_by`,
`handled_by`), which Supabase recommends keeping. **Keep all; re-check on production after a few
weeks of real traffic.**

**Security:** all findings are by design:
- `app.rate_limits` and `subscription_notifications`: RLS on, no policies = deny all to clients;
  only server code with the service role uses them. INFO.
- 3 SECURITY DEFINER functions callable without sign-in (`restaurant_has_wifi`,
  `restaurant_wifi_ssid`, `restaurant_public_rating`): the guest page needs them; each is gated by
  `app.is_public_restaurant()`, returns no secrets (SSID only, never the password), and the rating
  also needs the owner's visibility toggle and at least 5 reviews.
- 26 SECURITY DEFINER functions callable by signed-in users: the project's required pattern
  (CLAUDE.md: privileged mutations are SECURITY DEFINER RPCs that re-check the caller's role).
- "Leaked password protection disabled": Mooko signs in with email codes, not passwords. Turn it
  on in the production project anyway (Auth settings) as defence in depth.

## Phase 4: before / after

Same machine, same production-build method, Lighthouse median of 3 (mobile, 4G, 2x CPU).

| Metric | Before | After |
|---|---|---|
| `/public` | 60 files, 287 KB | 19 files, 101 KB (−65%) |
| Dependencies | 19 + 23 dev | 19 + 20 dev |
| Fonts preloaded on every page | 3 (~104 KB) | 2 (~78 KB); mono loads only where used |
| Total transfer /pricing | 417 KB | 384 KB |
| Total transfer /login | 393 KB | 360 KB |
| Total transfer /b/[slug] | 415 KB | 382 KB |
| First-load JS (all routes) | unchanged (e.g. / 249 KB, /b 236 KB, /dashboard/qr 297 KB) | unchanged |
| Lighthouse / | 99 · LCP 1118 · TBT 13 · CLS 0 | 99 · LCP 1079 · TBT 8 · CLS 0 |
| Lighthouse /pricing | 100 · LCP 639 · TBT 0 · CLS 0 | 100 · LCP 592 · TBT 0 · CLS 0 |
| Lighthouse /b/[slug] | 100 · LCP 850 · TBT 10 · CLS 0 | 100 · LCP 830 · TBT 6 · CLS 0 |
| Off-screen CPU on / | ~30 infinite CSS loops always running | paused while off screen |

First-load JS is unchanged because the deleted files were never in the bundle (they had no
importers). One "after" home-page sample logged a 27 KB chunk as 0 bytes (measurement artifact);
it was excluded.

**Click-through (production build, read-only, no form submitted):** home, /pricing, /b/[slug],
/b/[slug]/menu, /feedback/[slug], /register, /login (phone 320 px) and /dashboard, menu editor, QR &
NFC, feedback inbox, analytics, team, settings, billing, profile (desktop, owner session): all 200,
no JS or console errors, no horizontal overflow; guest Wi-Fi sheet opens and still renders
JetBrains Mono. E2E suite not run (it writes to the staging database).

**Not changed, by design (Phase 3 audit):**
- `"use client"`: 110 files; the ones without hooks are error boundaries (must be client) or
  Radix/sonner wrappers (the libraries are client-only, so moving the directive saves nothing).
- `select("*")`: 4 small queries (single row / ≤20 rows), server-only, typed as full rows used by
  dashboard pages. Narrowing them is a refactor with no visible gain.
- Sonner (9 KB gz) is on every route via the root Toaster; lazy-loading it can drop early toasts.
- No source maps shipped, no Google Fonts `<link>`, Turnstile is loaded on demand only.

**Seen during checks (pre-existing, not touched):** at 320 px the masked Wi-Fi password dots wrap
onto a second line in the guest Wi-Fi sheet.

## Honest expectation

The site is already fast (Lighthouse 99–100). Phase 2 mostly makes the repo lighter (186 KB of public
assets, 3 dev dependencies, ~10 KB of source); it barely changes what browsers download, because unused
files were never in the bundle. The real download savings are in Phase 3 (images config, client
boundaries, per-route JS).
