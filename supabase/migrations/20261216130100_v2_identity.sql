-- =============================================================================
-- V2 milestone M3: business identity (docs/v2/M3-identity-plan.md, approved 2026-12-16).
-- Additive: new column on restaurant_members, five new tables, new functions. V1 policies,
-- helpers and RPCs are not changed. Owned by the Identity engine.
--
-- Counter staff ("pin_staff") have a hidden Supabase user (pin-<uuid>@staff.mooko.invalid).
-- After a correct PIN on a registered device the app mints a normal Supabase session for that
-- user, bound to a staff_sessions row. Everything granted to pin_staff requires that row to be
-- live: not ended, active in the last 30 minutes, started under 12 hours ago, device not
-- revoked, member still active.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- restaurant_members: display name for counter staff (they have no profile name or email).
-- -----------------------------------------------------------------------------
alter table public.restaurant_members
  add column if not exists display_name text check (char_length(display_name) between 1 and 40);
alter table public.restaurant_members
  add constraint restaurant_members_pin_staff_name check (role <> 'pin_staff' or display_name is not null);

-- -----------------------------------------------------------------------------
-- Permissions as data (access.can). Later milestones add rows (stamp.award, reward.redeem …).
-- -----------------------------------------------------------------------------
create table public.role_permissions (
  role        public.member_role not null,
  permission  text not null check (permission ~ '^[a-z_]+\.[a-z_]+$'),
  primary key (role, permission)
);
comment on table public.role_permissions is 'V2 identity: which member role may do what (app.can).';
insert into public.role_permissions (role, permission) values
  ('owner', 'staff.manage'), ('owner', 'device.manage'), ('owner', 'menu.availability'),
  ('manager', 'staff.manage'), ('manager', 'device.manage'), ('manager', 'menu.availability'),
  ('staff', 'menu.availability'),
  ('pin_staff', 'menu.availability');

-- -----------------------------------------------------------------------------
-- Registered counter devices. The cookie holds the secret; only its SHA-256 is stored.
-- -----------------------------------------------------------------------------
create table public.devices (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  branch_id      uuid not null,
  label          text not null check (char_length(label) between 1 and 40),
  secret_hash    text not null unique check (secret_hash ~ '^[0-9a-f]{64}$'),
  registered_by  uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  last_seen_at   timestamptz,
  revoked_at     timestamptz,
  revoked_by     uuid references public.profiles (id) on delete set null,
  foreign key (branch_id, restaurant_id) references public.restaurant_branches (id, restaurant_id) on delete cascade
);
create index devices_restaurant_idx on public.devices (restaurant_id, created_at desc);
create index devices_branch_idx on public.devices (branch_id, restaurant_id);
create index devices_registered_by_idx on public.devices (registered_by);
create index devices_revoked_by_idx on public.devices (revoked_by);

-- -----------------------------------------------------------------------------
-- PINs: HMAC-SHA256(STAFF_PIN_PEPPER, restaurant_id || ':' || pin), computed by the app server.
-- The pepper never reaches the database, so a database leak alone does not reveal PINs.
-- Unique per restaurant: a tile tap plus another person's PIN must never sign anyone in.
-- -----------------------------------------------------------------------------
create table public.staff_pins (
  member_id        uuid primary key,
  restaurant_id    uuid not null,
  pin_hmac         text not null check (pin_hmac ~ '^[0-9a-f]{64}$'),
  failed_attempts  integer not null default 0 check (failed_attempts between 0 and 5),
  locked_until     timestamptz,
  updated_at       timestamptz not null default now(),
  unique (restaurant_id, pin_hmac),
  foreign key (member_id, restaurant_id) references public.restaurant_members (id, restaurant_id) on delete cascade
);

