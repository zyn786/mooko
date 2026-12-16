-- =============================================================================
-- V2 milestone M1: event engine (docs/v2/SPEC.md "Event engine", docs/v2/M1-events.md).
-- Additive only: four new tables, new functions. Nothing existing is changed.
--
-- Tables (owned by the event engine; no other engine reads or writes them):
--   events               append-only log, one row per state change, unique idempotency_key
--   event_subscriptions  config rows: which handler receives which event type (behaviour is data)
--   event_deliveries     one row per (event, handler): status, attempts, backoff, lease
-- Publishing (transactional outbox): an engine's RPC calls app.publish_event() in the same
-- transaction as its state change. The app server can publish through public.events_publish()
-- (service role only). Delivery runs in the app (src/lib/engines/events), driven by the
-- one-minute /api/cron/tick that pg_cron calls once app.set_event_tick(true, ...) is run.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Time-ordered ids (UUID v7: 48-bit Unix ms timestamp + random). The spec asks for ULIDs; a
-- v7 UUID has the same properties (sortable by creation time, 128 bits) and fits uuid columns.
-- -----------------------------------------------------------------------------
create or replace function app.uuid_v7()
returns uuid
language sql
volatile
set search_path = ''
as $$
  select encode(
    set_bit(
      set_bit(
        overlay(uuid_send(gen_random_uuid())
                placing substring(int8send(floor(extract(epoch from clock_timestamp()) * 1000)::bigint) from 3)
                from 1 for 6),
        52, 1),
      53, 1),
    'hex')::uuid;
$$;
revoke all on function app.uuid_v7() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- events
-- -----------------------------------------------------------------------------
create table public.events (
  id               uuid primary key default app.uuid_v7(),
  type             text not null check (type ~ '^[a-z][a-z_]*(\.[a-z][a-z_]*)+$' and char_length(type) <= 80),
  restaurant_id    uuid references public.restaurants (id) on delete cascade,
  branch_id        uuid references public.restaurant_branches (id) on delete set null,
  actor_type       text not null default 'system' check (actor_type in ('system', 'user', 'staff', 'customer')),
  actor_id         uuid,
  subject_id       uuid,
  payload          jsonb not null default '{}'::jsonb
                   check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) <= 8192),
  schema_version   smallint not null default 1 check (schema_version >= 1),
  occurred_at      timestamptz not null default now(),
  recorded_at      timestamptz not null default now(),
  idempotency_key  text not null unique check (char_length(idempotency_key) between 1 and 200),
  check (actor_type = 'system' or actor_id is not null)
);
comment on table public.events is
  'V2 event log (event engine). Append-only. Payloads carry ids and numbers, never secrets. Kept 13 months.';
create index events_restaurant_occurred_idx on public.events (restaurant_id, occurred_at desc);
create index events_type_occurred_idx on public.events (type, occurred_at desc);
create index events_branch_idx on public.events (branch_id) where branch_id is not null;
create index events_occurred_idx on public.events (occurred_at);

-- Append-only: rows are never edited. Deletes happen only through retention (app.purge_events)
-- or when the restaurant itself is deleted (cascade). The one allowed update is the foreign
-- key clearing branch_id when a branch is deleted (V1 delete_branch must keep working).
create or replace function app.events_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.branch_id is not null and new.branch_id is null
     and (to_jsonb(new) - 'branch_id') = (to_jsonb(old) - 'branch_id') then
    return new;
  end if;
  raise exception 'events are append-only' using errcode = '42501';
end;
$$;
create trigger events_no_update before update on public.events
  for each row execute function app.events_immutable();

-- -----------------------------------------------------------------------------
-- event_subscriptions: config rows. Each engine's migration adds the rows for its handlers;
-- the handler code registers under the same name (events.subscribe in the app).
-- -----------------------------------------------------------------------------
create table public.event_subscriptions (
  event_type  text not null check (event_type ~ '^[a-z][a-z_]*(\.[a-z][a-z_]*)+$'),
  handler     text not null check (handler ~ '^[a-z][a-z_]*\.[A-Za-z][A-Za-z0-9_]*$' and char_length(handler) <= 80),
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  primary key (event_type, handler)
);
comment on table public.event_subscriptions is
  'V2 event engine: which handler receives which event type. One delivery row per active subscription is created when an event is published.';

