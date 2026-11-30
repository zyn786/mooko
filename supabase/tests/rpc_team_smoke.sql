-- Onboarding / team RPC permission smoke test. Always rolls back.
-- Success = error message starting with "ALL_PASSED".
do $$
declare
  u_admin uuid := gen_random_uuid(); u_owner uuid := gen_random_uuid();
  u_mgr uuid := gen_random_uuid(); u_other uuid := gen_random_uuid();
  r uuid; m_mgr uuid; m_owner uuid; n int; ok text := '';
begin
  insert into auth.users (id, email, aud, role) values
    (u_admin,'admin@t.mooko','authenticated','authenticated'), (u_owner,'own@t.mooko','authenticated','authenticated'),
    (u_mgr,'mgr@t.mooko','authenticated','authenticated'), (u_other,'oth@t.mooko','authenticated','authenticated');
  insert into public.user_roles (user_id, role) values (u_admin, 'super_admin');

  -- admin without MFA (aal1) is rejected
  perform set_config('request.jwt.claims', json_build_object('sub',u_admin,'role','authenticated','aal','aal1')::text, true);
  execute 'set local role authenticated';
  begin perform public.admin_create_restaurant('Cafe T','cafe-t',null,u_owner); raise exception 'FAIL aal1 admin';
  exception when others then if sqlerrm <> 'not_authorized' then raise; end if; end;
  -- non-admin rejected
  perform set_config('request.jwt.claims', json_build_object('sub',u_other,'role','authenticated','aal','aal2')::text, true);
  begin perform public.admin_create_restaurant('Cafe T','cafe-t',null,u_owner); raise exception 'FAIL non-admin';
  exception when others then if sqlerrm <> 'not_authorized' then raise; end if; end;
  ok := ok || 'admin_gate ';

  -- admin aal2 creates
  perform set_config('request.jwt.claims', json_build_object('sub',u_admin,'role','authenticated','aal','aal2')::text, true);
  r := public.admin_create_restaurant('Cafe T','Cafe-T',(select id from public.business_categories where slug='cafe'),u_owner);
  select count(*) into n from public.restaurant_branches where restaurant_id=r and is_default; if n<>1 then raise exception 'FAIL default branch'; end if;
  select count(*) into n from public.restaurant_settings where restaurant_id=r; if n<>1 then raise exception 'FAIL settings'; end if;
  select count(*) into n from public.audit_logs where restaurant_id=r and action='restaurant.create'; if n<>1 then raise exception 'FAIL audit'; end if;
  ok := ok || 'create ';

  -- owner invited: cannot manage before accepting
  perform set_config('request.jwt.claims', json_build_object('sub',u_owner,'role','authenticated','aal','aal1')::text, true);
  begin perform public.add_member(r,u_mgr,'manager'); raise exception 'FAIL invited owner managed team';
  exception when others then if sqlerrm <> 'not_authorized' then raise; end if; end;
  n := public.accept_pending_invites(); if n<>1 then raise exception 'FAIL accept %', n; end if;
  m_mgr := public.add_member(r,u_mgr,'manager');
  begin perform public.add_member(r,u_mgr,'manager');
  exception when others then if sqlerrm <> 'not_authorized' and sqlerrm <> 'already_member' then raise; end if; end;
  ok := ok || 'accept_invite ';

  -- manager (after accept) cannot invite managers/owners, cannot change owner
  perform set_config('request.jwt.claims', json_build_object('sub',u_mgr,'role','authenticated','aal','aal1')::text, true);
  perform public.accept_pending_invites();
  begin perform public.add_member(r,u_other,'owner'); raise exception 'FAIL manager added owner';
  exception when others then if sqlerrm <> 'not_authorized' then raise; end if; end;
  select id into m_owner from public.restaurant_members where restaurant_id=r and role='owner';
  begin perform public.set_member_active(m_owner,false); raise exception 'FAIL manager deactivated owner';
  exception when others then if sqlerrm <> 'not_authorized' then raise; end if; end;
  begin perform public.admin_set_restaurant_status(r,'active'); raise exception 'FAIL manager status';
  exception when others then if sqlerrm <> 'not_authorized' then raise; end if; end;
  ok := ok || 'manager_limits ';

  -- other user cannot touch
  perform set_config('request.jwt.claims', json_build_object('sub',u_other,'role','authenticated','aal','aal1')::text, true);
  begin perform public.set_member_active(m_mgr,false); raise exception 'FAIL outsider';
  exception when others then if sqlerrm <> 'not_authorized' then raise; end if; end;
  ok := ok || 'outsider ';

  -- owner cannot demote self as only owner
  perform set_config('request.jwt.claims', json_build_object('sub',u_owner,'role','authenticated','aal','aal1')::text, true);
  begin
    perform public.update_member_role(m_owner,'manager');
    set constraints all immediate;
    raise exception 'FAIL last owner demoted';
  exception when others then if sqlerrm not like 'last_owner%' then raise; end if; end;
  -- owner can deactivate manager
  perform public.set_member_active(m_mgr,false);
  select count(*) into n from public.restaurant_members where id=m_mgr and status='deactivated'; if n<>1 then raise exception 'FAIL deactivate'; end if;
  ok := ok || 'owner_team ';

  -- admin approves
  perform set_config('request.jwt.claims', json_build_object('sub',u_admin,'role','authenticated','aal','aal2')::text, true);
  perform public.admin_set_restaurant_status(r,'active','approved');
  select count(*) into n from public.restaurants where id=r and status='active' and approved_at is not null; if n<>1 then raise exception 'FAIL approve'; end if;
  ok := ok || 'approve ';

  -- anon cannot call
  execute 'reset role'; execute 'set local role anon';
  begin perform public.accept_pending_invites(); raise exception 'FAIL anon exec';
  exception when insufficient_privilege then null; end;
  ok := ok || 'anon_blocked ';

  raise exception 'ALL_PASSED: %', ok;
end $$;
