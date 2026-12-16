-- Notification engine smoke test (V2, M6). Always rolls back. Success = error starting with "ALL_PASSED".
-- Rules and overrides, one decision per event and recipient, the weekly engagement cap, deferred
-- sends, push subscriptions, owner switches by role, identity/loyalty read helpers, no table access
-- for clients, and owner.signed_up published by register_restaurant.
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

do $$
declare
  u_owner uuid := gen_random_uuid(); u_mgr uuid := gen_random_uuid(); u_staff uuid := gen_random_uuid();
  u_other uuid := gen_random_uuid(); u_new uuid := gen_random_uuid();
  r uuid; r2 uuid; c1 uuid; c2 uuid; e1 uuid := gen_random_uuid(); e2 uuid := gen_random_uuid();
  e3 uuid := gen_random_uuid(); e4 uuid := gen_random_uuid(); sub1 uuid; sub2 uuid; res jsonb; n int; b boolean;
  ok text := '';
begin
  insert into auth.users (id, email, aud, role) values
    (u_owner, 'nt-owner@t.mooko', 'authenticated', 'authenticated'),
    (u_mgr, 'nt-mgr@t.mooko', 'authenticated', 'authenticated'),
    (u_staff, 'nt-staff@t.mooko', 'authenticated', 'authenticated'),
    (u_other, 'nt-other@t.mooko', 'authenticated', 'authenticated'),
    (u_new, 'nt-new@t.mooko', 'authenticated', 'authenticated');
  insert into public.profiles (id, email, full_name) select id, email, 'Test ' || left(email, 6) from auth.users
    where id in (u_owner, u_mgr, u_staff, u_other, u_new) on conflict (id) do nothing;
  insert into public.restaurants (name, slug, status, timezone) values ('Notify Cafe', 'notify-cafe-smoke', 'active', 'Asia/Karachi')
    returning id into r;
  insert into public.restaurants (name, slug, status) values ('Notify Other', 'notify-other-smoke', 'active') returning id into r2;
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at) values
    (r, u_owner, 'owner', 'active', now()), (r, u_mgr, 'manager', 'active', now()),
    (r, u_staff, 'staff', 'active', now()), (r2, u_other, 'owner', 'active', now());
  insert into public.customers default values returning id into c1;
  insert into public.customers default values returning id into c2;

  -- 1. Rules: platform defaults in priority order; an owner override changes only `enabled`.
  select count(*) into n from public.notification_rules_for(r, 'stamp.earned');
  if n <> 2 then raise exception 'FAIL rules count %', n; end if;
  if (select rule_key from public.notification_rules_for(r, 'stamp.earned') limit 1) <> 'stamp_one_left' then
    raise exception 'FAIL rules order';
  end if;
  ok := ok || 'rules ';

  -- 2. Owner switches: owners and managers only; staff and other restaurants refused; audited.
  perform pg_temp.as_user(u_staff);
  perform pg_temp.expect_error(format('select public.notification_set_rule(%L, %L, false)', r, 'stamp_earned'), 'not_authorized');
  perform pg_temp.expect_error(format('select public.notification_guest_rules(%L)', r), 'not_authorized');
  perform pg_temp.as_user(u_other);
  perform pg_temp.expect_error(format('select public.notification_set_rule(%L, %L, false)', r, 'stamp_earned'), 'not_authorized');
  perform pg_temp.as_user(u_mgr);
  perform pg_temp.expect_error(format('select public.notification_set_rule(%L, %L, false)', r, 'pin_locked'), 'invalid_rule');
  perform public.notification_set_rule(r, 'stamp_earned', false);
  res := public.notification_guest_rules(r);
  if jsonb_array_length(res) <> 4 then raise exception 'FAIL guest rules %', res; end if;
  if not exists (select 1 from jsonb_array_elements(res) x where x ->> 'rule_key' = 'stamp_earned' and (x ->> 'enabled')::boolean = false) then
    raise exception 'FAIL override not shown';
  end if;
  perform pg_temp.as_postgres();
  if (select enabled from public.notification_rules_for(r, 'stamp.earned') where rule_key = 'stamp_earned') then
    raise exception 'FAIL override ignored';
  end if;
  if not (select enabled from public.notification_rules_for(r2, 'stamp.earned') where rule_key = 'stamp_earned') then
    raise exception 'FAIL override leaked to another restaurant';
  end if;
  if not exists (select 1 from public.audit_logs where action = 'notification_rule.set' and restaurant_id = r) then
    raise exception 'FAIL not audited';
  end if;
  ok := ok || 'owner_rules ';

  -- 3. One decision per event, recipient and channel.
  res := public.notification_record(e1, 'stamp_earned', 'stamp_earned', r, 'customer', c1, 'push', 'transactional', null,
                                    '{"title":"t"}', null);
  if res ->> 'result' <> 'recorded' then raise exception 'FAIL record %', res; end if;
  res := public.notification_record(e1, 'stamp_one_left', 'stamp_one_left', r, 'customer', c1, 'push', 'engagement', 2, '{}', null);
  if res ->> 'result' <> 'duplicate' or res -> 'payload' ->> 'title' <> 't' then raise exception 'FAIL duplicate %', res; end if;
  perform public.notification_finish((res ->> 'id')::uuid, 'sent', '', '');
  perform public.notification_finish((res ->> 'id')::uuid, 'failed', 'late', '');
  if (select status from public.notifications where id = (res ->> 'id')::uuid) <> 'sent' then raise exception 'FAIL finish twice'; end if;
  perform pg_temp.expect_error(format('select public.notification_finish(%L, %L, null, null)', res ->> 'id', 'queued'), 'invalid_status');
  ok := ok || 'idempotent ';

  -- 4. Engagement cap: 2 per guest per restaurant per 7 days; transactional is never capped.
  perform public.notification_record(e2, 'stamp_one_left', 'stamp_one_left', r, 'customer', c1, 'push', 'engagement', 2, '{}', null);
  perform public.notification_record(e3, 'birthday_treat', 'birthday_treat', r, 'customer', c1, 'push', 'engagement', 2, '{}', null);
  res := public.notification_record(e4, 'stamp_one_left', 'stamp_one_left', r, 'customer', c1, 'push', 'engagement', 2, '{}', null);
  if res ->> 'result' <> 'capped' then raise exception 'FAIL cap %', res; end if;
  res := public.notification_record(gen_random_uuid(), 'stamp_one_left', 'stamp_one_left', r2, 'customer', c1, 'push', 'engagement', 2, '{}', null);
  if res ->> 'result' <> 'recorded' then raise exception 'FAIL cap is per restaurant %', res; end if;
  res := public.notification_record(e4, 'stamp_earned', 'stamp_earned', r, 'customer', c1, 'push', 'transactional', null, '{}', null);
  if res ->> 'result' <> 'recorded' then raise exception 'FAIL transactional capped %', res; end if;
  ok := ok || 'cap ';

  -- 5. Deferred sends: only due rows, leased once, attempts counted.
  res := public.notification_record(gen_random_uuid(), 'birthday_treat', 'birthday_treat', r, 'customer', c2, 'push', 'engagement', 2,
                                    '{}', now() - interval '1 minute');
  perform public.notification_record(gen_random_uuid(), 'birthday_treat', 'birthday_treat', r2, 'customer', c2, 'push', 'engagement', 2,
                                     '{}', now() + interval '1 hour');
  select count(*) into n from public.notification_claim_due(10);
  if n <> 1 then raise exception 'FAIL claim due %', n; end if;
  select count(*) into n from public.notification_claim_due(10);
  if n <> 0 then raise exception 'FAIL leased row claimed twice'; end if;
  if (select attempts from public.notifications where id = (res ->> 'id')::uuid) <> 1 then raise exception 'FAIL attempts'; end if;
  ok := ok || 'due ';

  -- 6. Push subscriptions: upsert by endpoint (a device changes hands), revoke, merge, forget.
  sub1 := public.push_subscribe(c1, 'https://push.example/one', repeat('A', 87), repeat('b', 22), 'android');
  sub2 := public.push_subscribe(c2, 'https://push.example/one', repeat('B', 87), repeat('c', 22), 'ios');
  if sub1 <> sub2 or (select customer_id from public.push_subscriptions where id = sub1) <> c2 then
    raise exception 'FAIL endpoint upsert';
  end if;
  perform public.push_subscribe(c1, 'https://push.example/two', repeat('A', 87), repeat('b', 22), 'desktop');
  begin
    perform public.push_subscribe(c1, 'http://push.example/x', repeat('A', 87), repeat('b', 22), 'desktop');
    raise exception 'FAIL http endpoint';
  exception when check_violation then null;
  end;
  select count(*) into n from public.push_subscriptions_for(c1);
  if n <> 1 then raise exception 'FAIL targets %', n; end if;
  perform public.push_mark(sub1, false);
  select count(*) into n from public.push_subscriptions_for(c2);
  if n <> 0 then raise exception 'FAIL gone not revoked'; end if;
  perform public.push_subscribe(c2, 'https://push.example/one', repeat('B', 87), repeat('c', 22), 'ios');
  perform public.notification_on_customer_merged(c2, c1);
  select count(*) into n from public.push_subscriptions_for(c1);
  if n <> 2 then raise exception 'FAIL merge moved %', n; end if;
  perform public.push_unsubscribe(c1, 'https://push.example/two');
  perform public.notification_forget_customer(c1);
  select count(*) into n from public.push_subscriptions_for(c1);
  if n <> 0 then raise exception 'FAIL forget'; end if;
  ok := ok || 'push_subs ';

  -- 7. Read helpers: consent, owner contacts (owners only, with email), PIN-lock details.
  insert into public.consents (customer_id, restaurant_id, type, source) values (c1, r, 'push', 'prompt');
  if not public.identity_customer_has_consent(c1, 'push', r) then raise exception 'FAIL consent'; end if;
  if public.identity_customer_has_consent(c1, 'push', r2) then raise exception 'FAIL consent per restaurant'; end if;
  res := public.identity_owner_contacts(r);
  if jsonb_array_length(res -> 'owners') <> 1 or res -> 'owners' -> 0 ->> 'email' <> 'nt-owner@t.mooko'
     or res ->> 'time_zone' <> 'Asia/Karachi' then
    raise exception 'FAIL owner contacts %', res;
  end if;
  ok := ok || 'readers ';

  -- 8. Clients can't touch the tables or the engine RPCs.
  perform pg_temp.as_user(u_owner);
  begin
    perform 1 from public.notifications limit 1;
    raise exception 'FAIL notifications readable';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.push_subscriptions limit 1;
    raise exception 'FAIL push_subscriptions readable';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.push_subscribe(c1, 'https://push.example/x', repeat('A', 87), repeat('b', 22), 'ios');
    raise exception 'FAIL push_subscribe callable';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.notification_record(gen_random_uuid(), 'x', 'x', r, 'customer', c1, 'push', 'transactional', null, '{}', null);
    raise exception 'FAIL notification_record callable';
  exception when insufficient_privilege then null;
  end;
  ok := ok || 'no_access ';

  -- 9. register_restaurant publishes owner.signed_up in the same transaction.
  perform pg_temp.as_user(u_new);
  r := public.register_restaurant('Signup Cafe', 'signup-cafe-smoke', 'Lahore', '', '', null);
  perform pg_temp.as_postgres();
  if not exists (select 1 from public.events where type = 'owner.signed_up' and restaurant_id = r and actor_id = u_new
                   and idempotency_key = 'owner.signed_up:' || r) then
    raise exception 'FAIL owner.signed_up not published';
  end if;
  if not exists (select 1 from public.event_deliveries d join public.events e on e.id = d.event_id
                  where e.restaurant_id = r and d.handler = 'notification.onOwnerSignedUp') then
    raise exception 'FAIL welcome delivery missing';
  end if;
  ok := ok || 'signed_up ';

  raise exception 'ALL_PASSED %', ok;
end $$;
