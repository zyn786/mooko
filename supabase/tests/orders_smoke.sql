-- V2 orders (M8) smoke test. Always rolls back. Success = error message starting with "ALL_PASSED".
-- Tables and the plan limit, placing (snapshot, variants, idempotent client key, open-order cap,
-- unavailable items), the live board for a PIN session and an owner, transitions and their events,
-- guest cancel, void (owners and managers only), loyalty stamp per paid order and its reversal,
-- device pushes, analytics order numbers, merge, no table access for clients.
create or replace function pg_temp.as_user(p_user uuid, p_session uuid default null)
returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'sub', p_user, 'role', 'authenticated', 'aal', 'aal1', 'session_id', coalesce(p_session, gen_random_uuid()))::text, true);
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
  u_owner uuid := gen_random_uuid(); u_mgr uuid := gen_random_uuid(); u_staff uuid := gen_random_uuid();
  u_other uuid := gen_random_uuid(); h1 uuid := gen_random_uuid(); sess uuid := gen_random_uuid();
  r uuid; r2 uuid; b1 uuid; b2 uuid; m1 uuid; d1 uuid; menu uuid; cat uuid; tea uuid; fries uuid; gone uuid;
  t1 uuid; t2 uuid; c1 uuid; c2 uuid; o1 uuid; o2 uuid; o3 uuid; o4 uuid; k1 uuid := gen_random_uuid();
  res jsonb; n int; txt text; v_day date;