-- -----------------------------------------------------------------------------
-- event_deliveries
--   pending  never tried, or replayed
--   failed   failed at least once; retried at next_attempt_at
--   done     handler succeeded
--   dead     gave up after the last backoff step; shown on /super-admin/events for replay
-- -----------------------------------------------------------------------------
create table public.event_deliveries (
  id               uuid primary key default app.uuid_v7(),
  event_id         uuid not null references public.events (id) on delete cascade,
  handler          text not null,
  status           text not null default 'pending' check (status in ('pending', 'failed', 'done', 'dead')),
  attempts         integer not null default 0 check (attempts >= 0),
  next_attempt_at  timestamptz not null default now(),
  locked_until     timestamptz,
  claim_token      uuid,
  last_error       text check (char_length(last_error) <= 1000),
  last_attempt_at  timestamptz,
  done_at          timestamptz,
  created_at       timestamptz not null default now(),
  unique (event_id, handler)
);
comment on table public.event_deliveries is
  'V2 event engine: delivery of one event to one handler, with retries (1m, 5m, 30m, 2h, 12h) and a claim lease.';
create index event_deliveries_due_idx on public.event_deliveries (next_attempt_at)
  where status in ('pending', 'failed');
create index event_deliveries_dead_idx on public.event_deliveries (last_attempt_at desc)
  where status = 'dead';

-- -----------------------------------------------------------------------------
-- RLS: the app server works through the service role and the RPCs below. Super Admins
-- (AAL2) may read events and deliveries for the dead-delivery page. Nobody else sees them.
-- -----------------------------------------------------------------------------
alter table public.events enable row level security;
alter table public.event_subscriptions enable row level security;
alter table public.event_deliveries enable row level security;

revoke all on public.events, public.event_subscriptions, public.event_deliveries from public, anon, authenticated;
grant select on public.events, public.event_deliveries to authenticated;

create policy events_select_admin on public.events for select to authenticated
  using ((select app.is_super_admin()));
create policy event_deliveries_select_admin on public.event_deliveries for select to authenticated
  using ((select app.is_super_admin()));

