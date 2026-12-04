-- Social links were saved with a delete, one update per platform and an insert from the app:
-- up to ~10 round trips and a half-saved state if one failed. One function = one transaction.
-- SECURITY INVOKER on purpose: runs with the caller's RLS and column grants, exactly like the
-- statements it replaces (non-members change nothing; an RLS-refused insert rolls back all).
create or replace function public.save_social_links(p_restaurant uuid, p_links jsonb, p_remove text[])
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if jsonb_typeof(p_links) is distinct from 'array' or jsonb_array_length(p_links) > 10
     or coalesce(array_length(p_remove, 1), 0) > 10 then
    raise exception 'invalid social links payload' using errcode = '22023';
  end if;

  delete from public.restaurant_social_links s
  where s.restaurant_id = p_restaurant and s.platform = any (coalesce(p_remove, '{}'));

  update public.restaurant_social_links s
  set url = e->>'url', sort_order = (e->>'sort_order')::integer
  from jsonb_array_elements(p_links) e
  where s.restaurant_id = p_restaurant and s.platform = e->>'platform';

  insert into public.restaurant_social_links (restaurant_id, platform, url, sort_order)
  select p_restaurant, e->>'platform', e->>'url', (e->>'sort_order')::integer
  from jsonb_array_elements(p_links) e
  where not exists (
    select 1 from public.restaurant_social_links s
    where s.restaurant_id = p_restaurant and s.platform = e->>'platform'
  );

  return jsonb_array_length(p_links);
end;
$$;

revoke all on function public.save_social_links(uuid, jsonb, text[]) from public, anon;
grant execute on function public.save_social_links(uuid, jsonb, text[]) to authenticated;