-- -----------------------------------------------------------------------------
-- Staff sessions: one per PIN sign-in, bound to the Supabase session (JWT session_id).
-- -----------------------------------------------------------------------------
create table public.staff_sessions (
  id               uuid primary key default gen_random_uuid(),
  restaurant_id    uuid not null,
  member_id        uuid not null,
  device_id        uuid not null references public.devices (id) on delete cascade,
  auth_session_id  uuid unique,
  started_at       timestamptz not null default now(),
  last_seen_at     timestamptz not null default now(),
  ended_at         timestamptz,
  end_reason       text check (end_reason in ('signed_out', 'idle', 'shift_limit', 'device_revoked',
                                              'member_removed', 'pin_reset', 'replaced', 'not_bound')),
  check ((ended_at is null) = (end_reason is null)),
  foreign key (member_id, restaurant_id) references public.restaurant_members (id, restaurant_id) on delete cascade
);
create index staff_sessions_member_open_idx on public.staff_sessions (member_id) where ended_at is null;
create index staff_sessions_device_open_idx on public.staff_sessions (device_id) where ended_at is null;
create index staff_sessions_restaurant_idx on public.staff_sessions (restaurant_id, started_at desc);
create index staff_sessions_member_restaurant_idx on public.staff_sessions (member_id, restaurant_id);

-- -----------------------------------------------------------------------------
-- RLS. Owners and managers see their devices and who is on shift. PIN hashes: nobody.
-- All writes go through the RPCs below.
-- -----------------------------------------------------------------------------
alter table public.role_permissions enable row level security;
alter table public.devices enable row level security;
alter table public.staff_pins enable row level security;
alter table public.staff_sessions enable row level security;

revoke all on public.role_permissions, public.devices, public.staff_pins, public.staff_sessions
  from public, anon, authenticated;
grant select on public.role_permissions to authenticated;
grant select (id, restaurant_id, branch_id, label, registered_by, created_at, last_seen_at, revoked_at, revoked_by)
  on public.devices to authenticated;

create policy role_permissions_select on public.role_permissions for select to authenticated using (true);
create policy devices_select on public.devices for select to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')) or (select app.is_super_admin()));
-- staff_pins and staff_sessions: no policies, no grants. Owners see lock and shift state through
-- public.identity_counter_staff().

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------
create or replace function app.jwt_session_id()
returns uuid
language sql
stable
set search_path = ''
as $$
  select case when s ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then s::uuid end
  from (select auth.jwt() ->> 'session_id' as s) x;
$$;
revoke all on function app.jwt_session_id() from public, anon, authenticated;

-- The caller's live staff session id, or null (not a PIN staff session, or no longer valid).
create or replace function app.pin_session_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.id
  from public.staff_sessions s
  join public.devices d on d.id = s.device_id
  join public.restaurant_members m on m.id = s.member_id
  where s.auth_session_id = app.jwt_session_id()
    and m.user_id = (select auth.uid())
    and m.status = 'active'
    and m.role = 'pin_staff'
    and s.ended_at is null
    and s.last_seen_at > now() - interval '30 minutes'
    and s.started_at > now() - interval '12 hours'
    and d.revoked_at is null;
$$;
revoke all on function app.pin_session_id() from public, anon, authenticated;

-- Signed in (any method) within the last p_seconds, from the JWT amr claim timestamps.
create or replace function app.recent_auth(p_seconds integer default 900)
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(max((a ->> 'timestamp')::bigint), 0) >= extract(epoch from now())::bigint - p_seconds
  from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) a
  where jsonb_typeof(a -> 'timestamp') = 'number';
$$;
revoke all on function app.recent_auth(integer) from public, anon, authenticated;

-- access.can: the caller is an active member of the restaurant whose role has the permission.
-- Counter staff count only while their staff session is live.
create or replace function app.can(p_restaurant uuid, p_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.restaurant_members m
    join public.role_permissions rp on rp.role = m.role and rp.permission = p_permission
    where m.restaurant_id = p_restaurant
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and (m.role <> 'pin_staff'
           or exists (select 1 from public.staff_sessions s where s.id = app.pin_session_id() and s.member_id = m.id)));
$$;
revoke all on function app.can(uuid, text) from public, anon, authenticated;

create or replace function public.my_permissions(p_restaurant uuid)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(rp.permission order by rp.permission), '{}')
  from public.role_permissions rp
  where app.can(p_restaurant, rp.permission)
    and rp.role = (select m.role from public.restaurant_members m
                   where m.restaurant_id = p_restaurant and m.user_id = (select auth.uid()) and m.status = 'active');
