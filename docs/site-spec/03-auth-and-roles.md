# Auth and roles

How each portal signs people in, how long a session lasts, what locks a person out, which cookies and
storage keys exist (names only), and who may open which page or take which action. Branch
`v2-milestones`, 2026-12-18. Browser checks are from Step 0 on the local flags-on build (port 3100);
everything else is from the code, cited by file and line.

## Identities at a glance

| Who | How they are known | Supabase Auth user | Portal |
|---|---|---|---|
| Owner, manager | email + one-time code (or the emailed link) | yes, email | `/dashboard` |
| Staff (V1 role `staff`) | email + one-time code | yes, email | `/dashboard/menu`, `/dashboard/feedback` |
| Counter staff (V2 role `pin_staff`) | name tile + 4-digit PIN on a registered device | yes, hidden user `pin-<user id>@staff.mooko.invalid`, no password, no mail | `/staff` |
| Super Admin | email + one-time code, then a TOTP authenticator code | yes, email, platform role `super_admin` | `/super-admin` |
| Guest | nobody: anonymous | no | `/b`, `/feedback`, `/o` |
| Member (guest with a profile, V2) | httpOnly cookie `mooko_customer`; optional WhatsApp number confirmed by a message | no | `/me`, `/me/card`, `/orders` |

Sources: roles `public.member_role` enum (`owner`, `manager`, `staff`, `pin_staff`) and
`public.platform_role` (`super_admin`) (`05-data-model.md`, Enums); hidden address
`src/lib/engines/identity/auth.ts:2-6`; member cookie `src/lib/engines/identity/customer.ts:3-7`.

## Owner, manager and staff: email code

1. **Request a code** on `/login`: `requestLoginCode` (`src/features/auth/actions.ts:16`). Zod checks the
   address (`src/features/auth/schemas.ts`). Rate limits: 10 requests per 15 minutes per hashed IP and
   5 per 15 minutes per hashed email (`actions.ts:27-29`), message "Too many attempts. Please wait a few
   minutes and try again." (`:31`).
2. Supabase `signInWithOtp` with `shouldCreateUser: false` (`actions.ts:35-41`): sign-in never creates
   an account (accounts come from `/register` or an invitation). An unknown address is treated as
   success so the page does not reveal which addresses have accounts (`:44-47`). A 429 from Supabase
   shows "Too many emails sent. Please wait a minute and try again." (`:48-49`); other failures "We
   couldn't send the code right now. Please try again." (`:52`).
3. The address and the `next` path are kept in the httpOnly cookie `mooko_pending_login` for **10
   minutes** (`src/features/auth/pending.ts:6-7, 24-30`), then the browser goes to `/auth/verify`.
4. **The emailed confirmation step.** The email (template `supabase/templates/magic_link.html`, see
   `07-emails-and-notifications.md`) carries both a 6-digit code and a link:
   - Code on `/auth/verify`: `verifyLoginCode` (`actions.ts:60`). No pending cookie → "Your sign-in
     request expired. Please request a new code." (`:63`). 10 tries per 15 minutes per email (`:71`),
     then "Too many attempts. Please request a new code in a few minutes." (`:73`). Wrong or used code →
     "That code is invalid or has expired." (`:83`).
   - Link: the template builds `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email`
     (`supabase/templates/magic_link.html:20`), with no `next`. `/auth/callback` accepts a PKCE `code` or a `token_hash` + `type`
     (`src/app/auth/callback/route.ts:14-30`); success redirects to `next`, failure to
     `/login?error=link` (`:37`).
5. On success, invitations waiting for this user are activated (`activatePendingInvites`,
   `src/features/auth/invites.ts`), the pending cookie is cleared and the browser goes to `next`
   (default `/dashboard`). `next` must be a same-site path (`src/lib/navigation.ts:6-11`).
6. **Sign out:** `signOut` (`actions.ts:91-95`) ends the Supabase session and goes to `/login`. The PWA
   sign-out button also clears the service worker's runtime caches (`src/components/pwa/sign-out-button.tsx`).

Code length and lifetime come from the Supabase project, not the app. Local values
(`supabase/config.jsonc`): code 6 digits (`:270`), code valid 3,600 s (`:272`), access token 3,600 s
(`:195`), refresh-token rotation on with a 10 s reuse window (`:201-204`), sign-up on (`:206`), email
rate limit 2 per hour (`:231`), sign-ins 30 and verifications 30 per 5 minutes per IP (`:239-241`). The
session `timebox` and `inactivity_timeout` are commented out (`:334-336`), so a session has no fixed end
or idle limit locally beyond the refresh token. **Production values: unknown** (the hosted project's
settings were not read).

