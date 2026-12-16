-- Analytics engine smoke test (V2, M7). Always rolls back. Success = error starting with "ALL_PASSED".
-- Rollups from events (visits, new vs returning, branches, hours), idempotent recompute, late events,
-- dashboard scope (owner, assigned manager, staff), weekly digest event, visit.recorded,
-- manager branches, digest opt-out, no table access for clients.
create or replace function pg_temp.as_user(p_user uuid)
returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'sub', p_user, 'role', 'authenticated', 'aal', 'aal1', 'session_id', gen_random_uuid())::text, true);
  execute 'set local role authenticated';
end $f$;

create or replace function pg_temp.as_postgres() returns void language plpgsql as $f$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
end $f$;

create or replace function pg_temp.expect_error(p_sql text, p_code text) returns void language plpgsql as $f$
begin
  execute p_sql;
  raise exception 'FAIL expected % from: %', p_code, p_sql;
exception when others then
  if sqlerrm not like p_code || '%' then raise exception 'FAIL expected % got % from: %', p_code, sqlerrm, p_sql; end if;
end $f$;

-- Publish at a local Karachi time.
create or replace function pg_temp.ev(p_type text, p_r uuid, p_b uuid, p_c uuid, p_local timestamp) returns uuid
language sql as $f$
  select app.publish_event(p_type, p_type || ':' || gen_random_uuid(), jsonb_build_object('customer_id', p_c),
                           p_r, p_b, 'system', null, p_c, p_local at time zone 'Asia/Karachi', 1::smallint);
$f$;

do $$
declare
  u_owner uuid := gen_random_uuid(); u_mgr uuid := gen_random_uuid(); u_mgr2 uuid := gen_random_uuid();
  u_staff uuid := gen_random_uuid();
  r uuid; r2 uuid; b1 uuid; b2 uuid; c1 uuid; c2 uuid; m_mgr uuid; m_mgr2 uuid; e uuid; ids uuid[] := '{}';
  res jsonb; n int; d date := '2026-12-10'; hash text := repeat('a', 64); ok text := '';
