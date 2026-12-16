# V2 milestone M3: business identity — plan (approved)

_2026-12-16. CLAUDE.md: "write the staff-session design in the M3 plan and get the owner's OK
before coding it"._

**Owner approval 2026-12-16:** (1) hidden-user session design as in §2; (2) PINs as HMAC-SHA256
with the `STAFF_PIN_PEPPER` pepper, not argon2id; (3) 30 minutes idle, 12 hours max, plus "End
shift"; (4) PIN staff in M3 get menu availability and End shift only (no feedback, contacts,
settings or billing).

Scope (spec "Identity engine", business users): owner sign-in (exists), memberships (exist),
`access.can`, recent-auth check, device registration, staff with a name + 4-digit PIN, PIN
lockout, device revocation. Customers are M4. Everything behind `V2_IDENTITY` (default off,
needs `V2_EVENTS`).

## 1. The problem

Staff have no email and no account, but every Mooko table is protected by RLS keyed on
`auth.uid()`, and Supabase Auth only issues sessions to users with an email or phone. Staff
must still be isolated to their restaurant (and branch) by the database, not only by app code.

## 2. Proposed design: one hidden Supabase user per PIN staff member

1. **Adding staff (owner or manager, signed in within the last 15 minutes).** The server
   creates a Supabase Auth user with a synthetic, undeliverable address
   `pin-<uuid>@staff.mooko.invalid` (reserved `.invalid` domain: no mail can ever be delivered,
   and the mailer refuses it), no password. An RPC then adds a `restaurant_members` row
   (`role = 'pin_staff'`, `status = active`, display name, branches) and the PIN. The plan's
   team-member limit applies (existing trigger). Event `staff.invited`.
2. **Registering a device.** An owner or manager signs in on the counter tablet/phone and taps
   "Register this device" (recent sign-in required). The server stores the device (branch,
   label, SHA-256 of a random 32-byte secret) and sets an httpOnly, Secure, SameSite=Lax cookie
   `mooko_device = <device id>.<secret>` (400 days). The owner then signs out; the cookie stays.
   Event `device.registered`.
3. **PIN sign-in on that device** (`/staff`). The page shows name tiles for staff of the
   device's branch. Staff tap a name and enter 4 digits. One RPC, in one transaction, checks:
   device exists, not revoked, secret matches, staff member active and allowed in that branch,
   not locked, PIN correct. Wrong PIN: `failed_attempts + 1`; the fifth locks the member for
   15 minutes and publishes `staff.pin_locked` (owner email arrives with Notifications, M6).
   The rate limiter also caps attempts per device (e.g. 20 / 15 min).
4. **Minting the session.** On success the RPC creates a `staff_sessions` row. The server then
   uses the service role to make a one-time sign-in token for the hidden user
   (`auth.admin.generateLink`, which sends nothing) and redeems it on the spot
   (`verifyOtp` with the token hash), which sets normal Supabase session cookies on the device.
   The server binds the new session (`session_id` claim of the JWT) to the `staff_sessions` row.
   From here every query runs as that user, so **RLS isolates tenants exactly as for owners**.
5. **What makes a staff session stop working.** A helper `app.pin_session_ok()` checks, for the
   current JWT's `session_id`: staff session not ended, last activity < 30 minutes ago, started
   < 12 hours ago (shift end), device not revoked, member still active. Every RLS policy and RPC
   that grants anything to `pin_staff` requires it, so ending or revoking takes effect on the
   **next request**, even though the Supabase access token itself lives up to an hour. Activity
   is touched at most once a minute. "End shift" button ends it at once. Sign-outs also revoke
   the Supabase refresh token (best effort).
6. **Revoking a device** ends every staff session on it (spec), immediately via (5).

### Why a separate role `pin_staff` (not `staff`)

Adding a new `member_role` value means every existing V1 policy and helper, which list
`owner, manager, staff`, gives PIN staff **nothing** by default. V1 helpers are not rewritten.
PIN staff then get only what V2 grants explicitly, each with the `pin_session_ok()` check.
V1 email staff keep working exactly as today.

### Alternatives rejected

| Option | Why not |
|---|---|
| Our own cookie session, server uses the service role for staff | Service role bypasses RLS: tenant isolation would rest on app code only. CLAUDE.md forbids |
| Sign our own JWTs | Needs the project's signing key; new Supabase projects use asymmetric keys we don't hold. Fragile |
| Give staff real emails | Spec: staff have no email |

### Accepted risks

- Hidden users appear in `auth.users`. Super Admin's user list and the owner's team list filter
  them out (`role = 'pin_staff'`).
