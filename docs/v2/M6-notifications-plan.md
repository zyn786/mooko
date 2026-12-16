# V2 milestone M6: notifications — plan (approved 2026-12-16)

_2026-12-16. Spec: `docs/v2/SPEC.md` → Notification engine. Nothing is built yet._

## Scope

Behind a new flag `V2_NOTIFICATIONS` (needs `V2_EVENTS`; customer push also needs `V2_CUSTOMERS`).

- Engine `src/lib/engines/notification/` (server-only `index.ts`): pipeline event → matching
  rules → recipient → consent + caps → render template → provider → record. Handlers are
  idempotent on the event id (unique `(event_id, recipient, template_key)`).
- Web push provider behind an interface, using VAPID. A 404 or 410 from the push service revokes the
  subscription. The `push` and `notificationclick` handlers go in the existing `public/sw.js`
  (it still never caches `/api` etc.).
- Email goes through the M2 mailer (`sendMail`, idempotency key `<event id>:<template>`).
- Customer opt-in: on `/me/card/<slug>`, after the first stamp (never on page load), a
  "Get a ping when you earn stamps" button asks for permission. A separate "Offers and reminders"
  switch sets the per-restaurant `push` consent (M4 `customer_set_consent`). On iPhone it only
  appears once the app is added to the home screen.
- Engagement messages: consent required, 2 per customer per restaurant per week, none
  22:00–08:00 Asia/Karachi (deferred to 08:00).

## Tables (Notification engine)

| Table | Holds |
|---|---|
| `notification_templates` | key, channel, locale, title/subject, body with `{{variables}}` (platform rows) |
| `notification_rules` | restaurant_id (null = platform default), event_type, template_key, channel, class (transactional/engagement), conditions JSON, enabled |
| `push_subscriptions` | owner (customer_id or membership_id), endpoint, p256dh, auth, platform, revoked_at |
| `notifications` | recipient, channel, template_key, status (queued, sent, failed, suppressed + reason), provider id, event_id |

RLS on everywhere; RPCs only; owners read/toggle their rules through RPCs.

## Rules shipped in M6

| Event | Recipient | Channel | Class |
|---|---|---|---|
| `stamp.earned` | customer | push | transactional |
| `stamp.earned` with one stamp left | customer | push | engagement |
| `reward.issued` | customer | push | transactional |
| `customer.birthday` | customer | push | engagement |
| `staff.pin_locked` | owner | email (`staffLockedEmail`) | transactional |

Later: `order.*` rules come in M8 (no orders yet). The weekly digest email comes in M7, and
`owner.signed_up` waits for a decision (see question 4). `customer.merged` moves subscriptions and
`consent.changed` refreshes consent.

## New env vars (into `.env.example` + `check:env` in the same change)

`V2_NOTIFICATIONS`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (public by design), `VAPID_PRIVATE_KEY`
(secret), `VAPID_SUBJECT` (`mailto:` support address).

## Owner answers (2026-12-16)

1. `web-push` package. 2. Owners get on/off + preview, wording fixed. 3. English only.
4. **Add** the welcome email: `register_restaurant` publishes `owner.signed_up` (additive change
   to the V1 function; with V2 off the event just waits undelivered).

## Questions for the owner (as asked)

1. **Push library:** use the `web-push` npm package (MPL-2.0, corrected at build time: the plan said MIT; does VAPID signing and payload
   encryption), or write the encryption ourselves? Recommended: `web-push`.
2. **Owner control:** each message can be turned on or off on a Dashboard → Notifications screen
   with a preview, using fixed wording. Or should owners also be able to edit the wording?
   Recommended: on/off + preview only in M6.
3. **Language:** English only now, or English + Roman Urdu templates? Recommended: English now
   (the `locale` column is ready).
4. **Owner sign-up welcome email (`owner.signed_up`):** V1 `register_restaurant` doesn't publish
   it. Should we add the event (an additive change to a V1 function) or skip it in M6? Recommended: skip.

## Done when

Contract tests for the engine API, an idempotency test per handler (same event twice, one send), a
SQL smoke test (RLS, caps, quiet hours, consent), the 320 px browser check, typecheck, lint, tests,
build green, docs and status updated.
