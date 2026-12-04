-- Singleton tables (brand_page) use a boolean id; only record target_id when the id is a uuid.
create or replace function app.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_restaurant uuid := nullif(v_row ->> 'restaurant_id', '')::uuid;
  v_id text := v_row ->> 'id';
begin
  insert into public.audit_logs (actor_id, actor_role, action, target_type, target_id, restaurant_id, metadata)
  values (
    (select auth.uid()),
    case when (select app.is_super_admin()) then 'super_admin' else null end,
    tg_argv[0] || '.' || lower(tg_op),
    tg_argv[0],
    case when v_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then v_id::uuid end,
    v_restaurant,
    case when tg_op = 'UPDATE' then jsonb_build_object('changed', (
      select coalesce(jsonb_agg(k), '[]') from jsonb_object_keys(to_jsonb(new)) k
      where to_jsonb(new) -> k is distinct from to_jsonb(old) -> k and k <> 'updated_at'))
    else '{}'::jsonb end
  );
  return null;
end;
$$;
