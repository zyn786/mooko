# Mooko — Testing Plan (V1)

## Layers

| Layer | Tool | Location | Runs |
|---|---|---|---|
| Unit (pure logic: points maths, slug, hours, validation) | Vitest | `tests/unit` | every commit |
| Component | Vitest + React Testing Library | `tests/unit/components` | every commit |
| Database (RLS, RPCs, constraints, concurrency) | pgTAP via `supabase test db` (local) + Vitest integration against staging branch | `supabase/tests`, `tests/integration` | every PR |
| End-to-end | Playwright (Chromium, WebKit, mobile viewports: iPhone 13, Pixel 7, iPad) | `tests/e2e` | every PR + pre-deploy |
| Manual device | Real iPhone (Safari + installed PWA), Android (Chrome + installed), Samsung Internet | checklist below | each release |
| Performance | Lighthouse CI on `/`, `/b/[slug]`, `/b/[slug]/menu`, `/wallet` | CI | pre-deploy |

Test data: deterministic seed (`supabase/seed.sql`) — 2 restaurants (stamp + points),
owner/manager/staff per restaurant, 3 customers (one in both restaurants), 1 super
admin. Never use production data.

## RLS matrix (automated, per table)

For each role (anon, customer A, customer B, staff R1, manager R1, owner R1, owner R2,
super admin): attempt SELECT / INSERT / UPDATE / DELETE on every table and every RPC.
Assert expected allow/deny. Key negatives:
- owner R2 cannot read R1 customers, transactions, feedback, Wi-Fi, members
- staff cannot adjust balances, edit menu, see full PII, see other branches' data
- customer A cannot read B's profile/accounts/transactions
- anon cannot read `restaurant_wifi`, unpublished restaurants, any customer table
- nobody except service role can write `user_roles`
- client cannot UPDATE `customer_loyalty_accounts.balance` or any ledger row

## Functional suites

**Auth:** register (OTP), login, verify, logout, recovery, duplicate email returns
same identity, expired session redirects, super admin without MFA blocked.

**Restaurant:** create (admin), invite owner, accept, edit profile, slug uniqueness +
reserved words, publish/unpublish, branches CRUD, staff invite/role/deactivate,
last-owner protection.

**Menu:** category CRUD, item CRUD, price update exactness, availability, reorder,
public display, hidden items not public.

**Loyalty:** join, award stamp, cooldown, daily max, award points (incl. min spend,
rounding), adjustment with reason, reward unlock threshold, redemption, insufficient
balance, duplicate idempotency key returns same result, 50 parallel awards/redemptions
(no negative balance, no duplicates), inactive programme rejects, suspended
restaurant rejects, programme version change preserves history.

**Customer:** browse without login, join, verify, wallet shows both restaurants with
separate balances, own records only.

**Feedback:** submit (anon + signed in), validation (ratings 1–5, length), rate limit,
owner/manager view + mark reviewed + archive, cross-restaurant denied.

**Super Admin:** access requires role + aal2, create/approve/suspend/reactivate/
archive restaurants, each writes audit log.

**PWA:** manifest valid, SW registered, installability (Lighthouse), icons resolve,
offline fallback served offline, update toast on new SW, Cache Storage never contains
`/wallet`, `/dashboard`, `/terminal`, `/api` entries after authenticated browsing,
caches purged on logout.

**Responsive:** Playwright visits every route at 320, 375, 430, 768, 1024, 1440 and
asserts `document.documentElement.scrollWidth <= innerWidth`.

## Critical E2E journey (must pass before any release)

1 admin creates restaurant → 2 owner gets invite & signs in → 3 completes profile →
4 creates menu → 5 activates loyalty → 6 creates reward → 7 generates QR →
8 customer opens `/t/{code}` → 9 sees profile → 10 browses menu → 11 joins loyalty →
12 verifies OTP → 13 staff opens terminal → 14 finds customer → 15 awards stamp →
16 customer wallet updated → 17 reaches threshold → 18 staff redeems →
19 owner sees redemption → 20 customer submits feedback → 21 owner reviews it.

OTP in E2E: read from local Supabase Inbucket/Mailpit (local) or use Supabase admin
`generateLink` on staging test users.

## Manual device checklist (per release)

- [ ] iPhone Safari: profile, menu, register OTP (code autofill), wallet
- [ ] iPhone: Add to Home Screen, standalone launch, session persists after relaunch,
      safe areas (notch, home bar), keyboard doesn't cover inputs
- [ ] Android Chrome: install prompt, standalone, icons, back button behaviour
- [ ] Samsung Internet: profile + wallet
- [ ] iPad / Android tablet: terminal landscape + portrait
- [ ] NFC tag tap (iPhone XS+, Android) opens profile
- [ ] Printed QR scan from native camera apps

## Gates

A phase is not complete unless: typecheck 0 errors, lint 0 errors, all unit +
integration + RLS tests pass, phase-relevant E2E pass, build succeeds.

## Rate limits on staging (repeated local runs)
All E2E traffic comes from one IP, so many full runs within an hour can hit the real
per-IP limits (feedback, Wi-Fi reveal, registration, contact form) and fail with "Please try again
later". That is the protection working. To reset on **staging only**, run in the SQL
editor: `delete from app.rate_limits where split_part(bucket, ':', 1) in ('wifi','feedback','feedback-ip','register','contact');`

## SQL smoke tests
`supabase/tests/*.sql` run as simulated users inside a transaction and always roll back;
success is the error message `ALL_PASSED: ...` (rls_foundation, rpc_team, staff, self_signup).