$$;
revoke all on function public.my_permissions(uuid) from public, anon;
grant execute on function public.my_permissions(uuid) to authenticated;

-- Ends the open staff sessions matching the filter. Returns how many ended.
create or replace function app.end_staff_sessions(p_member uuid, p_device uuid, p_reason text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.staff_sessions
  set ended_at = now(), end_reason = p_reason
  where ended_at is null
    and (p_member is null or member_id = p_member)
    and (p_device is null or device_id = p_device);
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function app.end_staff_sessions(uuid, uuid, text) from public, anon, authenticated;

-- A counter staff member of a restaurant the caller may manage (staff.manage), locked for update.
create or replace function app.managed_pin_staff(p_member uuid)
returns public.restaurant_members
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.restaurant_members;
begin
  select * into v_member from public.restaurant_members where id = p_member and role = 'pin_staff' for update;
  if v_member.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if not app.can(v_member.restaurant_id, 'staff.manage') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  return v_member;
end;
$$;
revoke all on function app.managed_pin_staff(uuid) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Staff management (owners and managers; recent sign-in for adding staff and setting PINs)
-- -----------------------------------------------------------------------------
create or replace function public.identity_add_pin_staff(
  p_restaurant uuid,
  p_user uuid,
  p_name text,
  p_branches uuid[],
  p_pin_hmac text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member uuid;
  v_name text := btrim(coalesce(p_name, ''));
begin
  if not app.can(p_restaurant, 'staff.manage') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not app.recent_auth(900) then
    raise exception 'recent_auth_required' using errcode = '42501';
  end if;
  if char_length(v_name) not between 1 and 40 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;
  if coalesce(p_pin_hmac, '') !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_pin' using errcode = '22023';
  end if;
  -- Only a fresh hidden user created for this purpose.
  if not exists (select 1 from public.profiles p where p.id = p_user
                 and p.email::text ~ '^pin-[0-9a-f-]{36}@staff\.mooko\.invalid$')
     or exists (select 1 from public.restaurant_members m where m.user_id = p_user) then
    raise exception 'invalid_staff_user' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(coalesce(p_branches, '{}')) b(id)
             where not exists (select 1 from public.restaurant_branches rb
                               where rb.id = b.id and rb.restaurant_id = p_restaurant)) then
    raise exception 'invalid_branch' using errcode = '22023';
  end if;

  insert into public.restaurant_members (restaurant_id, user_id, role, status, display_name, invited_by, activated_at)
  values (p_restaurant, p_user, 'pin_staff', 'active', v_name, (select auth.uid()), now())
  returning id into v_member;

  insert into public.member_branches (member_id, branch_id, restaurant_id)
  select v_member, b.id, p_restaurant from (select distinct unnest(coalesce(p_branches, '{}')) as id) b;

  begin
    insert into public.staff_pins (member_id, restaurant_id, pin_hmac) values (v_member, p_restaurant, p_pin_hmac);
  exception when unique_violation then
    raise exception 'pin_in_use' using errcode = 'P0001';
  end;

  update public.profiles set full_name = v_name where id = p_user;

  perform app.publish_event('staff.invited', 'staff.invited:' || v_member,
                            jsonb_build_object('membership_id', v_member, 'role', 'pin_staff'),
                            p_restaurant, null, 'user', (select auth.uid()), v_member);
  perform app.audit('member.pin_staff_add', 'member', v_member, p_restaurant, jsonb_build_object('name', v_name));
  return v_member;
end;
$$;
revoke all on function public.identity_add_pin_staff(uuid, uuid, text, uuid[], text) from public, anon;
grant execute on function public.identity_add_pin_staff(uuid, uuid, text, uuid[], text) to authenticated;

create or replace function public.identity_set_pin(p_member uuid, p_pin_hmac text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.restaurant_members := app.managed_pin_staff(p_member);
begin
  if not app.recent_auth(900) then
    raise exception 'recent_auth_required' using errcode = '42501';
  end if;
  if v_member.status <> 'active' then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if coalesce(p_pin_hmac, '') !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_pin' using errcode = '22023';
  end if;
  begin
    update public.staff_pins
    set pin_hmac = p_pin_hmac, failed_attempts = 0, locked_until = null, updated_at = now()
    where member_id = p_member;
  exception when unique_violation then
    raise exception 'pin_in_use' using errcode = 'P0001';
  end;
  perform app.end_staff_sessions(p_member, null, 'pin_reset');
  perform app.audit('member.pin_reset', 'member', p_member, v_member.restaurant_id, '{}'::jsonb);
end;
$$;
revoke all on function public.identity_set_pin(uuid, text) from public, anon;
grant execute on function public.identity_set_pin(uuid, text) to authenticated;

create or replace function public.identity_unlock_staff(p_member uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.restaurant_members := app.managed_pin_staff(p_member);
begin
  update public.staff_pins set failed_attempts = 0, locked_until = null, updated_at = now() where member_id = p_member;
  perform app.audit('member.pin_unlock', 'member', p_member, v_member.restaurant_id, '{}'::jsonb);
end;
$$;
revoke all on function public.identity_unlock_staff(uuid) from public, anon;
grant execute on function public.identity_unlock_staff(uuid) to authenticated;

create or replace function public.identity_remove_pin_staff(p_member uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.restaurant_members := app.managed_pin_staff(p_member);
begin
  if v_member.status = 'deactivated' then
    return;
  end if;
  update public.restaurant_members set status = 'deactivated', deactivated_at = now() where id = p_member;
  delete from public.staff_pins where member_id = p_member;
  perform app.end_staff_sessions(p_member, null, 'member_removed');
  perform app.audit('member.pin_staff_remove', 'member', p_member, v_member.restaurant_id, '{}'::jsonb);
end;
$$;
revoke all on function public.identity_remove_pin_staff(uuid) from public, anon;
grant execute on function public.identity_remove_pin_staff(uuid) to authenticated;

-- Counter staff of a restaurant for the owner's list: name, branches, lock and shift state.
create or replace function public.identity_counter_staff(p_restaurant uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not app.can(p_restaurant, 'staff.manage') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'member_id', m.id,
             'name', m.display_name,
             'branch_ids', coalesce((select jsonb_agg(mb.branch_id) from public.member_branches mb where mb.member_id = m.id), '[]'::jsonb),
             'locked_until', case when p.locked_until > now() then p.locked_until end,
             'on_shift_device', (
               select d.label from public.staff_sessions s join public.devices d on d.id = s.device_id
               where s.member_id = m.id and s.ended_at is null and s.auth_session_id is not null
                 and s.last_seen_at > now() - interval '30 minutes' and s.started_at > now() - interval '12 hours'
                 and d.revoked_at is null
               order by s.started_at desc limit 1),
             'last_shift_at', (select max(s.started_at) from public.staff_sessions s where s.member_id = m.id and s.auth_session_id is not null))
           order by lower(m.display_name))
    from public.restaurant_members m
    left join public.staff_pins p on p.member_id = m.id
    where m.restaurant_id = p_restaurant and m.role = 'pin_staff' and m.status = 'active'), '[]'::jsonb);
end;
$$;
revoke all on function public.identity_counter_staff(uuid) from public, anon;
grant execute on function public.identity_counter_staff(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Devices
-- -----------------------------------------------------------------------------
create or replace function public.identity_register_device(
  p_restaurant uuid,
  p_branch uuid,
  p_label text,
  p_secret_hash text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_device uuid;
  v_label text := btrim(coalesce(p_label, ''));
begin
  if not app.can(p_restaurant, 'device.manage') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not app.recent_auth(900) then
    raise exception 'recent_auth_required' using errcode = '42501';
  end if;
  if char_length(v_label) not between 1 and 40 then
    raise exception 'invalid_label' using errcode = '22023';
  end if;
  if coalesce(p_secret_hash, '') !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_secret' using errcode = '22023';
  end if;
  if not exists (select 1 from public.restaurant_branches where id = p_branch and restaurant_id = p_restaurant) then
    raise exception 'invalid_branch' using errcode = '22023';
  end if;

  insert into public.devices (restaurant_id, branch_id, label, secret_hash, registered_by)
  values (p_restaurant, p_branch, v_label, p_secret_hash, (select auth.uid()))
  returning id into v_device;

  perform app.publish_event('device.registered', 'device.registered:' || v_device,
                            jsonb_build_object('device_id', v_device, 'branch_id', p_branch),
                            p_restaurant, p_branch, 'user', (select auth.uid()), v_device);
  perform app.audit('device.register', 'device', v_device, p_restaurant, jsonb_build_object('label', v_label));
  return v_device;
end;
$$;
revoke all on function public.identity_register_device(uuid, uuid, text, text) from public, anon;
grant execute on function public.identity_register_device(uuid, uuid, text, text) to authenticated;

-- No recent sign-in needed: revoking must be quick when a device goes missing.
create or replace function public.identity_revoke_device(p_device uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_device public.devices;
begin
  select * into v_device from public.devices where id = p_device for update;
  if v_device.id is null or v_device.revoked_at is not null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if not app.can(v_device.restaurant_id, 'device.manage') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  update public.devices set revoked_at = now(), revoked_by = (select auth.uid()) where id = p_device;
  perform app.end_staff_sessions(null, p_device, 'device_revoked');
  perform app.publish_event('device.revoked', 'device.revoked:' || p_device,
                            jsonb_build_object('device_id', p_device),
                            v_device.restaurant_id, v_device.branch_id, 'user', (select auth.uid()), p_device);
  perform app.audit('device.revoke', 'device', p_device, v_device.restaurant_id, jsonb_build_object('label', v_device.label));
end;
$$;
revoke all on function public.identity_revoke_device(uuid) from public, anon;
grant execute on function public.identity_revoke_device(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- PIN sign-in (service role: the device has no user session yet)
-- -----------------------------------------------------------------------------
create or replace function app.valid_device(p_device uuid, p_secret_hash text)
returns public.devices
language sql
stable
security definer
set search_path = ''
as $$
  select d.* from public.devices d
  where d.id = p_device and d.secret_hash = p_secret_hash and d.revoked_at is null;
$$;
revoke all on function app.valid_device(uuid, text) from public, anon, authenticated;

-- Name tiles for a registered device: active counter staff allowed in the device's branch.
create or replace function public.identity_device_tiles(p_device uuid, p_secret_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_device public.devices := app.valid_device(p_device, p_secret_hash);
begin
  if v_device.id is null then
    return null;
  end if;
  update public.devices set last_seen_at = now()
  where id = p_device and (last_seen_at is null or last_seen_at < now() - interval '1 minute');

  return jsonb_build_object(
    'restaurant_id', v_device.restaurant_id,
    'restaurant_name', (select name from public.restaurants where id = v_device.restaurant_id),
    'branch_name', (select name from public.restaurant_branches where id = v_device.branch_id),
    'device_label', v_device.label,
    'staff', coalesce((
      select jsonb_agg(jsonb_build_object(
               'member_id', m.id,
               'name', m.display_name,
               'locked_until', case when p.locked_until > now() then p.locked_until end)
             order by lower(m.display_name))
      from public.restaurant_members m
      join public.staff_pins p on p.member_id = m.id
      where m.restaurant_id = v_device.restaurant_id
        and m.role = 'pin_staff'
        and m.status = 'active'
        and (not exists (select 1 from public.member_branches mb where mb.member_id = m.id)
             or exists (select 1 from public.member_branches mb where mb.member_id = m.id and mb.branch_id = v_device.branch_id))
    ), '[]'::jsonb));
end;
$$;
revoke all on function public.identity_device_tiles(uuid, text) from public, anon, authenticated;
grant execute on function public.identity_device_tiles(uuid, text) to service_role;

-- One attempt. Returns {status: ok | wrong | locked | not_allowed | device_invalid, …}.
-- Never raises for a wrong PIN, so the failed-attempt count always commits.
create or replace function public.identity_pin_login(p_device uuid, p_secret_hash text, p_member uuid, p_pin_hmac text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_device public.devices := app.valid_device(p_device, p_secret_hash);
  v_member public.restaurant_members;
  v_pin public.staff_pins;
  v_session uuid;
  v_attempts integer;
  v_until timestamptz;
begin
  if v_device.id is null then
    return jsonb_build_object('status', 'device_invalid');
  end if;

  select * into v_member from public.restaurant_members
  where id = p_member and restaurant_id = v_device.restaurant_id and role = 'pin_staff' and status = 'active';
  if v_member.id is null
     or (exists (select 1 from public.member_branches mb where mb.member_id = v_member.id)
         and not exists (select 1 from public.member_branches mb
                         where mb.member_id = v_member.id and mb.branch_id = v_device.branch_id)) then
    return jsonb_build_object('status', 'not_allowed');
  end if;

  select * into v_pin from public.staff_pins where member_id = v_member.id for update;
  if v_pin.member_id is null then
    return jsonb_build_object('status', 'not_allowed');
  end if;
  if v_pin.locked_until > now() then
    return jsonb_build_object('status', 'locked', 'locked_until', v_pin.locked_until);
  end if;

  if v_pin.pin_hmac is distinct from p_pin_hmac then
    v_attempts := v_pin.failed_attempts + 1;
    if v_attempts >= 5 then
      v_until := now() + interval '15 minutes';
      update public.staff_pins set failed_attempts = 0, locked_until = v_until, updated_at = now()
      where member_id = v_member.id;
      perform app.publish_event('staff.pin_locked',
                                'staff.pin_locked:' || v_member.id || ':' || extract(epoch from v_until)::bigint,
                                jsonb_build_object('membership_id', v_member.id, 'device_id', v_device.id,
                                                   'locked_until', v_until),
                                v_device.restaurant_id, v_device.branch_id, 'system', null, v_member.id);
      perform app.audit('member.pin_locked', 'member', v_member.id, v_device.restaurant_id,
                        jsonb_build_object('device_id', v_device.id));
      return jsonb_build_object('status', 'locked', 'locked_until', v_until);
    end if;
    update public.staff_pins set failed_attempts = v_attempts, locked_until = null, updated_at = now()
    where member_id = v_member.id;
    return jsonb_build_object('status', 'wrong', 'attempts_left', 5 - v_attempts);
  end if;

  update public.staff_pins set failed_attempts = 0, locked_until = null, updated_at = now() where member_id = v_member.id;
  perform app.end_staff_sessions(v_member.id, null, 'replaced');
  insert into public.staff_sessions (restaurant_id, member_id, device_id)
  values (v_device.restaurant_id, v_member.id, v_device.id)
  returning id into v_session;
  update public.devices set last_seen_at = now() where id = v_device.id;

  return jsonb_build_object('status', 'ok', 'staff_session_id', v_session, 'user_id', v_member.user_id);
end;
$$;
revoke all on function public.identity_pin_login(uuid, text, uuid, text) from public, anon, authenticated;
grant execute on function public.identity_pin_login(uuid, text, uuid, text) to service_role;

-- Binds a fresh staff session to the Supabase session the app just minted (caller = hidden user).
create or replace function public.identity_bind_staff_session(p_staff_session uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_jwt_session uuid := app.jwt_session_id();
begin
  if v_jwt_session is null then
    return false;
  end if;
  update public.staff_sessions s
  set auth_session_id = v_jwt_session, last_seen_at = now()
  where s.id = p_staff_session
    and s.auth_session_id is null
    and s.ended_at is null
    and s.started_at > now() - interval '2 minutes'
    and s.member_id in (select m.id from public.restaurant_members m where m.user_id = (select auth.uid()));
  return found;
end;
$$;
revoke all on function public.identity_bind_staff_session(uuid) from public, anon;
grant execute on function public.identity_bind_staff_session(uuid) to authenticated;

-- Current staff session for the caller. Live: touches activity (at most once a minute) and
-- returns who and where. Not live: ends it with the reason and returns {ok: false, reason}.
create or replace function public.identity_staff_session()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.staff_sessions;
  v_live uuid := app.pin_session_id();
  v_reason text;
begin
  select s.* into v_session from public.staff_sessions s
  join public.restaurant_members m on m.id = s.member_id
  where s.auth_session_id = app.jwt_session_id() and m.user_id = (select auth.uid());
  if v_session.id is null then
    return jsonb_build_object('ok', false, 'reason', 'none');
  end if;

  if v_live is null then
    if v_session.ended_at is null then
      v_reason := case
        when exists (select 1 from public.devices d where d.id = v_session.device_id and d.revoked_at is not null) then 'device_revoked'
        when not exists (select 1 from public.restaurant_members m where m.id = v_session.member_id and m.status = 'active') then 'member_removed'
        when v_session.started_at <= now() - interval '12 hours' then 'shift_limit'
        else 'idle'
      end;
      update public.staff_sessions set ended_at = now(), end_reason = v_reason where id = v_session.id;
    else
      v_reason := v_session.end_reason;
    end if;
    return jsonb_build_object('ok', false, 'reason', v_reason);
  end if;

  update public.staff_sessions set last_seen_at = now()
  where id = v_session.id and last_seen_at < now() - interval '1 minute';
  update public.devices set last_seen_at = now()
  where id = v_session.device_id and (last_seen_at is null or last_seen_at < now() - interval '1 minute');

  return (
    select jsonb_build_object(
      'ok', true,
      'staff_session_id', v_session.id,
      'member_id', m.id,
      'name', m.display_name,
      'restaurant_id', r.id,
      'restaurant_name', r.name,
      'restaurant_slug', r.slug,
      'branch_name', b.name,
      'device_label', d.label,
      'started_at', v_session.started_at,
      'ends_at', v_session.started_at + interval '12 hours')
    from public.restaurant_members m
    join public.restaurants r on r.id = m.restaurant_id
    join public.devices d on d.id = v_session.device_id
    join public.restaurant_branches b on b.id = d.branch_id
    where m.id = v_session.member_id);
end;
$$;
revoke all on function public.identity_staff_session() from public, anon;
grant execute on function public.identity_staff_session() to authenticated;

create or replace function public.identity_end_staff_session()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.staff_sessions s
  set ended_at = now(), end_reason = 'signed_out'
  where s.auth_session_id = app.jwt_session_id()
    and s.ended_at is null
    and s.member_id in (select m.id from public.restaurant_members m where m.user_id = (select auth.uid()));
end;
$$;
revoke all on function public.identity_end_staff_session() from public, anon;
grant execute on function public.identity_end_staff_session() to authenticated;

-- -----------------------------------------------------------------------------
-- What counter staff can do in M3: menu availability (owner decision 2026-12-16).
-- Menu tables give pin_staff no rows through RLS; these two RPCs check the live session.
-- -----------------------------------------------------------------------------
create or replace function public.identity_staff_menu()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_restaurant uuid;
begin
  select s.restaurant_id into v_restaurant from public.staff_sessions s where s.id = app.pin_session_id();
  if v_restaurant is null or not app.can(v_restaurant, 'menu.availability') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', c.id,
             'name', c.name,
             'items', coalesce((
               select jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'is_available', i.is_available,
                                                   'price_minor', i.price_minor, 'currency', i.currency)
                                order by i.sort_order, i.name)
               from public.menu_items i where i.category_id = c.id and i.restaurant_id = v_restaurant), '[]'::jsonb))
           order by mn.sort_order, c.sort_order, c.name)
    from public.menu_categories c
    join public.menus mn on mn.id = c.menu_id
    where c.restaurant_id = v_restaurant
      and exists (select 1 from public.menu_items i where i.category_id = c.id)), '[]'::jsonb);
end;
$$;
revoke all on function public.identity_staff_menu() from public, anon;
grant execute on function public.identity_staff_menu() to authenticated;

create or replace function public.identity_staff_set_availability(p_item uuid, p_available boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_restaurant uuid;
begin
  select s.restaurant_id into v_restaurant from public.staff_sessions s where s.id = app.pin_session_id();
  if v_restaurant is null or not app.can(v_restaurant, 'menu.availability') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  update public.menu_items set is_available = p_available where id = p_item and restaurant_id = v_restaurant;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  perform app.audit('menu_item.availability', 'menu_item', p_item, v_restaurant,
                    jsonb_build_object('is_available', p_available, 'via', 'pin_staff'));
  return (select slug from public.restaurants where id = v_restaurant);
end;
$$;
revoke all on function public.identity_staff_set_availability(uuid, boolean) from public, anon;
grant execute on function public.identity_staff_set_availability(uuid, boolean) to authenticated;
