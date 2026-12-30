# V2 milestone M4: customer identity — built

_2026-12-16. Plan and owner answers: `docs/v2/M4-customers-plan.md`. Behind `V2_CUSTOMERS`
(needs `V2_EVENTS`). Built and tested on the local Supabase stack only; production untouched._

## What was built

| Piece | Where |
|---|---|
| Tables `customers`, `customer_devices`, `verification_requests`, `consents` + RPCs | `supabase/migrations/20261216140000_v2_customers.sql` |
| SQL tests (create, stages, verify, consents, merge, rls, delete) | `supabase/tests/customers_smoke.sql`; `rls_tenant_matrix.sql` covers `consents` |
| Engine API (customer half of Identity) | `src/lib/engines/identity/customers-server.ts`, `customer.ts`, exported from `index.ts` |
| WhatsApp inbound provider (interface + Meta implementation) | `src/lib/whatsapp/index.ts`, `meta.ts` |
| Webhook | `src/app/api/whatsapp/webhook/route.ts` (GET handshake, POST messages) |
| Profile page | `src/app/me/page.tsx`, `src/features/customers/*` |
| Privacy text (only while the flag is on) | `/privacy#customer-profiles`, Settings → Privacy & data → Guest profiles |
| Unit tests (25) | `tests/unit/customers.test.ts` |

## How it works

- **Opt-in only.** A plain visit or tap sets nothing. On `/me` the guest taps "Create my profile":
  `customer_create` stores SHA-256 of a 32-byte secret, the browser gets the secret as the httpOnly
  cookie `mooko_customer` (400 days), and a platform-wide `profile_data` consent is recorded.
- **Stages** are computed: anonymous → identified (name) → verified (WhatsApp) → complete
  (verified + email + birthday). Birthday is month and day only.
- **Verification.** "Verify on WhatsApp" creates a request (10 minutes, earlier pending ones
  cancelled) with a 6-character code from a look-alike-free alphabet; only its hash is stored.
  The page shows the code and a `wa.me` link with "Mooko code: XXXXXX" prefilled, then polls every
  3 s. Meta posts the message to `/api/whatsapp/webhook`; the route checks `X-Hub-Signature-256`
  (HMAC-SHA256 of the raw body with the app secret) and our phone-number id, and passes sender +
  text to `completeVerificationFromInbound`. The engine finds the code, rate limits the sender
  (10/hour, hashed), and `customer_complete_verification` matches, checks expiry and stores the
  number. Meta's message id makes redelivery a no-op. The message text is never stored, and
  nothing is ever sent back.
- **Hidden numbers (2026-12-30).** Guests with a WhatsApp username may reach the webhook without
  a phone number, only with Meta's business-scoped user id (`from_user_id`). It is stored in
  `customers.whatsapp_user_id` and verifies like a number (migration
  `20261230120000_customer_whatsapp_user_id.sql`). The number is matched first, then the id; a
  message that links two profiles joins them. The id is never sent to the browser: `/me` shows
  "WhatsApp verified". Meta issues a new id when a guest changes number, so a guest who hides the
  number and changes it starts a new profile.
- **Merge.** If the number already belongs to another customer, the requesting one merges into it
  (the verified owner survives): devices and consents move (duplicates revoked), empty fields are
  filled, the old row is wiped and points to the survivor (`merged_into`). The other browser's
  cookie keeps working and now shows the joined profile. Event `customer.merged`.
- **Consents.** Per restaurant for `push` and `whatsapp_marketing`, platform-wide for
  `profile_data`; history kept (grant = new row, revoke = `revoked_at`). RPCs
  `customer_set_consent` and `customer_has_consent` are in place and tested; their UI comes with
  the features that use them (push in M6; WhatsApp outbound is excluded from V2).
- **Delete.** "Delete my profile" revokes consents, deletes devices and verification requests,
  wipes personal fields and clears the cookie. The empty row stays so later references hold.
- **Events** (payloads carry ids and field names only): `customer.created`,
  `customer.profile_updated {fields}`, `customer.verified`, `customer.merged`, `consent.changed`.

## Decisions taken while building

- `V2_CUSTOMERS` is its own flag so counter staff (M3) can go live before Meta is set up.
- Customer tables have no grants at all: restaurants can't see customers (spec: no customer list
  in V2). The app reaches them only through service-role RPCs keyed by the cookie hash, so one
  browser can only ever read or change its own profile.
- Not in M4, because nothing uses them yet: creating a customer on tap and `visit.recorded` (M5,
  with the loyalty card), `customers.listBirthdays` and `customer.birthday` (M5/M6).
- `/me` is not linked from the guest page yet; M5 adds the entry point with the loyalty card.
- The profile page tells guests "Restaurants never see your profile". Revisit that sentence in M5
  if the loyalty card shows a name to staff.

## Checks

- `pnpm test:db` 10/10 (new `customers_smoke`), typecheck, lint, `pnpm test` 29 files / 337
  tests, `pnpm build` (`/me` is a static 404 with the flag off; the webhook returns 404).
- `pnpm check:env` refuses `V2_CUSTOMERS=on` without `V2_EVENTS=on` or the four WhatsApp values.
- Browser, local stack, flag on: create profile, save name/email/birthday, start verification,
  signed fake Meta webhook → page flipped to verified and complete; wrong signature 401; replay of
  the same message id changed nothing (one `customer.verified`); GET handshake echoed the
  challenge; delete returned to the opt-in card. `/me` (both states) has no horizontal overflow
  at 320 px; no console or server errors.

## Before going live (owner)

1. Meta Business account and a WhatsApp Cloud API number for Mooko (outside task).
2. In the Meta app: webhook URL `https://<domain>/api/whatsapp/webhook`, verify token =
   `WHATSAPP_VERIFY_TOKEN`, subscribe to `messages`.
3. Set in Vercel: `V2_CUSTOMERS=on` (with `V2_EVENTS=on`), `WHATSAPP_APP_SECRET`,
   `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_NUMBER`.
4. Review the privacy text (`/privacy#customer-profiles`, Settings → Privacy & data) with the
   flag on, before switching it on in production.
5. Back up, then push the migrations (after M1 and M3's), including `20261230120000`, before
   deploying this code: the webhook calls the four-argument `customer_complete_verification`.