- Someone could call Supabase's sign-in API with a hidden address: Supabase tries to mail an
  `.invalid` address, which fails. No code is ever delivered, so no takeover. Our own sign-in
  form refuses these addresses before calling Supabase.

## 3. PINs

- 4 digits. Rejected: all digits equal (0000), straight runs up or down (1234, 4321, 0123,
  9876 …), pairs (1212, 1122), and 2580, 1004, 6969, 2000–2030 (common years). The PIN must also
  differ from the other staff PINs in the same restaurant (a tile tap + someone else's PIN
  would otherwise sign in the wrong person).
- **Stored as HMAC-SHA256 with a server-side pepper** (new env var `STAFF_PIN_PEPPER`, only in
  Vercel, never in the database), not argon2id as the spec says. Reason: a 4-digit PIN has only
  10,000 values, so any hash (argon2id included) is cracked in seconds once the database leaks.
  A pepper the database never sees makes a database leak alone useless. The guessing defence
  is the lockout + device binding, not the hash. Rotating the pepper means everyone sets a new
  PIN.
- Owner or manager sets and resets PINs (recent sign-in). Staff cannot change their own PIN in
  M3.

## 4. Owners and managers

- Sign-in stays as today (email code or link).
- `requireRecentAuth(15 min)`: read the newest timestamp in the JWT `amr` claim. Needed for:
  adding staff, setting a PIN, registering or revoking a device. When too old, the page asks for
  a fresh code (same sign-in flow, returns to the page).
- `access.can(action)`: permissions as data in `role_permissions (role, permission)` +
  `app.can(restaurant, permission)` used inside RPCs. M3 permissions: `staff.manage`,
  `device.manage` (owner; manager for their branches), `menu.availability` (owner, manager,
  staff, pin_staff). Later milestones add `stamp.award`, `reward.redeem`, `order.work`.
  `public.my_permissions(restaurant)` lets the UI hide what the user can't do.

## 5. Tables (owned by the Identity engine)

| Table | Holds |
|---|---|
| `restaurant_members` (existing, additive) | new role value `pin_staff`, new `display_name` column |
| `devices` | restaurant, branch, label, `secret_hash`, registered_by, last_seen_at, revoked_at, revoked_by |
| `staff_pins` | member id (pk), `pin_hmac`, failed_attempts, locked_until, updated_at |
| `staff_sessions` | id, restaurant, member, device, auth_session_id (unique), started_at, last_seen_at, ended_at, end_reason |
| `role_permissions` | role, permission |

RLS on all. Devices and staff list readable by owners/managers of the restaurant; PIN hashes
and session rows never readable by anyone through the API.

## 6. Screens (flag on only)

- **Dashboard → Staff**: new "Counter staff" section: add (name, branches, PIN), reset PIN,
  unlock, remove. Existing email team stays as is.
- **Dashboard → Settings → Devices**: "Register this device" (branch, label), list with last
  seen, revoke.
- **`/staff`** on a registered device: name tiles → PIN pad (44 px+ keys, 320 px) → signed in.
  Not registered: explains that an owner must register the device first.
- **What PIN staff can do in M3**: mark menu items sold out / available (the V1 staff ability)
  and "End shift". Stamping, redeeming and orders arrive with M5 and M8. No settings, billing,
  feedback or guest contacts (V1 staff can read feedback; PIN staff on a shared counter device
  should not).

## 7. Tests (spec: contract tests, idempotency per handler, PIN lockout, device revocation)

- SQL (`pnpm test:db`): PIN right/wrong, 5th wrong locks 15 min and publishes one
  `staff.pin_locked`, locked member refused even with the right PIN, unlock after 15 min,
  revoked device refused, revoking ends sessions (RLS returns nothing on the next query), idle
  30 min ends the session, 12 h cap, PIN staff can't read feedback/settings/other restaurants,
  manager limited to their branches, plan limit counts PIN staff, trivial and duplicate PINs
  refused, recent-auth required.
- Unit: PIN rules, HMAC, cookie parsing, `requireRecentAuth`, actions re-check role + Zod.
- Local end-to-end: hidden-user session minting against the local Supabase (generateLink +
  verifyOtp), then RLS as that user.

## 8. Questions for the owner

1. Approve the hidden-user session design (§2)?
2. PIN storage: HMAC with a server pepper (§3) instead of argon2id?
3. Session limits: 30 minutes idle and 12 hours max (shift end) plus an "End shift" button?
4. PIN staff in M3: only menu availability + end shift (no feedback access)?
