-- Aggregate guest rating for the public profile: average overall stars + count over
-- the last 12 months. Individual feedback stays private (RLS on public.feedback is
-- unchanged); this exposes only the aggregate, only for public restaurants that
-- haven't hidden the "rating" section, and only from 5 ratings up (k-anonymity floor).
create or replace function public.restaurant_public_rating(p_restaurant uuid)
returns table (average numeric, total integer)
language sql
stable
security definer
set search_path = ''
as $$
  with agg as (
    select round(avg(f.overall_rating)::numeric, 1) as average, count(*)::integer as total
    from public.feedback f
    where f.restaurant_id = p_restaurant
      and f.created_at > now() - interval '12 months'
  )
  select agg.average, agg.total
  from agg
  join public.restaurants r on r.id = p_restaurant
  where app.is_public_restaurant(p_restaurant)
    and coalesce((r.section_visibility ->> 'rating')::boolean, true)
    and agg.total >= 5;
$$;

revoke all on function public.restaurant_public_rating(uuid) from public;
grant execute on function public.restaurant_public_rating(uuid) to anon, authenticated;
