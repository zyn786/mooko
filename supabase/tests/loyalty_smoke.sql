-- V2 loyalty (M5) smoke test. Always rolls back. Success = error message starting with "ALL_PASSED".
-- Programs, join, counter (PIN staff + dashboard), cooldown / daily cap / branch / pause, rewards and
-- overflow, idempotency, redemption (verified, once), perks, merge, birthdays, expiry, append-only
-- ledger, ledger = card cache, RLS.
create or replace function pg_temp.as_user(p_user uuid, p_session uuid default null)
returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'sub', p_user, 'role', 'authenticated', 'aal', 'aal1', 'session_id', coalesce(p_session, gen_random_uuid()),
    'amr', json_build_array(json_build_object('method', 'otp', 'timestamp', extract(epoch from now())::bigint - 10)))::text, true);
  execute 'set local role authenticated';
end $f$;

create or replace function pg_temp.as_postgres() returns void language plpgsql as $f$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
end $f$;

-- Expects the block to raise `p_code`; anything else fails the test.
create or replace function pg_temp.expect_error(p_sql text, p_code text) returns void language plpgsql as $f$
begin
  execute p_sql;
  raise exception 'FAIL expected % from: %', p_code, p_sql;
exception when others then
  if sqlerrm <> p_code then raise exception 'FAIL expected % got % from: %', p_code, sqlerrm, p_sql; end if;
end $f$;

do $$
declare
  u_owner uuid := gen_random_uuid(); u_mgr uuid := gen_random_uuid(); u_staff uuid := gen_random_uuid();
  u_other uuid := gen_random_uuid(); h1 uuid := gen_random_uuid(); sess uuid := gen_random_uuid();
  r uuid; r2 uuid; b1 uuid; b2 uuid; m1 uuid; d1 uuid; prog uuid; v int;
  ca uuid; cb uuid; card_a uuid; card_b uuid; rw uuid; ev uuid := gen_random_uuid();
  dev_a text := repeat('a', 64); dev_b text := repeat('b', 64);
  code1 text := repeat('1', 64); code2 text := repeat('2', 64); code3 text := repeat('3', 64); code4 text := repeat('4', 64);
  code5 text := repeat('5', 64); code6 text := repeat('6', 64); code7 text := repeat('7', 64); code8 text := repeat('8', 64);
  k1 uuid := gen_random_uuid(); k2 uuid := gen_random_uuid(); k3 uuid := gen_random_uuid(); k4 uuid := gen_random_uuid();
  k5 uuid := gen_random_uuid(); k6 uuid := gen_random_uuid(); k7 uuid := gen_random_uuid();
  num text := '+923005550001';
  res jsonb; n int; txt text; ok text := '';