**Invitations.** A member row is created `invited` with `invite_expires_at = now() + 14 days`
(`supabase/migrations/20261130193221_onboarding_and_team.sql:57, 208, 212`); signing in activates it.

**Recent sign-in.** Adding counter staff, setting PINs and registering devices need a sign-in less
than 15 minutes old, read from the JWT `amr` timestamps (`src/lib/engines/identity/auth.ts:12-37`);
the UI shows `RecentAuthNotice` (`src/features/identity/components/recent-auth-notice.tsx`).

**Guards.** The proxy redirects a signed-out request for `/dashboard*` or `/super-admin*` to
`/login?next=<path>` (307) and a signed-in `/login` to `/dashboard` (entry `src/proxy.ts`, whose matcher
skips `/api/health`, static files, icons, the manifest and `sw.js`; logic `src/lib/supabase/proxy.ts:34-47`,
`src/lib/navigation.ts:23-27`). This is optimistic; every page checks again with `requireUser`
(`src/features/auth/session.ts:34-40`, verifies the JWT signature with `getClaims`, `:19-32`) and
`getRestaurantAccess(roles)` (`src/features/restaurants/context.ts:33-38`, default roles owner and
manager, `:25`). A hidden counter user who opens an owner page is sent to `/staff` (`session.ts:38`).
A V1 `staff` member who opens `/dashboard` is sent to `/dashboard/menu` (`src/app/dashboard/page.tsx:60-62`).

Browser (Step 0): owner and manager land on Home; an owner of an empty café lands on Home; a new account
with no café sees "Welcome to Mooko" (onboarding).

## Counter staff: PIN on a registered device (V2, `V2_IDENTITY`)

1. **Device registration** (owner or manager, recent sign-in): `registerThisDevice`
   (`src/lib/engines/identity/index.ts:278-296`) creates a `devices` row for a branch and sets the
   httpOnly cookie `mooko_device` = `<device id>.<secret>` for **400 days** (`device.ts:3-6`, `index.ts:289-293`).
   The database keeps only the SHA-256 of the secret (`device.ts:18-21`). Revoking a device (`identity_revoke_device`) deletes the
   cookie when done from that browser and reports "Device removed. Anyone signed in on it was signed
   out." (`index.ts:298-305`); a session on it then ends with reason `device_revoked`.
2. **Counter staff** are added by an owner or manager: a hidden Supabase user plus a `pin_staff`
   membership and PIN in one RPC (`index.ts:147-199`; 30 adds per hour per actor, `:168`). PIN rules:
   4 digits; refuses all-same, straight runs (also wrapping), pairs, a few common PINs and the years
   2000-2030 (`pin.ts:7-24`). Stored as HMAC-SHA256 with the server-only pepper `STAFF_PIN_PEPPER` and the
   restaurant id (`pin.ts:26-33`).
3. **Sign in** on `/staff`: a browser without a valid device cookie cannot sign in (`getCounterDevice`,
   `index.ts:319-345`); with one, it shows the name tiles. `pinSignIn` (`index.ts:379`): 20 tries per 15
   minutes per device (`:385`), then `public.identity_pin_login`
   (`supabase/migrations/20261216130100_v2_identity.sql:551-617`, service role only, `:616-617`):
   - device invalid → `device_invalid`; member not active `pin_staff` of that restaurant, or not
     assigned to the device's branch → `not_allowed` (`:565-581`);
   - wrong PIN → `wrong` with attempts left; the **5th** wrong PIN locks the PIN for **15 minutes**,
     publishes `staff.pin_locked` and writes audit `member.pin_locked` (`:586-603`);
   - right PIN → resets the counter, ends the member's other sessions (`replaced`), opens a
     `staff_sessions` row (`:606-613`).
   The app then mints a normal Supabase session for the hidden user (generateLink, nothing is sent;
   verifyOtp at once) and binds it to the staff session within 2 minutes (`index.ts:374-378`,
   `identity_bind_staff_session`, migration `:620-643`).
4. **Lifetime.** A counter session is live while its last activity is under **30 minutes** old and it
   started under **12 hours** ago (`app.pin_session_id`, migration `:131-150`). Activity is touched at
   most once a minute (`:680-683`). When it is no longer live it is ended with a reason: `device_revoked`,
   `member_removed`, `shift_limit` or `idle` (`:665-677`). "End shift" ends it and signs the browser out
   (`endShift`, `index.ts:487-499`).
5. An owner or manager can unlock a locked PIN or set a new one (`unlockCounterStaff`,
   `setCounterStaffPin`, `index.ts:201-230`).

Browser (Step 0): on a registered device the PIN sign-in opens the console with tabs Orders, Loyalty and
Menu. The wrong-PIN and lockout screens are documented in Step 7.

