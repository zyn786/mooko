# Mooko — Security Model (V1)

## 1. Principles

1. Database is the last line of defence: every table has RLS; every privileged
   mutation goes through a SECURITY DEFINER RPC that re-checks the caller.
2. Server code re-checks auth + role + Zod validation on every Server Action and
   Route Handler. UI role checks are cosmetic only.
3. Service-role key is used only in server-only modules (`import 'server-only'`) for
   admin operations that cannot be expressed through RLS (inviting users, sending
   auth emails, decrypting Wi-Fi). Never imported by client code; never `NEXT_PUBLIC_`.
4. Least privilege: anon can read only published public data and call
   `submit_feedback` / `resolve_access_point`.

## 2. Authentication

- Supabase Auth via `@supabase/ssr` with `Secure`, `SameSite=Lax` cookies. No tokens in
  localStorage. Note: these session cookies are **not** HttpOnly — the Supabase browser
  client (used for MFA enrolment) must read them. Mitigations: strict CSP, no
  `dangerouslySetInnerHTML` with user data, short JWT expiry, refresh-token rotation.
  App-owned cookies (e.g. `mooko_pending_login`, `mooko_restaurant`) are HttpOnly.
- `middleware.ts` refreshes the session on each request; server code calls
  `supabase.auth.getUser()` / `getClaims()` (verified), never trusts `getSession()`
  for authorization.
- Customers: email OTP (6-digit code). Restaurant users: email OTP or password.
- Super Admin: must have TOTP MFA enrolled; `/super-admin` and `app.is_super_admin()`
  require `aal2`. Super Admins are created only by seed script / existing super admin;
  public signup never writes `user_roles`.
- Invitations: random 32-byte token, only SHA-256 hash stored, 7-day expiry,
  single-use, bound to invited email.

## 3. Authorization matrix (summary)

| Capability | Customer | Staff | Manager | Owner | Super Admin |
|---|---|---|---|---|---|
| View own wallet | ✓ | | | | |
| Terminal lookup/award/redeem | | ✓ (assigned branches) | ✓ | ✓ | |
| Adjust balance / cancel redemption | | | ✓ | ✓ | |
| Menu, rewards, profile, branches | | | ✓ | ✓ | ✓ |
| Loyalty programme rules | | | | ✓ | ✓ |
| Staff management | | | staff only | ✓ | ✓ |
| Owners / ownership transfer | | | | ✓ | ✓ |
| Restaurant status, plans | | | | | ✓ |
| Platform roles | | | | | ✓ |

Customer PII shown to staff is minimised: name, masked phone/email, balance. Full
contact details only for manager/owner. Export (CSV) owner-only, audited.

## 4. Tenant isolation

- Every tenant row carries `restaurant_id`; policies check
  `(select app.has_role(restaurant_id, ...))`.
- Staff search only returns customers already in `customer_restaurants` for that
  restaurant, except exact match on member code or full E.164 phone (to enrol a
  walk-in), which returns name + member code only.
- Automated tests attempt cross-tenant reads/writes for every table (see
  `TESTING_PLAN.md` §RLS).

## 5. Loyalty integrity

- Balances: `check (balance >= 0)`; column UPDATE privilege revoked from clients.
- Ledger append-only (trigger blocks UPDATE/DELETE).
- `SELECT … FOR UPDATE` on account row serialises concurrent awards/redemptions.
- Idempotency key (client-generated UUID per action) unique per restaurant; retries
  return original result.
- Award limits (cooldown, daily max) enforced inside RPC.
- Every RPC writes `actor_id`, `branch_id`, `request_id`; sensitive ones also write
  `audit_logs`.

## 6. Secrets & sensitive data

| Secret | Where |
|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel server env only |
| `APP_ENCRYPTION_KEY` (32-byte base64) | Vercel server env only; rotation via key id prefix on ciphertext |
| `CLOUDINARY_API_SECRET` | server only; client gets short-lived signed upload params |
| `RESEND_API_KEY` | server only |

Wi-Fi passwords: AES-256-GCM encrypted at app layer; table has no anon/customer
policy; plaintext returned only by `/api/wifi/[restaurantId]` (rate-limited, published
restaurants only, `Cache-Control: no-store`). Accepted risk: Wi-Fi password is
semi-public by nature (shown to every guest); encryption prevents bulk DB exposure.

## 7. Input & output

- Zod schemas shared by client forms and server actions (`src/features/*/schemas.ts`).
- Text rendered via React (auto-escaped); no `dangerouslySetInnerHTML` with user data.
- URLs (social, review, maps) validated: `https:` only, allow-listed hosts for socials.
- Uploads: Cloudinary signed uploads, server signs only for `image/jpeg|png|webp`,
  ≤ 5 MB, folder bound to `restaurants/{restaurantId}/`, caller must be manager+.
- Security headers via `next.config`: CSP (nonce-based scripts), HSTS,
  `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy` (camera allowed self — terminal QR scan), `frame-ancestors 'none'`.

## 8. CSRF, rate limiting, abuse

- Server Actions: Next.js origin check (built-in) + SameSite cookies.
- Route Handlers that mutate: verify `Origin` header against `NEXT_PUBLIC_APP_URL`.
- Rate limits (Postgres-backed `app.check_rate_limit`, keyed by user id or hashed IP):
  OTP request 5/15 min per email+IP, feedback 5/hour per IP per restaurant,
  Wi-Fi reveal 20/hour per IP, terminal search 60/min per staff, awards via cooldown.