begin
  insert into auth.users (id, email, aud, role) values
    (u_owner, 'loy-owner@t.mooko', 'authenticated', 'authenticated'),
    (u_mgr, 'loy-mgr@t.mooko', 'authenticated', 'authenticated'),
    (u_staff, 'loy-staff@t.mooko', 'authenticated', 'authenticated'),
    (u_other, 'loy-other@t.mooko', 'authenticated', 'authenticated'),
    (h1, 'pin-' || h1 || '@staff.mooko.invalid', 'authenticated', 'authenticated');
  insert into public.profiles (id, email) select id, email from auth.users
    where id in (u_owner, u_mgr, u_staff, u_other, h1) on conflict (id) do nothing;
  insert into public.restaurants (name, slug, status) values ('Loy Cafe', 'loy-cafe-smoke', 'active') returning id into r;
  insert into public.restaurants (name, slug, status) values ('Loy Other', 'loy-other-smoke', 'active') returning id into r2;
  insert into public.restaurant_subscriptions (restaurant_id, plan_id, status)
    select x, p.id, 'active' from public.plans p, unnest(array[r, r2]) x where p.slug = 'chain';
  insert into public.restaurant_branches (restaurant_id, name, is_default) values (r, 'Main', true) returning id into b1;
  insert into public.restaurant_branches (restaurant_id, name, is_default) values (r, 'Mall', false) returning id into b2;
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at) values
    (r, u_owner, 'owner', 'active', now()), (r, u_mgr, 'manager', 'active', now()),
    (r, u_staff, 'staff', 'active', now()), (r2, u_other, 'owner', 'active', now());
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at, display_name)
    values (r, h1, 'pin_staff', 'active', now(), 'Bilal') returning id into m1;
  insert into public.devices (restaurant_id, branch_id, label, secret_hash) values (r, b1, 'Counter', repeat('d', 64))
    returning id into d1;
  insert into public.staff_sessions (restaurant_id, member_id, device_id, auth_session_id) values (r, m1, d1, sess);

  -- 1. Programs: owners and managers only; branches must be the restaurant's; edits bump the version.
  perform pg_temp.as_user(u_owner);
  prog := public.loyalty_save_program(r, 'stamp_card', 'visit', 3, 'Free chai', null, 0, 2, null, 30, null, 'active');
  perform public.loyalty_save_program(r, 'perk_profile', null, null, 'Free samosa', null, null, null, null, 14, null, 'active');
  perform public.loyalty_save_program(r, 'perk_birthday', null, null, 'Birthday cake slice', null, null, null, null, 30, null, 'active');
  perform pg_temp.expect_error(format('select public.loyalty_save_program(%L, ''stamp_card'', ''visit'', 3, ''X'', null, 0, 2, null, 30, array[%L]::uuid[], ''active'')',
                                      r, (select id from public.restaurant_branches where restaurant_id = r2 limit 1)), 'invalid_branch');
  begin
    perform public.loyalty_save_program(r, 'stamp_card', 'buy_x', 5, 'Free coffee', null, 0, 1, null, 30, null, 'active');
    raise exception 'FAIL buy-x-needs-item';
  exception when check_violation then null;
  end;
  select count(*) into n from public.loyalty_programs;  -- RLS: own programs
  if n <> 3 then raise exception 'FAIL owner-sees-programs: %', n; end if;
  perform pg_temp.as_user(u_mgr);
  perform public.loyalty_save_program(r, 'stamp_card', 'visit', 3, 'Free chai', null, 0, 2, null, 30, null, 'active');
  perform pg_temp.as_user(u_other);
  perform pg_temp.expect_error(format('select public.loyalty_save_program(%L, ''perk_profile'', null, null, ''X'', null, null, null, null, 14, null, ''active'')', r), 'not_authorized');
  select count(*) into n from public.loyalty_programs;
  if n <> 0 then raise exception 'FAIL outsider-sees-programs'; end if;
  perform pg_temp.as_user(u_staff);
  perform pg_temp.expect_error(format('select public.loyalty_save_program(%L, ''perk_profile'', null, null, ''X'', null, null, null, null, 14, null, ''active'')', r), 'not_authorized');
  perform pg_temp.as_user(h1, sess);
  perform pg_temp.expect_error(format('select public.loyalty_save_program(%L, ''perk_profile'', null, null, ''X'', null, null, null, null, 14, null, ''active'')', r), 'not_authorized');
  perform pg_temp.as_postgres();
  select version into v from public.loyalty_programs where id = prog;
  if v <> 2 then raise exception 'FAIL version: %', v; end if;
  ok := ok || 'programs ';

  -- 2. Customers join (opt-in profile from M4), see the offer, the card and the wallet.
  ca := (public.customer_create(dev_a) ->> 'id')::uuid;
  cb := (public.customer_create(dev_b) ->> 'id')::uuid;
  res := public.loyalty_public_offer(r);
  if res ->> 'reward_label' <> 'Free chai' or (res ->> 'stamps_required')::int <> 3 or jsonb_array_length(res -> 'perks') <> 2 then
    raise exception 'FAIL offer: %', res;
  end if;
  if public.loyalty_public_offer(r2) is not null then raise exception 'FAIL offer-none'; end if;
  perform pg_temp.expect_error(format('select public.loyalty_join(%L, %L)', ca, r2), 'program_inactive');
  card_a := public.loyalty_join(ca, r);
  if public.loyalty_join(ca, r) <> card_a then raise exception 'FAIL join-idempotent'; end if;
  card_b := public.loyalty_join(cb, r);
  res := public.loyalty_card_view(ca, r);
  if (res -> 'card' ->> 'stamps')::int <> 0 or (res ->> 'verified')::boolean then raise exception 'FAIL view: %', res; end if;
  res := public.loyalty_wallet(ca);
  if jsonb_array_length(res) <> 1 or res -> 0 ->> 'slug' <> 'loy-cafe-smoke' then raise exception 'FAIL wallet: %', res; end if;
  -- Unverified: no profile perk yet.
  select count(*) into n from public.loyalty_rewards where customer_id = ca;
  if n <> 0 then raise exception 'FAIL early-perk'; end if;
  ok := ok || 'join ';

  -- 3. Counter (PIN staff): one stamp per code, daily cap, replay, rewards with overflow.
  perform public.loyalty_issue_counter_code(ca, r, code1);
  perform pg_temp.as_user(h1, sess);
  res := public.loyalty_counter_open(code1, null);
  if not (res ->> 'can_stamp')::boolean or (res ->> 'stamps')::int <> 0 then raise exception 'FAIL open: %', res; end if;
  res := public.loyalty_counter_stamp(code1, null, k1);
  if (res ->> 'stamps')::int <> 1 then raise exception 'FAIL stamp1: %', res; end if;
  res := public.loyalty_counter_stamp(code1, null, k1);  -- same tap again
  if not (res ->> 'repeat')::boolean or (res ->> 'stamps')::int <> 1 then raise exception 'FAIL replay: %', res; end if;
  perform pg_temp.expect_error(format('select public.loyalty_counter_stamp(%L, null, %L)', code1, k2), 'code_used');
  perform pg_temp.as_postgres();
  perform public.loyalty_issue_counter_code(ca, r, code2);
  -- A new code makes the old one useless.
  if exists (select 1 from public.loyalty_counter_codes where code_hash = code1) then raise exception 'FAIL old-code-kept'; end if;
  perform pg_temp.as_user(h1, sess);
  perform public.loyalty_counter_stamp(code2, null, k2);
  perform pg_temp.as_postgres();
  perform public.loyalty_issue_counter_code(ca, r, code3);
  perform pg_temp.as_user(h1, sess);
  res := public.loyalty_counter_open(code3, null);
  if (res ->> 'can_stamp')::boolean or res ->> 'stamp_block' <> 'daily_cap' then raise exception 'FAIL daily-cap: %', res; end if;
  perform pg_temp.expect_error(format('select public.loyalty_counter_stamp(%L, null, %L)', code3, k3), 'daily_cap');
  perform pg_temp.as_postgres();
  select count(*) into n from public.events where type = 'stamp.earned' and restaurant_id = r;
  if n <> 2 then raise exception 'FAIL stamp-events: %', n; end if;
  -- Owner raises the cap and lowers the threshold to 2: the next stamp completes with overflow.
  perform pg_temp.as_user(u_owner);
  perform public.loyalty_save_program(r, 'stamp_card', 'visit', 2, 'Free chai', null, 0, 5, null, 30, null, 'active');
  perform pg_temp.as_user(h1, sess);
  res := public.loyalty_counter_stamp(code3, null, k3);
  if (res ->> 'stamps')::int <> 1 or (res ->> 'rewards_issued')::int <> 1 then raise exception 'FAIL overflow: %', res; end if;
  perform pg_temp.as_postgres();
  select count(*) into n from public.loyalty_rewards where customer_id = ca and card_id = card_a and status = 'available';
  if n <> 1 then raise exception 'FAIL reward-issued'; end if;
  select count(*) into n from public.events where type in ('card.completed', 'reward.issued') and restaurant_id = r;
  if n <> 2 then raise exception 'FAIL completion-events: %', n; end if;
  select count(*) into n from public.loyalty_transactions where card_id = card_a and device_id = d1 and actor_type = 'staff';
  if n <> 4 then raise exception 'FAIL ledger-actor: %', n; end if;  -- 3 stamps + 1 reward_issued
  ok := ok || 'counter ';

  -- 4. Cooldown, branch scope, pause; dashboard path for owners/managers; who may not.
  perform pg_temp.as_user(u_owner);
  perform public.loyalty_save_program(r, 'stamp_card', 'visit', 2, 'Free chai', null, 1, 5, null, 30, null, 'active');
  perform pg_temp.as_postgres();
  perform public.loyalty_issue_counter_code(ca, r, code4);
  perform pg_temp.as_user(u_owner);
  perform pg_temp.expect_error(format('select public.loyalty_counter_stamp(%L, %L, %L)', code4, b1, k4), 'cooldown');
  perform pg_temp.as_postgres();
  update public.loyalty_cards set last_stamp_at = now() - interval '2 hours' where id = card_a;
  perform pg_temp.as_user(u_owner);
  perform pg_temp.expect_error(format('select public.loyalty_counter_stamp(%L, null, %L)', code4, k4), 'invalid_branch');
  perform public.loyalty_save_program(r, 'stamp_card', 'visit', 2, 'Free chai', null, 1, 5, null, 30, array[b2], 'active');
  perform pg_temp.expect_error(format('select public.loyalty_counter_stamp(%L, %L, %L)', code4, b1, k4), 'branch');
  perform public.loyalty_save_program(r, 'stamp_card', 'visit', 2, 'Free chai', null, 1, 5, null, 30, null, 'paused');
  perform pg_temp.expect_error(format('select public.loyalty_counter_stamp(%L, %L, %L)', code4, b1, k4), 'paused');
  perform public.loyalty_save_program(r, 'stamp_card', 'visit', 2, 'Free chai', null, 1, 5, null, 30, null, 'active');
  res := public.loyalty_counter_stamp(code4, b1, k4);  -- owner from the dashboard, Main branch
  if (res ->> 'stamps')::int <> 0 or (res ->> 'rewards_issued')::int <> 1 then raise exception 'FAIL dashboard-stamp: %', res; end if;
  perform pg_temp.as_user(u_staff);  -- V1 email staff: not allowed
  perform pg_temp.expect_error(format('select public.loyalty_counter_open(%L, %L)', code4, b1), 'not_authorized');
  perform pg_temp.as_user(u_other);
  perform pg_temp.expect_error(format('select public.loyalty_counter_open(%L, %L)', code4, b1), 'not_authorized');
  perform pg_temp.as_user(h1);  -- PIN staff without a live session
  perform pg_temp.expect_error(format('select public.loyalty_counter_open(%L, null)', code4), 'not_authorized');
  perform pg_temp.as_postgres();
  select count(*) into n from public.loyalty_transactions where card_id = card_a and actor_type = 'user' and branch_id = b1 and device_id is null;
  if n <> 2 then raise exception 'FAIL dashboard-ledger: %', n; end if;
  ok := ok || 'policy ';

  -- 5. Redemption: needs a live code and a verified customer; works once.
  select id into rw from public.loyalty_rewards where customer_id = ca and status = 'available' order by issued_at limit 1;
  perform public.loyalty_issue_counter_code(ca, r, code5);
  perform pg_temp.as_user(h1, sess);
  perform pg_temp.expect_error(format('select public.loyalty_counter_redeem(%L, %L, null)', code5, rw), 'not_verified');
  perform pg_temp.as_postgres();
  perform public.customer_start_verification(dev_a, repeat('e', 64));
  if public.customer_complete_verification(repeat('e', 64), num, 'wamid.loy1') <> 'verified' then raise exception 'FAIL verify'; end if;
  -- customer.verified handler: profile perk (once).
  if public.loyalty_on_customer_verified(ca, gen_random_uuid()) <> 1 then raise exception 'FAIL profile-perk'; end if;
  if public.loyalty_on_customer_verified(ca, gen_random_uuid()) <> 0 then raise exception 'FAIL profile-perk-once'; end if;
  perform pg_temp.as_user(h1, sess);
  res := public.loyalty_counter_open(code5, null);
  if not (res ->> 'verified')::boolean or jsonb_array_length(res -> 'rewards') <> 3 then raise exception 'FAIL open-rewards: %', res; end if;
  txt := public.loyalty_counter_redeem(code5, rw, null);
  if txt <> 'Free chai' then raise exception 'FAIL redeem: %', txt; end if;
  perform pg_temp.expect_error(format('select public.loyalty_counter_redeem(%L, %L, null)', code5, rw), 'reward_unavailable');
  perform pg_temp.as_postgres();
  update public.loyalty_counter_codes set expires_at = now() - interval '1 second' where code_hash = code5;
  perform pg_temp.as_user(h1, sess);
  perform pg_temp.expect_error(format('select public.loyalty_counter_open(%L, null)', code5), 'code_invalid');
  perform pg_temp.expect_error(format('select public.loyalty_counter_open(%L, null)', repeat('f', 64)), 'code_invalid');
  perform pg_temp.as_postgres();
  select count(*) into n from public.loyalty_rewards where id = rw and status = 'redeemed' and redeemed_device = d1 and redeemed_branch = b1;
  if n <> 1 then raise exception 'FAIL redeemed-row'; end if;
  select count(*) into n from public.events where type = 'reward.redeemed' and subject_id = ca;
  if n <> 1 then raise exception 'FAIL redeemed-event'; end if;
  ok := ok || 'redeem ';

  -- 6. Merge: B verifies A's number → B's stamp joins A's card, and the combined total completes it.
  perform public.loyalty_issue_counter_code(cb, r, code6);
  perform pg_temp.as_user(h1, sess);
  perform public.loyalty_counter_stamp(code6, null, k5);
  perform pg_temp.as_postgres();
  update public.loyalty_cards set last_stamp_at = now() - interval '2 hours' where id in (card_a, card_b);
  perform public.loyalty_issue_counter_code(ca, r, code7);
  perform pg_temp.as_user(h1, sess);
  perform public.loyalty_counter_stamp(code7, null, k6);
  perform pg_temp.as_postgres();
  -- A: 1 stamp, B: 1 stamp, threshold 2.
  perform public.customer_start_verification(dev_b, repeat('9', 64));
  if public.customer_complete_verification(repeat('9', 64), num, 'wamid.loy2') <> 'merged' then raise exception 'FAIL id-merge'; end if;
  if public.loyalty_on_customer_merged(cb, ca, ev) <> 1 then raise exception 'FAIL merge'; end if;
  if public.loyalty_on_customer_merged(cb, ca, ev) <> 0 then raise exception 'FAIL merge-replay'; end if;
  select stamps into n from public.loyalty_cards where id = card_a;
  if n <> 0 then raise exception 'FAIL merged-stamps: %', n; end if;  -- 1 + 1 = 2 → reward, 0 left
  select count(*) into n from public.loyalty_cards where id = card_b and status = 'closed' and stamps = 0;
  if n <> 1 then raise exception 'FAIL from-card-closed'; end if;
  select count(*) into n from public.loyalty_rewards where customer_id = cb and status = 'available';
  if n <> 0 then raise exception 'FAIL rewards-moved'; end if;
  ok := ok || 'merge ';

  -- 7. Birthdays: identity publishes once per customer and month; loyalty issues once, valid to month end.
  perform public.customer_update_profile(dev_a, 'Ayesha', null, 3, 14);
  if public.customer_publish_birthdays('2027-03-02') <> 0 then raise exception 'FAIL birthday-not-first'; end if;
  if public.customer_publish_birthdays('2027-03-01') <> 1 then raise exception 'FAIL birthday-publish'; end if;
  perform public.customer_publish_birthdays('2027-03-01');
  select count(*) into n from public.events where type = 'customer.birthday' and subject_id = ca;
  if n <> 1 then raise exception 'FAIL birthday-events: %', n; end if;
  if public.loyalty_on_customer_birthday(ca, '2027-03', gen_random_uuid()) <> 1 then raise exception 'FAIL birthday-perk'; end if;
  if public.loyalty_on_customer_birthday(ca, '2027-03', gen_random_uuid()) <> 0 then raise exception 'FAIL birthday-once'; end if;
  select count(*) into n from public.loyalty_rewards
    where customer_id = ca and label = 'Birthday cake slice' and redeem_by = '2027-04-01 00:00:00+05'::timestamptz;
  if n <> 1 then raise exception 'FAIL birthday-redeem-by'; end if;
  ok := ok || 'birthday ';

  -- 8. Expiry: idle stamps reset (program with expiry), overdue rewards expire. Idempotent per day.
  perform pg_temp.as_user(u_owner);
  perform public.loyalty_save_program(r, 'stamp_card', 'visit', 5, 'Free chai', null, 0, 10, 30, 30, null, 'active');
  perform pg_temp.as_postgres();
  perform public.loyalty_issue_counter_code(ca, r, code8);
  perform pg_temp.as_user(h1, sess);
  perform public.loyalty_counter_stamp(code8, null, k7);
  perform pg_temp.as_postgres();
  update public.loyalty_cards set last_stamp_at = now() - interval '31 days' where id = card_a;
  update public.loyalty_rewards set redeem_by = now() - interval '1 minute'
    where customer_id = ca and label = 'Free samosa';
  n := public.loyalty_on_daily(r, current_date, gen_random_uuid());
  if n <> 2 then raise exception 'FAIL expiry: %', n; end if;
  if public.loyalty_on_daily(r, current_date, gen_random_uuid()) <> 0 then raise exception 'FAIL expiry-once'; end if;
  select stamps into n from public.loyalty_cards where id = card_a;
  if n <> 0 then raise exception 'FAIL stamps-expired'; end if;
  select count(*) into n from public.loyalty_rewards where customer_id = ca and label = 'Free samosa' and status = 'expired';
  if n <> 1 then raise exception 'FAIL reward-expired'; end if;
  ok := ok || 'expiry ';

  -- 9. The ledger is the truth: every card's cache equals its ledger sum. Append-only.
  select count(*) into n from public.loyalty_cards c where public.loyalty_card_ledger_stamps(c.id) <> c.stamps;
  if n <> 0 then raise exception 'FAIL ledger-cache: % card(s) differ', n; end if;
  begin
    update public.loyalty_transactions set amount = 5 where card_id = card_a;
    raise exception 'FAIL ledger-update';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.loyalty_transactions where card_id = card_a;
    raise exception 'FAIL ledger-delete';
  exception when insufficient_privilege then null;
  end;
  ok := ok || 'ledger ';

  -- 10. Nobody reads cards, rewards, ledger or codes directly; service RPCs are not callable.
  perform pg_temp.as_user(u_owner);
  foreach txt in array array['loyalty_cards', 'loyalty_rewards', 'loyalty_transactions', 'loyalty_counter_codes'] loop
    begin
      execute format('select count(*) from public.%I', txt) into n;
      raise exception 'FAIL owner-reads %', txt;
    exception when insufficient_privilege then null;
    end;
  end loop;
  begin
    perform public.loyalty_join(ca, r);
    raise exception 'FAIL owner-join';
  exception when insufficient_privilege then null;
  end;
  perform pg_temp.as_postgres();
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
  begin
    perform public.loyalty_counter_open(code4, b1);
    raise exception 'FAIL anon-open';
  exception when insufficient_privilege then null;
  end;
  perform pg_temp.as_postgres();
  ok := ok || 'rls ';

  raise exception 'ALL_PASSED: %', ok;
end $$;
