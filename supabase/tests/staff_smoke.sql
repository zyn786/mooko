-- Staff role (D19) permission smoke test. Always rolls back.
-- Success = error message starting with "ALL_PASSED".
do $$
declare
  u_owner uuid := gen_random_uuid(); u_staff uuid := gen_random_uuid(); u_other uuid := gen_random_uuid();
  r uuid; b_main uuid; b_two uuid; m_staff uuid; cat uuid; item uuid; menu_id uuid; n int; ok text := '';
begin
  insert into auth.users (id, email, aud, role) values
    (u_owner,'own@t.mooko','authenticated','authenticated'),
    (u_staff,'stf@t.mooko','authenticated','authenticated'),
    (u_other,'oth@t.mooko','authenticated','authenticated');

  insert into public.restaurants (name, slug, status) values ('Staff Cafe', 'staff-cafe-smoke', 'active') returning id into r;
  -- Without a subscription a restaurant gets Starter limits (1 branch); this test needs two.
  insert into public.restaurant_subscriptions (restaurant_id, plan_id, status)
    select r, p.id, 'active' from public.plans p where p.slug = 'chain';
  insert into public.restaurant_branches (restaurant_id, name, is_default) values (r, 'Main', true) returning id into b_main;
  insert into public.restaurant_branches (restaurant_id, name, is_default) values (r, 'Two', false) returning id into b_two;
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at) values
    (r, u_owner, 'owner', 'active', now());
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at) values
    (r, u_staff, 'staff', 'active', now()) returning id into m_staff;
  insert into public.menus (restaurant_id, name) values (r, 'Menu') returning id into menu_id;
  insert into public.menu_categories (restaurant_id, menu_id, name) values (r, menu_id, 'Drinks') returning id into cat;
  insert into public.menu_items (restaurant_id, category_id, name, price_minor, currency)
    values (r, cat, 'Chai', 30000, 'PKR') returning id into item;
  insert into public.feedback (restaurant_id, overall_rating, message, contact_email)
    values (r, 4, 'nice', 'g@example.com');

  -- STAFF
  perform set_config('request.jwt.claims', json_build_object('sub',u_staff,'role','authenticated','aal','aal1')::text, true);
  execute 'set local role authenticated';

  -- can read menu + feedback
  select count(*) into n from public.menu_items where restaurant_id = r; if n <> 1 then raise exception 'FAIL staff read menu'; end if;
  select count(*) into n from public.feedback where restaurant_id = r; if n <> 1 then raise exception 'FAIL staff read feedback'; end if;
  ok := ok || 'read ';

  -- can toggle availability via RPC
  perform public.set_menu_item_availability(item, false);
  select count(*) into n from public.menu_items where id = item and not is_available; if n <> 1 then raise exception 'FAIL toggle'; end if;
  ok := ok || 'toggle ';

  -- cannot change anything else directly (no UPDATE policy for staff)
  update public.menu_items set price_minor = 1 where id = item;
  get diagnostics n = row_count; if n <> 0 then raise exception 'FAIL staff updated price'; end if;
  update public.menu_items set is_available = true where id = item;
  get diagnostics n = row_count; if n <> 0 then raise exception 'FAIL staff direct availability update'; end if;
  begin
    insert into public.menu_items (restaurant_id, category_id, name, price_minor, currency) values (r, cat, 'X', 1, 'PKR');
    raise exception 'FAIL staff inserted item';
  exception when insufficient_privilege then null; end;
  update public.feedback set status = 'reviewed' where restaurant_id = r;
  get diagnostics n = row_count; if n <> 0 then raise exception 'FAIL staff triaged feedback'; end if;
  ok := ok || 'no_edit ';

  -- cannot assign branches (even to themselves)
  begin perform public.set_member_branches(m_staff, array[b_main]); raise exception 'FAIL staff set branches';
  exception when others then if sqlerrm <> 'not_authorized' then raise; end if; end;
  ok := ok || 'no_branches ';

  -- OUTSIDER cannot toggle
  perform set_config('request.jwt.claims', json_build_object('sub',u_other,'role','authenticated','aal','aal1')::text, true);
  begin perform public.set_menu_item_availability(item, true); raise exception 'FAIL outsider toggled';
  exception when others then if sqlerrm <> 'not_authorized' then raise; end if; end;
  ok := ok || 'outsider ';

  -- OWNER assigns branches; validation of foreign branches
  perform set_config('request.jwt.claims', json_build_object('sub',u_owner,'role','authenticated','aal','aal1')::text, true);
  perform public.set_member_branches(m_staff, array[b_two]);
  select count(*) into n from public.member_branches where member_id = m_staff and branch_id = b_two;
  if n <> 1 then raise exception 'FAIL owner assign'; end if;
  begin perform public.set_member_branches(m_staff, array[gen_random_uuid()]); raise exception 'FAIL foreign branch';
  exception when others then if sqlerrm <> 'invalid_branch' then raise; end if; end;
  perform public.set_member_branches(m_staff, '{}');
  select count(*) into n from public.member_branches where member_id = m_staff; if n <> 0 then raise exception 'FAIL clear'; end if;
  ok := ok || 'assign ';

  raise exception 'ALL_PASSED: %', ok;
end $$;
