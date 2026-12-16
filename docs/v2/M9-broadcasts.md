# M9: Broadcasts (built 2026-12-17)

Owners send news or an offer to a group of their guests by web push and email. Everything is
behind `V2_BROADCASTS`, which needs `V2_EVENTS`, `V2_CUSTOMERS` and `V2_NOTIFICATIONS`. The plan
and the owner's answers are in `M9-broadcasts-plan.md`.

## What it does

### Owners: Dashboard → Broadcasts

- Pick a group:
  - everyone who said yes;
  - visited in the last 30 days;
  - not visited in 30 days;
  - reward waiting;
  - birthday this month.
- Each group shows how many guests it reaches right now, per channel. These are counts only, never
  names.
- Choose notification and/or email, write a title (up to 60 characters) and a message (up to 200),
  and check the preview.
- Send now, or schedule up to 14 days ahead in the restaurant's time zone. A scheduled broadcast
  can be cancelled until it goes out, and a cancelled one doesn't count toward the quota.
- The monthly quota comes from the plan (`broadcasts_per_month`: Starter 2, Growth 8, Chain 30).
  When it is used up, a notice links to billing.
- History lists recent broadcasts with their status and how many messages were delivered, skipped
  or failed.

### Managers

Managers see the history only. Staff don't see Broadcasts.

### Guests

- **Notifications:** guests with push on and the existing "Offers and reminders" switch on get
  broadcasts as notifications. Each notification has a "Stop offers" action.
- **Email:** the card page and the order page have a new "Offers by email" switch. It starts off
  and needs an email address on the profile. Every email has a one-tap unsubscribe link and
  `List-Unsubscribe` headers.
- **Unsubscribing:** `/u/<message id>` asks once, then stops offers from that restaurant on that
  channel. The guest's profile, stamps and rewards don't change.

## Rules

- **Consent:** a guest gets a broadcast only with that restaurant's consent for the channel:
  - push: `push` consent plus a browser that takes push;
  - email: `email_marketing` consent plus an email address.

  Consent is checked again just before each message is sent.
- **Weekly cap:** at most 2 engagement messages a week per guest and restaurant, counted per
  message (a broadcast sent by both channels counts once). Guests at the cap are skipped.
- **Quiet hours:** a broadcast that falls between 22:00 and 08:00 waits until 08:00.
- **Delivery timing:** the cron tick starts due broadcasts every minute, then sends queued
  messages in batches of 50 for up to 40 seconds. Large audiences finish over several ticks.
- **Data in messages:** payloads hold the owner's text, the restaurant's name and page link. A
  guest's email address is read only at send time and is never stored on the message.
- **Who can do what:** only owners create or cancel. The RPCs check the role, quota and send time
  again, and every create and cancel is audited (`broadcast.create`, `broadcast.cancel`).

## Tables and RPCs

- **New table:** `broadcasts` (Notification engine). RLS is on and there are no client grants.
- **Owner and manager RPCs:** `broadcast_create`, `broadcast_cancel`, `broadcast_list`.
- **Engine RPCs (service role):**
  - `broadcast_claim_due`, `broadcast_enqueue`, `broadcast_settle`, `broadcast_fail`;
  - `broadcast_unsubscribe_target`;
  - `push_customers_with_device`.
- **Read APIs from other engines:**
  - Identity: `identity_marketing_audience`, `identity_broadcast_contact`,
    `identity_revoke_marketing_consent`;
  - Loyalty: `loyalty_reward_waiting_customers`;
  - Analytics: `analytics_customer_recency`.
- **Changed:**
  - `consents.type` adds `email_marketing`;
  - `customer_set_consent` accepts it and needs an email address;
  - `notification_record` counts the cap per message;
  - `app.usage_count` knows `broadcasts_per_month`.

## Not in M9

- WhatsApp.
- Automatic or rule-driven campaigns.
- Images.
- Choosing individual guests.

## Also fixed

**Super Admin plan save** now keeps limit keys that the form didn't show. Before this fix, saving
a plan removed M8's `tables` limit. "Table tags" and "Broadcasts / month" appear as fields while
their feature is on.

**Dev server against PAYKARO with V2 flags on.** The owner's dev server pointed at PAYKARO with
the V2 flags on, but PAYKARO doesn't have the V2 migrations yet, so V2 pages failed.
`.env.local` now has the V2 flags off.

**Error logger during prerender.** The logger used `new Date()` and failed while a page was
prerendering, which hid the real error. It now builds the timestamp from the `performance` clock.

## Found while testing

- **Clock skew:** by day, a broadcast's messages are due "now" by the database's clock, not the
  app server's. The app and database clocks can differ by seconds, which left messages waiting a
  tick.
- **History status:** a "send now" broadcast shows as "Sending", with no Cancel button, from the
  moment it is saved.
- **Night-time message:** sent at night, the confirmation says it goes out at 08:00.
- **320 px layout:** the page grid no longer widens past 320 px when the preview has a long title.

## Checks

- **Static checks:** typecheck and lint are clean.
- **Unit tests:** `pnpm test` (`broadcasts.test.ts`, `notification-engine.test.ts`,
  `plan-save.test.ts`).
- **SQL tests:** `pnpm test:db`, 16/16, including `broadcasts_smoke.sql` and `broadcasts` in the
  tenant matrix.
- **Local production build E2E** (`bc-e2e.mjs`, local database only):
  - the composer at 320 px and on desktop;
  - send now, then the tick: settled with the test address skipped by the mailer;
  - schedule and cancel;
  - quota reached;
  - the guest's email switch;
  - the unsubscribe page, plus one-click POST and GET redirect;
  - the service worker.

## Go-live

1. Back up PAYKARO.
2. Push migrations M1, M3–M8 and `20261218100000_v2_broadcasts.sql`.
3. Set `V2_BROADCASTS=on` in Vercel, together with the flags it needs.
4. Make sure email (`RESEND_API_KEY`) and push (VAPID keys) are set, and that the pg_cron tick is
   enabled.
