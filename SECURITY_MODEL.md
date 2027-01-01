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
  OTP request 5/15 min per email+IP, feedback 5/hour per browser and 30/hour per IP per restaurant,
  Wi-Fi reveal 20/hour per browser and 300/hour per IP per restaurant, engagement events 1,500/hour per IP
  and 60/min per visitor hash, both per restaurant, terminal search 60/min per staff, awards via cooldown.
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
- Guests get it from `POST /api/wifi`: same-origin only, 20/hour per browser and 300/hour per IP
  per restaurant (`guestLimit`), only for approved + published restaurants with the Wi-Fi section on,
  `Cache-Control: no-store`. The password is never in page HTML or the public cache.
- `APP_ENCRYPTION_KEY`: 32 bytes as hex or base64. Rotating it requires re-entering Wi-Fi
  passwords (key-id versioning is future work).

## 10c. Scans and analytics (Phase 5)

- `access_points` / `engagement_events` are never writable by clients; the server
  writes them with the service role only after validating the code / restaurant state.
- Owners cannot set or change `scan_count` (column grants + insert policy).
- Visitor identity for analytics is `HMAC(APP_ENCRYPTION_KEY, ip|user-agent|UTC date)`,
  truncated — rotates daily, not reversible, no cookies. The event limits are high on purpose: guests
  on a café's Wi-Fi share one IP, and a per-browser limit would need a cookie. The cost: one address can
  add up to 1,500 false events an hour to a café's counts.
- Guest limits (Wi-Fi, feedback) use their own cookie, because guests at a café share one IP and often
  one user agent: `mooko_guest` is a random id, httpOnly, SameSite=Lax, one hour, set only on those two
  actions, stored only as a keyed hash in `app.rate_limits`, and never used for analytics. Dropping it
  gives a new per-browser count, so the per-IP cap is the real limit on scripts.
- QR downloads are authenticated and RLS-scoped; codes contain only a public URL.

## 10d. Super Admin (Phase 8)

- Every admin read/write requires the `super_admin` role **and** an AAL2 (TOTP) session,
  checked in the UI gate, in each server action, and in the database
  (`app.is_super_admin()` in RLS policies and RPCs).
- Admin-managed tables (categories, plans, subscriptions) are audited by trigger;
  admin RPCs (`admin_add_owner`, `admin_set_platform_admin`, status changes) audit
  explicitly. Admins can't revoke themselves or the last admin.
- Owners can read only the plan their own restaurant is on.

## 10e. V2 event engine (M1)

- Event tables are invisible to restaurant members and anon (RLS, no grants); Super Admins
  with AAL2 may read them. Writes go only through SECURITY DEFINER RPCs granted to
  `service_role` (`events_publish`, `events_claim`, `events_complete`, `events_run_scheduler`)
  or called inside other RPCs (`app.publish_event`).
- Payloads carry ids and numbers only: `validate.ts` refuses secret-named keys, free text over
  200 characters and payloads over 8 KB; the database caps size and shape again. Auth emails
  never go through events.
- `/api/cron/tick` needs `Authorization: Bearer <CRON_SECRET>` (compared in constant time) and
  answers 404 while `V2_EVENTS` is off. pg_cron sends the Vault secret `app-cron-secret`.
- Replaying a dead delivery re-checks Super Admin + AAL2 in the server action and in the RPC,
  and is audited (`event_delivery.replay`).

## 10f. V2 counter staff and devices (M3)

- Counter staff have no email. Each has a hidden Supabase user at the reserved, undeliverable
  domain `staff.mooko.invalid`; the sign-in/invite schema and the mailer refuse `*.invalid`,
  and `requireUser` sends these users to `/staff` only.
