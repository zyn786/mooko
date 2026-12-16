-- Menu scan import smoke test. Always rolls back. Success = error message starting with "ALL_PASSED".
-- Who may scan and import, the daily scan limit, add-only merge into existing categories, minor-unit
-- prices and sizes, all-or-nothing on bad rows, plan limit, RLS on the run log.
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
  u_owner uuid := gen_random_uuid(); u_mgr uuid := gen_random_uuid(); u_staff uuid := gen_random_uuid();
  u_other uuid := gen_random_uuid();
  r uuid; r2 uuid; m uuid; tea uuid; run1 uuid; res jsonb; n int; ok text := '';
  menu jsonb;
begin
  insert into auth.users (id, email, aud, role) values
    (u_owner, 'mi-owner@t.mooko', 'authenticated', 'authenticated'),
    (u_mgr, 'mi-mgr@t.mooko', 'authenticated', 'authenticated'),
    (u_staff, 'mi-staff@t.mooko', 'authenticated', 'authenticated'),
    (u_other, 'mi-other@t.mooko', 'authenticated', 'authenticated');
  insert into public.profiles (id, email) select id, email from auth.users
    where id in (u_owner, u_mgr, u_staff, u_other) on conflict (id) do nothing;
  insert into public.restaurants (name, slug, status) values ('Scan Cafe', 'scan-cafe-smoke', 'active') returning id into r;
  insert into public.restaurants (name, slug, status) values ('Scan Other', 'scan-other-smoke', 'active') returning id into r2;
  insert into public.restaurant_subscriptions (restaurant_id, plan_id, status)
    select r, p.id, 'active' from public.plans p where p.slug = 'starter';
  insert into public.restaurant_subscriptions (restaurant_id, plan_id, status)
    select r2, p.id, 'active' from public.plans p where p.slug = 'starter';
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at) values
    (r, u_owner, 'owner', 'active', now()), (r, u_mgr, 'manager', 'active', now()),
    (r, u_staff, 'staff', 'active', now()), (r2, u_other, 'owner', 'active', now());
  insert into public.menus (restaurant_id, name) values (r, 'Menu') returning id into m;
  insert into public.menu_categories (restaurant_id, menu_id, name, sort_order) values (r, m, 'Tea', 0) returning id into tea;
  insert into public.menu_items (restaurant_id, category_id, name, price_minor, sort_order) values (r, tea, 'Doodh Patti', 15000, 0);

  -- 1. Starting a scan: owners and managers only; a daily limit per restaurant.
  perform pg_temp.as_user(u_staff);
  perform pg_temp.expect_error(format('select public.menu_import_start(%L, 3)', r), 'not_authorized');
  perform pg_temp.as_user(u_other);
  perform pg_temp.expect_error(format('select public.menu_import_start(%L, 3)', r), 'not_authorized');
  perform pg_temp.as_user(u_owner);
  run1 := public.menu_import_start(r, 2);
  perform pg_temp.as_user(u_mgr);
  perform public.menu_import_start(r, 2);
  perform pg_temp.expect_error(format('select public.menu_import_start(%L, 2)', r), 'rate_limited');
  -- Another user can't close someone else's run; the starter can, once.
  perform public.menu_import_finish(run1, 'ok', 2, 9, null);
  perform pg_temp.as_user(u_owner);
  perform public.menu_import_finish(run1, 'ok', 2, 9, null);
  perform public.menu_import_finish(run1, 'error', 1, 0, 'late');
  perform pg_temp.as_postgres();
  if (select status || ':' || pages || ':' || items_found from public.menu_import_runs where id = run1) <> 'ok:2:9' then
    raise exception 'FAIL finish: %', (select row_to_json(x) from public.menu_import_runs x where id = run1);
  end if;
  ok := ok || 'start ';

  -- 2. Applying: add only. "TEA" joins the existing Tea category after its items; new categories go last.
  menu := jsonb_build_object('categories', jsonb_build_array(
    jsonb_build_object('name', 'TEA', 'items', jsonb_build_array(
      jsonb_build_object('name', 'Kashmiri Chai', 'description', 'Pink tea', 'price_minor', 35000, 'variants', '[]'::jsonb, 'tags', jsonb_build_array('veg')))),
    jsonb_build_object('name', 'Pizza', 'items', jsonb_build_array(
      jsonb_build_object('name', 'Tikka Pizza', 'description', null, 'price_minor', 99900,
        'variants', jsonb_build_array(jsonb_build_object('label', 'Small', 'price_minor', 99900),
                                      jsonb_build_object('label', 'Large', 'price_minor', 189900)),
        'tags', jsonb_build_array('spicy'))))));
  perform pg_temp.as_user(u_staff);
  perform pg_temp.expect_error(format('select public.menu_import_apply(%L, %L::jsonb)', r, menu), 'not_authorized');
  perform pg_temp.as_user(u_mgr);
  res := public.menu_import_apply(r, menu);
  if res <> '{"items": 2, "categories": 1}'::jsonb then raise exception 'FAIL apply result %', res; end if;
  perform pg_temp.as_postgres();
  if (select count(*) from public.menu_categories where menu_id = m) <> 2 then raise exception 'FAIL categories'; end if;
  if (select sort_order from public.menu_items where name = 'Kashmiri Chai' and category_id = tea) <> 1 then
    raise exception 'FAIL appended after existing items';
  end if;
  if (select name || price_minor || currency || array_to_string(tags, ',') || is_available from public.menu_items where name = 'Kashmiri Chai')
     <> 'Kashmiri Chai35000PKRvegtrue' then
    raise exception 'FAIL item fields';
  end if;
  if (select jsonb_array_length(variants) from public.menu_items where name = 'Tikka Pizza') <> 2 then raise exception 'FAIL sizes'; end if;
  if (select sort_order from public.menu_categories where name = 'Pizza' and menu_id = m) <> 1 then raise exception 'FAIL category order'; end if;
  if not exists (select 1 from public.audit_logs where action = 'menu.imported' and restaurant_id = r) then raise exception 'FAIL audit'; end if;
  ok := ok || 'apply ';

  -- 3. All or nothing: one bad row (size prices not matching the item price, a tag the menu doesn't use,
  --    a missing price) rolls the whole import back.
  perform pg_temp.as_user(u_owner);
  n := (select count(*) from public.menu_items where restaurant_id = r);
  begin
    perform public.menu_import_apply(r, jsonb_build_object('categories', jsonb_build_array(
      jsonb_build_object('name', 'Drinks', 'items', jsonb_build_array(
        jsonb_build_object('name', 'Lassi', 'price_minor', 20000, 'variants', '[]'::jsonb, 'tags', '[]'::jsonb),
        jsonb_build_object('name', 'Shake', 'price_minor', 50000,
          'variants', jsonb_build_array(jsonb_build_object('label', 'S', 'price_minor', 40000),
                                        jsonb_build_object('label', 'L', 'price_minor', 60000)), 'tags', '[]'::jsonb))))));
    raise exception 'FAIL size-price-mismatch accepted';
  exception when check_violation then null;
  end;
  perform pg_temp.expect_error(format('select public.menu_import_apply(%L, %L::jsonb)', r,
    '{"categories":[{"name":"X","items":[{"name":"Y","price_minor":100,"variants":[],"tags":["gluten_free"]}]}]}'), 'new row for relation "menu_items" violates check constraint "menu_items_tags_check"');
  perform pg_temp.expect_error(format('select public.menu_import_apply(%L, %L::jsonb)', r,
    '{"categories":[{"name":"X","items":[{"name":"Y","price_minor":null,"variants":[],"tags":[]}]}]}'), 'invalid_price');
  perform pg_temp.expect_error(format('select public.menu_import_apply(%L, %L::jsonb)', r, '{"categories":[]}'), 'empty_menu');
  if (select count(*) from public.menu_items where restaurant_id = r) <> n then raise exception 'FAIL partial import kept'; end if;
  if exists (select 1 from public.menu_categories where name in ('Drinks', 'X') and restaurant_id = r) then
    raise exception 'FAIL partial category kept';
  end if;
  ok := ok || 'atomic ';

  -- 4. Plan limit (Starter: 50 items) applies to imports too, and nothing is added.
  perform pg_temp.as_postgres();
  insert into public.menu_items (restaurant_id, category_id, name, price_minor, sort_order)
    select r, tea, 'Filler ' || g, 1000, 100 + g from generate_series(1, 50 - n) g;
  perform pg_temp.as_user(u_owner);
  perform pg_temp.expect_error(format('select public.menu_import_apply(%L, %L::jsonb)', r,
    '{"categories":[{"name":"Tea","items":[{"name":"One more","price_minor":100,"variants":[],"tags":[]}]}]}'), 'plan_limit_reached');
  perform pg_temp.as_postgres();
  if (select count(*) from public.menu_items where restaurant_id = r) <> 50 then raise exception 'FAIL plan limit'; end if;
  ok := ok || 'plan ';

  -- 5. RLS: the run log is not readable or writable by anyone but the RPCs.
  perform pg_temp.as_user(u_owner);
  begin
    perform count(*) from public.menu_import_runs;
    raise exception 'FAIL runs readable';
  exception when insufficient_privilege then null;
  end;
  ok := ok || 'rls ';

  raise exception 'ALL_PASSED %', ok;
end $$;
