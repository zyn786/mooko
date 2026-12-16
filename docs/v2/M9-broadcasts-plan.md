# M9: Broadcasts plan (owner answers 2026-12-17)

SPEC.md M9: an owner composes a message and picks a segment (visited in the last 30 days, not
visited in 30 days, reward waiting, birthday month). The weekly cap and a one-tap unsubscribe
apply. A broadcasts table holds the segment, template, send time, status and counts.

## Approval and scope

CLAUDE.md excluded "WhatsApp outbound and broadcasts" and "marketing automation". On 2026-12-17
the owner approved M9 for **web push and email only**:

- Owners write each broadcast themselves and send it now or at a set time.
- There is no WhatsApp channel.
- Nothing is triggered by rules or sent automatically.

CLAUDE.md now records this approval.

## Owner answers

| Question | Answer |
|---|---|
| Email consent | **Add an email opt-in.** An unticked "Offers by email from <restaurant>" switch per restaurant. Email broadcasts go only to guests who turned it on and saved an email address. Every email has a one-tap unsubscribe. |
| Who sends | **Owners only.** Managers can see past broadcasts and their counts. |
| Quota | **Per-plan monthly quota:** Starter 2, Growth 8, Chain 30. The quota is plan data (`plans.limits.broadcasts_per_month`), so Super Admin can edit it. |
| Timing | **Now, or scheduled up to 14 days ahead.** A scheduled broadcast can be cancelled until it goes out. Quiet hours (22:00–08:00) hold messages until 08:00. |

## Design

### Ownership

Broadcasts belong to the **Notification engine**, which owns the `broadcasts` table and the
`notifications` rows that broadcasts create.

### Segments

Segments come only from other engines' read APIs. The Notification engine never reads their
tables.

| Engine | API | Gives |
|---|---|---|
| Identity | `getMarketingAudience` | Consent flags and birth month (never addresses) |
| Identity | `getBroadcastContact` | Checked just before sending; returns the email address for email |
| Loyalty | `getRewardWaitingCustomers` | Guests with an unused, unexpired reward |
| Analytics | `getCustomerRecency` | `last_seen`, which covers page and card visits, stamps and orders |

- The SPEC named the Loyalty and Order APIs for "visited" segments. Analytics already joins every
  kind of visit, so it is the single source for recency.
- Segments whose engine is off are hidden: no Analytics means no visited or lapsed segments, no
  Loyalty means no reward segment.
- "Everyone who said yes" is added alongside the SPEC's four segments.

### Sending

1. The owner creates the broadcast with `broadcast_create`. This RPC checks the owner role,
   segment, channels, text lengths, the 14-day window and the monthly quota, and writes an audit
   row.
2. On each cron tick (every minute):
   1. `startDueBroadcasts` claims due broadcasts.
   2. It resolves the segment into one recipient per guest and channel.
   3. `broadcast_enqueue` writes one queued `notifications` row per guest and channel, with
      `rule_key = 'broadcast'` and `event_id` = broadcast id, so a repeated tick can't duplicate
      a row. A guest already at the weekly cap of 2 engagement messages is skipped.
   4. At night the rows get `not_before` = 08:00.
3. The existing deferred-send path (`sendDue`) sends the queued rows:
   1. It loops in batches of 50 within a 40-second budget per tick.
   2. It re-checks consent right before each send, because the guest may have unsubscribed in
      between.
4. `broadcast_settle` counts delivered, skipped and failed messages, and marks the broadcast as
   sent once nothing is queued.

### Weekly cap

The cap now counts **messages, not channels** (`count(distinct event_id)`). A broadcast sent by
both push and email counts once. The M6 cap function changed only in that respect.

### One-tap unsubscribe

The token is the message's own id: a random UUID that only that guest receives. There is one way
in per channel.

| Channel | How the guest stops offers |
|---|---|
| Email | `List-Unsubscribe` + `List-Unsubscribe-Post` headers (RFC 8058) on `POST /api/unsubscribe/<id>`, and a footer link to `/u/<id>`. That page has one "Stop offers" button. A `GET` only redirects to the page, so link scanners never unsubscribe anyone. |
| Push | A "Stop offers" action on the notification. The service worker posts to the same endpoint and confirms with a notification. |

Unsubscribing revokes that restaurant's consent for that channel through Identity's
`revokeMarketingConsent`, which publishes `consent.changed`.

### Plan quota

`app.broadcasts_in_month` counts non-cancelled broadcasts by the month of their send time, in the
restaurant's time zone. The plan limit `broadcasts_per_month` is checked under an advisory lock.

### Super Admin

Plan saves now keep limit keys that the form didn't show. This fixes an M8 bug: saving a plan
dropped the `tables` limit. V2 limits appear as fields only while their flag is on.

## Out of scope

- WhatsApp.
- Automatic or rule-driven campaigns.
- A/B tests.
- Images in messages.
- Per-guest targeting or lists of guests: owners see counts only.
