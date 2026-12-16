-- V2 broadcasts (M9) smoke test. Always rolls back. Success = error message starting with "ALL_PASSED".
-- Email marketing consent (needs an email), the audience and segment read APIs, create (owners
-- only, validation, schedule window, monthly plan quota, cancel), list for managers, the engine's
-- claim / enqueue (consent channels, weekly cap counted per message) / settle, one-tap unsubscribe,
-- and no direct table access for clients.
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
  if sqlerrm <> p_code then raise exception 'FAIL expected % got % from: %', p_code, sqlerrm, p_sql; end if;
end $f$;

do $$
declare
  u_owner uuid := gen_random_uuid(); u_mgr uuid := gen_random_uuid(); u_other uuid := gen_random_uuid();
  r uuid; r2 uuid; c1 uuid; c2 uuid; c3 uuid; c4 uuid; b1 uuid; b2 uuid; b3 uuid; n1 uuid;
  res jsonb; n int; txt text; ok boolean;
begin
  insert into auth.users (id, email, aud, role) values
    (u_owner, 'bc-owner@t.mooko', 'authenticated', 'authenticated'),
    (u_mgr, 'bc-mgr@t.mooko', 'authenticated', 'authenticated'),
    (u_other, 'bc-other@t.mooko', 'authenticated', 'authenticated');
  insert into public.profiles (id, email) select id, email from auth.users
    where id in (u_owner, u_mgr, u_other) on conflict (id) do nothing;
  insert into public.restaurants (name, slug, status, is_published) values ('Bc Cafe', 'bc-cafe-smoke', 'active', true)
    returning id into r;
  insert into public.restaurants (name, slug, status, is_published) values ('Bc Other', 'bc-other-smoke', 'active', true)
    returning id into r2;
  insert into public.restaurant_subscriptions (restaurant_id, plan_id, status)
    select x, p.id, 'active' from public.plans p, unnest(array[r, r2]) x where p.slug = 'starter';
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at) values
    (r, u_owner, 'owner', 'active', now()), (r, u_mgr, 'manager', 'active', now()), (r2, u_other, 'owner', 'active', now());

  -- Guests: c1 push + email, c2 push only (no email address), c3 email only, c4 nothing.
  insert into public.customers (email, birth_month, birth_day) values ('c1@t.mooko', extract(month from now() at time zone 'Asia/Karachi'), 1)
    returning id into c1;
  insert into public.customers default values returning id into c2;
  insert into public.customers (email) values ('c3@t.mooko') returning id into c3;
  insert into public.customers default values returning id into c4;
  insert into public.customer_devices (customer_id, secret_hash) values
    (c1, repeat('1', 64)), (c2, repeat('2', 64));

  -- 1. Email marketing consent: per restaurant, needs an email address.
  res := public.customer_set_consent(repeat('1', 64), r, 'email_marketing', true, 'prompt');
  perform pg_temp.expect_error(format('select public.customer_set_consent(%L, %L, ''email_marketing'', true, ''prompt'')',
                                      repeat('2', 64), r), 'email_required');
  perform public.customer_set_consent(repeat('1', 64), r, 'push', true, 'prompt');
  perform public.customer_set_consent(repeat('2', 64), r, 'push', true, 'prompt');
  insert into public.consents (customer_id, restaurant_id, type, source) values (c3, r, 'email_marketing', 'profile');
  if not exists (select 1 from public.events where type = 'consent.changed' and payload ->> 'type' = 'email_marketing'
                  and (payload ->> 'customer_id')::uuid = c1) then
    raise exception 'FAIL consent.changed for email';
  end if;

  -- 2. Read APIs: audience flags (never addresses), contact check, rewards and recency helpers.
  select count(*) into n from public.identity_marketing_audience(r);
  if n <> 3 then raise exception 'FAIL audience size %', n; end if;
  select push and email into ok from public.identity_marketing_audience(r) where customer_id = c1;
  if not ok then raise exception 'FAIL c1 channels'; end if;
  select email into ok from public.identity_marketing_audience(r) where customer_id = c2;
  if ok then raise exception 'FAIL c2 has no email'; end if;
  if (public.identity_broadcast_contact(c1, r, 'email') ->> 'email') <> 'c1@t.mooko'
     or (public.identity_broadcast_contact(c1, r, 'push') ->> 'email') is not null
     or (public.identity_broadcast_contact(c4, r, 'push') ->> 'allowed')::boolean
     or (public.identity_broadcast_contact(c1, r2, 'push') ->> 'allowed')::boolean then
    raise exception 'FAIL broadcast contact';
  end if;
  insert into public.push_subscriptions (customer_id, endpoint, p256dh, auth)
    values (c1, 'https://push.example/bc1', repeat('k', 60), repeat('a', 20));
  select count(*) into n from public.push_customers_with_device(array[c1, c2]);
  if n <> 1 then raise exception 'FAIL push devices %', n; end if;
  insert into public.analytics_customer_stats (customer_id, restaurant_id, first_seen, last_seen) values
    (c1, r, now() - interval '90 days', now() - interval '2 days'),
    (c3, r, now() - interval '90 days', now() - interval '45 days');
  select count(*) filter (where recent) into n from public.analytics_customer_recency(r, now() - interval '30 days');
  if n <> 1 or (select count(*) from public.analytics_customer_recency(r, now() - interval '30 days')) <> 2 then
    raise exception 'FAIL recency %', n;
  end if;
  select count(*) into n from public.loyalty_reward_waiting_customers(r);
  if n <> 0 then raise exception 'FAIL rewards %', n; end if;

  -- 3. Create: owners only; validation; schedule window; quota (Starter 2 a month).
  perform pg_temp.as_user(u_mgr);
  perform pg_temp.expect_error(format('select public.broadcast_create(%L, ''all'', array[''push''], ''Hi'', ''Body'', null)', r),
                               'not_authorized');
  res := public.broadcast_list(r);
  if (res ->> 'can_send')::boolean or (res ->> 'limit')::int <> 2 then raise exception 'FAIL manager list %', res; end if;
  perform pg_temp.as_user(u_other);
  perform pg_temp.expect_error(format('select public.broadcast_list(%L)', r), 'not_authorized');
  perform pg_temp.as_user(u_owner);
  perform pg_temp.expect_error(format('select public.broadcast_create(%L, ''vip'', array[''push''], ''Hi'', ''Body'', null)', r),
                               'invalid_segment');
  perform pg_temp.expect_error(format('select public.broadcast_create(%L, ''all'', array[''sms''], ''Hi'', ''Body'', null)', r),
                               'invalid_channels');
  perform pg_temp.expect_error(format('select public.broadcast_create(%L, ''all'', array[''push''], '' '', ''Body'', null)', r),
                               'invalid_message');
  perform pg_temp.expect_error(format('select public.broadcast_create(%L, ''all'', array[''push''], ''Hi'', %L, null)', r,
                                      repeat('x', 201)), 'invalid_message');
  perform pg_temp.expect_error(format('select public.broadcast_create(%L, ''all'', array[''push''], ''Hi'', ''B'', %L)', r,
                                      now() + interval '15 days'), 'invalid_schedule');
  b1 := (public.broadcast_create(r, 'all', array['push', 'email', 'push'], ' Weekend ', 'Two for one', null) ->> 'id')::uuid;
  b2 := (public.broadcast_create(r, 'birthday_month', array['email'], 'Happy month', 'Cake on us', now() + interval '10 minutes') ->> 'id')::uuid;
  perform pg_temp.expect_error(format('select public.broadcast_create(%L, ''all'', array[''push''], ''Hi'', ''B'', null)', r),
                               'plan_limit_reached');
  -- (Send times minutes apart keep all three in one month whatever day the test runs.)
  -- Cancelling frees the month's slot; only a scheduled one can be cancelled.
  perform public.broadcast_cancel(b2);
  perform pg_temp.expect_error(format('select public.broadcast_cancel(%L)', b2), 'not_cancellable');
  b3 := (public.broadcast_create(r, 'lapsed_30d', array['email'], 'Miss you', 'Come back', now() + interval '20 minutes') ->> 'id')::uuid;
  res := public.broadcast_list(r);
  if (res ->> 'used')::int <> 2 or jsonb_array_length(res -> 'items') <> 3 or not (res ->> 'can_send')::boolean then
    raise exception 'FAIL owner list %', res;
  end if;
  perform pg_temp.as_user(u_other);
  perform pg_temp.expect_error(format('select public.broadcast_cancel(%L)', b3), 'not_found');
  perform pg_temp.expect_error('select count(*) from public.broadcasts', 'permission denied for table broadcasts');
  perform pg_temp.expect_error(format('select public.broadcast_claim_due(5)'), 'permission denied for function broadcast_claim_due');
  perform pg_temp.as_postgres();
  if (select channels from public.broadcasts where id = b1) <> array['email', 'push']
     or (select template ->> 'title' from public.broadcasts where id = b1) <> 'Weekend'
     or (select template ->> 'url' from public.broadcasts where id = b1) <> '/b/bc-cafe-smoke' then
    raise exception 'FAIL stored broadcast';
  end if;
  select count(*) into n from public.audit_logs where action like 'broadcast.%' and restaurant_id = r;
  if n <> 4 then raise exception 'FAIL audit %', n; end if;
  if app.usage_count(r, 'broadcasts_per_month') <> 2 then raise exception 'FAIL usage count'; end if;

  -- 4. Engine: claim the due one (b1 only), enqueue, weekly cap per message, settle.
  res := public.broadcast_claim_due(5);
  if jsonb_array_length(res) <> 1 or (res -> 0 ->> 'id')::uuid <> b1 or (res -> 0 ->> 'restaurant_name') <> 'Bc Cafe' then
    raise exception 'FAIL claim %', res;
  end if;
  if jsonb_array_length(public.broadcast_claim_due(5)) <> 0 then raise exception 'FAIL claimed twice'; end if;
  -- c3 already got 2 offers from this restaurant this week: skipped.
  insert into public.notifications (event_id, restaurant_id, rule_key, template_key, channel, class, recipient_kind, recipient_id, status)
    select gen_random_uuid(), r, 'reminder', 'reminder', 'push', 'engagement', 'customer', c3, 'sent' from generate_series(1, 2);
  res := public.broadcast_enqueue(b1, jsonb_build_array(
    jsonb_build_object('customer_id', c1, 'channel', 'push'), jsonb_build_object('customer_id', c1, 'channel', 'email'),
    jsonb_build_object('customer_id', c2, 'channel', 'push'), jsonb_build_object('customer_id', c3, 'channel', 'email'),
    jsonb_build_object('customer_id', c2, 'channel', 'sms')), now());
  if (res ->> 'audience')::int <> 3 or (res ->> 'capped')::int <> 1 then raise exception 'FAIL enqueue %', res; end if;
  select count(*) into n from public.notifications where event_id = b1 and status = 'queued' and rule_key = 'broadcast';
  if n <> 3 then raise exception 'FAIL queued %', n; end if;
  if (public.broadcast_enqueue(b1, '[]'::jsonb, now()) ->> 'result') <> 'skipped' then raise exception 'FAIL enqueue twice'; end if;
  -- Both channels for c1 count as one message: a second broadcast still fits under the cap of 2.
  res := public.notification_record(gen_random_uuid(), 'reminder', 'reminder', r, 'customer', c1, 'push', 'engagement', 2, '{}', null);
  if res ->> 'result' <> 'recorded' then raise exception 'FAIL cap per message %', res; end if;
  res := public.notification_record(gen_random_uuid(), 'reminder', 'reminder', r, 'customer', c1, 'push', 'engagement', 2, '{}', null);
  if res ->> 'result' <> 'capped' then raise exception 'FAIL cap reached %', res; end if;

  select id into n1 from public.notifications where event_id = b1 and recipient_id = c1 and channel = 'email';
  perform public.notification_finish(n1, 'sent', '', 're_1');
  perform public.notification_finish((select id from public.notifications where event_id = b1 and recipient_id = c2), 'suppressed', 'no_device', '');
  if public.broadcast_settle() <> 0 then raise exception 'FAIL settle early'; end if;
  perform public.notification_finish((select id from public.notifications where event_id = b1 and recipient_id = c1 and channel = 'push'), 'sent', '', '');
  if public.broadcast_settle() <> 1 then raise exception 'FAIL settle'; end if;
  select status = 'sent' and sent_count = 2 and skipped_count = 1 and failed_count = 0 and capped_count = 1 and audience_count = 3
    into ok from public.broadcasts where id = b1;
  if not ok then raise exception 'FAIL counts'; end if;

  -- 5. One-tap unsubscribe: the message id resolves to guest, restaurant and channel.
  res := public.broadcast_unsubscribe_target(n1);
  if (res ->> 'customer_id')::uuid <> c1 or res ->> 'channel' <> 'email' or res ->> 'restaurant_slug' <> 'bc-cafe-smoke' then
    raise exception 'FAIL unsubscribe target %', res;
  end if;
  if public.broadcast_unsubscribe_target(gen_random_uuid()) is not null then raise exception 'FAIL unknown token'; end if;
  if not public.identity_revoke_marketing_consent(c1, r, 'email_marketing') then raise exception 'FAIL revoke'; end if;
  if public.identity_revoke_marketing_consent(c1, r, 'email_marketing') then raise exception 'FAIL revoke twice'; end if;
  if (public.identity_broadcast_contact(c1, r, 'email') ->> 'allowed')::boolean then raise exception 'FAIL still allowed'; end if;
  if not (public.identity_broadcast_contact(c1, r, 'push') ->> 'allowed')::boolean then raise exception 'FAIL push kept'; end if;
  perform pg_temp.expect_error(format('select public.identity_revoke_marketing_consent(%L, %L, ''profile_data'')', c1, r),
                               'invalid_consent');

  -- 6. A closed restaurant's broadcast fails instead of going out.
  update public.broadcasts set scheduled_at = now() - interval '1 minute' where id = b3;
  res := public.broadcast_claim_due(5);
  perform public.broadcast_fail(b3, 'restaurant_not_active');
  if (select status from public.broadcasts where id = b3) <> 'failed' then raise exception 'FAIL fail'; end if;

  raise exception 'ALL_PASSED';
end $$;