begin
  insert into auth.users (id, email, aud, role) values
    (u_owner, 'an-owner@t.mooko', 'authenticated', 'authenticated'),
    (u_mgr, 'an-mgr@t.mooko', 'authenticated', 'authenticated'),
    (u_mgr2, 'an-mgr2@t.mooko', 'authenticated', 'authenticated'),
    (u_staff, 'an-staff@t.mooko', 'authenticated', 'authenticated');
  insert into public.profiles (id, email) select id, email from auth.users
    where id in (u_owner, u_mgr, u_mgr2, u_staff) on conflict (id) do nothing;
  insert into public.restaurants (name, slug, status, timezone) values ('Stats Cafe', 'stats-cafe-smoke', 'active', 'Asia/Karachi')
    returning id into r;
  insert into public.restaurants (name, slug, status, timezone) values ('Stats One', 'stats-one-smoke', 'active', 'Asia/Karachi')
    returning id into r2;
  insert into public.restaurant_subscriptions (restaurant_id, plan_id, status)
    select x, p.id, 'active' from public.plans p, unnest(array[r, r2]) x where p.slug = 'growth';
  insert into public.restaurant_branches (restaurant_id, name, is_default) values (r, 'Gulberg', true) returning id into b1;
  insert into public.restaurant_branches (restaurant_id, name) values (r, 'DHA') returning id into b2;
  insert into public.restaurant_branches (restaurant_id, name, is_default) values (r2, 'Main', true);
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at) values
    (r, u_owner, 'owner', 'active', now()), (r, u_staff, 'staff', 'active', now());
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at)
    values (r, u_mgr, 'manager', 'active', now()) returning id into m_mgr;
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at)
    values (r, u_mgr2, 'manager', 'active', now()) returning id into m_mgr2;
  insert into public.customers default values returning id into c1;
  insert into public.customers default values returning id into c2;

  -- 1. Rollups from events. c1: page open 10:00 (no branch), stamp 11:00 at Gulberg.
  --    c2: stamp, reward issued, card completed, reward redeemed at DHA 20:00. c1 again next day.
  ids := ids || pg_temp.ev('visit.recorded', r, null, c1, d + time '10:00');
  ids := ids || pg_temp.ev('stamp.earned', r, b1, c1, d + time '11:00');
  ids := ids || pg_temp.ev('stamp.earned', r, b2, c2, d + time '20:00');
  ids := ids || pg_temp.ev('reward.issued', r, b2, c2, d + time '20:00');
  ids := ids || pg_temp.ev('card.completed', r, b2, c2, d + time '20:00');
  ids := ids || pg_temp.ev('reward.redeemed', r, b2, c2, d + time '20:05');
  ids := ids || pg_temp.ev('visit.recorded', r, null, c1, d + 1 + time '09:00');
  foreach e in array ids loop
    perform public.analytics_apply_event(e);
    perform public.analytics_apply_event(e); -- same event twice, one result
  end loop;
  select count(*) into n from public.analytics_daily where restaurant_id = r;
  if n <> 3 then raise exception 'FAIL daily rows %', n; end if;
  if not exists (select 1 from public.analytics_daily where restaurant_id = r and branch_id = b1 and day = d
                   and visits = 1 and new_customers = 1 and stamps_earned = 1) then
    raise exception 'FAIL branch of first event with a branch';
  end if;
  if not exists (select 1 from public.analytics_daily where restaurant_id = r and branch_id = b2 and day = d and visits = 1
                   and new_customers = 1 and stamps_earned = 1 and rewards_issued = 1 and cards_completed = 1 and rewards_redeemed = 1) then
    raise exception 'FAIL loyalty counters';
  end if;
  if not exists (select 1 from public.analytics_daily where restaurant_id = r and branch_id is null and day = d + 1
                   and visits = 1 and returning_customers = 1 and new_customers = 0) then
    raise exception 'FAIL returning guest';
  end if;
  if (select array_agg(hour order by hour) from public.analytics_hourly where restaurant_id = r and day = d) <> '{10,20}' then
    raise exception 'FAIL hours';
  end if;
  ok := ok || 'rollups idempotent ';

  -- 2. A late event for an earlier day: c2 seen the day before; recomputing makes them returning.
  e := pg_temp.ev('visit.recorded', r, null, c2, d - 1 + time '13:00');
  perform public.analytics_apply_event(e);
  perform public.analytics_recompute_day(r, d);
  if not exists (select 1 from public.analytics_daily where restaurant_id = r and branch_id = b2 and day = d
                   and returning_customers = 1 and new_customers = 0) then
    raise exception 'FAIL late event correction';
  end if;
  ok := ok || 'late_events ';

  -- 3. Dashboard scope.
  perform pg_temp.as_user(u_owner);
  perform public.set_member_branches(m_mgr, array[b1]);
  res := public.analytics_guest_summary(r, d - 1, d + 1, null);
  if (res -> 'totals' ->> 'visits')::int <> 4 or (res -> 'totals' ->> 'stamps_earned')::int <> 2
     or jsonb_array_length(res -> 'series') <> 3 or jsonb_array_length(res -> 'branches') <> 2 or (res ->> 'scoped')::boolean then
    raise exception 'FAIL owner summary %', res;
  end if;
  res := public.analytics_guest_summary(r, d, d, b2);
  if (res -> 'totals' ->> 'rewards_redeemed')::int <> 1 or (res -> 'totals' ->> 'visits')::int <> 1 then
    raise exception 'FAIL branch filter %', res;
  end if;
  perform pg_temp.as_user(u_mgr);
  res := public.analytics_guest_summary(r, d - 1, d + 1, null);
  if not (res ->> 'scoped')::boolean or (res -> 'totals' ->> 'visits')::int <> 1
     or jsonb_array_length(res -> 'branches') <> 1 then
    raise exception 'FAIL manager scope %', res;
  end if;
  perform pg_temp.expect_error(format('select public.analytics_guest_summary(%L, %L, %L, %L)', r, d, d, b2), 'not_authorized');
  perform pg_temp.expect_error(format('select public.set_member_branches(%L, %L)', m_mgr2, array[b1]), 'not_authorized');
  perform pg_temp.as_user(u_mgr2);
  res := public.analytics_guest_summary(r, d - 1, d + 1, null);
  if (res -> 'totals' ->> 'visits')::int <> 4 then raise exception 'FAIL unassigned manager sees all %', res; end if;
  perform pg_temp.as_user(u_staff);
  perform pg_temp.expect_error(format('select public.analytics_guest_summary(%L, %L, %L, null)', r, d, d), 'not_authorized');
  perform pg_temp.as_user(u_owner);
  perform pg_temp.expect_error(format('select public.analytics_guest_summary(%L, %L, %L, null)', r, d, d - 400), 'invalid_range');
  perform pg_temp.expect_error(format('select public.analytics_guest_summary(%L, %L, %L, null)', r2, d, d), 'not_authorized');
  ok := ok || 'scope ';

  -- 4. Clients can't read the rollups directly.
  begin
    perform 1 from public.analytics_daily limit 1;
    raise exception 'FAIL analytics_daily readable';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.analytics_recompute_day(r, d);
    raise exception 'FAIL recompute callable';
  exception when insufficient_privilege then null;
  end;
  ok := ok || 'no_access ';

  -- 5. Weekly digest event (Monday after the week of d), once; empty weeks publish nothing.
  perform pg_temp.as_postgres();
  e := public.analytics_weekly_digest(r, '2026-12-14');
  if e is null or e <> public.analytics_weekly_digest(r, '2026-12-14') then raise exception 'FAIL digest idempotent'; end if;
  select payload into res from public.events where id = e;
  if (res -> 'week' ->> 'visits')::int <> 4 or res ->> 'week_start' <> '2026-12-07' then raise exception 'FAIL digest payload %', res; end if;
  if not exists (select 1 from public.event_deliveries where event_id = e and handler = 'notification.onWeeklyDigest') then
    raise exception 'FAIL digest delivery';
  end if;
  if public.analytics_weekly_digest(r2, '2026-12-14') is not null then raise exception 'FAIL empty digest sent'; end if;
  perform pg_temp.expect_error(format('select public.analytics_weekly_digest(%L, %L)', r, '2026-12-15'), 'invalid_week');
  ok := ok || 'digest ';

  -- 6. visit.recorded from Identity: once a day; branch only for a one-branch restaurant.
  perform public.customer_create(hash);
  if not public.identity_record_visit(hash, r, 'page') then raise exception 'FAIL visit'; end if;
  if public.identity_record_visit(hash, r, 'card') then raise exception 'FAIL visit twice a day'; end if;
  if public.identity_record_visit(repeat('b', 64), r, 'page') then raise exception 'FAIL visit without profile'; end if;
  if not public.identity_record_visit(hash, r2, 'page') then raise exception 'FAIL visit r2'; end if;
  if (select branch_id from public.events where type = 'visit.recorded' and restaurant_id = r and occurred_at > now() - interval '1 minute') is not null
     or (select branch_id from public.events where type = 'visit.recorded' and restaurant_id = r2) is null then
    raise exception 'FAIL visit branch';
  end if;
  ok := ok || 'visit_recorded ';

  -- 7. Weekly digest switch: owners only, per person.
  perform pg_temp.as_user(u_owner);
  if not (public.notification_my_prefs(r) ->> 'weekly_digest')::boolean then raise exception 'FAIL digest default on'; end if;
  perform public.notification_set_my_pref(r, 'weekly_digest', false);
  perform pg_temp.expect_error(format('select public.notification_set_my_pref(%L, %L, false)', r, 'stamp_earned'), 'invalid_rule');
  perform pg_temp.as_user(u_mgr);
  perform pg_temp.expect_error(format('select public.notification_my_prefs(%L)', r), 'not_authorized');
  perform pg_temp.as_postgres();
  if not exists (select 1 from public.notification_opted_out(r, 'weekly_digest') x where x = u_owner) then
    raise exception 'FAIL opted out';
  end if;
  ok := ok || 'digest_pref ';

  raise exception 'ALL_PASSED %', ok;
end $$;
