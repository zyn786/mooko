# Baseline and inventory — 2026-12-04 (Phase 1)

Branch `production-readiness`, baseline commit `a557c32`. Production build (`next build && next start`)
on :3100 against staging Supabase (Tokyo). Owner pages measured signed in as the E2E owner.

## Lighthouse (mobile, median of 3, simulated Moto G Power / slow 4G)

| Page                         | Perf | A11y | Best pr. | SEO  | FCP   | LCP   | TBT    | CLS | JS (KB) |
| ---------------------------- | ---- | ---- | -------- | ---- | ----- | ----- | ------ | --- | ------- |
| Guest page `/b/e2e-cafe`     | 85   | 100  | 100      | 91   | 1.2 s | 3.9 s | 161 ms | 0   | 218     |
| Guest menu `/b/e2e-cafe/menu`| 90   | 100  | 100      | 91   | 1.1 s | 3.4 s | 140 ms | 0   | 219     |
| Pricing `/pricing`           | 89   | 100  | 100      | 100  | 1.2 s | 3.6 s | 106 ms | 0   | 209     |
| Dashboard home `/dashboard`  | 85   | 96   | 100      | 63\* | 1.2 s | 4.4 s | 74 ms  | 0   | 271     |
| Menu editor `/dashboard/menu`| 86   | 100  | 100      | 63\* | 1.2 s | 4.0 s | 145 ms | 0   | 289     |

\* Private pages are `noindex` on purpose; SEO score is irrelevant there.
Guest SEO 91 = Next.js streams `<meta description>` into the body for normal browsers (bots get it in head).

**Against Phase 7 targets:** CLS ✅ everywhere. LCP ❌ on all pages (target < 2.5 s; 3.4–4.4 s).
The LCP element is hero text with a `rise` entrance animation; almost all of it is render delay under
4× CPU throttling, not network. TBT (proxy for INP) is fine.

## Routes

### Public / guest (14)

| Route                          | Purpose                                                          |
| ------------------------------ | ---------------------------------------------------------------- |
| `/`                            | Marketing home (features, how it works, about, contact sections) |
| `/pricing`                     | Plans from `public.plans`, billing explainer, FAQ                |
| `/b/[slug]`                    | Restaurant guest page: Wi-Fi, hours, location, links, feedback   |
| `/b/[slug]/menu`               | Digital menu with photos, category chips, search                 |
| `/b/[slug]/play`               | **"Stack" mini-game** (owner can toggle on the guest page)       |
| `/b/mooko`                     | Mooko's own brand page (Super Admin edits)                       |
| `/feedback/[restaurantSlug]`   | Private guest feedback form                                      |
| `/t/[code]`                    | QR/NFC short link → 302 to current destination (no-store)        |
| `/t-not-found`, `/unavailable` | Bad code / lapsed subscription pages                             |
| `/install`, `/offline`         | PWA install help, offline fallback                               |
| `/privacy`, `/terms`           | Legal                                                            |
| `/features` `/how-it-works` `/about` `/contact` | Old URLs → home sections (redirect, **temporary 307**) |

### Auth (5)

`/login` (email code), `/register` (step 1) → `/auth/verify` (code) → `/onboarding` (step 2, restaurant),
`/auth/callback` (invite/magic links), `/forgot-password` (explains there is no password).

### Owner dashboard (14)

| Route                                  | Roles             |
| -------------------------------------- | ----------------- |
| `/dashboard` (home, setup checklist, 7-day stats) | owner, manager |
| `/dashboard/profile`                   | owner, manager    |
| `/dashboard/branches`                  | owner, manager    |
| `/dashboard/menu` (editor; staff: availability only) | all  |
| `/dashboard/feedback`                  | all (staff read-only) |
| `/dashboard/staff` (team)              | owner, manager    |
| `/dashboard/qr`, `/dashboard/qr/print` | owner, manager    |
| `/dashboard/analytics`                 | owner, manager    |
| `/dashboard/settings` + `/billing` `/account` `/security` | owner, manager |

### Super Admin (14)

Overview, restaurants (list / detail / create), users, subscriptions, plans, payments (list / detail),
payment settings, categories, inbox (contact form), audit logs, Mooko page. All behind MFA (AAL2).

### API endpoints (8)

| Endpoint                            | Auth                                    |
| ----------------------------------- | --------------------------------------- |
| `POST /api/events`                  | Public; page/menu/scan analytics beacon |
| `POST /api/wifi`                    | Public; returns decrypted Wi-Fi password |
| `POST /api/uploads/sign`            | Owner/manager of that restaurant        |
| `POST /api/admin/uploads/sign`      | Super Admin (AAL2)                      |
| `POST /api/payments/proof`          | Owner; file sniffing + rate limit       |
| `GET /api/admin/payments/[id]/proof`| Super Admin                             |
| `GET /api/qr/[id]`                  | Owner/manager; QR PNG/SVG download      |
| `POST /api/cron/subscriptions`      | Bearer `CRON_SECRET`                    |

### Server actions (46 exported, 13 modules)

