# V2 M6: Notification engine

Status: built 2026-12-16, behind `V2_NOTIFICATIONS` (needs `V2_EVENTS`). Local database only;
not on PAYKARO yet. Plan and owner answers: `docs/v2/M6-notifications-plan.md`.

## What it does

The engine listens to events, decides who gets which message on which channel, checks that the
person may receive it, sends it through a provider and records the result.

| Event | Rule | Channel, to | Class | When |
|---|---|---|---|---|
| `stamp.earned` | `stamp_one_left` | push, guest | engagement | one stamp left (priority 10) |
| `stamp.earned` | `stamp_earned` | push, guest | transactional | 1 or more stamps left (priority 20) |
| `reward.issued` | `reward_ready` | push, guest | transactional | stamp card or welcome perk |
| `reward.issued` | `birthday_treat` | push, guest | engagement | birthday perk |
| `staff.pin_locked` | `pin_locked` | email, every active owner | transactional | 5 wrong PINs |
| `owner.signed_up` | `welcome` | email, the new owner | transactional | `register_restaurant` |

- **One message per event per guest.** Rules for an event are tried in priority order and the first
  one that may be sent wins. A full card sends "Reward ready", not also "Stamp added": the stamp
  rules need at least one stamp left.
- **Engagement rules** need the guest's `push` consent for that restaurant, stay under **2 per guest
  per restaurant per 7 days**, and never go out **22:00 to 08:00** in the restaurant's time zone.
  At night a later transactional rule goes out instead. If there is none (birthday treat), the
  message is held and sent from the cron tick after 08:00.
- **Birthday push** rides on `reward.issued` with kind `perk_birthday` rather than on
  `customer.birthday`. A birthday message without a treat to collect isn't useful, and the
  birthday perk decides whether the guest has one.
- **Stale events** (older than 24 hours, e.g. queued while the flag was off) send nothing. So
  switching the flag on later never mails old sign-ups or pushes old stamps.
- **Email** uses the shared mailer's typed templates (`welcomeEmail`, `staffLockedEmail`) with the
  idempotency key `<event id>:<template>:<user id>`. Not configured or a test address: recorded as
  `suppressed`.

## Data (all engine-owned; RLS on, no grants, RPCs only)

- `notification_templates (key, channel, locale, title, body)`: push text with `{{vars}}`,
  English only (owner decision).
- `notification_rules`: a platform default row (`restaurant_id` null) per rule, plus a restaurant
  row when an owner switches a rule. The override changes only `enabled`. `owner_can_toggle`
  marks the guest rules.
- `push_subscriptions`: one row per browser endpoint, guest only (staff devices wait for M8).
  The endpoint is unique: a browser that changes hands moves to the new guest. At most 10 browsers
  per guest; 404/410 from the push service revokes the row.
- `notifications`: the decision log. Unique on `(event_id, recipient_kind, recipient_id,
  channel)`, which is the handlers' idempotency. It stores the rendered title, body and link
  (names and ids only).

Identity and Loyalty expose read-only helpers for the engine: `identity_customer_has_consent`,
`identity_owner_contacts`, `identity_pin_lock_details`, `loyalty_card_progress` and
`loyalty_reward_summary`.

## Code

`src/lib/engines/notification/`:
- `core.ts`: conditions, templates, quiet hours (pure).
- `pipeline.ts`: decide, record, send (dependencies injected).
- `push.ts`: the `PushProvider` interface and its `web-push` implementation (TTL 24 h, the topic is
  the notification id, so a resend replaces itself).
- `store.ts`: RPCs.
- `index.ts`: handlers, `sendDueNotifications()` for the tick, guest device and owner rule APIs.

`/api/cron/tick` calls `sendDueNotifications()` after delivering events.

## Screens

- **Guest, `/me/card/<slug>`** (after the first stamp): "Turn on notifications", with an unticked
  "Also send offers and reminders from …" box. Once on: an offers switch and "Turn off on this
  device". Other states:
  - iPhone in Safari: a hint to add Mooko to the Home Screen (iOS 16.4+ allows web push only there).
  - Notifications blocked: a note pointing to browser settings.
  - Browser can't do push: says so.
- **Owner, Settings → Notifications & region:** a "Guest notifications" card with an on/off
  switch per guest message and a preview filled from the restaurant's own card (the reward label
  and stamp count). It is audited as `notification_rule.set`. Email to owners isn't switchable
  here.
- **Service worker:** `push` shows the title and body; `notificationclick` focuses or opens the
  link. Links must be paths on this site.

## Setup

1. `pnpm exec web-push generate-vapid-keys`.
2. In Vercel, set:
   - `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (secret), `VAPID_SUBJECT` (`mailto:` address);
   - `V2_NOTIFICATIONS=on` (with `V2_EVENTS=on`).

   The public key reaches browsers as a prop from the server, never as `NEXT_PUBLIC_`.
3. Keep the keys: changing them orphans every existing subscription.

## Not in M6

- Staff push (M8).
- WhatsApp or SMS: excluded.
- Broadcasts and owner-written messages: M9, needs approval.
- Translations: English only.
- `pushsubscriptionchange` re-subscribe: the card page saves the browser's current subscription
  again on the next visit instead.

## Tests

- Unit tests:
  - `notification-engine` (rules, quiet hours, caps, idempotency, retries, held sends);
  - `notification-actions`;
  - `notification-provider` (including the flag);
  - `cron-tick-route`.
- SQL: `notifications_smoke.sql`, plus `notification_rules` and `notifications` in the tenant
  matrix.
- Browser check on the local stack at 320 px. Headless Chromium has no push service, so the send
  ran against a stand-in endpoint.
- A real push to a phone is still to do on staging hardware.

## License note

`web-push` 4.0.0 is **MPL-2.0**, not MIT as first written in the plan. MPL is file-level
copyleft: using the package unchanged puts no duty on Mooko's own code. Only changes to
`web-push`'s own files would have to be shared.
