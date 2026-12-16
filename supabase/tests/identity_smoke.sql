-- V2 identity (M3) smoke test. Always rolls back. Success = error message starting with "ALL_PASSED".
-- Spec: PIN lockout and device revocation tests are required; also idle/shift limits, recent sign-in,
-- branch scoping, duplicate/hidden-user guards, RLS for counter staff, plan limit, events.
create or replace function pg_temp.as_user(p_user uuid, p_session uuid default null, p_auth_age_seconds integer default 10)
returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'sub', p_user, 'role', 'authenticated', 'aal', 'aal1',
    'session_id', coalesce(p_session, gen_random_uuid()),
    'amr', json_build_array(json_build_object('method', 'otp',
             'timestamp', extract(epoch from now())::bigint - p_auth_age_seconds)))::text, true);
  execute 'set local role authenticated';
end $f$;

create or replace function pg_temp.as_postgres() returns void language plpgsql as $f$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
end $f$;

do $$
declare
  u_owner uuid := gen_random_uuid(); u_mgr uuid := gen_random_uuid(); u_other uuid := gen_random_uuid();
  u_email uuid := gen_random_uuid();
  h1 uuid := gen_random_uuid(); h2 uuid := gen_random_uuid(); h3 uuid := gen_random_uuid(); h4 uuid := gen_random_uuid();
  r uuid; r2 uuid; b1 uuid; b2 uuid; menu uuid; cat uuid; item uuid;
  m1 uuid; m2 uuid; d1 uuid; d2 uuid;
  s1 uuid := gen_random_uuid(); s2 uuid := gen_random_uuid(); s3 uuid := gen_random_uuid(); s4 uuid := gen_random_uuid();
  pin_a text := repeat('a', 64); pin_b text := repeat('b', 64); pin_e text := repeat('e', 64);
  sec1 text := repeat('1', 64); sec2 text := repeat('2', 64);
  res jsonb; n int; i int; ok text := ''; txt text; perms text[];
