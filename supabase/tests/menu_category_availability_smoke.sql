-- Step 3: set_menu_category_availability. Always rolls back. Success = error message starting
-- with "ALL_PASSED". Checks: only the chosen category changes; staff may use it; another
-- restaurant's owner may not; a category of another restaurant is refused; undo restores exactly
-- the ids it is given; one audit row per change and none for a no-op.
create or replace function pg_temp.as_user(p_user uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $f$;

create or replace function pg_temp.as_postgres() returns void language plpgsql as $f$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
end $f$;

do $$
declare
  u_owner uuid := gen_random_uuid(); u_staff uuid := gen_random_uuid(); u_other uuid := gen_random_uuid();
  r uuid; r2 uuid; menu uuid; menu2 uuid; cat uuid; cat_b uuid; cat2 uuid;
  i1 uuid; i2 uuid; i3 uuid; i_b uuid; i_other uuid;
  ids uuid[]; n int;
begin
  insert into auth.users (id, email, aud, role) values
    (u_owner, 'mca-owner@t.mooko', 'authenticated', 'authenticated'),
    (u_staff, 'mca-staff@t.mooko', 'authenticated', 'authenticated'),
    (u_other, 'mca-other@t.mooko', 'authenticated', 'authenticated');
  insert into public.profiles (id, email)
    select id, email from auth.users where id in (u_owner, u_staff, u_other) on conflict (id) do nothing;

  insert into public.restaurants (name, slug, status) values ('Mca Cafe', 'mca-cafe-smoke', 'active') returning id into r;
  insert into public.restaurants (name, slug, status) values ('Mca Other', 'mca-other-smoke', 'active') returning id into r2;
  insert into public.restaurant_subscriptions (restaurant_id, plan_id, status)
    select x, p.id, 'active' from public.plans p, unnest(array[r, r2]) x where p.slug = 'chain';
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at) values
    (r, u_owner, 'owner', 'active', now()), (r, u_staff, 'staff', 'active', now()), (r2, u_other, 'owner', 'active', now());
  insert into public.menus (restaurant_id, name) values (r, 'Menu') returning id into menu;
  insert into public.menus (restaurant_id, name) values (r2, 'Menu') returning id into menu2;
  insert into public.menu_categories (restaurant_id, menu_id, name) values (r, menu, 'Tea') returning id into cat;
  insert into public.menu_categories (restaurant_id, menu_id, name) values (r, menu, 'Cake') returning id into cat_b;
  insert into public.menu_categories (restaurant_id, menu_id, name) values (r2, menu2, 'Tea') returning id into cat2;
  insert into public.menu_items (restaurant_id, category_id, name, price_minor) values (r, cat, 'Chai', 30000) returning id into i1;
  insert into public.menu_items (restaurant_id, category_id, name, price_minor) values (r, cat, 'Green tea', 25000) returning id into i2;
  insert into public.menu_items (restaurant_id, category_id, name, price_minor, is_available)
    values (r, cat, 'Kahwa', 28000, false) returning id into i3;
  insert into public.menu_items (restaurant_id, category_id, name, price_minor) values (r, cat_b, 'Brownie', 50000) returning id into i_b;
  insert into public.menu_items (restaurant_id, category_id, name, price_minor) values (r2, cat2, 'Chai', 30000) returning id into i_other;

  -- 1. Owner marks Tea sold out: only the two available Tea items change and come back as ids.
  perform pg_temp.as_user(u_owner);
  ids := public.set_menu_category_availability(r, cat, false);
  perform pg_temp.as_postgres();
  if cardinality(ids) <> 2 or not (ids @> array[i1, i2]) then raise exception 'FAIL changed-ids %', ids; end if;
  if (select count(*) from public.menu_items where category_id = cat and is_available) <> 0 then
    raise exception 'FAIL tea-not-sold-out';
  end if;
  if not (select is_available from public.menu_items where id = i_b) then raise exception 'FAIL other-category-changed'; end if;
  if not (select is_available from public.menu_items where id = i_other) then raise exception 'FAIL other-restaurant-changed'; end if;
  select count(*) into n from public.audit_logs where action = 'menu_category.availability' and target_id = cat;
  if n <> 1 then raise exception 'FAIL audit-count %', n; end if;

  -- 2. Running it again changes nothing and writes no audit row.
  perform pg_temp.as_user(u_owner);
  ids := public.set_menu_category_availability(r, cat, false);
  perform pg_temp.as_postgres();
  if cardinality(ids) <> 0 then raise exception 'FAIL noop-changed %', ids; end if;
  select count(*) into n from public.audit_logs where action = 'menu_category.availability' and target_id = cat;
  if n <> 1 then raise exception 'FAIL noop-audit %', n; end if;

  -- 3. Undo (staff may do it): only the ids given come back; Kahwa stays sold out.
  perform pg_temp.as_user(u_staff);
  ids := public.set_menu_category_availability(r, cat, true, array[i1, i2]);
  perform pg_temp.as_postgres();
  if cardinality(ids) <> 2 then raise exception 'FAIL undo-count %', ids; end if;
  if (select is_available from public.menu_items where id = i3) then raise exception 'FAIL undo-touched-kahwa'; end if;
  if not (select bool_and(is_available) from public.menu_items where id in (i1, i2)) then raise exception 'FAIL undo-missed'; end if;

  -- 4. An id from another category in p_items is ignored (scope is the category).
  perform pg_temp.as_user(u_owner);
  ids := public.set_menu_category_availability(r, cat, false, array[i_b]);
  perform pg_temp.as_postgres();
  if cardinality(ids) <> 0 or not (select is_available from public.menu_items where id = i_b) then
    raise exception 'FAIL cross-category-id';
  end if;

  -- 5. Another restaurant's owner is refused on this restaurant.
  perform pg_temp.as_user(u_other);
  begin
    perform public.set_menu_category_availability(r, cat, false);
    raise exception 'FAIL other-owner-allowed';
  exception when insufficient_privilege then null;
  end;

  -- 6. A category of another restaurant is refused, even by a member of the first.
  perform pg_temp.as_user(u_owner);
  begin
    perform public.set_menu_category_availability(r, cat2, false);
    raise exception 'FAIL foreign-category-allowed';
  exception when sqlstate 'P0002' then null;
  end;
  perform pg_temp.as_postgres();
  if not (select is_available from public.menu_items where id = i_other) then raise exception 'FAIL foreign-item-changed'; end if;

  -- 7. Anonymous callers cannot execute it.
  if has_function_privilege('anon', 'public.set_menu_category_availability(uuid, uuid, boolean, uuid[])', 'execute') then
    raise exception 'FAIL anon-execute';
  end if;

  raise exception 'ALL_PASSED menu_category_availability';
end $$;