menu (8), restaurants (5), public-page (5), team (4), access-points (3), auth (3), settings (3),
onboarding (2), feedback (1), subscriptions (1), brand-page (1), super-admin (11). All parse with Zod
and re-check auth + role (verified in the Step 5 audit, `2026-12-04-v1-audit.md`).

### Jobs (pg_cron, hourly)

- `subscriptions-maintenance`: expires lapsed trials/periods in SQL.
- `subscriptions-emails`: `pg_net` POST to `/api/cron/subscriptions` (reminders, expiry notices).
  On staging it points at `https://mooko.app`, which is not live yet, so it is a no-op there.

### Components

54 shared components. `src/components/ui`: 20 shadcn primitives (button, input, select, switch,
checkbox, dialog, sheet, alert-dialog, tooltip, skeleton, sonner…). Charts: hand-written SVG
`line-chart.tsx` and `rating-bars.tsx` (no chart library). Icons: lucide only.

## Flows

1. **Guest scan → menu → feedback:** QR/NFC → `/t/<code>` (302, records scan) → `/b/<slug>` or
   `/b/<slug>/menu` → "Leave feedback" → `/feedback/<slug>` (rating + optional comment, Turnstile) →
   owner sees it in `/dashboard/feedback` (RLS: that restaurant's members only).
2. **Owner onboarding:** `/register` (name, email, phone) → email code → `/onboarding` (restaurant
   name, category, city) → `/dashboard` with setup checklist. Page live immediately, 30-day trial.
3. **Menu & branches:** `/dashboard/menu` categories + items (photo via signed Cloudinary upload,
   reorder, availability toggle, duplicate); `/dashboard/branches` add/edit/deactivate.
   Plan limits checked server-side on create.
4. **Team invites:** `/dashboard/staff` → invite by email with role + branches → invite email →
   `/auth/callback` → member joins. Limit `team_members` enforced on invite.
5. **Plan limits:** `public.plans.limits` (+ per-restaurant `custom_limits`) checked in the create RPCs;
   existing items stay live after a downgrade; dashboard shows usage on Settings → Subscription.
6. **Admin plan control:** Super Admin → restaurant → Subscription control (plan, status, renewal
   date, custom limits). Past due → 7-day grace → `/unavailable`; admin sets "active" to reactivate.

## Merge / simplify / remove

| # | Finding | Decision |
| - | ------- | -------- |
| 1 | **Desktop sidebar has 9 items in 6 groups** (Dashboard, Profile, Branches, Menu, Feedback, Team, QR & NFC, Analytics, Settings). Mobile tab bar already has 5 (Home, Menu, Feedback, QR, More). | ✅ **Done (approved).** Sidebar: Home, Menu, QR & NFC, Feedback, Analytics, Settings (owner asked to keep Analytics in the main nav, so 6 items). Phones: Home, Menu, QR & NFC, Feedback + More (Analytics, Settings, switcher, sign out). New **Settings hub** lists Profile, Branches, Team, Notifications & region, Subscription (owner only), Account, Security; each page has a "‹ Settings" back link. URLs unchanged. The old Settings form moved to `/dashboard/settings/notifications`. |
| 2 | `/dashboard/analytics` duplicates the 7-day stats already on Home. | **Reversed by owner:** Analytics stays its own page in the main nav. Phase 5 improves it there; Home keeps a short 7-day summary with a "Full analytics" link. No redirect. |
| 3 | `/b/[slug]/play` "Stack" mini-game. Not in the V1 scope list. Off unless the owner turns it on. | ✅ **Removed (approved).** Game code, route, section toggle, swipe-right gesture, marketing card and tests deleted. `/b/<slug>/play` → 308 to `/b/<slug>`. Saved `game` keys in `section_visibility` are ignored. |
| 4 | Old marketing URLs `/features` etc. redirect with **307 (temporary)**. Brief: old URLs get 301. | ✅ **Done.** `permanent: true` (308; browsers and search engines treat it like 301). |
| 5 | `/forgot-password` exists only to say "there's no password". | Keep: it catches users who look for it. Linked from login. |
| 6 | Settings has 4 tabs (Restaurant, Subscription, Account, Security). | Becomes the home for Profile, Branches, Team too (see #1). |
| 7 | `/register` → `/onboarding` is two pages for one sign-up. | Keep: step 1 must verify the email before the restaurant is created. |

## Phase 1 verification

- `pnpm typecheck`, `pnpm lint`: clean. `pnpm test`: 179 passed (7 game-engine tests removed with the game).
- `pnpm build`: green.
- E2E (dashboard, staff, guest experience, settings, marketing, security headers, subscription lifecycle,
  billing; 4 viewports): 141 passed, 31 skipped, 1 failed: the settings save test, which then passed
  6/6 on its own. It shares the fixture restaurant row with parallel tests; a known flake, tracked for Phase 8.
- 360px sweep, 37 routes incl. the new Settings hub and Notifications page: 0 overflow, 0 layout shift,
  0 tap targets under 44 px.
- Dashboard home accessibility 96: fix in Phase 3.