-- -----------------------------------------------------------------------------
-- Publish (transactional outbox). Call inside the RPC that makes the state change, so the
-- event and its delivery rows commit or roll back with it. Idempotent on the key: a repeat
-- returns the first event's id and creates nothing.
-- -----------------------------------------------------------------------------
create or replace function app.publish_event(
  p_type text,
  p_idempotency_key text,
  p_payload jsonb default '{}'::jsonb,
  p_restaurant uuid default null,
  p_branch uuid default null,
  p_actor_type text default 'system',
  p_actor_id uuid default null,
  p_subject_id uuid default null,
  p_occurred_at timestamptz default null,
  p_schema_version smallint default 1
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_existing_type text;
begin
  insert into public.events (type, restaurant_id, branch_id, actor_type, actor_id, subject_id, payload,
                             schema_version, occurred_at, idempotency_key)
  values (p_type, p_restaurant, p_branch, coalesce(p_actor_type, 'system'), p_actor_id, p_subject_id,
          coalesce(p_payload, '{}'::jsonb), coalesce(p_schema_version, 1), coalesce(p_occurred_at, now()),
          p_idempotency_key)
  on conflict (idempotency_key) do nothing
  returning id into v_id;

  if v_id is null then
    select e.id, e.type into v_id, v_existing_type from public.events e where e.idempotency_key = p_idempotency_key;
    if v_existing_type is distinct from p_type then
      raise exception 'idempotency key already used by another event type' using errcode = '23505';
    end if;
    return v_id;
  end if;

  insert into public.event_deliveries (event_id, handler)
  select v_id, s.handler
  from public.event_subscriptions s
  where s.event_type = p_type and s.active;

  return v_id;
end;
$$;
revoke all on function app.publish_event(text, text, jsonb, uuid, uuid, text, uuid, uuid, timestamptz, smallint)
  from public, anon, authenticated;

-- App-server entry point (service role only).
create or replace function public.events_publish(
  p_type text,
  p_idempotency_key text,
  p_payload jsonb default '{}'::jsonb,
  p_restaurant uuid default null,
  p_branch uuid default null,
  p_actor_type text default 'system',
  p_actor_id uuid default null,
  p_subject_id uuid default null,
  p_occurred_at timestamptz default null
)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select app.publish_event(p_type, p_idempotency_key, p_payload, p_restaurant, p_branch, p_actor_type,
                           p_actor_id, p_subject_id, p_occurred_at, 1::smallint);
$$;
revoke all on function public.events_publish(text, text, jsonb, uuid, uuid, text, uuid, uuid, timestamptz)
  from public, anon, authenticated;
grant execute on function public.events_publish(text, text, jsonb, uuid, uuid, text, uuid, uuid, timestamptz)
  to service_role;

-- -----------------------------------------------------------------------------
-- Claim due deliveries (service role). Each claim gets a fresh token and a lease; a worker
-- that crashes loses its lease and the delivery is claimed again after it expires.
-- SKIP LOCKED lets overlapping ticks run side by side without taking the same rows.
-- -----------------------------------------------------------------------------
create or replace function public.events_claim(p_limit integer default 25, p_lease_seconds integer default 60)
returns table (
  delivery_id uuid,
  claim_token uuid,
  handler text,
  attempt integer,
  event_id uuid,
  type text,
  restaurant_id uuid,
  branch_id uuid,
  actor_type text,
  actor_id uuid,
  subject_id uuid,
  payload jsonb,
  schema_version smallint,
  occurred_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if p_limit is null or p_limit < 1 or p_limit > 200 then
    raise exception 'limit must be 1..200' using errcode = '22023';
  end if;
  if p_lease_seconds is null or p_lease_seconds < 5 or p_lease_seconds > 900 then
    raise exception 'lease must be 5..900 seconds' using errcode = '22023';
  end if;

  return query
  with due as (
    select d.id
    from public.event_deliveries d
    where d.status in ('pending', 'failed')
      and d.next_attempt_at <= now()
      and (d.locked_until is null or d.locked_until < now())
    order by d.next_attempt_at
    limit p_limit
    for update skip locked
  ),
  claimed as (
    update public.event_deliveries d
    set claim_token = gen_random_uuid(),
        locked_until = now() + make_interval(secs => p_lease_seconds),
        attempts = d.attempts + 1,
        last_attempt_at = now()
    from due
    where d.id = due.id
    returning d.id, d.claim_token, d.handler, d.attempts, d.event_id
  )
  select c.id, c.claim_token, c.handler, c.attempts, e.id, e.type, e.restaurant_id, e.branch_id,
         e.actor_type, e.actor_id, e.subject_id, e.payload, e.schema_version, e.occurred_at
  from claimed c
  join public.events e on e.id = c.event_id
  order by e.occurred_at, e.id;
end;
$$;
revoke all on function public.events_claim(integer, integer) from public, anon, authenticated;
grant execute on function public.events_claim(integer, integer) to service_role;

-- Retry delay after the n-th failed attempt: 1m, 5m, 30m, 2h, 12h. Null = give up (dead).
create or replace function app.event_retry_delay(p_attempt integer)
returns interval
language sql
immutable
set search_path = ''
as $$
  select (array[interval '1 minute', interval '5 minutes', interval '30 minutes',
                interval '2 hours', interval '12 hours'])[p_attempt];
$$;
revoke all on function app.event_retry_delay(integer) from public, anon, authenticated;

-- Record a delivery result (service role). Only the current claim may complete it, so a
-- worker whose lease expired cannot overwrite the result of the worker that took over.
-- Returns the new status, or null when the claim is stale.
create or replace function public.events_complete(p_delivery uuid, p_claim_token uuid, p_error text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempts integer;
  v_delay interval;
  v_status text;
begin
  select d.attempts into v_attempts
  from public.event_deliveries d
  where d.id = p_delivery and d.claim_token = p_claim_token and d.status in ('pending', 'failed')
  for update;
  if not found then
    return null;
  end if;

  if p_error is null then
    v_status := 'done';
    update public.event_deliveries
    set status = 'done', done_at = now(), last_error = null, locked_until = null, claim_token = null
    where id = p_delivery;
  else
    v_delay := app.event_retry_delay(v_attempts);
    v_status := case when v_delay is null then 'dead' else 'failed' end;
    update public.event_deliveries
    set status = v_status,
        last_error = left(p_error, 1000),
        next_attempt_at = case when v_delay is null then next_attempt_at else now() + v_delay end,
        locked_until = null,
        claim_token = null
    where id = p_delivery;
  end if;
  return v_status;
end;
$$;
revoke all on function public.events_complete(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.events_complete(uuid, uuid, text) to service_role;

-- -----------------------------------------------------------------------------
-- Replay a dead (or failing) delivery: Super Admin with AAL2 only. Audited.
-- -----------------------------------------------------------------------------
create or replace function public.admin_replay_event_delivery(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event uuid;
  v_handler text;
  v_type text;
  v_restaurant uuid;
begin
  if not app.is_super_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  update public.event_deliveries
  set status = 'pending', attempts = 0, next_attempt_at = now(), locked_until = null, claim_token = null
  where id = p_id and status in ('dead', 'failed')
  returning event_id, handler into v_event, v_handler;
  if v_event is null then
    raise exception 'delivery_not_replayable' using errcode = 'P0001';
  end if;

  select e.type, e.restaurant_id into v_type, v_restaurant from public.events e where e.id = v_event;
  perform app.audit('event_delivery.replay', 'event_delivery', p_id, v_restaurant,
                    jsonb_build_object('event_type', v_type, 'handler', v_handler));
end;
$$;
revoke all on function public.admin_replay_event_delivery(uuid) from public, anon;
grant execute on function public.admin_replay_event_delivery(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Scheduler: schedule.daily per active restaurant at 00:05 local time, schedule.weekly on
-- Monday at 07:00 local time (restaurants.timezone, default Asia/Karachi). Runs every tick;
-- the idempotency key (type:restaurant:local date) makes each one fire once. Missed ticks are
-- caught up later the same local day; a Monday with no tick at all skips that week's weekly
-- event (a restaurant activated mid-week must not get a weekly event that day). Payload: the
-- local date.
-- -----------------------------------------------------------------------------
create or replace function public.events_run_scheduler(p_now timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  v_local timestamp;
  v_day date;
  v_key text;
  v_count integer := 0;
begin
  for r in select id, timezone from public.restaurants where status = 'active' loop
    begin
      v_local := p_now at time zone coalesce(nullif(r.timezone, ''), 'Asia/Karachi');
    exception when others then
      -- An unknown time zone name must not stop the other restaurants.
      v_local := p_now at time zone 'Asia/Karachi';
    end;
    v_day := v_local::date;

    if v_local >= v_day + time '00:05' then
      v_key := 'schedule.daily:' || r.id || ':' || v_day;
      if not exists (select 1 from public.events e where e.idempotency_key = v_key) then
        perform app.publish_event('schedule.daily', v_key, jsonb_build_object('date', v_day), r.id,
                                  null, 'system', null, null, p_now, 1::smallint);
        v_count := v_count + 1;
      end if;
    end if;

    if extract(isodow from v_local) = 1 and v_local >= v_day + time '07:00' then
      v_key := 'schedule.weekly:' || r.id || ':' || v_day;
      if not exists (select 1 from public.events e where e.idempotency_key = v_key) then
        perform app.publish_event('schedule.weekly', v_key, jsonb_build_object('date', v_day), r.id,
                                  null, 'system', null, null, p_now, 1::smallint);
        v_count := v_count + 1;
      end if;
    end if;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.events_run_scheduler(timestamptz) from public, anon, authenticated;
grant execute on function public.events_run_scheduler(timestamptz) to service_role;

-- -----------------------------------------------------------------------------
-- Retention: raw events are kept 13 months (deliveries go with them). Batched.
-- -----------------------------------------------------------------------------
create or replace function app.purge_events(p_keep interval default interval '13 months')
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer;
begin
  delete from public.events
  where id in (select id from public.events where occurred_at < now() - p_keep order by occurred_at limit 10000);
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;
revoke all on function app.purge_events(interval) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Turn the one-minute tick on or off (run by the owner in the SQL editor when V2_EVENTS is
-- switched on, never from the app). Uses the same Vault secret as the subscription cron:
-- app-cron-secret must equal CRON_SECRET in Vercel.
--   select app.set_event_tick(true, 'https://www.mooko.app');
--   select app.set_event_tick(false);
-- -----------------------------------------------------------------------------
create or replace function app.set_event_tick(p_enabled boolean, p_base_url text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $outer$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron')
     or not exists (select 1 from pg_extension where extname = 'pg_net') then
    raise exception 'pg_cron and pg_net are required';
  end if;

  if not p_enabled then
    perform cron.unschedule(j.jobid) from cron.job j where j.jobname in ('events-tick', 'events-purge');
    return 'disabled';
  end if;

  if p_base_url is null or p_base_url !~ '^https://[a-z0-9.-]+$' then
    raise exception 'base url must look like https://www.example.com (no path, no trailing slash)';
  end if;

  perform cron.schedule(
    'events-tick',
    '* * * * *',
    format(
      $job$select net.http_post(
        url := %L,
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || coalesce((select decrypted_secret from vault.decrypted_secrets where name = 'app-cron-secret'), 'unset')
        ),
        body := '{}'::jsonb,
        timeout_milliseconds := 55000
      );$job$,
      p_base_url || '/api/cron/tick'));
  perform cron.schedule('events-purge', '27 3 * * *', 'select app.purge_events();');
  return 'enabled';
end;
$outer$;
revoke all on function app.set_event_tick(boolean, text) from public, anon, authenticated;
