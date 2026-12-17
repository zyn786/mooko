-- Step 3 (UX audit): mark a whole category sold out, or back on, in one transaction.
-- Additive: one new RPC. It changes is_available only, for items of one category of one restaurant,
-- after re-checking the caller's role (owner, manager or staff: the same roles that may toggle one
-- item through set_menu_item_availability). It returns the ids it changed, so an undo restores
-- exactly those items and leaves the ones that were already sold out alone.

create or replace function public.set_menu_category_availability(
  p_restaurant uuid,
  p_category uuid,
  p_available boolean,
  p_items uuid[] default null
)
returns uuid[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[];
begin
  if p_restaurant is null or p_category is null or p_available is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if not app.has_role(p_restaurant, '{owner,manager,staff}') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.menu_categories c where c.id = p_category and c.restaurant_id = p_restaurant
  ) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if p_items is not null and cardinality(p_items) > 500 then
    raise exception 'too_many_items' using errcode = '22023';
  end if;

  with changed as (
    update public.menu_items i
       set is_available = p_available
     where i.restaurant_id = p_restaurant
       and i.category_id = p_category
       and i.is_available is distinct from p_available
       and (p_items is null or i.id = any (p_items))
    returning i.id
  )
  select coalesce(array_agg(id), '{}'::uuid[]) into v_ids from changed;

  if cardinality(v_ids) > 0 then
    perform app.audit('menu_category.availability', 'menu_category', p_category, p_restaurant,
                      jsonb_build_object('is_available', p_available, 'items', cardinality(v_ids),
                                         'undo', p_items is not null));
  end if;
  return v_ids;
end;
$$;

revoke all on function public.set_menu_category_availability(uuid, uuid, boolean, uuid[]) from public, anon;
grant execute on function public.set_menu_category_availability(uuid, uuid, boolean, uuid[]) to authenticated;
