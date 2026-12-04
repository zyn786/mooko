-- Owners/managers can remove a QR code or NFC tag link.
-- Scan history stays: engagement_events.access_point_id is set null (FK), so analytics
-- keep the counts and show them as "Deleted code". The printed code/tag stops working
-- (unknown codes show "code not active"). Audited.
create or replace function public.delete_access_point(p_restaurant uuid, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_label text;
  v_kind text;
  v_code text;
begin
  if (select auth.uid()) is null
     or not app.has_role(p_restaurant, array['owner', 'manager']::public.member_role[]) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select a.label, a.kind, a.code into v_label, v_kind, v_code
  from public.access_points a
  where a.id = p_id and a.restaurant_id = p_restaurant
  for update;

  if not found then
    raise exception 'code not found' using errcode = 'P0002';
  end if;

  delete from public.access_points where id = p_id and restaurant_id = p_restaurant;

  perform app.audit(
    'access_point.delete', 'access_point', p_id, p_restaurant,
    jsonb_build_object('label', v_label, 'kind', v_kind, 'code', v_code)
  );
end;
$$;

revoke all on function public.delete_access_point(uuid, uuid) from public, anon;
grant execute on function public.delete_access_point(uuid, uuid) to authenticated;