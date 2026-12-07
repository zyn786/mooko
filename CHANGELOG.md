# Changelog

All notable changes to Mooko. Format: [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Fixed
- Feedback form lost the typed comment and unticked "may contact me" after any failed
  attempt (React resets forms after `action`); now uses onSubmit. Regression-tested.
- Long bar in Stack couldn't turn against the right wall (wider wall kicks).
- Recurring super-admin E2E flake: success toast also matched the admin row.
- Garbled em dash / ellipsis (encoding damage) in the create-restaurant form.
- Saving social links failed with "You don't have permission to do that." (upsert
  needed UPDATE on restaurant_id/platform, which column grants withhold). Now updates
  existing rows and inserts new ones; E2E covers both paths.
- Next.js smooth-scroll warning: `<html data-scroll-behavior="smooth">`.
- Login form no longer loses typed input when streamed content arrives.
- Audit log rows no longer block deleting users or restaurants.

### Changed
- Scope: loyalty, rewards, redemptions, staff terminal, customer accounts and wallet
  deferred to V2 (owner decision 2026-12-01).

### Added
- 2026-12-08: QR/NFC links now print as `/b/<slug>/<code>` (D38); `/t/<code>` keeps working.
  Desktop dashboard top bar (new-feedback bell, account menu). Home: 30-day feedback bars.
  Settings → Privacy & data. Staff count per branch. Super Admin: active branches, 6-month
  new-restaurants chart, create restaurant with phone/city/address/approve-now, audit log
  request reference ("ref", one per app request). Migration `20261207165428`.
- 2026-12-07: dashboard overview/analytics/QR start analytics queries without waiting for the
  restaurant row (one DB trip fewer, 140–190 ms on staging).
- Public website as one page (/#features, /#how-it-works, /#pricing, /#about, /#contact) with
  scroll-spy header, mobile menu, old URLs redirected; pricing from active plans (anon
  read of active plans); contact form stored in `contact_requests` (validation, honeypot,
  rate limits) with a Super Admin Inbox; WhatsApp support +92 324 9294234; hero phone
  illustration with example cafe. Restaurant page: branded cover/initials fallbacks,
  compact iOS-style title bar, featured list. apple-design skill installed (reviewed).
- Self-signup (D18): /register (name + email → one-time code; same response for existing
  emails; honeypot; rate limits) and /onboarding (name, auto web address, category, city,
  phone, address) → `register_restaurant` creates a PENDING, unpublished restaurant with
  an active owner; one pending per person, max 3. Login and empty dashboard link to it.
  Plain-language /privacy and /terms pages. SQL smoke test + E2E.
- Restaurant profile split into tabs (Details, Hours, Wi-Fi, Social, Page sections) with
  the live phone preview beside it on desktop.
- Super Admin: dark grouped sidebar on desktop (tabs on mobile) with quick restaurant
  search on every page; Subscriptions page (current/all/per-status, links to the
  restaurant's Plan tab); restaurant detail split into Overview / Team / Plan (with
  history) / Activity tabs; audit log filterable to one restaurant.
- Menu editor: search (accent-insensitive; reordering hidden while filtering) and
  Duplicate item (copy is hidden from guests until edited).
- QR print sheet `/dashboard/qr/print` (all active QR codes or `?id=` one): A4 table
  cards with restaurant name, QR, label and short link; dashboard chrome hidden in print.
- Staff role (D19): owners invite Staff and assign branches; staff land on a searchable
  Menu availability board (sold out / back on via `set_menu_item_availability`, audited)
  and a read-only Feedback inbox without guest contact details. Everything else is
  blocked (pages + RLS). SQL smoke test `supabase/tests/staff_smoke.sql` + E2E.
- Feedback inbox search (comment text; LIKE wildcards escaped).
- Dashboard: live phone-frame preview (Home/Menu, reload) + QR of the public page on
  desktop; iOS-style bottom tab bar on phones; overview quick actions, latest feedback,
  menu/branch counts; checklist hides when done; softer cards, frosted bars.
- Guest pages may be framed by Mooko only (`frame-ancestors 'self'`); all else DENY.
  Framed previews aren't counted as visits.
- Public guest rating (average stars + count, 12 months, ≥5 ratings, owner toggle) via
  `restaurant_public_rating` RPC; comments stay private; feedback copy updated.
- Feedback opens as a bottom sheet on the restaurant page; "may contact me" requires
  a phone or email (client + server).
- Swipe left → menu (slides in from right), swipe right → "Stack", an original
  falling-block mini game (owner toggle "Mini game"; best score stored on device only).
- Social links: lime circles with black icons in one compact row.

### Removed
- X (Twitter) social platform (DB constraint, forms, icons); existing X links deleted.

- Guest pages redesigned to the supplied mockups: rounded cover + centred identity,
  "View menu" bar, Wi-Fi/Feedback tiles, Google review button, Hours / Location &
  contact / Branches accordions, social icon grid; Wi-Fi sheet with masked password +
  Show/Hide; menu with sticky header, counted category chips, card rows, Featured and
  Sold-out styling; feedback card layout with rating word badge, optional detail
  ratings, character counter, contact checkbox, animated success state.
- Featured menu items (`menu_items.is_featured`); prices shown as "PKR 1,250".
- Apple-style motion and polish: iOS easing, press feedback, staggered entrance,
  scroll reveal, smooth accordions, hidden scrollbars on touch / slim on desktop —
  all disabled under reduced motion.
- Phase 9: installable PWA — manifest, icons, service worker with strict public-only
  caching, offline page, update prompt, install guide; UI/UX spec and gap analysis docs.
- Phase 8: Super Admin — platform overview, restaurant search/detail/status/plan/owner
  recovery, business categories, manual plans and subscriptions, platform admins, audit
  log viewer; real MFA in E2E.
- Phase 7: analytics (visitors, scans, menu views, Wi-Fi, review taps, feedback; 7/30/90/
  custom ranges; charts with keyboard support; daily table), overview snapshot,
  restaurant/account/security settings, new-feedback badge and email notifications.
- Phase 6: private guest feedback form (star ratings, optional contact) and dashboard
  inbox with filters, pagination and review/archive workflow.
- Phase 5: QR & NFC — `/t/<code>` scan links with counting and retargeting, QR PNG/SVG
  downloads, deactivation of lost tags; anonymous cookie-free engagement events.
- Phase 4: digital menu — dashboard editor (categories, items, photos, prices,
  availability, visibility, reordering) and public `/b/[slug]/menu` with sticky
  category navigation.
- Phase 3: public restaurant page `/b/[slug]` (hours, open-now, Wi-Fi reveal, Google
  review, directions, call, WhatsApp, socials, branches), encrypted Wi-Fi storage,
  opening hours / social links / Wi-Fi / section editors in the dashboard.
- Phase 2: dashboard shell (sidebar, mobile drawer, restaurant switcher), restaurant
  profile editing with Cloudinary uploads, branches, team invitations and roles,
  Super Admin with TOTP MFA, restaurant creation/approval, `pnpm admin:grant`.
- Phase 1: Next.js 16 app scaffold, brand theme, shadcn/ui base components.
- Database foundation migration (identity, roles, restaurants, branches, members,
  settings, audit log, rate limiting) with RLS and least-privilege grants.
- Passwordless email-code sign-in, auth callback, proxy session refresh, sign out.
- Home, contact, login, verify, forgot-password and dashboard landing pages.
- Vitest unit tests, Playwright E2E across 4 viewports, RLS smoke test SQL.
- Phase 0: architecture and planning documents (`MOOKO_V1_MASTER_SPEC.md`,
  `DATABASE_DESIGN.md`, `SECURITY_MODEL.md`, `IMPLEMENTATION_PLAN.md`,
  `TESTING_PLAN.md`, `PROJECT_STATUS.md`, `CLAUDE.md`, `docs/*`), `.env.example`,
  `.gitignore`.
