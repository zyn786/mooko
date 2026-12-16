# V2 M7: Analytics engine, plan

Status: approved 2026-12-16 (owner answers below). Spec: `docs/v2/SPEC.md`, "Analytics
engine". Audit notes: `docs/v2/M0-audit.md` §6.

## What exists

- **V1 analytics** (`/dashboard/analytics`, `src/features/analytics`):
  - live counts from `engagement_events` (scans, page views, clicks, Wi-Fi, feedback);
  - 7-day, 30-day and custom ranges, with a CSV export;
  - no branch filter; owners and managers see the whole restaurant.

  It stays exactly as it is.
- **The weekly digest email** template exists (M2: `weeklyDigestEmail`, `DigestNumbers` with
  visits, new and returning guests, stamps and rewards, and optional orders and revenue). Nothing
  sends it yet.
- **Events published today:** `customer.created`, `customer.verified`, `stamp.earned`,
  `reward.issued`, `reward.redeemed`, `card.completed`, `schedule.daily`, `schedule.weekly`.
  - There is **no `visit.recorded`** yet.
  - There are **no order events**: they arrive with M8.

## Scope of M7

1. **Engine** `src/lib/engines/analytics/`. It owns its rollup tables and reads only events (spec).
   - `daily_business_metrics`: per restaurant, branch and local day. Visits, unique guests, new and
     returning guests, stamps earned, rewards issued, rewards redeemed, cards completed.
   - `hourly_visits`: per restaurant, branch, day and hour. Used for peak hours.
   - `customer_stats`: per guest and restaurant. First seen, last seen, visit count. This is what
     separates new guests from returning ones.
   - `analytics_applied (event_id, handler)`: the handlers' idempotency.
   - Handlers upsert the counters. Days are cut in the restaurant's time zone.
   - On `schedule.daily` the engine recomputes the previous two days from `events` to correct
     drift.
2. **Visits:** a new `visit.recorded` event (definition: question 1). It is idempotent per guest,
   restaurant and local day, so it counts at most once a day.
3. **Dashboards:** counts only, no guest list (spec). Placement: question 2.
   - Owner, all branches: visits, new vs returning, stamps, rewards issued and redeemed, cards
     completed, and peak hours by weekday and hour. 7- and 30-day ranges plus a branch filter.
   - Manager: a "Today" card (visits, stamps and rewards redeemed today) and the same ranges.
     Branch scope: question 3.
4. **Weekly digest:**
   - On `schedule.weekly` (Monday 07:00 local), the engine builds last week's numbers and the week
     before, and publishes `analytics.weekly_digest_ready` with counts only.
   - The notification engine (M6) emails it through a new `weekly_digest` rule.
   - Recipients and opt-out: question 4.
5. **Orders:**
   - Order metrics wait for M8, when the order events exist: paid orders, revenue, top 5 items,
     `item_daily` and the open orders on the "Today" card.
   - M7 shows no order tiles, so there are no empty placeholders.
   - M8 adds the order columns, handlers and tiles.
6. **Retention:** rollups are small and kept indefinitely. The raw events keep the 13 months
   already set in M1.

Flag: `V2_ANALYTICS` (needs `V2_EVENTS`; the guest numbers need `V2_CUSTOMERS`). With it off,
V1 analytics are unchanged and no V2 tiles render.

## Questions for the owner

1. **What counts as a visit?** Recommended: a guest with a Mooko profile opening the
   restaurant's page or their card, or getting a stamp, at most once a day per restaurant. A
   stamp carries the branch; a page open counts for the branch only when the restaurant has
   one branch. Alternatives: stamps only (every visit has a branch, but fewer visits are
   counted), or also anonymous page opens (more visits, but anonymous ones can't be split into
   new and returning).
2. **Where do the dashboards go?** Recommended: a "Guests & loyalty" section on the existing
   Analytics page, below the V1 numbers, sharing its date range, with a branch filter.
   Alternative: a separate "Insights" page.
3. **Which branches do managers see?** Recommended: the whole restaurant, as in V1 today, with
   the branch filter. Alternative: only the branches they are assigned to, as the spec says.
   That needs branch assignment for managers, which V1 doesn't have.
4. **Weekly digest:** recommended: owners only, on by default, with a "Weekly summary email"
   switch in Settings → Notifications & region. Alternative: owners and managers.

## Owner answers (2026-12-16)

1. Visit = profile open or stamp (recommended).
2. A "Guests & loyalty" section on the existing Analytics page (recommended).
3. **Managers see only their assigned branches** (spec). Same rule as staff today: a manager with
   no branches assigned sees the whole restaurant, so nothing changes until an owner assigns
   branches. The owner assigns them on the Team page; the Branches button shows for managers
   while `V2_ANALYTICS` is on. V1 pages keep showing managers every branch: V1 data has no branch.
4. Weekly digest: owners only, on by default, per-owner switch (recommended).

## Design decisions (build)

- **Visits:**
  - `visit.recorded` is published by Identity (`identity_record_visit`) when a guest with a
    profile opens the page (the V1 page-view beacon) or their card.
  - The idempotency key is `visit:<customer>:<restaurant>:<local day>`, so there is at most one
    event a day.
  - A page open carries the branch only when the restaurant has one active branch.
  - Analytics treats a stamp as a visit too. A guest-day counts once; its branch is the branch of
    the first event that has one.
- **Rollups are recomputed, not incremented.** Each event recomputes its restaurant's local day
  from `events` (`analytics_recompute_day`). Running it twice gives the same rows, so handlers
  are idempotent by construction. `schedule.daily` recomputes the two days before.
- **New guests:** `analytics_customer_stats.first_seen` is kept with least() and greatest(), so it
  survives the event retention window. A guest is new on the local day of their first seen
  visit. Merged profiles keep their old id in old events; accepted for counts.
- **Digest:**
  - The `weekly_digest` notification rule (email, owners) sends on `analytics.weekly_digest_ready`.
  - Owners turn it off per person: new `notification_user_prefs` (notification engine).
  - Nothing is sent when both weeks are all zero.