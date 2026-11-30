# Mooko V1 — Master Specification (condensed, authoritative)

> Source: "MOOKO.APP — Complete Master Development Prompt" (V1.0). This file is the
> working spec. Where the original prompt was ambiguous, decisions taken are marked
> **[DECISION]** and logged in `IMPLEMENTATION_PLAN.md` → "Decision log".

## 0. SCOPE CHANGE (2026-12-01, owner instruction) — read first

**Loyalty is deferred to V2.** Owner: "hide the loyalty feature for now … we will add
loyalty feature in V2". This overrides the rest of this document wherever they conflict.

Moved to **V2** (do not build or show in V1 UI):
- Loyalty programmes (stamps, points), loyalty engine, adjustments
- Rewards, reward redemption, `/rewards/[rewardId]`
- Staff Speed Award Terminal (`/terminal/**`) — its only purpose is award/redeem
- Customer accounts, registration, wallet (`/wallet/**`, `/b/[slug]/loyalty`)
- Dashboard: Loyalty, Rewards, Redemptions, Customers pages; loyalty metrics
- Notifications tied to rewards

**V1 is now:** public website · restaurant profile `/b/[slug]` · digital menu ·
Wi-Fi · socials / Google Reviews · private feedback (anonymous, optional contact) ·
QR/NFC · owner & manager dashboard (profile, branches, menu, feedback, team, QR,
analytics, settings) · Super Admin · PWA.

**V1 analytics** use real anonymous engagement events (profile view, menu view, QR/NFC
scan, Wi-Fi reveal, review/social/contact click, feedback) — see `DATABASE_DESIGN.md`
`engagement_events`.

Architecture stays V2-ready: `staff` role remains in the DB enum (hidden in UI);
loyalty schema design below is retained as the V2 blueprint.

## 1. Product

Mooko is a multi-tenant customer engagement and loyalty platform for cafés,
restaurants, coffee shops and bakeries. Initial market: Pakistan.

- Domain: https://mooko.app — Tagline: *One tap. Everything connected.*
- One restaurant profile, one universal QR/NFC entry point, one persistent customer
  identity, separate loyalty programme per restaurant, no app download, installable PWA.

Brand: Black `#111111`, Electric Lime `#C7F36B`, White `#FFFFFF`, Background
`#F8F9F6`, Border `#E8EAE5`, Secondary text `#70756D`. Headings Plus Jakarta Sans,
body Inter.

Defaults: country Pakistan, currency PKR, time zone Asia/Karachi, language English.

## 2. Experiences in scope

| # | Experience | Primary routes |
|---|---|---|
| 1 | Public website | `/`, `/about`, `/contact`, `/privacy`, `/terms`, `/login`, `/register`, `/forgot-password` |
| 2 | Restaurant profile | `/b/[slug]`, `/b/[slug]/menu`, `/b/[slug]/loyalty` |
| 3 | Customer auth | `/auth/callback`, `/auth/verify` |
| 4 | Wallet | `/wallet`, `/wallet/[restaurantSlug]`, `/rewards/[rewardId]` |
| 5 | Feedback | `/feedback/[restaurantSlug]` |
| 6 | Restaurant dashboard | `/dashboard/**` (see §6) |
| 7 | Staff terminal | `/terminal`, `/terminal/customer`, `/terminal/customer/[id]`, `/terminal/rewards`, `/terminal/history` |
| 8 | Super Admin | `/super-admin/**` (see §8) |
| 9 | PWA | manifest, service worker, offline fallback, install guide |

## 3. Explicitly excluded from V1

App Clip, native iOS/Android apps, online ordering, cart, online payments,
reservations, table booking, kitchen/delivery management, POS integration, WhatsApp
ordering, cross-restaurant reward balances, automated marketing campaigns,
marketplace, automated subscription billing.

## 4. Roles

| Role | Scope | Notes |
|---|---|---|
| SUPER_ADMIN | Platform | Never self-registrable. Requires MFA (AAL2). |
| OWNER | One or more restaurants | Full restaurant access. At least one active owner per restaurant always. |
| MANAGER | Restaurant | Operational management; cannot manage owners or platform roles. |
| STAFF | Restaurant + assigned branches | Terminal only: lookup, award, redeem, own history. |
| CUSTOMER | Own data | Own profile, own wallet, submit feedback. |

A single auth user may be a customer and also a member of a restaurant.

## 5. Customer experience

- **Profile `/b/[slug]`**: logo, cover, name, description, location, contact, opening
  hours, menu link, Wi-Fi, join loyalty, loyalty progress when signed in, socials,
  Google Reviews link, private feedback. Empty sections hidden. No login needed.
  Only restaurants with status `active` and `is_published = true` are visible.
