-- Self-signup (D18) smoke test. Always rolls back. Success = "ALL_PASSED".
do $$
declare u uuid := gen_random_uuid(); r uuid; n int; ok text := '';
begin
  insert into auth.users (id, email, aud, role) values (u, 'signup@t.mooko', 'authenticated', 'authenticated');
  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role authenticated';
  begin perform public.register_restaurant('Cafe S','cafe-s-smoke',null,'Lahore','+923001234567',''); raise exception 'FAIL anon';
  exception when others then if sqlerrm <> 'not_authorized' then raise; end if; end;
  ok := ok || 'auth ';
  perform set_config('request.jwt.claims', json_build_object('sub',u,'role','authenticated','aal','aal1')::text, true);
  r := public.register_restaurant('Cafe S','Cafe-S-Smoke',null,'Lahore','+923001234567','1 Road');
  select count(*) into n from public.restaurants where id=r and status='pending' and not is_published and slug='cafe-s-smoke'; if n<>1 then raise exception 'FAIL pending'; end if;
  select count(*) into n from public.restaurant_members where restaurant_id=r and user_id=u and role='owner' and status='active'; if n<>1 then raise exception 'FAIL owner'; end if;
  select count(*) into n from public.restaurant_branches where restaurant_id=r and is_default; if n<>1 then raise exception 'FAIL branch'; end if;
  select count(*) into n from public.audit_logs where restaurant_id=r and action='restaurant.register'; if n<>1 then raise exception 'FAIL audit'; end if;
  ok := ok || 'create ';
  begin perform public.register_restaurant('Cafe T','cafe-t-smoke',null,'','',''); raise exception 'FAIL second';
  exception when others then if sqlerrm <> 'pending_exists' then raise; end if; end;
  ok := ok || 'one_pending ';
  begin update public.restaurants set status='active' where id=r; raise exception 'FAIL self-approve';
  exception when insufficient_privilege then null; end;
  ok := ok || 'no_self_approve ';
  raise exception 'ALL_PASSED: %', ok;
end $$;