- Supabase Auth built-in rate limits + CAPTCHA (Turnstile) to be enabled on
  production auth endpoints — **open item**.

## 9. PWA cache isolation

- Service worker caches only: build assets (`/_next/static/*`), fonts, icons, the
  offline page, public Cloudinary images, and the public guest pages `/b/<slug>` and
  `/b/<slug>/menu` (network-first; the saved copy is used offline or after 3.5 s). Guest
  page HTML is identical for every visitor (verified 2026-12-05: no cookies, no owner
  data); the Wi-Fi password is fetched from `/api/wifi` and never cached. A redirect or
  error response removes the saved copy (e.g. lapsed subscription).
- Network-only for: `/api/*`, `/wallet*`, `/dashboard*`, `/terminal*`,
  `/super-admin*`, `/auth*`, any request with `Authorization` or Server Action header.
- Cache cleared on logout (`postMessage` to SW → delete runtime caches).
- No Background Sync / queued mutations.

## 10. Audit

Audited actions include: restaurant create/approve/suspend/reactivate/archive,
member invite/role change/deactivate, ownership transfer, programme activate/retire,
reward create/archive, balance adjust, redemption cancel, customer export, Wi-Fi
change, admin role grant/revoke. Audit rows are append-only.

## 10a. Accepted advisor warnings

Supabase lint `0029 authenticated_security_definer_function_executable` flags the
public RPCs (`admin_*` incl. `admin_add_owner` / `admin_set_platform_admin`,
`add_member`, `update_member_role`, `set_member_active`, `accept_pending_invites`,
`can_manage_team`, `set_member_branches`, `set_menu_item_availability`). This is by
design: they are the only write path for those tables/columns, each re-checks
`auth.uid()` + role (and `aal2` for admin RPCs) before doing anything, and
`supabase/tests/rpc_team_smoke.sql` + `supabase/tests/staff_smoke.sql` prove the denials.
Any **new** SECURITY DEFINER function in `public` must meet the same bar and get a test.

Lint `0028 anon_security_definer_function_executable`:
- `public.restaurant_has_wifi` — returns only a boolean, and only `true` for restaurants
  that are already public.
- `public.restaurant_wifi_ssid` — returns only the network name (SSID), only for public
  restaurants whose restaurant-wide Wi-Fi is visible; `null` otherwise. Owner decision
  2026-12-06: the guest page shows the SSID on its Wi-Fi tile (a network name is broadcast
  to anyone in range anyway). The Wi-Fi **password** is never readable by anon (see §10b).
- `public.restaurant_public_rating` — returns only `average` + `total` (no rows, no text,
  no contact data), only for public restaurants that haven't hidden the rating, and only
  from 5 ratings up. Individual feedback stays behind RLS.

## 10a-2. Staff role (D19)
Staff: read menu, toggle `is_available` via `set_menu_item_availability` (no UPDATE
policy on menu tables, so nothing else is writable), read feedback (no UPDATE). The app
never selects guest contact columns for staff; note RLS itself still permits staff to read
them, since feedback is restaurant-wide in V1. Branch scope (`member_branches`) is set by
owners via `set_member_branches`; feedback has no branch in V1, so it is not branch-scoped.

Lint `auth_leaked_password_protection`: Mooko uses passwordless email codes, so this
has no effect today; enable it in the Supabase dashboard anyway before production.

## 10b. Wi-Fi password handling (implemented Phase 3)

- Encrypted in the app (AES-256-GCM, `src/lib/crypto.ts`) with the restaurant id as
  additional authenticated data, so a ciphertext can't be moved to another restaurant.
- DB check constraint only accepts `v1:` ciphertext; `restaurant_wifi` has no anon policy.
- Dashboard never receives the password or ciphertext (only `hasPassword`).
- Guests get it from `POST /api/wifi`: same-origin only, 20/hour per visitor per
  restaurant, only for approved + published restaurants with the Wi-Fi section on,
  `Cache-Control: no-store`. The password is never in page HTML or the public cache.
- `APP_ENCRYPTION_KEY`: 32 bytes as hex or base64. Rotating it requires re-entering Wi-Fi
  passwords (key-id versioning is future work).

## 10c. Scans and analytics (Phase 5)

- `access_points` / `engagement_events` are never writable by clients; the server
  writes them with the service role only after validating the code / restaurant state.
- Owners cannot set or change `scan_count` (column grants + insert policy).
- Visitor identity for analytics is `HMAC(APP_ENCRYPTION_KEY, ip|user-agent|UTC date)`,
  truncated — rotates daily, not reversible, no cookies. Rate limited per visitor.
- QR downloads are authenticated and RLS-scoped; codes contain only a public URL.

## 10d. Super Admin (Phase 8)

- Every admin read/write requires the `super_admin` role **and** an AAL2 (TOTP) session,
  checked in the UI gate, in each server action, and in the database
  (`app.is_super_admin()` in RLS policies and RPCs).
- Admin-managed tables (categories, plans, subscriptions) are audited by trigger;
  admin RPCs (`admin_add_owner`, `admin_set_platform_admin`, status changes) audit
  explicitly. Admins can't revoke themselves or the last admin.
- Owners can read only the plan their own restaurant is on.

## 11. Known open items

- CAPTCHA provider decision (Turnstile recommended).
- Error monitoring vendor (Sentry recommended) — must scrub PII.
- Data retention / deletion policy for customer accounts (right-to-delete flow).