- **Menu**: categories (sticky nav), item cards with image/description/price,
  unavailable items shown with clear indicator. No ordering.
- **Registration**: full name, email, phone, birthday, required consent. One identity
  per verified email across all restaurants. **[DECISION]** Passwordless email OTP
  (6-digit code) is the primary method — magic links open in Safari rather than the
  installed iOS PWA and break session continuity. Password login optional for
  restaurant users.
- **Join loyalty**: signed-in customer joins a restaurant → `customer_restaurants`
  row + loyalty account for the active programme. No re-registration.
- **Wallet**: all memberships, per-restaurant balance, available rewards, history.
  Shows a personal **member code** (QR + short code) that staff scan/type to identify
  the customer. The code identifies only; it grants nothing without an authenticated
  staff session.
- **Feedback**: overall (required), food, service, atmosphere ratings (1–5), message,
  optional contact. Anonymous allowed, rate-limited. Never presented as a public review.
- **Google Reviews**: opens configured URL in a new tab.

## 6. Restaurant dashboard

Sidebar groups: Overview (Dashboard) · Business (Profile, Branches, Menu) · Customer
engagement (Loyalty, Customers, Rewards, Redemptions, Feedback) · Operations (Staff,
Speed Terminal, QR & NFC) · Insights (Analytics) · Settings (General, Account &
Security). Links filtered by role.

Feature requirements per page are as in the original prompt §10.1–10.13. Key rules:
- All metrics from real records; no fabricated trends.
- Loyalty programme accounting rules are immutable once transactions exist; changes
  create a new programme version (see `DATABASE_DESIGN.md`).
- Rewards are archived, never hard-deleted once referenced.
- Cannot remove/demote the last active owner.
- Analytics never claim revenue, sales or retention without supporting data.

## 7. Staff Speed Award Terminal

Large touch targets, minimal steps. Home shows restaurant, branch, staff name, search,
today's activity. Search by phone, email, name or member code — restricted to
customers who are members of that restaurant (plus exact member-code/phone match to
enrol a walk-in who has a Mooko account). Actions: award stamp, award points (server
computes points from amount), redeem reward. All actions atomic, idempotent, record
the staff member and branch.

## 8. Super Admin

Dashboard (counts, charts, recent activity), restaurants (CRUD, approve, suspend,
reactivate, archive), users (admins), customers (read-only), business categories
(with default templates copied on restaurant creation), plans and manual
subscriptions, activity, audit logs, settings.

Restaurant status lifecycle: `pending → active ⇄ suspended → archived`.
**[DECISION]** V1 restaurants are created by Super Admin only (no public restaurant
self-signup). New restaurants start `pending`; the owner is invited and can set up
the profile; admin approval moves them to `active`.

## 9. Loyalty engine (summary — see `docs/loyalty-engine.md`)

- Ledger first: every balance change is a `loyalty_transactions` row. Balance column
  is a cache updated only inside the same SECURITY DEFINER function.
- Stamp: +N stamps per award (default 1), subject to award limits (cooldown minutes,
  max per day).
- Points: `points = floor(amount_minor × points_per_unit / unit_amount_minor)`, integer
  arithmetic, minimum eligible spend enforced.
- Redemption: row-lock account, verify reward + balance, deduct, create redemption +
  transaction, commit. Idempotency key unique per restaurant.
- Adjustments: owner/manager only, reason required, audited.

## 10. PWA

Manifest (name/short name Mooko, theme `#111111`, background `#FFFFFF`, standalone,
start `/`, scope `/`), icons 192/512 + maskable + apple-touch, service worker with
app-shell + static asset caching, offline fallback page, update prompt, safe-area
insets, install guide (iOS Share → Add to Home Screen; Android prompt or manual).
Never cache authenticated/private responses; never queue mutations offline. Web push
optional (iOS requires installed PWA, iOS 16.4+).

NFC tags contain a plain HTTPS URL. QR and NFC both resolve via
`https://mooko.app/t/[accessPointCode]` → 302 → `/b/[slug]` (lets us count scans and
re-point tags without reprinting) — **[DECISION]**.

## 11. Non-functional

- Mobile-first; 320px → 1440px+; no horizontal overflow anywhere.
- Lighthouse targets: Performance ≥ 90 (mobile, public pages), Accessibility ≥ 95,
  Best Practices ≥ 95, SEO ≥ 95.
- Security per `SECURITY_MODEL.md`. Testing per `TESTING_PLAN.md`.

## 12. Definition of Done

As listed in original prompt §27 — tracked as checkboxes in `PROJECT_STATUS.md`.
