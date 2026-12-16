# V2 milestone M3: business identity (built)

_2026-12-16. Design and owner approval: `docs/v2/M3-identity-plan.md`. Behind `V2_IDENTITY`
(default off; it also needs `V2_EVENTS=on`). Local database only: nothing is pushed to
production._

## What was built

| Piece | Where |
|---|---|
| New role `pin_staff`, `restaurant_members.display_name` | `supabase/migrations/20261216130000_v2_identity_role.sql`, `…130100_v2_identity.sql` |
| Tables `role_permissions`, `devices`, `staff_pins`, `staff_sessions` (RLS on all) | same |
| `app.can`, `app.pin_session_id`, `app.recent_auth` (JWT `amr`), `public.my_permissions` | same |
| RPCs: add / remove counter staff, set PIN, unlock, list counter staff, register / revoke device, device tiles, PIN login, bind session, current session, end shift, counter menu, counter availability | same |
| Identity engine (public API in `index.ts`) | `src/lib/engines/identity/` |
| Server actions (flag, Zod, role re-check) | `src/features/identity/actions.ts` |
| Team → **Counter staff** (add, change PIN, unlock, remove) | `src/features/identity/components/counter-staff-*.tsx` |
| Settings → **Devices** (register this device, list, remove) | `src/app/dashboard/settings/devices/page.tsx` |
| **`/staff`** counter: name tiles → PIN pad → menu availability + End shift | `src/app/staff/page.tsx` |
| Tests | `supabase/tests/identity_smoke.sql`, `tests/unit/identity.test.ts`, RLS matrix covers the new tables |

Events published in the same transaction as the change: `staff.invited`, `staff.pin_locked`,
`device.registered`, `device.revoked`. No handlers yet (staff lockout email arrives with M6).

## How a counter sign-in works

1. The device cookie `mooko_device=<id>.<secret>` (httpOnly, 400 days) is checked against the
   stored SHA-256 of the secret.
2. `identity_pin_login` (service role) runs in one transaction: device valid and not revoked,
   member active and allowed in the device's branch, not locked, PIN HMAC matches. A wrong PIN
   counts; the fifth locks for 15 minutes and publishes `staff.pin_locked`. Rate limit: 20
   attempts per device per 15 minutes.
3. On success the server makes a one-time token for the member's hidden user
   (`pin-<uuid>@staff.mooko.invalid`) with `auth.admin.generateLink` (sends nothing), redeems it
   with `verifyOtp` (normal Supabase session cookies), and binds the JWT `session_id` to the
   `staff_sessions` row. Binding is allowed once, within 2 minutes.
4. Every right given to `pin_staff` goes through `app.can`, which needs a live session: not
   ended, active in the last 30 minutes, started under 12 hours ago, device not revoked, member
   active. Revoking a device, changing a PIN or removing the member ends sessions at once; the
   next request fails.

PIN staff get only what V2 grants: V1 policies and helpers list `owner, manager, staff`, so the
new role reads nothing (no feedback, settings, contacts, billing; checked in the SQL test).

## Decisions made while building (within the approved plan)

- **HMAC input** is `restaurant_id:pin`, so equal PINs in two restaurants don't match.
- **PIN rules** also refuse two doubled digits (1122, 5599) as "pairs".
- **Managers and branches:** V1 has no branch assignment for managers (`member_branches` is
  staff only), so managers manage counter staff and devices for every branch. Counter staff
  branches are set when they are added (no edit screen in M3: remove and add again).
- **Staff session rows are not readable** through the API (plan §5). Owners see lock and shift
  state through `identity_counter_staff()`.
- **Removing** counter staff deactivates the membership, deletes the PIN and ends sessions. The
  hidden auth user stays (it has no PIN and no active membership, so it can't sign in).
- **Recent sign-in** (15 minutes, JWT `amr`): when too old, the screen shows "Email me a code",
  which sends a normal sign-in code and returns to the page after `/auth/verify`.
- **Guards outside the engine:** the sign-in and invite email schema refuses `*.invalid`; the
  mailer never sends to `*.invalid`; `requireUser` sends hidden users to `/staff`, so they never
  see the dashboard, onboarding or Super Admin; the owner's team list hides `pin_staff`; Super
  Admin shows them as "counter staff" with their name, never the hidden address.
- **Service worker** never caches `/staff` (version bumped to v5).

## Checks

- `pnpm test:db` 9/9 on a fresh `supabase db reset` (identity: add staff, devices, tiles, PIN
  lockout, staff rights, idle, 12 h cap, device revocation, PIN reset, remove, plan limit).
- Unit: 24 new tests (PIN rules, HMAC, cookie parsing, `amr` recent auth, flags, guards, engine
  contract with the RPCs, actions re-checking flag + Zod + role).
- Browser, local stack only, 320 px: owner signs in with an emailed code, registers the device,
  adds two counter staff (trivial and duplicate PINs refused), signs out; Bilal signs in with a
  PIN (wrong PIN counted), is redirected from `/dashboard` to `/staff`, marks an item sold out
  (saved), ends the shift. No horizontal overflow on any screen, no browser errors.

## Go-live (owner, when ready)

1. Answer the open M1 question: which project is production.
2. Back up (`pnpm supabase db dump --linked` schema and `--data-only`).
3. Push the M1 and M3 migrations (all additive).
4. In Vercel: `STAFF_PIN_PEPPER` (`openssl rand -hex 32`; never in the database; changing it
   means every PIN must be set again), `V2_EVENTS=on`, `V2_IDENTITY=on`. Redeploy.
5. `pnpm check:env --production` flags `V2_IDENTITY=on` without `V2_EVENTS=on` or the pepper.
