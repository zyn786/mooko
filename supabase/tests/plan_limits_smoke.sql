-- Plan limits (app.enforce_plan_limit) smoke test. Always rolls back. Success = "ALL_PASSED".
-- Exact limits come from restaurant_subscriptions.custom_limits so every boundary is tested:
-- below the limit, at 80%, at 100%, over the limit after a downgrade, and back under it.
do $$
declare
  u uuid := gen_random_uuid();
  u2 uuid := gen_random_uuid();
  u3 uuid := gen_random_uuid();
  r uuid; m uuid; c uuid; usage jsonb; n int; ok text := '';
begin
  insert into auth.users (id, email, aud, role) values
    (u, 'limits@t.mooko', 'authenticated', 'authenticated'),
    (u2, 'limits2@t.mooko', 'authenticated', 'authenticated'),
    (u3, 'limits3@t.mooko', 'authenticated', 'authenticated');
  perform set_config('request.jwt.claims', json_build_object('sub',u,'role','authenticated','aal','aal1')::text, true);
  execute 'set local role authenticated';
  r := public.register_restaurant('Cafe L','cafe-l-limits','Lahore','+923001234567','1 Road',null);
  execute 'reset role';

  update public.restaurant_subscriptions
     set custom_limits = '{"menu_items": 5, "branches": 2, "team_members": 2}'::jsonb
   where restaurant_id = r;
  insert into public.menus (restaurant_id) values (r) returning id into m;
  insert into public.menu_categories (restaurant_id, menu_id, name) values (r, m, 'Tea') returning id into c;

  -- Menu items: 4/5 = 80% (UI "near"), 5/5 = 100% allowed, 6th refused.
  for i in 1..4 loop
    insert into public.menu_items (restaurant_id, category_id, name, price_minor) values (r, c, 'Item ' || i, 10000);
  end loop;
  execute 'set local role authenticated';
  usage := public.plan_usage(r);
  execute 'reset role';
  if (usage -> 'menu_items' ->> 'used')::int <> 4 or (usage -> 'menu_items' ->> 'limit')::int <> 5 then
    raise exception 'FAIL usage %', usage;
  end if;
  ok := ok || 'usage_80 ';
  insert into public.menu_items (restaurant_id, category_id, name, price_minor) values (r, c, 'Item 5', 10000);
  ok := ok || 'at_100 ';
  begin
    insert into public.menu_items (restaurant_id, category_id, name, price_minor) values (r, c, 'Item 6', 10000);
    raise exception 'FAIL over';
  exception when others then if sqlerrm <> 'plan_limit_reached' then raise; end if; end;
  ok := ok || 'over_refused ';

  -- Downgrade to 3: the 5 existing items stay and stay editable; new ones are refused
  -- until usage drops below the new limit.
  update public.restaurant_subscriptions set custom_limits = '{"menu_items": 3, "branches": 2, "team_members": 2}'::jsonb
   where restaurant_id = r;
  select count(*) into n from public.menu_items where restaurant_id = r; if n <> 5 then raise exception 'FAIL kept %', n; end if;
  update public.menu_items set price_minor = 12000, is_available = false where restaurant_id = r;
  ok := ok || 'downgrade_keeps_and_edits ';
  begin
    insert into public.menu_items (restaurant_id, category_id, name, price_minor) values (r, c, 'Item 7', 10000);
    raise exception 'FAIL downgrade insert';
  exception when others then if sqlerrm <> 'plan_limit_reached' then raise; end if; end;
  delete from public.menu_items where restaurant_id = r and name in ('Item 4', 'Item 5'); -- 3/3: still full
  begin
    insert into public.menu_items (restaurant_id, category_id, name, price_minor) values (r, c, 'Item 8', 10000);
    raise exception 'FAIL at new limit';
  exception when others then if sqlerrm <> 'plan_limit_reached' then raise; end if; end;
  delete from public.menu_items where restaurant_id = r and name = 'Item 3'; -- 2/3
  insert into public.menu_items (restaurant_id, category_id, name, price_minor) values (r, c, 'Item 9', 10000);
  ok := ok || 'downgrade_blocks_until_under ';

  -- Upgrade (no custom limit on items = plan limit, larger): adding works again.
  update public.restaurant_subscriptions set custom_limits = '{"branches": 2, "team_members": 2}'::jsonb where restaurant_id = r;
  insert into public.menu_items (restaurant_id, category_id, name, price_minor) values (r, c, 'Item 10', 10000);
  ok := ok || 'upgrade_allows ';

  -- Branches: registration made 1; 2nd allowed, 3rd refused.
  insert into public.restaurant_branches (restaurant_id, name) values (r, 'Branch 2');
  begin
    insert into public.restaurant_branches (restaurant_id, name) values (r, 'Branch 3');
    raise exception 'FAIL branches';
  exception when others then if sqlerrm <> 'plan_limit_reached' then raise; end if; end;
  ok := ok || 'branches ';

  -- Team: owner = 1 seat; an invite takes the 2nd; a further invite is refused.
  insert into public.restaurant_members (restaurant_id, invited_email, role, status) values (r, 'limits2@t.mooko', 'manager', 'invited');
  begin
    insert into public.restaurant_members (restaurant_id, invited_email, role, status) values (r, 'limits3@t.mooko', 'staff', 'invited');
    raise exception 'FAIL team';
  exception when others then if sqlerrm <> 'plan_limit_reached' then raise; end if; end;
  ok := ok || 'team ';

  raise exception 'ALL_PASSED: %', ok;
end $$;