## Super Admin: two factors

- Same email code as owners, then `/super-admin` checks the platform role: a non-admin gets **404**
  (the area is not revealed) (`src/features/super-admin/guard.ts:15-19`). An admin below AAL2 sees the
  two-factor screen `MfaGate`, which enrols a TOTP authenticator on first use and then verifies a code
  (`src/features/super-admin/components/mfa-gate.tsx`).
- Server actions and admin API routes use `requireAdminAal2` (`guard.ts:26-30`); the database checks the
  same: `app.is_super_admin()` is true only for an unrevoked `super_admin` row **and** a JWT with
  `aal = aal2` (`supabase/migrations/20261130185310_foundation.sql:344-360`).
- Locally TOTP is off (`supabase/config.jsonc:358-360`, `enroll_enabled` and `verify_enabled` false),
  so the admin stops at "Two-factor verification" (Step 0 browser check) and admin pages are "not
  rendered" until the owner approves turning it on locally.

## Guests and members (V2, `V2_CUSTOMERS`)

- A guest has no account. Feedback and page views are anonymous; views use a daily-rotating salted
  hash, never the raw IP (`DATABASE_DESIGN.md`, engagement_events).
- **Opting in** creates a `customers` row and sets the httpOnly cookie `mooko_customer` (32 random
  bytes; the database stores only its SHA-256) for **400 days** (`src/lib/engines/identity/customer.ts:3-12`,
  `customers-server.ts:90-114`); 30 new profiles per hour per IP (`:96-97`). There is no Supabase user:
  every call goes through service-role RPCs keyed by the cookie's hash (`customers-server.ts:22-27`).
- **WhatsApp confirmation:** the guest sends a 6-character code (31 letters and digits without
  look-alikes) to Mooko's number; Meta's webhook delivers the message, the code is matched and the
  number stored; the message text is never stored and nothing is sent back (`customer.ts:14-51`,
  `customers-server.ts:204-299`). Limits: 5 starts per 15 minutes per profile (`:220`), 10 inbound
  messages per hour per sender (`:268`).
- **Clearing the cookie** loses the profile on that browser; the profile itself stays until deleted.
  `deleteCustomerProfile` wipes it on every browser (`customers-server.ts:189-201`). Details in Step 6.

## Cookies and browser storage

Names only. "Set by" is the file that writes it.

| Name | Kind | Lifetime | Holds | Set by |
|---|---|---|---|---|
| `sb-<project ref>-auth-token` (chunked `.0`, `.1` when long) | cookie (Supabase SSR) | refresh-token based | the Supabase session | `@supabase/ssr` through `src/lib/supabase/server.ts:25` and the proxy |
| `mooko_pending_login` | httpOnly, SameSite Lax, Secure in production | 10 min | email and `next` of a pending code | `src/features/auth/pending.ts:23-31` |
| `mooko_restaurant` | httpOnly, SameSite Lax | 1 year | the active restaurant id | `src/features/restaurants/actions.ts:33-38`, `src/features/onboarding/actions.ts:123-128` |
| `mooko_device` | httpOnly, SameSite Lax | 400 days | counter device id and secret | `src/lib/engines/identity/index.ts:286-294` |
| `mooko_customer` | httpOnly, SameSite Lax | 400 days | the guest profile secret | `src/lib/engines/identity/customers-server.ts:103-110` |
| `mooko-install-dismissed` | localStorage | until cleared | "1" after dismissing the install card | `src/components/pwa/install-store.ts:27, 103` |
| `mooko-app-launched` | sessionStorage | tab | "1" once the installed app redirected | `src/components/pwa/standalone-redirect.tsx:13, 24` |
| `mooko-pt` | sessionStorage | tab | time of the last page-transition click | `src/components/page-transition-key.ts:2`, `page-transition.tsx:53` |
| `mooko-intro` | sessionStorage | tab | "1" once the guest-page intro played | `src/components/scan-intro.tsx:12, 64` |
| `mooko-site-intro` | sessionStorage | tab | "1" once the home-page intro played | `src/components/marketing/site-intro.tsx:17` |
| `mooko:cart:<table tag>` | sessionStorage | tab | the guest's table-order cart (nothing queued offline) | `src/features/orders/components/table-order.tsx:34, 54` |
| `mooko:orders:sound` | localStorage | until cleared | the order chime on or off (default on; silent until the page has been tapped once) | `src/features/orders/components/order-board.tsx:28, 66` |

## Role matrix

