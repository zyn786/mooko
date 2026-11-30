-- =============================================================================
-- Mooko — Phase 2: restaurant onboarding, restaurant status, team management.
-- All privileged writes go through SECURITY DEFINER RPCs that re-check the
-- caller (auth.uid()) and write an audit row.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Super admin: create restaurant (+ default branch, settings, owner invite)
-- The owner account (auth user) is ensured server-side before this call.
-- -----------------------------------------------------------------------------
create function public.admin_create_restaurant(
  p_name text,
  p_slug text,
  p_category uuid,
  p_owner uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_defaults jsonb := '{}';
begin
  if not (select app.is_super_admin()) then
    raise exception 'not_authorized' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where id = p_owner) then
    raise exception 'owner_not_found' using errcode = 'P0001';
  end if;

  if p_category is not null then
    select default_settings into v_defaults
    from public.business_categories where id = p_category and is_active;
    if not found then
      raise exception 'category_not_found' using errcode = 'P0001';
    end if;
  end if;

  insert into public.restaurants (name, slug, category_id, created_by)
  values (trim(p_name), lower(trim(p_slug)), p_category, (select auth.uid()))
  returning id into v_id;

  insert into public.restaurant_branches (restaurant_id, name, is_default)
  values (v_id, 'Main branch', true);

  -- Category defaults are copied once; later category edits never overwrite.
  insert into public.restaurant_settings (restaurant_id, notification_prefs, privacy_prefs)
  values (
    v_id,
    coalesce(v_defaults -> 'notification_prefs', '{}'),
    coalesce(v_defaults -> 'privacy_prefs', '{}')
  );

  insert into public.restaurant_members (restaurant_id, user_id, role, status, invited_by, invite_expires_at)
  values (v_id, p_owner, 'owner', 'invited', (select auth.uid()), now() + interval '14 days');

  perform app.audit('restaurant.create', 'restaurant', v_id, v_id,
                    jsonb_build_object('slug', lower(trim(p_slug)), 'owner_id', p_owner));
  return v_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Super admin: change restaurant status (approve / suspend / reactivate / archive)