begin
  insert into auth.users (id, email, aud, role) values
    (u_owner, 'id-owner@t.mooko', 'authenticated', 'authenticated'),
    (u_mgr, 'id-mgr@t.mooko', 'authenticated', 'authenticated'),
    (u_other, 'id-other@t.mooko', 'authenticated', 'authenticated'),
    (u_email, 'id-email@t.mooko', 'authenticated', 'authenticated'),
    (h1, 'pin-' || h1 || '@staff.mooko.invalid', 'authenticated', 'authenticated'),
    (h2, 'pin-' || h2 || '@staff.mooko.invalid', 'authenticated', 'authenticated'),
    (h3, 'pin-' || h3 || '@staff.mooko.invalid', 'authenticated', 'authenticated'),
    (h4, 'pin-' || h4 || '@staff.mooko.invalid', 'authenticated', 'authenticated');
  insert into public.profiles (id, email)
    select id, email from auth.users where id in (u_owner, u_mgr, u_other, u_email, h1, h2, h3, h4)
    on conflict (id) do nothing;

  insert into public.restaurants (name, slug, status) values ('Id Cafe', 'id-cafe-smoke', 'active') returning id into r;
  insert into public.restaurants (name, slug, status) values ('Id Other', 'id-other-smoke', 'active') returning id into r2;
  insert into public.restaurant_subscriptions (restaurant_id, plan_id, status)
    select x, p.id, 'active' from public.plans p, unnest(array[r, r2]) x where p.slug = 'chain';
  insert into public.restaurant_branches (restaurant_id, name, is_default) values (r, 'Main', true) returning id into b1;
  insert into public.restaurant_branches (restaurant_id, name, is_default) values (r, 'Mall', false) returning id into b2;
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at) values
    (r, u_owner, 'owner', 'active', now()), (r, u_mgr, 'manager', 'active', now()), (r2, u_other, 'owner', 'active', now());
  insert into public.menus (restaurant_id, name) values (r, 'Menu') returning id into menu;
  insert into public.menu_categories (restaurant_id, menu_id, name) values (r, menu, 'Tea') returning id into cat;
  insert into public.menu_items (restaurant_id, category_id, name, price_minor) values (r, cat, 'Chai', 30000) returning id into item;
  insert into public.feedback (restaurant_id, overall_rating, message, contact_email) values (r, 3, 'private', 'g@example.com');
  update public.restaurants set is_published = false where id = r;

  -- 1. Adding counter staff: recent sign-in, hidden users only, unique PINs, right restaurant.
  perform pg_temp.as_user(u_owner, null, 3600);
  begin
    perform public.identity_add_pin_staff(r, h1, 'Bilal', array[b1], pin_a);
    raise exception 'FAIL stale-auth-add';
  exception when insufficient_privilege then
    if sqlerrm <> 'recent_auth_required' then raise; end if;
  end;
  perform pg_temp.as_user(u_owner);
  m1 := public.identity_add_pin_staff(r, h1, 'Bilal', array[b1], pin_a);
  perform pg_temp.as_user(u_mgr);  -- managers may manage counter staff
  m2 := public.identity_add_pin_staff(r, h2, ' Sana ', null, pin_b);
  begin
    perform public.identity_add_pin_staff(r, h3, 'Dup', null, pin_a);
    raise exception 'FAIL duplicate-pin';
  exception when raise_exception then
    if sqlerrm <> 'pin_in_use' then raise; end if;
  end;
  begin
    perform public.identity_add_pin_staff(r, u_email, 'Real person', null, pin_e);
    raise exception 'FAIL non-hidden-user';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.identity_add_pin_staff(r, h1, 'Again', null, pin_e);
    raise exception 'FAIL hidden-user-reuse';
  exception when invalid_parameter_value then null;
  end;
  perform pg_temp.as_user(u_other);
  begin
    perform public.identity_add_pin_staff(r, h3, 'Evil', null, pin_e);
    raise exception 'FAIL outsider-add';
  exception when insufficient_privilege then null;
  end;
  perform pg_temp.as_postgres();
  select count(*) into n from public.restaurant_members where id in (m1, m2) and role = 'pin_staff' and status = 'active';
  if n <> 2 then raise exception 'FAIL members-created'; end if;
  select display_name into txt from public.restaurant_members where id = m2;
  if txt <> 'Sana' then raise exception 'FAIL name-trim: %', txt; end if;
  select count(*) into n from public.restaurant_members where user_id = h3;
  if n <> 0 then raise exception 'FAIL dup-pin-rolled-back'; end if;
  select count(*) into n from public.events where type = 'staff.invited' and restaurant_id = r;
  if n <> 2 then raise exception 'FAIL staff-invited-events: %', n; end if;
  ok := ok || 'add_staff ';

  -- 2. Devices: owner/manager with recent sign-in.
  perform pg_temp.as_user(u_owner, null, 3600);
  begin
    perform public.identity_register_device(r, b1, 'Counter', sec1);
    raise exception 'FAIL stale-auth-device';
  exception when insufficient_privilege then null;
  end;
  perform pg_temp.as_user(u_owner);
  d1 := public.identity_register_device(r, b1, 'Counter', sec1);
  d2 := public.identity_register_device(r, b2, 'Mall tablet', sec2);
  begin
    perform public.identity_register_device(r, (select id from public.restaurant_branches where restaurant_id = r2 limit 1), 'X', repeat('3', 64));
    raise exception 'FAIL foreign-branch';
  exception when invalid_parameter_value then null; when insufficient_privilege then null;
  end;
  select count(*) into n from public.devices where restaurant_id = r;  -- owner reads own devices (RLS)
  if n <> 2 then raise exception 'FAIL owner-sees-devices: %', n; end if;
  begin
    select count(*) into n from public.staff_pins;
    raise exception 'FAIL pins-readable';
  exception when insufficient_privilege then null;
  end;
  begin
    select secret_hash into txt from public.devices limit 1;
    raise exception 'FAIL device-secret-readable';
  exception when insufficient_privilege then null;
  end;
  perform pg_temp.as_user(u_other);
  select count(*) into n from public.devices where restaurant_id = r;
  if n <> 0 then raise exception 'FAIL outsider-sees-devices'; end if;
  perform pg_temp.as_postgres();
  ok := ok || 'devices ';

  -- 3. Tiles follow branch scope; wrong secret = nothing.
  res := public.identity_device_tiles(d1, sec1);
  if jsonb_array_length(res -> 'staff') <> 2 then raise exception 'FAIL tiles-d1: %', res; end if;
  res := public.identity_device_tiles(d2, sec2);
  if jsonb_array_length(res -> 'staff') <> 1 or res -> 'staff' -> 0 ->> 'name' <> 'Sana' then raise exception 'FAIL tiles-d2: %', res; end if;
  if public.identity_device_tiles(d1, sec2) is not null then raise exception 'FAIL tiles-wrong-secret'; end if;
  ok := ok || 'tiles ';

  -- 4. PIN lockout: 4 wrong → counts down; 5th locks 15 min + one staff.pin_locked; right PIN refused while locked.
  for i in 1..4 loop
    res := public.identity_pin_login(d1, sec1, m1, pin_b);
    if res ->> 'status' <> 'wrong' or (res ->> 'attempts_left')::int <> 5 - i then raise exception 'FAIL wrong %: %', i, res; end if;
  end loop;
  res := public.identity_pin_login(d1, sec1, m1, pin_b);
  if res ->> 'status' <> 'locked' then raise exception 'FAIL lock: %', res; end if;
  if abs(extract(epoch from ((res ->> 'locked_until')::timestamptz - now() - interval '15 minutes'))) > 1 then
    raise exception 'FAIL lock-15min: %', res;
  end if;
  select count(*) into n from public.events where type = 'staff.pin_locked' and subject_id = m1;
  if n <> 1 then raise exception 'FAIL pin-locked-event: %', n; end if;
  res := public.identity_pin_login(d1, sec1, m1, pin_a);
  if res ->> 'status' <> 'locked' then raise exception 'FAIL right-pin-while-locked: %', res; end if;
  res := public.identity_device_tiles(d1, sec1);
  if not exists (select 1 from jsonb_array_elements(res -> 'staff') t where t ->> 'name' = 'Bilal' and t ->> 'locked_until' is not null) then
    raise exception 'FAIL tile-shows-lock';
  end if;
  -- Owner unlocks.
  perform pg_temp.as_user(u_owner);
  perform public.identity_unlock_staff(m1);
  perform pg_temp.as_postgres();
  res := public.identity_pin_login(d1, sec1, m1, pin_a);
  if res ->> 'status' <> 'ok' then raise exception 'FAIL login-after-unlock: %', res; end if;
  -- Lock expiry also works.
  update public.staff_pins set locked_until = now() - interval '1 second' where member_id = m2;
  if public.identity_pin_login(d2, sec2, m2, pin_b) ->> 'status' <> 'ok' then raise exception 'FAIL login-after-expiry'; end if;
  -- Branch scope, bad device, other restaurant's member.
  if public.identity_pin_login(d2, sec2, m1, pin_a) ->> 'status' <> 'not_allowed' then raise exception 'FAIL branch-scope'; end if;
  if public.identity_pin_login(d1, sec2, m1, pin_a) ->> 'status' <> 'device_invalid' then raise exception 'FAIL bad-device'; end if;
  ok := ok || 'pin_lockout ';

  -- 5. Session binding and what counter staff may do.
  res := public.identity_pin_login(d1, sec1, m1, pin_a);
  perform pg_temp.as_user(h1, s1);
  if not public.identity_bind_staff_session((res ->> 'staff_session_id')::uuid) then raise exception 'FAIL bind'; end if;
  perform pg_temp.as_user(h1, s2);
  if public.identity_bind_staff_session((res ->> 'staff_session_id')::uuid) then raise exception 'FAIL rebind'; end if;
  perform pg_temp.as_user(h1, s1);
  res := public.identity_staff_session();
  if not (res ->> 'ok')::boolean or res ->> 'name' <> 'Bilal' or res ->> 'branch_name' <> 'Main' then raise exception 'FAIL session: %', res; end if;
  perms := public.my_permissions(r);
  if perms <> array['loyalty.counter', 'menu.availability', 'orders.handle'] then raise exception 'FAIL perms: %', perms; end if;
  res := public.identity_staff_menu();
  if res -> 0 -> 'items' -> 0 ->> 'name' <> 'Chai' then raise exception 'FAIL staff-menu: %', res; end if;
  txt := public.identity_staff_set_availability(item, false);
  if txt <> 'id-cafe-smoke' then raise exception 'FAIL set-availability: %', txt; end if;
  select count(*) into n from public.feedback where restaurant_id = r;
  if n <> 0 then raise exception 'FAIL pin-staff-reads-feedback'; end if;
  select count(*) into n from public.menu_items where restaurant_id = r;
  if n <> 0 then raise exception 'FAIL pin-staff-reads-unpublished-menu-directly'; end if;
  select count(*) into n from public.restaurant_settings where restaurant_id = r;
  if n <> 0 then raise exception 'FAIL pin-staff-reads-settings'; end if;
  begin
    perform public.set_menu_item_availability(item, true);  -- V1 path stays closed to pin_staff
    raise exception 'FAIL v1-availability-open';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.identity_add_pin_staff(r, h3, 'Self', null, pin_e);
    raise exception 'FAIL pin-staff-manages';
  exception when insufficient_privilege then null;
  end;
  perform pg_temp.as_postgres();
  select is_available::text into txt from public.menu_items where id = item;
  if txt <> 'false' then raise exception 'FAIL availability-saved'; end if;
  perform pg_temp.as_user(u_owner, null, 3600);  -- the list needs no recent sign-in
  res := public.identity_counter_staff(r);
  if jsonb_array_length(res) <> 2
     or (select e ->> 'on_shift_device' from jsonb_array_elements(res) e where e ->> 'name' = 'Bilal') <> 'Counter'
     or (select e ->> 'on_shift_device' from jsonb_array_elements(res) e where e ->> 'name' = 'Sana') is not null then
    raise exception 'FAIL counter-staff-list: %', res;
  end if;
  perform pg_temp.as_user(u_other);
  begin
    perform public.identity_counter_staff(r);
    raise exception 'FAIL outsider-list';
  exception when insufficient_privilege then null;
  end;
  perform pg_temp.as_user(h1, s1);
  begin
    perform public.identity_counter_staff(r);
    raise exception 'FAIL pin-staff-list';
  exception when insufficient_privilege then null;
  end;
  perform pg_temp.as_postgres();
  ok := ok || 'staff_rights ';

  -- 6. Idle 30 minutes ends it; nothing works after.
  update public.staff_sessions set last_seen_at = now() - interval '31 minutes' where auth_session_id = s1;
  perform pg_temp.as_user(h1, s1);
  res := public.identity_staff_session();
  if (res ->> 'ok')::boolean or res ->> 'reason' <> 'idle' then raise exception 'FAIL idle: %', res; end if;
  begin
    perform public.identity_staff_set_availability(item, true);
    raise exception 'FAIL works-after-idle';
  exception when insufficient_privilege then null;
  end;
  perform pg_temp.as_postgres();
  ok := ok || 'idle ';

  -- 7. 12-hour shift cap.
  res := public.identity_pin_login(d1, sec1, m1, pin_a);
  perform pg_temp.as_user(h1, s2);
  perform public.identity_bind_staff_session((res ->> 'staff_session_id')::uuid);
  perform pg_temp.as_postgres();
  update public.staff_sessions set started_at = now() - interval '13 hours' where auth_session_id = s2;
  perform pg_temp.as_user(h1, s2);
  res := public.identity_staff_session();
  if res ->> 'reason' <> 'shift_limit' then raise exception 'FAIL shift-limit: %', res; end if;
  perform pg_temp.as_postgres();
  ok := ok || 'shift_limit ';

  -- 8. Revoking a device ends every session on it at once and stops sign-in there.
  res := public.identity_pin_login(d1, sec1, m1, pin_a);
  perform pg_temp.as_user(h1, s3);
  perform public.identity_bind_staff_session((res ->> 'staff_session_id')::uuid);
  if public.my_permissions(r) <> array['loyalty.counter', 'menu.availability', 'orders.handle'] then raise exception 'FAIL live-before-revoke'; end if;
  perform pg_temp.as_user(u_owner, null, 3600);  -- no recent sign-in needed to revoke
  perform public.identity_revoke_device(d1);
  perform pg_temp.as_user(h1, s3);
  begin
    perform public.identity_staff_menu();
    raise exception 'FAIL works-after-revoke';
  exception when insufficient_privilege then null;
  end;
  res := public.identity_staff_session();
  if res ->> 'reason' <> 'device_revoked' then raise exception 'FAIL revoke-reason: %', res; end if;
  perform pg_temp.as_postgres();
  if public.identity_device_tiles(d1, sec1) is not null then raise exception 'FAIL tiles-after-revoke'; end if;
  if public.identity_pin_login(d1, sec1, m1, pin_a) ->> 'status' <> 'device_invalid' then raise exception 'FAIL login-after-revoke'; end if;
  select count(*) into n from public.events where type = 'device.revoked' and subject_id = d1;
  if n <> 1 then raise exception 'FAIL device-revoked-event'; end if;
  ok := ok || 'device_revocation ';

  -- 9. Resetting a PIN ends the member's sessions; PINs stay unique.
  res := public.identity_pin_login(d2, sec2, m2, pin_b);
  perform pg_temp.as_user(h2, s4);
  perform public.identity_bind_staff_session((res ->> 'staff_session_id')::uuid);
  perform pg_temp.as_user(u_owner);
  begin
    perform public.identity_set_pin(m2, pin_a);
    raise exception 'FAIL set-dup-pin';
  exception when raise_exception then
    if sqlerrm <> 'pin_in_use' then raise; end if;
  end;
  perform public.identity_set_pin(m2, pin_e);
  perform pg_temp.as_user(h2, s4);
  if public.identity_staff_session() ->> 'reason' <> 'pin_reset' then raise exception 'FAIL pin-reset-ends'; end if;
  perform pg_temp.as_postgres();
  if public.identity_pin_login(d2, sec2, m2, pin_b) ->> 'status' <> 'wrong' then raise exception 'FAIL old-pin'; end if;
  if public.identity_pin_login(d2, sec2, m2, pin_e) ->> 'status' <> 'ok' then raise exception 'FAIL new-pin'; end if;
  ok := ok || 'pin_reset ';

  -- 10. Removing a member: no tile, no sign-in, sessions ended, PIN freed.
  perform pg_temp.as_user(u_owner);
  perform public.identity_remove_pin_staff(m2);
  perform pg_temp.as_postgres();
  if jsonb_array_length(public.identity_device_tiles(d2, sec2) -> 'staff') <> 0 then raise exception 'FAIL tile-after-remove'; end if;
  if public.identity_pin_login(d2, sec2, m2, pin_e) ->> 'status' <> 'not_allowed' then raise exception 'FAIL login-after-remove'; end if;
  select count(*) into n from public.staff_sessions where member_id = m2 and ended_at is null;
  if n <> 0 then raise exception 'FAIL sessions-after-remove'; end if;
  select count(*) into n from public.staff_pins where member_id = m2;
  if n <> 0 then raise exception 'FAIL pin-row-after-remove'; end if;
  ok := ok || 'remove ';

  -- 11. Counter staff count against the plan's team limit.
  select count(*) into n from public.restaurant_members where restaurant_id = r and status in ('active', 'invited');
  update public.restaurant_subscriptions set custom_limits = jsonb_build_object('team_members', n) where restaurant_id = r;
  perform pg_temp.as_user(u_owner);
  begin
    perform public.identity_add_pin_staff(r, h4, 'Over', null, repeat('f', 64));
    raise exception 'FAIL plan-limit';
  exception when raise_exception then
    if sqlerrm <> 'plan_limit_reached' then raise; end if;
  end;
  perform pg_temp.as_postgres();
  ok := ok || 'plan_limit ';

  raise exception 'ALL_PASSED: %', ok;
end $$;