✓ = allowed, – = not allowed (404, "forbidden" state or redirect), ◐ = partly (see note). Sources: page
guards (`getRestaurantAccess` roles per page), the dashboard navigation roles
(`src/components/dashboard/nav-config.ts:33-56`: Home, QR, Orders, Analytics, Loyalty, Broadcasts for
owner and manager; Menu and Feedback also for `staff`), and `public.role_permissions` read from the
local database. Flag-gated rows need the flag on (`08-feature-flags.md`).

| Page or action | Owner | Manager | Staff (V1) | Counter staff | Guest | Member | Admin |
|---|---|---|---|---|---|---|---|
| Public site, `/login`, `/register` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Guest page `/b/[slug]`, menu, feedback, `/o/[code]` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/me`, `/me/card/[slug]`, `/orders/[id]` | – | – | – | – | – (no profile until they opt in or order) | ✓ | – |
| `/dashboard` Home | ✓ | ✓ | – (to Menu) | – (to `/staff`) | – (to login) | – | – |
| `/dashboard/menu` | ✓ | ✓ | ◐ availability only | – | – | – | – |
| `/dashboard/feedback` | ✓ | ✓ | ✓ | – | – | – | – |
| `/dashboard/qr`, `/analytics`, `/profile`, `/settings`, `/settings/account` | ✓ | ✓ | – | – | – | – | – |
| `/dashboard/orders`, `/orders/tables` | ✓ | ✓ | – | – | – | – | – |
| `/dashboard/loyalty`, `/loyalty/scan` | ✓ | ✓ | – | – | – | – | – |
| `/dashboard/broadcasts` (view) | ✓ | ✓ | – | – | – | – | – |
| Send a broadcast (`broadcasts.send`) | ✓ | – | – | – | – | – | – |
| `/dashboard/staff` | ✓ | ◐ (owner-only parts hidden, `staff/page.tsx:40-66`) | – | – | – | – | – |
| `/dashboard/settings/billing`, payment proof | ✓ | – | – | – | – | – | – |
| Feedback CSV, menu import | ✓ | ✓ | – | – | – | – | – |
| Manage counter staff, devices (`staff.manage`, `device.manage`) | ✓ | ✓ | – | – | – | – | – |
| Loyalty program (`loyalty.manage`) | ✓ | ✓ | – | – | – | – | – |
| Stamp and redeem at the counter (`loyalty.counter`) | ✓ | ✓ | – | ✓ | – | – | – |
| Mark items sold out (`menu.availability`) | ✓ | ✓ | ✓ | ✓ | – | – | – |
| Handle orders (`orders.handle`) | ✓ | ✓ | – | ✓ | – | – | – |
| Tables, void orders (`orders.tables`, `orders.void`) | ✓ | ✓ | – | – | – | – | – |
| `/staff` console | – | – | – | ✓ | – | – | – |
| `/super-admin/*` | – (404) | – (404) | – (404) | – | – | – | ✓ with AAL2 |

## Row-level security behind it

- RLS is on for all 56 tables (`05-data-model.md`, Summary). Policies use four helpers (counts are
  policy uses in the local database):
  - `app.my_restaurant_ids(roles default owner, manager, staff)`: restaurants where the caller is an
    **active** member with one of the roles (51 uses).
  - `app.is_super_admin()`: platform admin **and** AAL2 (39 uses).
  - `app.is_public_restaurant(id)`: restaurant `active` and published, for anonymous reads of the guest
    page (8 uses).
  - `app.can_view_member_profile(id)` (1 use) and `auth.uid()` directly (6 uses, own profile rows).
- 28 tables (mostly V2 engine tables) have RLS on and no policy, so only security-definer functions and
  the service role reach them; each definer function re-checks the caller's role
  (`05-data-model.md`, Functions).
- Counter staff are `pin_staff` members, so `my_restaurant_ids` (default roles owner, manager, staff)
  does **not** include them; their reads go through definer functions that require a live PIN session
  (`app.pin_session_id`).

## Known issues and open questions

- **No session end locally.** With `timebox` and `inactivity_timeout` commented out
  (`supabase/config.jsonc:334-336`), an owner or admin session lives as long as its refresh token is
  used. Production settings unknown.
- **Admin pages cannot be rendered locally** without turning TOTP on in `supabase/config.jsonc`
  (owner's decision pending).
- **V1 `staff` role** is still in the enum, the navigation and the page guards; Step 8 records whether any
  page lets an owner create one.
- **The emailed link drops `next`.** `requestLoginCode` passes `next` in `emailRedirectTo`
  (`actions.ts:40`), but the template link has no `next` (`magic_link.html:20`), so the link always lands
  on `/dashboard` (`safeNextPath` default) while the typed code honours `next`.
- **Code length is not set by the app.** The verify form expects the length Supabase sends; a project
  setting change would change the email and the form together only if the template and the field
  agree (checked in Step 4).
