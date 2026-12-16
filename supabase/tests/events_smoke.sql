-- V2 event engine (M1) smoke test. Always rolls back. Success = error message starting with "ALL_PASSED".
-- Covers: idempotent publish (same key twice = one event, one delivery set), key reuse across types,
-- claim lease + SKIP LOCKED, stale claim tokens, success, backoff (1m, 5m, 30m, 2h, 12h) then dead,
-- replay (Super Admin AAL2 only, audited), RLS, append-only, branch delete, scheduler, retention.
do $$
declare
  u_admin uuid := gen_random_uuid();
  u_owner uuid := gen_random_uuid();
  r uuid; r_ldn uuid; r_pending uuid; b uuid;
  e1 uuid; e2 uuid; e_old uuid;
  d record; d_id uuid; tok uuid; st text; n int; i int;
  delays interval[] := array[interval '1 minute', interval '5 minutes', interval '30 minutes',
                             interval '2 hours', interval '12 hours'];
  ok text := '';
begin
  insert into auth.users (id, email, aud, role) values
    (u_admin, 'events-admin@t.mooko', 'authenticated', 'authenticated'),
    (u_owner, 'events-owner@t.mooko', 'authenticated', 'authenticated');
  insert into public.profiles (id, email) values (u_admin, 'events-admin@t.mooko'), (u_owner, 'events-owner@t.mooko')
    on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (u_admin, 'super_admin');

  insert into public.restaurants (name, slug, status) values ('Events Cafe', 'events-cafe-smoke', 'active') returning id into r;
  insert into public.restaurant_branches (restaurant_id, name, is_default) values (r, 'Main', true) returning id into b;
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at)
    values (r, u_owner, 'owner', 'active', now());

  -- Two handlers subscribe to the test event; one inactive subscription must be ignored.
  insert into public.event_subscriptions (event_type, handler, active) values
    ('test.happened', 'alpha.onHappened', true),
    ('test.happened', 'beta.onHappened', true),
    ('test.happened', 'gamma.onHappened', false);

  -- 1. Publish is idempotent on the key.
  e1 := app.publish_event('test.happened', 'smoke:1', '{"n": 1}'::jsonb, r, b);
  e2 := app.publish_event('test.happened', 'smoke:1', '{"n": 1}'::jsonb, r, b);
  if e1 is distinct from e2 then raise exception 'FAIL publish-idempotent: % vs %', e1, e2; end if;
  select count(*) into n from public.events where idempotency_key = 'smoke:1';
  if n <> 1 then raise exception 'FAIL publish-one-event: %', n; end if;
  select count(*) into n from public.event_deliveries where event_id = e1;
  if n <> 2 then raise exception 'FAIL deliveries-per-subscription: %', n; end if;
  ok := ok || 'publish_idempotent ';

  begin
    perform app.publish_event('test.other', 'smoke:1');
    raise exception 'FAIL key-reuse-other-type';
  exception when unique_violation then null;
  end;
  begin
    perform app.publish_event('Bad Type', 'smoke:bad');
    raise exception 'FAIL type-format';
  exception when check_violation then null;
  end;
  ok := ok || 'publish_guards ';

  -- 2. UUID v7 ids sort by creation time (sleep past the millisecond the first id used).
  perform pg_sleep(0.005);
  e2 := app.publish_event('test.happened', 'smoke:2', '{}'::jsonb, r);
  if not (e2 > e1) then raise exception 'FAIL uuid-v7-order'; end if;
  delete from public.event_deliveries where event_id = e2;
  ok := ok || 'uuid_v7 ';

  -- 3. Claim leases rows; a second claim right away gets nothing; attempts count up.
  select count(*) into n from public.events_claim(10, 60);
  if n <> 2 then raise exception 'FAIL claim-count: %', n; end if;
  select count(*) into n from public.events_claim(10, 60);
  if n <> 0 then raise exception 'FAIL claim-lease: % claimed twice', n; end if;
  select count(*) into n from public.event_deliveries where event_id = e1 and attempts = 1 and claim_token is not null;
  if n <> 2 then raise exception 'FAIL claim-attempts'; end if;
  ok := ok || 'claim_lease ';

  -- 4. Success with the right token; a stale token or a second completion changes nothing.
  select id, claim_token into d_id, tok from public.event_deliveries where event_id = e1 and handler = 'alpha.onHappened';
  if public.events_complete(d_id, gen_random_uuid(), null) is not null then raise exception 'FAIL stale-token'; end if;
  st := public.events_complete(d_id, tok, null);
  if st <> 'done' then raise exception 'FAIL complete-done: %', st; end if;
  if public.events_complete(d_id, tok, null) is not null then raise exception 'FAIL complete-twice'; end if;
  select status into st from public.event_deliveries where id = d_id;
  if st <> 'done' then raise exception 'FAIL done-status: %', st; end if;
  ok := ok || 'complete_once ';

  -- 5. Failures back off 1m, 5m, 30m, 2h, 12h; the sixth failure marks the delivery dead.
  select id, claim_token into d_id, tok from public.event_deliveries where event_id = e1 and handler = 'beta.onHappened';
  for i in 1..6 loop
    if i > 1 then
      update public.event_deliveries set next_attempt_at = now() - interval '1 second' where id = d_id;
      select x.claim_token into tok from public.events_claim(10, 60) x where x.delivery_id = d_id;
      if tok is null then raise exception 'FAIL reclaim %', i; end if;
    end if;
    st := public.events_complete(d_id, tok, 'boom ' || i);
    select * into d from public.event_deliveries where id = d_id;
    if i <= 5 then
      if st <> 'failed' or d.attempts <> i then raise exception 'FAIL backoff % status % attempts %', i, st, d.attempts; end if;
      if abs(extract(epoch from (d.next_attempt_at - now() - delays[i]))) > 1 then
        raise exception 'FAIL backoff-delay %: %', i, d.next_attempt_at - now();
      end if;
    else
      if st <> 'dead' or d.last_error <> 'boom 6' then raise exception 'FAIL dead: % %', st, d.last_error; end if;
    end if;
  end loop;
  -- Dead deliveries are never claimed again.
  update public.event_deliveries set next_attempt_at = now() - interval '1 day' where id = d_id;
  select count(*) into n from public.events_claim(10, 60) x where x.delivery_id = d_id;
  if n <> 0 then raise exception 'FAIL dead-claimed'; end if;
  ok := ok || 'backoff_dead ';

  -- 6. Expired lease: a crashed worker's delivery is claimed again; its old token is stale.
  e2 := app.publish_event('test.happened', 'smoke:3', '{}'::jsonb, r);
  delete from public.event_deliveries where event_id = e2 and handler = 'beta.onHappened';
  select x.delivery_id, x.claim_token into d_id, tok from public.events_claim(10, 60) x where x.event_id = e2;
  update public.event_deliveries set locked_until = now() - interval '1 second' where id = d_id;
  select count(*) into n from public.events_claim(10, 60) x where x.delivery_id = d_id;
  if n <> 1 then raise exception 'FAIL lease-expiry-reclaim'; end if;
  if public.events_complete(d_id, tok, null) is not null then raise exception 'FAIL old-token-after-reclaim'; end if;
  ok := ok || 'lease_expiry ';

  -- 7. Replay: owners can't, Super Admin without AAL2 can't, Super Admin with AAL2 can (audited).
  select id into d_id from public.event_deliveries where event_id = e1 and handler = 'beta.onHappened';
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', u_owner, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  begin
    perform public.admin_replay_event_delivery(d_id);
    raise exception 'FAIL owner-replay';
  exception when insufficient_privilege then null;
  end;
  select count(*) into n from public.events;
  if n <> 0 then raise exception 'FAIL owner-sees-events: %', n; end if;
  select count(*) into n from public.event_deliveries;
  if n <> 0 then raise exception 'FAIL owner-sees-deliveries: %', n; end if;
  begin
    insert into public.events (type, idempotency_key) values ('test.happened', 'smoke:owner');
    raise exception 'FAIL owner-insert';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  begin
    perform public.admin_replay_event_delivery(d_id);
    raise exception 'FAIL admin-aal1-replay';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  select count(*) into n from public.event_deliveries where status = 'dead';
  if n < 1 then raise exception 'FAIL admin-sees-dead'; end if;
  perform public.admin_replay_event_delivery(d_id);
  begin
    perform public.admin_replay_event_delivery(d_id);
    raise exception 'FAIL replay-pending-again';
  exception when raise_exception then
    if sqlerrm <> 'delivery_not_replayable' then raise; end if;
  end;
  execute 'reset role';
  select * into d from public.event_deliveries where id = d_id;
  if d.status <> 'pending' or d.attempts <> 0 or d.next_attempt_at > now() then raise exception 'FAIL replay-state'; end if;
  select count(*) into n from public.audit_logs
    where action = 'event_delivery.replay' and target_id = d_id and actor_id = u_admin;
  if n <> 1 then raise exception 'FAIL replay-audit'; end if;
  execute 'set local role anon';
  begin
    perform count(*) from public.events;
    raise exception 'FAIL anon-reads-events';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
  ok := ok || 'replay_rls ';

  -- 8. Append-only, except the branch foreign key being cleared when a branch is deleted.
  begin
    update public.events set payload = '{"n": 2}'::jsonb where id = e1;
    raise exception 'FAIL events-mutable';
  exception when insufficient_privilege then null;
  end;
  insert into public.restaurant_subscriptions (restaurant_id, plan_id, status)
    select r, p.id, 'active' from public.plans p where p.slug = 'chain';
  insert into public.restaurant_branches (restaurant_id, name, is_default) values (r, 'Two', false) returning id into b;
  e2 := app.publish_event('test.happened', 'smoke:branch', '{}'::jsonb, r, b);
  delete from public.restaurant_branches where id = b;
  select count(*) into n from public.events where id = e2 and branch_id is null;
  if n <> 1 then raise exception 'FAIL branch-delete-set-null'; end if;
  ok := ok || 'append_only ';

  -- 9. Scheduler. 2026-12-14 is a Monday. Karachi is UTC+5.
  insert into public.restaurants (name, slug, status, timezone) values ('Events London', 'events-ldn-smoke', 'active', 'Europe/London')
    returning id into r_ldn;
  insert into public.restaurants (name, slug, status) values ('Events Pending', 'events-pending-smoke', 'pending')
    returning id into r_pending;
  perform public.events_run_scheduler('2026-12-13 19:04+00');  -- Karachi Mon 00:04: nothing yet
  select count(*) into n from public.events where restaurant_id = r and type like 'schedule.%';
  if n <> 0 then raise exception 'FAIL sched-too-early: %', n; end if;
  perform public.events_run_scheduler('2026-12-13 19:05+00');  -- Karachi Mon 00:05: daily
  perform public.events_run_scheduler('2026-12-13 19:06+00');  -- again: no duplicate
  select count(*) into n from public.events
    where restaurant_id = r and type = 'schedule.daily' and payload ->> 'date' = '2026-12-14';
  if n <> 1 then raise exception 'FAIL sched-daily: %', n; end if;
  select count(*) into n from public.events where restaurant_id = r and type = 'schedule.weekly';
  if n <> 0 then raise exception 'FAIL sched-weekly-early'; end if;
  perform public.events_run_scheduler('2026-12-14 02:00+00');  -- Karachi Mon 07:00: weekly
  perform public.events_run_scheduler('2026-12-14 09:00+00');
  select count(*) into n from public.events
    where restaurant_id = r and type = 'schedule.weekly' and payload ->> 'date' = '2026-12-14';
  if n <> 1 then raise exception 'FAIL sched-weekly: %', n; end if;
  perform public.events_run_scheduler('2026-12-15 09:00+00');  -- Tuesday: no weekly catch-up
  select count(*) into n from public.events where restaurant_id = r and type = 'schedule.weekly';
  if n <> 1 then raise exception 'FAIL sched-weekly-tuesday: %', n; end if;
  -- London at 2026-12-14 02:00 UTC is Mon 02:00: daily for the 14th, no weekly yet.
  select count(*) into n from public.events where restaurant_id = r_ldn and type = 'schedule.daily' and payload ->> 'date' = '2026-12-14';
  if n <> 1 then raise exception 'FAIL sched-tz-daily: %', n; end if;
  select count(*) into n from public.events where restaurant_id = r_ldn and type = 'schedule.weekly' and payload ->> 'date' = '2026-12-14';
  if n <> 1 then raise exception 'FAIL sched-tz-weekly (09:00 UTC = 09:00 London): %', n; end if;
  select count(*) into n from public.events where restaurant_id = r_pending;
  if n <> 0 then raise exception 'FAIL sched-pending-restaurant'; end if;
  ok := ok || 'scheduler ';

  -- 10. Retention: events older than 13 months go, with their deliveries.
  e_old := app.publish_event('test.happened', 'smoke:old', '{}'::jsonb, r, null, 'system', null, null,
                             now() - interval '14 months');
  perform app.purge_events();
  select count(*) into n from public.events where id = e_old;
  if n <> 0 then raise exception 'FAIL purge-old'; end if;
  select count(*) into n from public.event_deliveries where event_id = e_old;
  if n <> 0 then raise exception 'FAIL purge-deliveries'; end if;
  select count(*) into n from public.events where id = e1;
  if n <> 1 then raise exception 'FAIL purge-kept-recent'; end if;
  ok := ok || 'retention ';

  raise exception 'ALL_PASSED: %', ok;
end $$;
