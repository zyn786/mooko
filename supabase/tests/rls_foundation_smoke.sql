-- RLS / integrity smoke test for the foundation migration.
-- Safe to run against staging: everything is rolled back because the block always
-- ends by raising. Success = error message starting with "ALL_PASSED".
do $$
declare
  u_owner_a uuid := gen_random_uuid();
  u_owner_b uuid := gen_random_uuid();
  u_customer uuid := gen_random_uuid();
  r_a uuid; r_b uuid; r_hidden uuid;
  n int; ok text := '';
begin
  insert into auth.users (id, email, aud, role, raw_user_meta_data) values
    (u_owner_a, 'owner-a@test.mooko', 'authenticated', 'authenticated', '{"full_name":"Owner A"}'),
    (u_owner_b, 'owner-b@test.mooko', 'authenticated', 'authenticated', '{}'),
    (u_customer, 'cust@test.mooko', 'authenticated', 'authenticated', '{}');
  select count(*) into n from public.profiles where id in (u_owner_a, u_owner_b, u_customer);
  if n <> 3 then raise exception 'FAIL profile trigger %', n; end if;
  ok := ok || 'profile_trigger ';

  insert into public.restaurants (slug, name, status, is_published) values ('cafe-a', 'Cafe A', 'active', true) returning id into r_a;
  insert into public.restaurants (slug, name, status, is_published) values ('cafe-b', 'Cafe B', 'active', false) returning id into r_b;
  insert into public.restaurants (slug, name) values ('cafe-hidden', 'Hidden') returning id into r_hidden;
  insert into public.restaurant_members (restaurant_id, user_id, role, status) values
    (r_a, u_owner_a, 'owner', 'active'), (r_b, u_owner_b, 'owner', 'active');

  -- anon
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  select count(*) into n from public.restaurants where slug like 'cafe-%';
  if n <> 1 then raise exception 'FAIL anon restaurants visible=%', n; end if;
  begin
    perform 1 from public.profiles limit 1;
    raise exception 'FAIL anon can read profiles';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from public.restaurant_members limit 1;
    raise exception 'FAIL anon can read members';
  exception when insufficient_privilege then null; end;
  ok := ok || 'anon ';
  execute 'reset role';

  -- owner A
  perform set_config('request.jwt.claims', json_build_object('sub', u_owner_a, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.restaurants where id = r_b;
  if n <> 0 then raise exception 'FAIL owner A sees unpublished B'; end if;
  select count(*) into n from public.restaurant_members where restaurant_id = r_b;
  if n <> 0 then raise exception 'FAIL owner A sees B members'; end if;
  update public.restaurants set name = 'Hacked' where id = r_b;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL owner A updated B'; end if;
  update public.restaurants set name = 'Cafe A2' where id = r_a;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL owner A cannot update own'; end if;
  begin
    update public.restaurants set status = 'active' where id = r_a;
    raise exception 'FAIL owner can change status';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.user_roles (user_id, role) values (u_owner_a, 'super_admin');
    raise exception 'FAIL self-grant super_admin';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.restaurant_branches (restaurant_id, name) values (r_b, 'evil');
    raise exception 'FAIL branch insert into B';
  exception when insufficient_privilege then null; end;
  select count(*) into n from public.profiles;
  if n <> 1 then raise exception 'FAIL owner A sees % profiles', n; end if;
  ok := ok || 'tenant_isolation ';
  execute 'reset role';

  -- customer sees only own profile, public restaurants
  perform set_config('request.jwt.claims', json_build_object('sub', u_customer, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.restaurants where slug like 'cafe-%';
  if n <> 1 then raise exception 'FAIL customer restaurants=%', n; end if;
  select count(*) into n from public.profiles;
  if n <> 1 then raise exception 'FAIL customer profiles=%', n; end if;
  ok := ok || 'customer ';
  execute 'reset role';

  -- last owner protection (deferred trigger -> force check now)
  begin
    update public.restaurant_members set status = 'deactivated' where restaurant_id = r_a;
    set constraints all immediate;
    raise exception 'FAIL last owner removable';
  exception when others then
    if sqlerrm not like 'last_owner%' then raise; end if;
  end;
  ok := ok || 'last_owner ';

  -- rate limit
  if not public.rate_limit_hit('test', 2, 60) or not public.rate_limit_hit('test', 2, 60)
     or public.rate_limit_hit('test', 2, 60) then raise exception 'FAIL rate limit'; end if;
  ok := ok || 'rate_limit ';

  raise exception 'ALL_PASSED: %', ok;
end $$;