-- -----------------------------------------------------------------------------
create function public.admin_set_restaurant_status(
  p_restaurant uuid,
  p_status public.restaurant_status,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.restaurant_status;
begin
  if not (select app.is_super_admin()) then
    raise exception 'not_authorized' using errcode = 'P0001';
  end if;
  if p_reason is not null and char_length(p_reason) > 500 then
    raise exception 'reason_too_long' using errcode = 'P0001';
  end if;

  select status into v_old from public.restaurants where id = p_restaurant for update;
  if not found then
    raise exception 'restaurant_not_found' using errcode = 'P0001';
  end if;
  if v_old = p_status then
    return;
  end if;
  if v_old = 'archived' then
    raise exception 'restaurant_archived' using errcode = 'P0001';
  end if;

  update public.restaurants
  set status       = p_status,
      approved_at  = case when p_status = 'active' then coalesce(approved_at, now()) else approved_at end,
      suspended_at = case when p_status = 'suspended' then now() else suspended_at end,
      archived_at  = case when p_status = 'archived' then now() else archived_at end
  where id = p_restaurant;

  perform app.audit('restaurant.status_change', 'restaurant', p_restaurant, p_restaurant,
                    jsonb_build_object('from', v_old, 'to', p_status, 'reason', p_reason));
end;
$$;

-- -----------------------------------------------------------------------------
-- Invitations are tied to a user id. They become active the first time the
-- invited person signs in (which proves control of the email address).
-- -----------------------------------------------------------------------------
create function public.accept_pending_invites()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_row record;
  v_count integer := 0;
begin
  if v_uid is null then
    return 0;
  end if;
  for v_row in
    update public.restaurant_members m
    set status = 'active', activated_at = now(), invite_expires_at = null
    from public.restaurants r
    where m.user_id = v_uid
      and m.status = 'invited'
      and (m.invite_expires_at is null or m.invite_expires_at > now())
      and r.id = m.restaurant_id
      and r.status in ('pending', 'active')
    returning m.id, m.restaurant_id, m.role
  loop
    v_count := v_count + 1;
    perform app.audit('member.accept', 'restaurant_member', v_row.id, v_row.restaurant_id,
                      jsonb_build_object('role', v_row.role));
  end loop;
  return v_count;
end;
$$;

-- Who may manage a member with a given role.
--   owners   → anyone
--   managers → staff only
create function app.can_manage_role(p_restaurant uuid, p_role public.member_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when (select app.has_role(p_restaurant, '{owner}')) then true
    when p_role = 'staff' then (select app.has_role(p_restaurant, '{manager}'))
    else false
  end;
$$;

create function public.can_manage_team(p_restaurant uuid, p_role public.member_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.can_manage_role(p_restaurant, p_role);
$$;

create function public.add_member(p_restaurant uuid, p_user uuid, p_role public.member_role)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.restaurant_members%rowtype;
begin
  if not (select app.can_manage_role(p_restaurant, p_role)) then
    raise exception 'not_authorized' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.restaurants
                 where id = p_restaurant and status in ('pending', 'active')) then
    raise exception 'restaurant_inactive' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where id = p_user) then
    raise exception 'user_not_found' using errcode = 'P0001';
  end if;

  select * into v_member from public.restaurant_members
  where restaurant_id = p_restaurant and user_id = p_user
  for update;

  if found then
    if v_member.status = 'active' then
      raise exception 'already_member' using errcode = 'P0001';
    end if;
    if not (select app.can_manage_role(p_restaurant, v_member.role)) then
      raise exception 'not_authorized' using errcode = 'P0001';
    end if;
    update public.restaurant_members
    set role = p_role, status = 'invited', invited_by = (select auth.uid()),
        invite_expires_at = now() + interval '14 days', deactivated_at = null
    where id = v_member.id;
  else
    insert into public.restaurant_members (restaurant_id, user_id, role, status, invited_by, invite_expires_at)
    values (p_restaurant, p_user, p_role, 'invited', (select auth.uid()), now() + interval '14 days')
    returning * into v_member;
  end if;

  perform app.audit('member.invite', 'restaurant_member', v_member.id, p_restaurant,
                    jsonb_build_object('role', p_role, 'user_id', p_user));
  return v_member.id;
end;
$$;

create function public.update_member_role(p_member uuid, p_role public.member_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.restaurant_members%rowtype;
begin
  select * into v_member from public.restaurant_members where id = p_member for update;
  if not found then
    raise exception 'member_not_found' using errcode = 'P0001';
  end if;
  -- Must be allowed to manage both the current and the target role.
  if not (select app.can_manage_role(v_member.restaurant_id, v_member.role))
     or not (select app.can_manage_role(v_member.restaurant_id, p_role)) then
    raise exception 'not_authorized' using errcode = 'P0001';
  end if;
  if v_member.role = p_role then
    return;
  end if;

  update public.restaurant_members set role = p_role where id = p_member;
  -- The deferred last-owner trigger rejects demoting the only active owner.
  perform app.audit('member.role_change', 'restaurant_member', p_member, v_member.restaurant_id,
                    jsonb_build_object('from', v_member.role, 'to', p_role));
end;
$$;

create function public.set_member_active(p_member uuid, p_active boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.restaurant_members%rowtype;
begin
  select * into v_member from public.restaurant_members where id = p_member for update;
  if not found then
    raise exception 'member_not_found' using errcode = 'P0001';
  end if;
  if not (select app.can_manage_role(v_member.restaurant_id, v_member.role)) then
    raise exception 'not_authorized' using errcode = 'P0001';
  end if;

  if p_active then
    if v_member.status <> 'deactivated' then
      return;
    end if;
    update public.restaurant_members
    set status = case when activated_at is null then 'invited'::public.member_status else 'active' end,
        deactivated_at = null,
        invite_expires_at = case when activated_at is null then now() + interval '14 days' else null end
    where id = p_member;
  else
    if v_member.status = 'deactivated' then
      return;
    end if;
    update public.restaurant_members
    set status = 'deactivated', deactivated_at = now()
    where id = p_member;
  end if;

  perform app.audit(case when p_active then 'member.reactivate' else 'member.deactivate' end,
                    'restaurant_member', p_member, v_member.restaurant_id, '{}');
end;
$$;

-- -----------------------------------------------------------------------------
-- Privileges
-- -----------------------------------------------------------------------------
revoke execute on function
  public.admin_create_restaurant(text, text, uuid, uuid),
  public.admin_set_restaurant_status(uuid, public.restaurant_status, text),
  public.accept_pending_invites(),
  public.can_manage_team(uuid, public.member_role),
  public.add_member(uuid, uuid, public.member_role),
  public.update_member_role(uuid, public.member_role),
  public.set_member_active(uuid, boolean)
from public, anon;

grant execute on function
  public.admin_create_restaurant(text, text, uuid, uuid),
  public.admin_set_restaurant_status(uuid, public.restaurant_status, text),
  public.accept_pending_invites(),
  public.can_manage_team(uuid, public.member_role),
  public.add_member(uuid, uuid, public.member_role),
  public.update_member_role(uuid, public.member_role),
  public.set_member_active(uuid, boolean)
to authenticated;

revoke execute on function app.can_manage_role(uuid, public.member_role) from public, anon, authenticated;
grant execute on function app.can_manage_role(uuid, public.member_role) to authenticated;
