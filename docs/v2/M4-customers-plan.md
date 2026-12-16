# V2 milestone M4: customer identity — plan (approved)

_2026-12-16. Spec: `docs/v2/SPEC.md` → Identity engine → Customers._

**Owner answers 2026-12-16:** (1) the customer cookie is set only on opt-in (opening "My profile"
and creating it), never on a plain tap or visit; (2) marketing consents are per restaurant,
`profile_data` is platform-wide; (3) customers can delete their own profile; (4) I draft the
privacy text, shown only while customer profiles are on, owner reviews before go-live.

## Scope

Anonymous customers, the four profile stages, WhatsApp verification (inbound only), merge,
consents. Behind a new flag `V2_CUSTOMERS` (needs `V2_EVENTS`), separate from `V2_IDENTITY` so
counter staff (M3) can go live before the Meta setup is done.

Not in M4 (no consumer yet, so it would be dead code): tap → customer (M5 creates the card on
tap), `customers.listBirthdays` and `customer.birthday` (M5/M6), push and WhatsApp-marketing
consent switches in the UI (push arrives in M6; WhatsApp outbound is excluded from V2). The
consent table and API cover all three types now.

## Design

- **No Supabase Auth for customers.** A customer is a row, identified by an httpOnly cookie
  `mooko_customer=<32-byte random secret>` (SHA-256 of the secret stored, 400 days), the same
  pattern as counter devices. Tables have RLS on and no grants; the server reaches them only
  through service-role RPCs keyed by the cookie hash. Restaurants never see customers (spec: no
  customer list in V2).
- **Tables** (identity engine): `customers` (name, WhatsApp E.164 + `verified_at`, email,
  birthday month + day, `merged_into`, `deleted_at`), `customer_devices` (one per browser),
  `verification_requests` (code hash, status, 10-minute expiry, Meta message id),
  `consents` (customer, restaurant or null, type, granted/revoked, source; history kept).
- **Stages:** anonymous (no name) → identified (name) → verified (WhatsApp) → complete
  (verified + email + birthday). Computed, not stored.
- **Verification:** "Verify on WhatsApp" creates a request with a random 6-character code
  (31-letter alphabet) and opens `wa.me/<Mooko number>?text=Mooko code: XXXXXX`. Meta's webhook
  (`/api/whatsapp/webhook`, `X-Hub-Signature-256` HMAC check, our phone-number id only) passes
  the sender and text to `completeVerificationFromInbound`; the RPC matches the code, checks
  expiry and the message id (idempotent), stores the number. The page polls. No reply is sent.
  Inbound attempts are rate limited per sender.
- **Merge:** if the number already belongs to another customer, the requesting customer merges
  into that one (the verified owner survives): devices and non-conflicting consents move,
  empty profile fields are filled, the old row is wiped and points to the survivor.
  `customer.merged {from_customer_id, into_customer_id}` is published for M5/M6/M8.
- **Delete:** wipes personal fields, revokes consents, deletes devices and requests, clears
  the cookie. The row stays (wiped) so later engines' references don't break.
- **Events:** `customer.created`, `customer.profile_updated {fields}`, `customer.verified`,
  `customer.merged`, `consent.changed`. Payloads carry ids and field names, never values.
- **Screens:** `/me` (create profile, name, WhatsApp, email + birthday, delete). Not linked from
  the guest page until M5 gives a reason (the loyalty card). Privacy policy and Settings →
  Privacy get a customer-profile section while the flag is on.
- **Env:** `V2_CUSTOMERS`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`,
  `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_NUMBER`.