begin
  insert into auth.users (id, email, aud, role) values
    (u_owner, 'ord-owner@t.mooko', 'authenticated', 'authenticated'),
    (u_mgr, 'ord-mgr@t.mooko', 'authenticated', 'authenticated'),
    (u_staff, 'ord-staff@t.mooko', 'authenticated', 'authenticated'),
    (u_other, 'ord-other@t.mooko', 'authenticated', 'authenticated'),
    (h1, 'pin-' || h1 || '@staff.mooko.invalid', 'authenticated', 'authenticated');
  insert into public.profiles (id, email) select id, email from auth.users
    where id in (u_owner, u_mgr, u_staff, u_other, h1) on conflict (id) do nothing;
  insert into public.restaurants (name, slug, status, is_published) values ('Order Cafe', 'order-cafe-smoke', 'active', true)
    returning id into r;
  insert into public.restaurants (name, slug, status, is_published) values ('Order Other', 'order-other-smoke', 'active', true)
    returning id into r2;
  insert into public.restaurant_subscriptions (restaurant_id, plan_id, status)
    select x, p.id, 'active' from public.plans p, unnest(array[r, r2]) x where p.slug = 'starter';
  insert into public.restaurant_branches (restaurant_id, name, is_default) values (r, 'Main', true) returning id into b1;
  insert into public.restaurant_branches (restaurant_id, name, is_default) values (r2, 'Other', true) returning id into b2;
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at) values
    (r, u_owner, 'owner', 'active', now()), (r, u_mgr, 'manager', 'active', now()),
    (r, u_staff, 'staff', 'active', now()), (r2, u_other, 'owner', 'active', now());
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at, display_name)
    values (r, h1, 'pin_staff', 'active', now(), 'Bilal') returning id into m1;
  insert into public.devices (restaurant_id, branch_id, label, secret_hash) values (r, b1, 'Counter', repeat('d', 64))
    returning id into d1;
  insert into public.staff_sessions (restaurant_id, member_id, device_id, auth_session_id) values (r, m1, d1, sess);
  insert into public.menus (restaurant_id) values (r) returning id into menu;
  insert into public.menu_categories (restaurant_id, menu_id, name) values (r, menu, 'Drinks') returning id into cat;
  insert into public.menu_items (restaurant_id, category_id, name, price_minor, currency)
    values (r, cat, 'Chai', 15000, 'PKR') returning id into tea;
  insert into public.menu_items (restaurant_id, category_id, name, price_minor, currency, variants)
    values (r, cat, 'Fries', 30000, 'PKR', '[{"label": "Regular", "price_minor": 30000}, {"label": "Large", "price_minor": 45000}]')
    returning id into fries;
  insert into public.menu_items (restaurant_id, category_id, name, price_minor, currency, is_available)
    values (r, cat, 'Sold out pie', 20000, 'PKR', false) returning id into gone;
  insert into public.customers default values returning id into c1;
  insert into public.customers default values returning id into c2;

  -- 1. Tables: owners and managers; staff and other restaurants can't; the plan limit (Starter 15).
  perform pg_temp.as_user(u_owner);
  t1 := public.order_table_create(r, b1, 'Table 1', 'aaaaaaaaaa');
  perform pg_temp.expect_error(format('select public.order_table_create(%L, %L, ''table 1'', ''bbbbbbbbbb'')', r, b1), 'label_taken');
  perform pg_temp.expect_error(format('select public.order_table_create(%L, %L, ''T9'', ''cccccccccc'')', r, b2), 'invalid_branch');
  for n in 2..15 loop
    perform public.order_table_create(r, b1, 'Table ' || n, lpad(translate(n::text, '01', 'ab'), 10, 'x'));
  end loop;
  perform pg_temp.expect_error(format('select public.order_table_create(%L, %L, ''Table 16'', ''zzzzzzzzzz'')', r, b1), 'plan_limit_reached');
  perform pg_temp.as_postgres();
  select id into t2 from public.order_tables where label = 'Table 2' and restaurant_id = r;
  perform pg_temp.as_user(u_owner);
  perform public.order_table_update(t2, null, false, null);  -- switched off frees a seat
  perform public.order_table_create(r, b1, 'Table 16', 'zzzzzzzzzz');
  perform pg_temp.expect_error(format('select public.order_table_update(%L, null, true, null)', t2), 'plan_limit_reached');
  res := public.order_tables_list(r);
  if (res ->> 'used')::int <> 15 or (res ->> 'limit')::int <> 15 or jsonb_array_length(res -> 'tables') <> 16 then
    raise exception 'FAIL tables list %', res ->> 'used';
  end if;
  perform public.order_table_delete(t2);
  perform pg_temp.as_user(u_staff);
  perform pg_temp.expect_error(format('select public.order_tables_list(%L)', r), 'not_authorized');
  perform pg_temp.as_user(u_other);
  perform pg_temp.expect_error(format('select public.order_table_update(%L, ''X'', null, null)', t1), 'not_authorized');
  perform pg_temp.as_postgres();

  -- 2. Placing: snapshot of names and prices, variant prices, totals, ticket, event; double tap.
  if (public.order_table_lookup('AAAAAAAAAA') ->> 'label') <> 'Table 1' then raise exception 'FAIL lookup'; end if;
  if public.order_table_lookup('yyyyyyyyyy') is not null then raise exception 'FAIL unknown tag'; end if;
  res := public.order_place('aaaaaaaaaa', c1, k1,
    jsonb_build_array(jsonb_build_object('menu_item_id', tea, 'qty', 2, 'note', 'less sugar'),
                      jsonb_build_object('menu_item_id', fries, 'variant', 'Large', 'qty', 1)), 'Window seat');
  o1 := (res ->> 'order_id')::uuid;
  if (select total_minor from public.orders where id = o1) <> 75000 then raise exception 'FAIL total'; end if;
  if (select ticket from public.orders where id = o1) <> 1 then raise exception 'FAIL ticket'; end if;
  if (select count(*) from public.order_items where order_id = o1 and name = 'Fries' and variant_label = 'Large'
        and unit_price_minor = 45000) <> 1 then raise exception 'FAIL variant snapshot'; end if;
  if (public.order_place('aaaaaaaaaa', c1, k1, '[]', null) ->> 'order_id')::uuid <> o1 then raise exception 'FAIL client key'; end if;
  perform pg_temp.expect_error(format('select public.order_place(''aaaaaaaaaa'', %L, %L, ''[]'', null)', c2, k1), 'invalid_key');
  if (select count(*) from public.events where type = 'order.placed' and payload ->> 'order_id' = o1::text) <> 1 then
    raise exception 'FAIL order.placed';
  end if;
  update public.menu_items set name = 'Masala Chai', price_minor = 99999 where id = tea;
  if (select name from public.order_items where order_id = o1 and position = 1) <> 'Chai' then raise exception 'FAIL snapshot kept'; end if;
  perform pg_temp.expect_error(format('select public.order_place(''aaaaaaaaaa'', %L, gen_random_uuid(), %L, null)', c2,
                                      jsonb_build_array(jsonb_build_object('menu_item_id', gone, 'qty', 1))), 'item_unavailable');
  perform pg_temp.expect_error(format('select public.order_place(''aaaaaaaaaa'', %L, gen_random_uuid(), %L, null)', c2,
                                      jsonb_build_array(jsonb_build_object('menu_item_id', fries, 'qty', 1))), 'item_unavailable');
  perform pg_temp.expect_error(format('select public.order_place(''aaaaaaaaaa'', %L, gen_random_uuid(), %L, null)', c2,
                                      jsonb_build_array(jsonb_build_object('menu_item_id', tea, 'qty', 21))), 'invalid_items');
  -- At most 3 open orders per table.
  o2 := (public.order_place('aaaaaaaaaa', c2, gen_random_uuid(), jsonb_build_array(jsonb_build_object('menu_item_id', tea, 'qty', 1)), null) ->> 'order_id')::uuid;
  o3 := (public.order_place('aaaaaaaaaa', c2, gen_random_uuid(), jsonb_build_array(jsonb_build_object('menu_item_id', tea, 'qty', 1)), null) ->> 'order_id')::uuid;
  perform pg_temp.expect_error(format('select public.order_place(''aaaaaaaaaa'', %L, gen_random_uuid(), %L, null)', c2,
                                      jsonb_build_array(jsonb_build_object('menu_item_id', tea, 'qty', 1))), 'table_busy');
  if (select ticket from public.orders where id = o3) <> 3 then raise exception 'FAIL ticket sequence'; end if;

  -- 3. Guest reads and cancels only their own order, only while new.
  if public.order_for_customer(o1, c2) is not null then raise exception 'FAIL other guest reads order'; end if;
  if (public.order_for_customer(o1, c1) ->> 'table') <> 'Table 1' then raise exception 'FAIL guest read'; end if;
  perform pg_temp.expect_error(format('select public.order_cancel_by_customer(%L, %L)', o1, c2), 'not_found');
  if public.order_cancel_by_customer(o3, c2) <> 'cancelled' then raise exception 'FAIL guest cancel'; end if;

  -- 4. Live board and moves: PIN session on its device's branch; staff (no orders.handle) refused.
  perform pg_temp.as_user(h1, sess);
  res := public.order_live(r, null);
  if jsonb_array_length(res -> 'open') <> 2 or (res ->> 'can_void')::boolean then raise exception 'FAIL pin board %', res; end if;
  if public.order_advance(o1, 'preparing', null) <> 'preparing' then raise exception 'FAIL accept'; end if;
  perform public.order_advance(o1, 'preparing', null);  -- double tap
  perform pg_temp.expect_error(format('select public.order_advance(%L, ''paid'', null)', o1), 'invalid_transition');
  perform public.order_advance(o1, 'served', null);
  perform public.order_advance(o1, 'paid', null);
  perform pg_temp.expect_error(format('select public.order_void(%L, ''wrong'')', o1), 'not_authorized');
  perform public.order_advance(o2, 'cancelled', 'Guest left');
  perform pg_temp.as_user(h1);  -- a stale session (other JWT session): no access
  perform pg_temp.expect_error(format('select public.order_live(%L, null)', r), 'not_authorized');
  perform pg_temp.as_user(u_staff);
  perform pg_temp.expect_error(format('select public.order_live(%L, %L)', r, b1), 'not_authorized');
  perform pg_temp.as_user(u_other);
  perform pg_temp.expect_error(format('select public.order_advance(%L, ''served'', null)', o2), 'not_authorized');
  perform pg_temp.as_postgres();
  if (select count(*) from public.order_status_history where order_id = o1) <> 4 then raise exception 'FAIL history'; end if;
  if (select count(*) from public.events where type = 'order.status_changed' and payload ->> 'order_id' = o1::text) <> 2
     or (select count(*) from public.events where type = 'order.paid' and payload ->> 'order_id' = o1::text) <> 1
     or (select count(*) from public.events where type = 'order.cancelled') <> 2 then
    raise exception 'FAIL order events';
  end if;
  if (select payload -> 'items' from public.events where type = 'order.paid' and payload ->> 'order_id' = o1::text)
     @> '[{"qty": 2}]' is not true then raise exception 'FAIL paid items payload'; end if;

  -- 5. Loyalty: one stamp per paid order (card created), idempotent; void reverses it once.
  perform pg_temp.as_user(u_owner);
  perform public.loyalty_save_program(r, 'stamp_card', 'visit', 5, 'Free chai', null, 0, 3, null, 30, null, 'active');
  perform pg_temp.as_postgres();
  if public.loyalty_on_order_paid(c1, r, b1, o1, h1, gen_random_uuid()) <> 'stamped' then raise exception 'FAIL stamp'; end if;
  if public.loyalty_on_order_paid(c1, r, b1, o1, h1, gen_random_uuid()) <> 'repeat' then raise exception 'FAIL stamp repeat'; end if;
  if (select stamps from public.loyalty_cards where customer_id = c1 and restaurant_id = r) <> 1 then raise exception 'FAIL card'; end if;
  perform pg_temp.as_user(u_mgr);
  perform pg_temp.expect_error(format('select public.order_void(%L, ''x'')', o1), 'invalid_reason');
  if public.order_void(o1, 'Charged twice') <> 'voided' then raise exception 'FAIL void'; end if;
  perform pg_temp.expect_error(format('select public.order_void(%L, ''Again'')', o2), 'invalid_transition');
  perform pg_temp.as_postgres();
  if public.loyalty_on_order_voided(o1, gen_random_uuid()) <> 'reversed' then raise exception 'FAIL reverse'; end if;
  if public.loyalty_on_order_voided(o1, gen_random_uuid()) <> 'repeat' then raise exception 'FAIL reverse repeat'; end if;
  if (select stamps from public.loyalty_cards where customer_id = c1 and restaurant_id = r) <> 0
     or public.loyalty_card_ledger_stamps((select id from public.loyalty_cards where customer_id = c1 and restaurant_id = r)) <> 0 then
    raise exception 'FAIL ledger after void';
  end if;
  if not exists (select 1 from public.audit_logs where action = 'order.void' and restaurant_id = r and target_id = o1) then
    raise exception 'FAIL void audit';
  end if;
  if (select count(*) from public.audit_logs where action like 'order_table.%' and restaurant_id = r) < 18 then
    raise exception 'FAIL table audit';
  end if;

  -- 6. Device pushes: a counter browser, then the same browser becomes a guest's.
  perform public.push_subscribe_device(d1, 'https://push.example/dev', repeat('k', 60), repeat('a', 20), 'android');
  if (select count(*) from public.push_device_targets(public.identity_branch_devices(b1))) <> 1 then raise exception 'FAIL device target'; end if;
  perform public.push_subscribe(c1, 'https://push.example/dev', repeat('k', 60), repeat('a', 20), 'android');
  if (select count(*) from public.push_device_targets(array[d1])) <> 0 then raise exception 'FAIL endpoint moved'; end if;

  -- 7. Analytics: placed 3, paid 1 then voided the same day → 0 paid, 0 revenue, no top item.
  v_day := (now() at time zone 'Asia/Karachi')::date;
  perform public.analytics_recompute_day(r, v_day);
  perform public.analytics_recompute_day(r, v_day);
  select orders_placed into n from public.analytics_daily where restaurant_id = r and branch_id = b1 and day = v_day;
  if n <> 3 or (select orders_paid + revenue_paid_minor from public.analytics_daily
                where restaurant_id = r and branch_id = b1 and day = v_day) <> 0 then
    raise exception 'FAIL analytics orders %', n;
  end if;
  o4 := (public.order_place('aaaaaaaaaa', c2, gen_random_uuid(), jsonb_build_array(jsonb_build_object('menu_item_id', fries, 'variant', 'Regular', 'qty', 2)), null) ->> 'order_id')::uuid;
  perform pg_temp.as_user(u_owner);
  perform public.order_advance(o4, 'preparing', null);
  perform public.order_advance(o4, 'served', null);
  perform public.order_advance(o4, 'paid', null);
  perform pg_temp.as_postgres();
  perform public.analytics_recompute_day(r, v_day);
  perform pg_temp.as_user(u_owner);
  res := public.analytics_order_summary(r, v_day - 6, v_day, null);
  if (res #>> '{totals,orders_paid}')::int <> 1 or (res #>> '{totals,revenue_paid_minor}')::bigint <> 60000
     or (res #>> '{top_items,0,name}') <> 'Fries' or (res #>> '{top_items,0,qty}')::int <> 2 then
    raise exception 'FAIL order summary %', res;
  end if;
  perform pg_temp.as_user(u_staff);
  perform pg_temp.expect_error(format('select public.analytics_order_summary(%L, %L, %L, null)', r, v_day, v_day), 'not_authorized');
  perform pg_temp.as_postgres();

  -- 8. Merge moves orders; clients can't read order tables directly.
  if public.order_on_customer_merged(c2, c1) <> 3 then raise exception 'FAIL merge'; end if;
  if public.order_on_customer_merged(c2, c1) <> 0 then raise exception 'FAIL merge repeat'; end if;
  perform pg_temp.as_user(u_owner);
  begin
    perform count(*) from public.orders;
    raise exception 'FAIL orders readable';
  exception when insufficient_privilege then null;
  end;
  begin
    perform count(*) from public.order_tables;
    raise exception 'FAIL tables readable';
  exception when insufficient_privilege then null;
  end;
  perform pg_temp.as_postgres();

  raise exception 'ALL_PASSED orders';
end $$;
