-- =============================================================================
-- V2 M7: Analytics engine (docs/v2/M7-analytics.md). Additive.
-- Daily rollups recomputed per restaurant-day from the event log (idempotent by construction),
-- owner/manager dashboard reads, the weekly digest event. Also: Identity's visit.recorded,
-- branch assignment for managers, per-owner notification preferences (weekly digest switch).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Identity: a guest with a profile opened the restaurant's page or their card.
-- At most one visit.recorded per guest, restaurant and local day (idempotency key).
-- -----------------------------------------------------------------------------
create or replace function public.identity_record_visit(p_secret_hash text, p_restaurant uuid, p_source text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer public.customers := app.customer_for_device(p_secret_hash);
  v_tz text;
  v_branch uuid;
  v_day date;
  v_key text;
begin
  if v_customer.id is null or p_source not in ('page', 'card') then
    return false;
  end if;
  select coalesce(nullif(r.timezone, ''), 'Asia/Karachi') into v_tz
    from public.restaurants r where r.id = p_restaurant and r.status = 'active';
  if v_tz is null then
    return false;
  end if;
  v_day := (now() at time zone v_tz)::date;
  v_key := 'visit:' || v_customer.id || ':' || p_restaurant || ':' || v_day;
  if exists (select 1 from public.events e where e.idempotency_key = v_key) then
    return false;
  end if;
  -- A page open belongs to a branch only when the restaurant has exactly one.
  select case when count(*) = 1 then min(b.id::text)::uuid end into v_branch
    from public.restaurant_branches b where b.restaurant_id = p_restaurant and b.is_active;
  perform app.publish_event('visit.recorded', v_key,
                            jsonb_build_object('customer_id', v_customer.id, 'source', p_source),
                            p_restaurant, v_branch, 'customer', v_customer.id, v_customer.id);
  return true;
end;
$$;
revoke all on function public.identity_record_visit(text, uuid, text) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Tables (Analytics engine). Counts only; no names or contact details.
-- branch_id null = activity not tied to a branch (a page open at a multi-branch restaurant).
-- -----------------------------------------------------------------------------
create table public.analytics_daily (
  restaurant_id       uuid not null references public.restaurants (id) on delete cascade,
  branch_id           uuid references public.restaurant_branches (id) on delete cascade,
  day                 date not null,
  visits              integer not null default 0 check (visits >= 0),
  new_customers       integer not null default 0 check (new_customers >= 0),
  returning_customers integer not null default 0 check (returning_customers >= 0),
  stamps_earned       integer not null default 0 check (stamps_earned >= 0),
  rewards_issued      integer not null default 0 check (rewards_issued >= 0),
  rewards_redeemed    integer not null default 0 check (rewards_redeemed >= 0),
  cards_completed     integer not null default 0 check (cards_completed >= 0),
  updated_at          timestamptz not null default now()
);
create unique index analytics_daily_uidx on public.analytics_daily (restaurant_id, branch_id, day) nulls not distinct;
create index analytics_daily_day_idx on public.analytics_daily (restaurant_id, day);

create table public.analytics_hourly (
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  branch_id     uuid references public.restaurant_branches (id) on delete cascade,
  day           date not null,
  hour          smallint not null check (hour between 0 and 23),
  visits        integer not null check (visits > 0)
);
create unique index analytics_hourly_uidx on public.analytics_hourly (restaurant_id, branch_id, day, hour) nulls not distinct;
create index analytics_hourly_day_idx on public.analytics_hourly (restaurant_id, day);

-- First and last visit per guest and restaurant; outlives the raw event retention.
create table public.analytics_customer_stats (
  customer_id   uuid not null references public.customers (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  first_seen    timestamptz not null,
  last_seen     timestamptz not null,
  primary key (customer_id, restaurant_id)
);
create index analytics_customer_stats_restaurant_idx on public.analytics_customer_stats (restaurant_id, first_seen);

alter table public.analytics_daily enable row level security;
alter table public.analytics_hourly enable row level security;
alter table public.analytics_customer_stats enable row level security;
revoke all on public.analytics_daily, public.analytics_hourly, public.analytics_customer_stats
  from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Rollups: recompute one restaurant's local day from the event log.
-- -----------------------------------------------------------------------------
create or replace function public.analytics_recompute_day(p_restaurant uuid, p_day date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tz text;
  v_start timestamptz;
  v_end timestamptz;
begin
  select coalesce(nullif(r.timezone, ''), 'Asia/Karachi') into v_tz from public.restaurants r where r.id = p_restaurant;
  if v_tz is null or p_day is null then
    return;
  end if;
  v_start := p_day::timestamp at time zone v_tz;
  v_end := (p_day + 1)::timestamp at time zone v_tz;
  -- One recompute per restaurant at a time (handlers and the daily job may overlap).
  perform pg_advisory_xact_lock(hashtextextended('analytics:' || p_restaurant::text, 0));

  -- Guest-days: a page/card open or a stamp. Branch = the first event of the day that has one.
  create temporary table if not exists pg_temp.analytics_guest_day (
    customer_id uuid primary key, first_at timestamptz, branch_id uuid) on commit drop;
  truncate pg_temp.analytics_guest_day;
  insert into pg_temp.analytics_guest_day (customer_id, first_at, branch_id)
  select g.customer_id, g.first_at,
         (select e2.branch_id from public.events e2
           where e2.restaurant_id = p_restaurant and e2.occurred_at >= v_start and e2.occurred_at < v_end
             and e2.type in ('visit.recorded', 'stamp.earned') and e2.branch_id is not null
             and (e2.payload ->> 'customer_id')::uuid = g.customer_id
           order by e2.occurred_at limit 1)
  from (
    select (e.payload ->> 'customer_id')::uuid as customer_id, min(e.occurred_at) as first_at
      from public.events e
     where e.restaurant_id = p_restaurant and e.occurred_at >= v_start and e.occurred_at < v_end
       and e.type in ('visit.recorded', 'stamp.earned')
       and e.payload ->> 'customer_id' ~ '^[0-9a-f-]{36}$'
     group by 1
  ) g
  where exists (select 1 from public.customers c where c.id = g.customer_id);

  insert into public.analytics_customer_stats (customer_id, restaurant_id, first_seen, last_seen)
  select customer_id, p_restaurant, first_at, first_at from pg_temp.analytics_guest_day
  on conflict (customer_id, restaurant_id) do update
     set first_seen = least(public.analytics_customer_stats.first_seen, excluded.first_seen),
         last_seen = greatest(public.analytics_customer_stats.last_seen, excluded.last_seen);

  delete from public.analytics_daily where restaurant_id = p_restaurant and day = p_day;
  delete from public.analytics_hourly where restaurant_id = p_restaurant and day = p_day;

  insert into public.analytics_daily (restaurant_id, branch_id, day, visits, new_customers, returning_customers,
                                      stamps_earned, rewards_issued, rewards_redeemed, cards_completed)
  select p_restaurant, k.branch_id, p_day,
         coalesce(v.visits, 0), coalesce(v.new_customers, 0), coalesce(v.visits, 0) - coalesce(v.new_customers, 0),
         coalesce(l.stamps, 0), coalesce(l.issued, 0), coalesce(l.redeemed, 0), coalesce(l.completed, 0)
  from (
    select branch_id from pg_temp.analytics_guest_day
    union
    select e.branch_id from public.events e
     where e.restaurant_id = p_restaurant and e.occurred_at >= v_start and e.occurred_at < v_end
       and e.type in ('stamp.earned', 'reward.issued', 'reward.redeemed', 'card.completed')
  ) k
  left join (
    select d.branch_id, count(*)::integer as visits,
           count(*) filter (where s.first_seen >= v_start and s.first_seen < v_end)::integer as new_customers
      from pg_temp.analytics_guest_day d
      join public.analytics_customer_stats s on s.customer_id = d.customer_id and s.restaurant_id = p_restaurant
     group by d.branch_id
  ) v on v.branch_id is not distinct from k.branch_id
  left join (
    select e.branch_id,
           count(*) filter (where e.type = 'stamp.earned')::integer as stamps,
           count(*) filter (where e.type = 'reward.issued')::integer as issued,
           count(*) filter (where e.type = 'reward.redeemed')::integer as redeemed,
           count(*) filter (where e.type = 'card.completed')::integer as completed
      from public.events e
     where e.restaurant_id = p_restaurant and e.occurred_at >= v_start and e.occurred_at < v_end
       and e.type in ('stamp.earned', 'reward.issued', 'reward.redeemed', 'card.completed')
     group by e.branch_id
  ) l on l.branch_id is not distinct from k.branch_id
  where exists (select 1 from public.restaurant_branches b where b.id = k.branch_id) or k.branch_id is null;

  insert into public.analytics_hourly (restaurant_id, branch_id, day, hour, visits)
  select p_restaurant, d.branch_id, p_day, extract(hour from d.first_at at time zone v_tz)::smallint, count(*)::integer
    from pg_temp.analytics_guest_day d
   where d.branch_id is null or exists (select 1 from public.restaurant_branches b where b.id = d.branch_id)
   group by d.branch_id, 4;
end;
$$;
revoke all on function public.analytics_recompute_day(uuid, date) from public, anon, authenticated;

-- An event changed its restaurant's local day: recompute that day.
create or replace function public.analytics_apply_event(p_event uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_restaurant uuid;
  v_at timestamptz;
  v_tz text;
begin
  select e.restaurant_id, e.occurred_at into v_restaurant, v_at from public.events e where e.id = p_event;
  if v_restaurant is null then
    return;
  end if;
  select coalesce(nullif(r.timezone, ''), 'Asia/Karachi') into v_tz from public.restaurants r where r.id = v_restaurant;
  if v_tz is null then
    return;
  end if;
  perform public.analytics_recompute_day(v_restaurant, (v_at at time zone v_tz)::date);
end;
$$;
revoke all on function public.analytics_apply_event(uuid) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Weekly digest: last week's counts and the week before; publishes
-- analytics.weekly_digest_ready unless both weeks are empty. p_monday = the local Monday the
-- digest is sent (schedule.weekly's date).
-- -----------------------------------------------------------------------------
create or replace function public.analytics_weekly_digest(p_restaurant uuid, p_monday date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_week jsonb;
  v_prev jsonb;
  v_start date := p_monday - 7;
begin
  if p_monday is null or extract(isodow from p_monday) <> 1 then
    raise exception 'invalid_week' using errcode = '22023';
  end if;
  select jsonb_build_object('visits', coalesce(sum(visits), 0), 'new_customers', coalesce(sum(new_customers), 0),
                            'returning_customers', coalesce(sum(returning_customers), 0),
                            'stamps_earned', coalesce(sum(stamps_earned), 0), 'rewards_redeemed', coalesce(sum(rewards_redeemed), 0))
    into v_week from public.analytics_daily
   where restaurant_id = p_restaurant and day >= v_start and day < p_monday;
  select jsonb_build_object('visits', coalesce(sum(visits), 0), 'new_customers', coalesce(sum(new_customers), 0),
                            'returning_customers', coalesce(sum(returning_customers), 0),
                            'stamps_earned', coalesce(sum(stamps_earned), 0), 'rewards_redeemed', coalesce(sum(rewards_redeemed), 0))
    into v_prev from public.analytics_daily
   where restaurant_id = p_restaurant and day >= v_start - 7 and day < v_start;
  if (select bool_and(value::numeric = 0) from jsonb_each_text(v_week))
     and (select bool_and(value::numeric = 0) from jsonb_each_text(v_prev)) then
    return null;
  end if;
  return app.publish_event('analytics.weekly_digest_ready',
                           'analytics.weekly_digest_ready:' || p_restaurant || ':' || v_start,
                           jsonb_build_object('week_start', v_start, 'week', v_week, 'previous_week', v_prev),
                           p_restaurant, null, 'system', null, null);
end;
$$;
revoke all on function public.analytics_weekly_digest(uuid, date) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Dashboard read (owners and managers). Managers with assigned branches see only those.
-- -----------------------------------------------------------------------------
create or replace function public.analytics_guest_summary(p_restaurant uuid, p_from date, p_to date, p_branch uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role public.member_role;
  v_member uuid;
  v_allowed uuid[];
  v_tz text;
  v_today date;
  v_result jsonb;
begin
  select m.role, m.id into v_role, v_member from public.restaurant_members m
   where m.restaurant_id = p_restaurant and m.user_id = v_uid and m.status = 'active';
  if v_role is null or v_role not in ('owner', 'manager') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 366 then
    raise exception 'invalid_range' using errcode = '22023';
  end if;
  if v_role = 'manager' then
    select array_agg(mb.branch_id) into v_allowed from public.member_branches mb where mb.member_id = v_member;
  end if;
  if p_branch is not null and (
       not exists (select 1 from public.restaurant_branches b where b.id = p_branch and b.restaurant_id = p_restaurant)
       or (v_allowed is not null and not p_branch = any (v_allowed))) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  select coalesce(nullif(r.timezone, ''), 'Asia/Karachi') into v_tz from public.restaurants r where r.id = p_restaurant;
  v_today := (now() at time zone v_tz)::date;

  with scope as (
    select * from public.analytics_daily d
     where d.restaurant_id = p_restaurant
       and (p_branch is null or d.branch_id = p_branch)
       and (v_allowed is null or d.branch_id = any (v_allowed))
  ), hourly as (
    select * from public.analytics_hourly h
     where h.restaurant_id = p_restaurant and h.day between p_from and p_to
       and (p_branch is null or h.branch_id = p_branch)
       and (v_allowed is null or h.branch_id = any (v_allowed))
  )
  select jsonb_build_object(
    'scoped', v_allowed is not null,
    'branches', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name) order by b.is_default desc, b.created_at)
                            from public.restaurant_branches b
                           where b.restaurant_id = p_restaurant and (v_allowed is null or b.id = any (v_allowed))), '[]'::jsonb),
    'totals', (select jsonb_build_object(
                 'visits', coalesce(sum(visits), 0), 'new_customers', coalesce(sum(new_customers), 0),
                 'returning_customers', coalesce(sum(returning_customers), 0), 'stamps_earned', coalesce(sum(stamps_earned), 0),
                 'rewards_issued', coalesce(sum(rewards_issued), 0), 'rewards_redeemed', coalesce(sum(rewards_redeemed), 0),
                 'cards_completed', coalesce(sum(cards_completed), 0))
                 from scope where day between p_from and p_to),
    'today', (select jsonb_build_object('visits', coalesce(sum(visits), 0), 'stamps_earned', coalesce(sum(stamps_earned), 0),
                                        'rewards_redeemed', coalesce(sum(rewards_redeemed), 0))
                from scope where day = v_today),
    'series', (select jsonb_agg(jsonb_build_object('day', g.day, 'visits', coalesce(s.visits, 0)) order by g.day)
                 from generate_series(p_from, p_to, interval '1 day') g(day)
                 left join (select day, sum(visits)::integer as visits from scope group by day) s on s.day = g.day::date),
    'peak', coalesce((select jsonb_agg(jsonb_build_object('dow', x.dow, 'hour', x.hour, 'visits', x.visits))
                        from (select extract(isodow from day)::integer as dow, hour, sum(visits)::integer as visits
                                from hourly group by 1, 2) x), '[]'::jsonb)
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.analytics_guest_summary(uuid, date, date, uuid) from public, anon;
grant execute on function public.analytics_guest_summary(uuid, date, date, uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Managers can have branches too (owner decision 2026-12-16). Empty = every branch, as for
-- staff. Same function as 20261201004717, now also for managers.
-- -----------------------------------------------------------------------------
create or replace function public.set_member_branches(p_member uuid, p_branches uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.restaurant_members;
begin
  select * into v_member from public.restaurant_members where id = p_member;
  if v_member.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if not app.can_manage_role(v_member.restaurant_id, v_member.role) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if v_member.role not in ('staff', 'manager') then
    raise exception 'only_staff_have_branches' using errcode = '22023';
  end if;
  if exists (
    select 1 from unnest(coalesce(p_branches, '{}')) b(id)
    where not exists (select 1 from public.restaurant_branches rb
                      where rb.id = b.id and rb.restaurant_id = v_member.restaurant_id)
  ) then
    raise exception 'invalid_branch' using errcode = '22023';
  end if;

  delete from public.member_branches where member_id = p_member;
  insert into public.member_branches (member_id, branch_id, restaurant_id)
  select p_member, b.id, v_member.restaurant_id from unnest(coalesce(p_branches, '{}')) b(id);

  perform app.audit('member.branches', 'restaurant_member', p_member, v_member.restaurant_id,
                    jsonb_build_object('branches', to_jsonb(coalesce(p_branches, '{}'))));
end;
$$;
revoke all on function public.set_member_branches(uuid, uuid[]) from public;
grant execute on function public.set_member_branches(uuid, uuid[]) to authenticated;

-- -----------------------------------------------------------------------------
-- Notification engine: per-person preferences (the weekly digest switch) and the digest rule.
-- -----------------------------------------------------------------------------
create table public.notification_user_prefs (
  user_id       uuid not null references public.profiles (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  rule_key      text not null check (rule_key in ('weekly_digest')),
  enabled       boolean not null,
  updated_at    timestamptz not null default now(),
  primary key (user_id, restaurant_id, rule_key)
);
create index notification_user_prefs_restaurant_idx on public.notification_user_prefs (restaurant_id, rule_key);
alter table public.notification_user_prefs enable row level security;
revoke all on public.notification_user_prefs from public, anon, authenticated;

create or replace function public.notification_my_prefs(p_restaurant uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not app.has_role(p_restaurant, array['owner']::public.member_role[]) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  return jsonb_build_object('weekly_digest', coalesce((
    select p.enabled from public.notification_user_prefs p
     where p.user_id = (select auth.uid()) and p.restaurant_id = p_restaurant and p.rule_key = 'weekly_digest'), true));
end;
$$;
revoke all on function public.notification_my_prefs(uuid) from public, anon;
grant execute on function public.notification_my_prefs(uuid) to authenticated;

create or replace function public.notification_set_my_pref(p_restaurant uuid, p_rule_key text, p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app.has_role(p_restaurant, array['owner']::public.member_role[]) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_rule_key is distinct from 'weekly_digest' or p_enabled is null then
    raise exception 'invalid_rule' using errcode = '22023';
  end if;
  insert into public.notification_user_prefs (user_id, restaurant_id, rule_key, enabled)
  values ((select auth.uid()), p_restaurant, p_rule_key, p_enabled)
  on conflict (user_id, restaurant_id, rule_key) do update set enabled = excluded.enabled, updated_at = now();
end;
$$;
revoke all on function public.notification_set_my_pref(uuid, text, boolean) from public, anon;
grant execute on function public.notification_set_my_pref(uuid, text, boolean) to authenticated;

-- People who turned a rule off for this restaurant (engine, service role).
create or replace function public.notification_opted_out(p_restaurant uuid, p_rule_key text)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select user_id from public.notification_user_prefs
   where restaurant_id = p_restaurant and rule_key = p_rule_key and not enabled;
$$;
revoke all on function public.notification_opted_out(uuid, text) from public, anon, authenticated;

insert into public.notification_rules
  (restaurant_id, rule_key, event_type, template_key, channel, recipient, class, conditions, priority, owner_can_toggle) values
  (null, 'weekly_digest', 'analytics.weekly_digest_ready', 'weekly_digest', 'email', 'owners', 'transactional', '{}', 10, false)
on conflict do nothing;

insert into public.event_subscriptions (event_type, handler, active) values
  ('visit.recorded', 'analytics.onVisit', true),
  ('stamp.earned', 'analytics.onStampEarned', true),
  ('reward.issued', 'analytics.onRewardIssued', true),
  ('reward.redeemed', 'analytics.onRewardRedeemed', true),
  ('card.completed', 'analytics.onCardCompleted', true),
  ('schedule.daily', 'analytics.onDaily', true),
  ('schedule.weekly', 'analytics.onWeekly', true),
  ('analytics.weekly_digest_ready', 'notification.onWeeklyDigest', true)
on conflict do nothing;
