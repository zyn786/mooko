# V2 milestone M1: event engine

_2026-12-16. Built and tested against the local Supabase stack only. Production is unchanged:
the migration is not applied there yet (see "Going live" below)._

## What it is

One event log that every V2 engine writes to and reads from. An engine records a state change
and its event in the same database transaction; the event engine then delivers the event to
every handler that subscribed to it, retrying on failure.

| Piece | Where |
|---|---|
| Migration | `supabase/migrations/20261216120000_v2_event_engine.sql` |
| Engine API | `src/lib/engines/events/index.ts` (server-only; UI and actions import only this) |
| Cron tick | `src/app/api/cron/tick/route.ts` (`POST`, bearer `CRON_SECRET`) |
| Dead deliveries | `/super-admin/events` (+ `src/features/events/`) |
| Flag | `V2_EVENTS` (`src/config/flags.ts`), default off |
| Tests | `supabase/tests/events_smoke.sql` (`pnpm test:db`), `tests/unit/events-*.test.ts`, `tests/unit/cron-tick-route.test.ts` |

## Tables (owned by the event engine)

| Table | Holds |
|---|---|
| `events` | id (UUID v7), type, restaurant_id, branch_id, actor_type + actor_id, subject_id, payload (object, ≤ 8 KB), schema_version, occurred_at, unique idempotency_key. Append-only (trigger); the only allowed update is the FK clearing branch_id when a branch is deleted |
| `event_subscriptions` | event_type, handler, active. Config rows: each later engine's migration adds its own |
| `event_deliveries` | event_id, handler (unique pair), status, attempts, next_attempt_at, claim lease (locked_until, claim_token), last_error |

RLS on all three. Owners, managers, staff and anon see nothing. Super Admins (AAL2) can read
`events` and `event_deliveries`. Everything else goes through the RPCs below.

## Decisions taken in this plan

1. **Cron driver: pg_cron.** Vercel is on Hobby (cron at most daily), so pg_cron runs every
   minute and calls `POST /api/cron/tick` through pg_net with the Vault secret
   `app-cron-secret`, like the subscription cron. The job is created by
   `app.set_event_tick(true, '<base url>')`, not by the migration, so applying the migration
   starts nothing.
2. **Ids are UUID v7, not ULID.** Same property (sortable by time, 128 bits), fits `uuid`
   columns and Supabase types.
3. **Tenant column is `restaurant_id`** (the spec's `business_id`), as everywhere in Mooko.
4. **Publishing.** Inside an engine's RPC: `perform app.publish_event(...)` (same transaction,
   transactional outbox). From the app server: `events.publish(...)` →
   `public.events_publish` (service role). Both are idempotent on the key: a repeat returns the
   first event's id and creates nothing; reusing a key for another event type is an error.
5. **Payload rules** (checked in `validate.ts` before the database): snake_case keys, no key
   that names a secret (`token`, `password`, `otp`, `pin`, `api_key`, `secret`, `session`,
   `cookie` …), strings ≤ 200 characters (no free text), at most 3 nested levels, ≤ 8 KB.
6. **Retries.** A failure waits 1 min, 5 min, 30 min, 2 h, then 12 h; the sixth failed attempt
   marks the delivery `dead`. (The spec's "after the fifth failure" read as five retries, so all
   five delays are used.) Statuses: `pending` → `done`, or `failed` (waiting for a retry) →
   `dead`.
7. **Claims.** `events_claim` takes due rows with `FOR UPDATE SKIP LOCKED`, gives each a fresh
   token and a lease (120 s from the app). Only the current token can complete a delivery, so a
   slow worker whose lease ran out cannot overwrite the result of the one that took over.
   Handlers must still be idempotent on the event id: a crash after the handler ran but before
   completion delivers the event again.
8. **Handlers** are code registered with `events.subscribe(type, handlerName, fn)`; which
   handler receives which event is a row in `event_subscriptions`. A delivery whose handler is
   not registered in code fails like any error (retried, then dead), so a missing deploy is
   visible on the admin page. M1 ships no handlers and no subscription rows.
9. **Scheduler** (`events_run_scheduler`, run on every tick): `schedule.daily` per **active**
   restaurant once its local time passes 00:05, `schedule.weekly` on local Monday from 07:00.
   Time zone: `restaurants.timezone` (default Asia/Karachi; an invalid name falls back to it).
   Payload `{ date }` = the local date (for weekly, that Monday). Idempotency key
   `schedule.<kind>:<restaurant>:<date>`. Missed ticks are caught up the same local day; a
   Monday without any tick skips that week's weekly event, so a restaurant activated mid-week
   never gets a weekly event before its first Monday.
10. **Retention**: `app.purge_events()` deletes events older than 13 months (deliveries go
    with them), batched, daily at 03:27 UTC via the `events-purge` job that
    `app.set_event_tick(true, …)` also creates.
11. **After-response delivery**: `events.drainAfterResponse()` (Next.js `after`) for request
    paths that publish. Unused until the first engine publishes (M2+).
12. **Replay**: `/super-admin/events` lists dead and retrying deliveries with the event type,
    handler, restaurant, attempts and last error (no payload). Replay resets the delivery to
    pending with attempts 0; RPC `admin_replay_event_delivery` re-checks Super Admin + AAL2 and
    writes an audit row (`event_delivery.replay`).
13. **Flag off = V1 unchanged.** `/api/cron/tick` answers 404, `/super-admin/events` is a 404
    and its nav link is hidden. The four tables exist but nothing writes to them. Every later
    V2 flag needs `V2_EVENTS=on`.

## Going live (owner, after approving)

1. Backup: `pnpm supabase db dump --linked -f backup-schema.sql` and
   `pnpm supabase db dump --linked --data-only -f backup-data.sql`. **First confirm which
   project is linked** (see "Open" below).
2. Repair the migration history drift found in M0:
   `pnpm supabase migration repair --status applied 20261212100000`.
3. `pnpm supabase db push` (applies only `20261216120000_v2_event_engine.sql`; additive).
4. Fix the cron secret (M0 finding 5): set Vault `app-cron-secret` to Vercel's `CRON_SECRET`.
   Until then both the hourly subscription cron and the tick get 403.
5. Vercel: `V2_EVENTS=on`, redeploy.
6. SQL editor: `select app.set_event_tick(true, 'https://www.mooko.app');`
   Off again: `select app.set_event_tick(false);`

## Open

- `supabase/.temp` links the CLI to project `mihajvxpedzdtkdofuoz` ("mooko-production",
  ap-south-1), while CLAUDE.md, `.env.example`, `check:env` and `db:types` name PAYKARO
  (`kriyplhzbsveafxbutew`, Tokyo). Owner to confirm which is production before any dump or push.
- Local stack: `supabase/.temp/rest-version` (`v17.1`, written by `link`) names a PostgREST
  image tag that does not exist; it was renamed to `rest-version.bak` so `supabase start`
  works. `supabase link` writes it again.