- A session is minted only after `identity_pin_login` (service role, one transaction) accepts a
  registered, unrevoked device (httpOnly cookie, SHA-256 of a 32-byte secret stored) and the
  PIN; it is bound once to a `staff_sessions` row via the JWT `session_id`. Tenant isolation
  stays in RLS: the role `pin_staff` matches no V1 policy, and every V2 grant goes through
  `app.can`, which needs a live session (30 min idle, 12 h max, device not revoked, member
  active). Revoking a device, changing a PIN or removing a member takes effect on the next
  request.
- PINs: 4 digits, trivial ones refused, unique per restaurant, stored as
  HMAC-SHA256(`STAFF_PIN_PEPPER`, restaurant_id:pin). The pepper lives only in the app
  environment. Five wrong PINs lock the member for 15 minutes (`staff.pin_locked`); attempts
  are also rate limited per device (20 / 15 min).
- Adding staff, setting PINs and registering devices need a sign-in in the last 15 minutes
  (JWT `amr`), checked in the action and again in the RPC. Revoking a device does not, so a
  lost device can be cut off at once.
- Session rows and PIN hashes are never readable through the API.

## 10g. V2 customer profiles and WhatsApp verification (M4)

- Opt-in only: no cookie and no row until the guest taps "Create my profile" on `/me`. The
  cookie `mooko_customer` is httpOnly, SameSite=Lax, 400 days, and holds a 32-byte random
  secret; the database stores only its SHA-256.
- `customers`, `customer_devices`, `verification_requests` and `consents` have RLS on and no
  grants to `anon` or `authenticated`. All access is through service-role RPCs keyed by the
  cookie hash, so a browser can only read or change its own profile; owners and staff cannot
  see customers.
- WhatsApp is inbound only. The webhook checks `X-Hub-Signature-256` (HMAC-SHA256 of the raw
  body with `WHATSAPP_APP_SECRET`, constant-time compare) and the phone-number id, caps the body
  at 256 KB, and ignores everything but text messages. The message text is never stored; only
  the sender number of a matching, unexpired code is. Meta's message id makes redelivery a
  no-op. Senders are rate limited (10/hour, hashed key); code requests 5 / 15 min per customer.
- Codes: 6 characters from a 31-letter alphabet, valid 10 minutes, single use, stored hashed.
  A new request cancels the previous one.
- Merge keeps the profile that already owns the verified number; the other row is wiped.
- Self-service delete erases personal fields, revokes consents and forgets every device at once.
- Event payloads carry ids and field names, never values.

## 10h. V2 loyalty (M5)

- Stamps and rewards change only in SECURITY DEFINER RPCs that write a `loyalty_transactions`
  row in the same transaction; the ledger is append-only (trigger) and every row has a unique
  idempotency key. The counter's "Add stamp" sends one key per opened card, so retries never
  double-stamp.
- The counter needs `loyalty.counter`. A PIN session acts at its registered device's branch; the
  RPC re-checks the live session and device, not just the app. Owners and managers name a branch
  they can access. Server Actions re-check the PIN session or the owner/manager role first.
  Counter RPCs are rate limited (120 per minute per user).
- The card's counter code: 6 characters, 5 minutes, one stamp, stored as SHA-256; a new code ends
  the older ones. Staff see only the card's stamps and rewards, never the customer's name or
  number. Redeeming needs the live code and a WhatsApp-verified customer.
- Cards, rewards, ledger and codes have no grants; guests reach their own card only through
  service-role RPCs keyed by the customer the cookie resolves to.
