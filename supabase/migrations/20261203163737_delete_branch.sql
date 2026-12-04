-- Owners/managers can remove a branch (never the main one).
-- Effects via existing FKs: QR/NFC codes on it fall back to restaurant level (branch_id set null),
-- staff branch assignments and that branch's Wi-Fi are removed. Audited.
create or replace function public.delete_branch(p_restaurant uuid, p_branch uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_default boolean;
begin
  if (select auth.uid()) is null
     or not app.has_role(p_restaurant, array['owner', 'manager']::public.member_role[]) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select b.name, b.is_default into v_name, v_default
  from public.restaurant_branches b
  where b.id = p_branch and b.restaurant_id = p_restaurant
  for update;

  if not found then
    raise exception 'branch not found' using errcode = 'P0002';
  end if;
  if v_default then
    raise exception 'the main branch can''t be removed' using errcode = '23514';
  end if;

  delete from public.restaurant_branches where id = p_branch and restaurant_id = p_restaurant;

  perform app.audit('branch.delete', 'restaurant_branch', p_branch, p_restaurant, jsonb_build_object('name', v_name));
end;
$$;

revoke all on function public.delete_branch(uuid, uuid) from public, anon;
grant execute on function public.delete_branch(uuid, uuid) to authenticated;
