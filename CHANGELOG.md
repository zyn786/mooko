# Changelog

All notable changes to Mooko. Format: [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Fixed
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