- Camera: `Permissions-Policy` keeps `camera=()` everywhere except `/staff` and `/dashboard`,
  which get `camera=(self)` only while `V2_LOYALTY=on` (decided at build time; all of
  `/dashboard` because client-side navigation keeps the first document's policy). Frames are
  decoded in the browser and never uploaded.
- Event payloads carry ids, counts and month strings only.

## 10i. Menu scan (AI import)

Details: `docs/menu-import.md`.

- `DEEPSEEK_API_KEY` is a server-only secret (`optionalServerEnv`), read only in
  `src/lib/menu-import` (`server-only`). Without it the button is hidden and the route returns 503.
- `/api/menu-import`: same-origin check, owner/manager of the active restaurant, `restaurantId`
  must match it. Files are checked by their bytes (JPG/PNG/WebP/PDF), at most 6 files, 4 MB in
  all. Nothing is stored; the draft goes back to the browser only.
- Cost control: `menu_import_start` re-checks the role and allows `MENU_IMPORT_DAILY_LIMIT`
  scans per restaurant per 24 h (advisory lock, so parallel requests can't race past it); a 55 s
  deadline aborts the AI call.
- Prompt injection: menu text is data. The system prompt says so, the answer is constrained to a
  JSON schema, and `normalize.ts` drops anything outside known shapes and limits. The worst a
  hostile menu can do is put wrong text in a draft the owner reviews before adding.
- Adding: server action re-checks auth, role and Zod; `menu_import_apply` (SECURITY DEFINER,
  `search_path = ''`) re-checks the role, and the table checks, caps and plan trigger apply.
  Add only: no update or delete of existing rows.
- Errors shown to owners are fixed messages; provider errors are logged server-side only.
- DeepSeek (data stored in China) is listed as a processor on `/privacy` while the scan is configured.
- "Help me choose" (`V2_AI_PICKS`, `src/features/menu/ai-actions.ts`) is public. Only the typed wish and the
  public menu go to DeepSeek; the wish is not stored or logged. Limits per hour and café: 20 per guest, 150 per
  address; and 500 a day per café. The answer is a list of numbers mapped back to dishes in stock, so it can't
  add dishes or links; its short reasons are shown as plain text.

## 10j. V2 notifications (M6)

Details: `docs/v2/M6-notifications.md`.

- `VAPID_PRIVATE_KEY` is a server-only secret. The public key goes to the browser as a prop
  from the server, never as `NEXT_PUBLIC_`.
- Engine tables (`notification_templates`, `notification_rules`, `push_subscriptions`,
  `notifications`) have RLS on and no client grants. The engine RPCs are service-role only.
  Owners reach only `notification_guest_rules` and `notification_set_rule`; both re-check
  owner/manager inside the RPC, and the second is audited.
- Guests add or remove a browser only through server actions that resolve the customer from the
  httpOnly cookie. Zod checks the subscription: https endpoint, base64url keys. Rate limited to
  20 per hour per guest. Consent for offers is the identity engine's `push` consent per
  restaurant, unticked by default.
- Payloads carry the restaurant name, reward label and a same-site path, never contact details.
  The service worker opens only paths on this origin, and nothing about the message is cached.
- Engagement messages need consent, a weekly cap (2 per guest per restaurant) and quiet hours
  (22:00 to 08:00 local). Events older than 24 hours send nothing.
- One decision per event, recipient and channel, enforced by a unique index. Resends use the same
  push topic or email idempotency key, so retries never show twice.
- Deleting a guest profile revokes its browsers (via `consent.changed`). A merge moves them to the
  surviving profile.
- The push service of the browser maker (Google, Apple, Mozilla) is listed on `/privacy` while
  notifications are on.
## 10k. V2 analytics (M7)

Details: `docs/v2/M7-analytics.md`.

- Rollup tables (`analytics_daily`, `analytics_hourly`, `analytics_customer_stats`) and
  `notification_user_prefs` have RLS on and no client grants. Rebuild and digest RPCs are
  service-role only.
- Dashboards read only `analytics_guest_summary`, which re-checks owner or manager and limits a
  manager with assigned branches to them. It returns counts only, never customer ids or contacts.
- Visits are recorded only for a guest who chose a Mooko profile, resolved from the httpOnly
  cookie on the server; anonymous visitors are never linked to a profile. The beacon keeps its
  same-origin check and the visit runs after the response.
- `set_member_branches` now accepts managers too; it still re-checks the owner and is audited.
- The weekly summary switch is per person: `notification_set_my_pref` only changes the caller's
  own row and needs the owner role. Digest payloads are numbers only.

## 10l. V2 table orders (M8)

Details: `docs/v2/M8-orders.md`.

- `order_tables`, `orders`, `order_items`, `order_status_history` and `analytics_item_daily`
  have RLS on and no client grants (`revoke all` from public, anon, authenticated). Clients
  only call RPCs.
- Guests act through the server: `order_place`, `order_for_customer` and
  `order_cancel_by_customer` are service-role only, and the customer id comes from the httpOnly
  profile cookie, never from the browser. An order opens only for the customer who placed it.
  Placing an order creates the anonymous profile cookie when missing (owner decision; privacy
  page updated).
- Abuse limits: a real table tag (10 characters from a 31-letter alphabet, rotatable); 3 open
  orders per table; 6 orders per guest per 10 minutes (in the RPC); 30 per network address per
  10 minutes (server action, hashed address); one order per client key; staff must accept
  every order, so spam stays visible.
- Prices and names are read from the menu inside the RPC (visible, available items of the
  table's restaurant only); the browser's prices are never trusted. Money is bigint minor units.
- Staff moves (`order_live`, `order_advance`, `order_void`) re-check `app.can` per permission.
  A live PIN session is bound to its registered device's restaurant and branch inside the RPC;
  owners and managers must pass a branch they can access. Only owners and managers void, with a
  reason, audited (`order.void`). Table changes are audited too.
- Counter alerts: `push_subscriptions` rows now belong to exactly one of a customer or a device
  (check constraint). `push_subscribe_device` is service-role only and the action needs a live PIN
  session on the registered device cookie. Push text comes from config templates; event payloads
  carry ids and numbers only, never item names or notes.
- `/o/` and `/orders/` are in the service worker's private list (never cached, version v8).

## 10m. V2 broadcasts (M9)

Details: `docs/v2/M9-broadcasts.md`. Approved by the owner on 2026-12-17 for web push and email
only; no WhatsApp, nothing automatic.

- `broadcasts` has RLS on and no client grants. Owners and managers use `broadcast_list`
  (`broadcasts.view`); only owners use `broadcast_create` and `broadcast_cancel`
  (`broadcasts.send`). Every RPC re-checks `app.can`, the server actions re-check the owner role
  and Zod, and creates and cancels are audited.
- Abuse limits: the plan's monthly quota `broadcasts_per_month`, checked under an advisory lock;
  sends at most 14 days ahead; 10 creates per user per hour (server action); the per-guest weekly
  engagement cap of 2 per restaurant; quiet hours 22:00–08:00.
- Consent: a guest receives a broadcast only with that restaurant's consent for the channel
  (`push`, or the new `email_marketing`, which is off by default and needs an email address). The
  engine checks consent again just before each message is sent.
- Privacy: owners see counts per segment and per broadcast, never who. Segment data comes
  through the Identity, Loyalty and Analytics read APIs as ids and flags. A guest's email address
  is read only at send time (`identity_broadcast_contact`, service role) and is never stored on
  the message or in an event.
- One-tap unsubscribe: the token is the message's random id.
  - `POST /api/unsubscribe/<id>` (RFC 8058 `List-Unsubscribe-Post`, and the push "Stop offers"
    action) revokes that restaurant's consent for that channel.
  - `GET` only redirects to `/u/<id>`, so mail scanners never unsubscribe anyone.
  - Both are rate limited per hashed network address and return 404 for unknown ids or while the
    flag is off.
- The service worker accepts only `/api/unsubscribe/<uuid>` as an action target and keeps `/u/`
  private (never cached, version v9).
- Email goes through the shared mailer; test addresses are never sent.

## 11. Known open items

- CAPTCHA provider decision (Turnstile recommended).
- Error monitoring vendor (Sentry recommended) — must scrub PII.
- Data retention / deletion policy for customer accounts. Self-service delete exists (M4,
  §10g); still open: how long wiped and merged rows are kept, and deleting profiles left
  unused for a long time.
