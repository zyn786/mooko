# M7 — Analytics engine (built 2026-12-16)

Flag: `V2_ANALYTICS` (needs `V2_EVENTS`). Plan and owner answers: `docs/v2/M7-analytics-plan.md`.
Migration: `supabase/migrations/20261216180000_v2_analytics.sql`. Engine: `src/lib/engines/analytics/`.

With the flag off nothing changes: no visit events are published, no rollups run, the Analytics
page shows only the V1 numbers, and the Team page shows branch choices for staff only.

## What it does

- **Guest visits.** A guest with a Mooko profile counts as a visit when they open the restaurant
  page or menu (engagement beacon, also needs `V2_CUSTOMERS`), open their loyalty card, or get a
  stamp. One visit per guest per restaurant per local day. Anonymous guests are never counted
  here; the V1 anonymous numbers stay as they are.
- **Rollups.** `analytics_daily` (per restaurant, per branch and a restaurant total),
  `analytics_hourly` (visits by local hour) and `analytics_customer_stats` (first and last seen per
  guest and restaurant). Every activity event recomputes its restaurant's local day from the event
  log, so redelivery and late events give the same result. `schedule.daily` re-checks the two days
  before.
- **Dashboard.** Analytics → "Guests & loyalty": today card, totals with change vs the previous
  period (guest visits, new, returning; with loyalty on also stamps, cards completed, rewards
  used), visits per day, busiest times (weekday × hour grid, the top three in words), branch
  filter (`?branch=`). Counts only, never people.
- **Managers.** Owners can limit a manager to branches on the Team page (owner answer "Assigned
  branches"). A limited manager sees only those branches; asking for another branch falls back to
  their own. A manager with no branches ticked sees the whole restaurant.
- **Weekly summary email.** `schedule.weekly` (Monday 07:00 local) publishes
  `analytics.weekly_digest_ready` with last week's and the week before's counts; nothing is
  published when both weeks are zero. The notification engine emails it to owners through the
  `weekly_digest` rule. On by default; each owner switches their own in Settings → Notifications
  & region (`notification_user_prefs`). Stamp and reward lines only when loyalty is on.

## Events

| Event | Publisher | Payload | Key |
|---|---|---|---|
| `visit.recorded` | identity (`identity_record_visit`) | `customer_id`, `source` page\|card | `visit:<customer>:<restaurant>:<local day>` |
| `analytics.weekly_digest_ready` | analytics (`analytics_weekly_digest`) | `week_start`, `week{…}`, `previous_week{…}` (numbers) | `analytics.weekly_digest_ready:<restaurant>:<week_start>` |

Handlers: `analytics.onVisit`, `onStampEarned`, `onRewardIssued`, `onRewardRedeemed`,
`onCardCompleted`, `onDaily`, `onWeekly`; `notification.onWeeklyDigest`.

## Not in M7

Order metrics (orders, items, table turns) wait for M8. No exports of guest analytics, no
per-guest views.

## Checks

- SQL: `supabase/tests/analytics_smoke.sql` (idempotent rollups, late events, manager scope, no
  access for staff/others, digest, visit dedupe, digest preference); tenant matrix covers the new
  tables.
- Unit: `analytics-engine`, `engagement-beacon`, notification engine (opt-out) and actions
  (weekly summary switch).
- Browser (local production build, 320 px and desktop): guest card + page open gives one visit;
  stamps at two branches roll up per branch; second tick changes nothing; owner branch filter and
  range switch; owner limits a manager to one branch and the manager sees only it; weekly digest
  decided for the owner; switch saved; no horizontal overflow; no browser errors.
