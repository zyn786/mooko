-- D19: STAFF can toggle menu item availability and read feedback. Nothing else.

-- 1. Availability toggle. Staff get no UPDATE policy on menu_items, so they can't touch
--    price/name/etc.; this RPC changes exactly one column after re-checking the role.
create or replace function public.set_menu_item_availability(p_item uuid, p_available boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_restaurant uuid;
begin
  select restaurant_id into v_restaurant from public.menu_items where id = p_item;
  if v_restaurant is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if not app.has_role(v_restaurant, '{owner,manager,staff}') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  update public.menu_items set is_available = p_available where id = p_item;
  perform app.audit('menu_item.availability', 'menu_item', p_item, v_restaurant,
                    jsonb_build_object('is_available', p_available));
end;
$$;
revoke all on function public.set_menu_item_availability(uuid, boolean) from public;
grant execute on function public.set_menu_item_availability(uuid, boolean) to authenticated;

-- 2. Branch assignment for staff (owners; managers for staff only — via can_manage_role).
create or replace function public.set_member_branches(p_member uuid, p_branches uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.restaurant_members;
begin
  select * into v_member from public.restaurant_members where id = p_member;
  if v_member.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if not app.can_manage_role(v_member.restaurant_id, v_member.role) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if v_member.role <> 'staff' then
    raise exception 'only_staff_have_branches' using errcode = '22023';
  end if;
  if exists (
    select 1 from unnest(coalesce(p_branches, '{}')) b(id)
    where not exists (select 1 from public.restaurant_branches rb
                      where rb.id = b.id and rb.restaurant_id = v_member.restaurant_id)
  ) then
    raise exception 'invalid_branch' using errcode = '22023';
  end if;

  delete from public.member_branches where member_id = p_member;
  insert into public.member_branches (member_id, branch_id, restaurant_id)
  select p_member, b.id, v_member.restaurant_id from unnest(coalesce(p_branches, '{}')) b(id);

  perform app.audit('member.branches', 'restaurant_member', p_member, v_member.restaurant_id,
                    jsonb_build_object('branches', to_jsonb(coalesce(p_branches, '{}'))));
end;
$$;
revoke all on function public.set_member_branches(uuid, uuid[]) from public;
grant execute on function public.set_member_branches(uuid, uuid[]) to authenticated;

-- 3. Staff may read feedback (read-only: feedback_update stays owner/manager).
--    Feedback has no branch in V1, so this is restaurant-wide.
drop policy feedback_select on public.feedback;
create policy feedback_select on public.feedback for select to authenticated using (
  restaurant_id in (select app.my_restaurant_ids('{owner,manager,staff}'))
  or (select app.is_super_admin())
);
