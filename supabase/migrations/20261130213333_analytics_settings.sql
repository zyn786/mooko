-- =============================================================================
-- Mooko — Phase 7: analytics aggregation + restaurant settings
-- Aggregations are SECURITY INVOKER: RLS on engagement_events / feedback still
-- limits results to the caller's own restaurants. Days are bucketed in the
-- restaurant's own time zone (read from the row, never trusted from the client).
-- =============================================================================

-- Owners/managers may change the restaurant time zone; it must be a valid IANA name.
create function app.validate_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.timezone is distinct from old.timezone then
    perform now() at time zone new.timezone; -- raises on unknown zones
  end if;
  return new;
exception when invalid_parameter_value then
  raise exception 'invalid_timezone' using errcode = 'P0001';
end;
$$;
create trigger restaurants_validate_timezone before update of timezone on public.restaurants
  for each row execute function app.validate_timezone();
grant update (timezone) on public.restaurants to authenticated;

-- Daily engagement per event type, plus unique visitors per day across all types
-- (rows with type = null). p_from / p_to are inclusive local dates.
create function public.restaurant_engagement_daily(p_restaurant uuid, p_from date, p_to date)
returns table (day date, type text, events bigint, visitors bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  with r as (
    select timezone from public.restaurants where id = p_restaurant
  ),
  bounds as (
    select (p_from::timestamp at time zone r.timezone) as lo,
           ((p_to + 1)::timestamp at time zone r.timezone) as hi,
           r.timezone as tz
    from r
    where p_to >= p_from and p_to - p_from <= 366
  )
  select (e.created_at at time zone b.tz)::date as day,
         e.type,
         count(*)::bigint as events,
         count(distinct e.session_hash)::bigint as visitors
  from public.engagement_events e
  cross join bounds b
  where e.restaurant_id = p_restaurant
    and e.created_at >= b.lo and e.created_at < b.hi
  group by grouping sets ((1, 2), (1));
$$;

-- Scans per QR/NFC code in the range.
create function public.restaurant_scans_by_access_point(p_restaurant uuid, p_from date, p_to date)
returns table (access_point_id uuid, scans bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  with r as (select timezone from public.restaurants where id = p_restaurant)
  select e.access_point_id, count(*)::bigint
  from public.engagement_events e, r
  where e.restaurant_id = p_restaurant
    and e.type = 'scan'
    and e.access_point_id is not null
    and e.created_at >= (p_from::timestamp at time zone r.timezone)
    and e.created_at < ((p_to + 1)::timestamp at time zone r.timezone)
    and p_to >= p_from and p_to - p_from <= 366
  group by 1
  order by 2 desc
  limit 20;
$$;

-- Feedback per local day with average overall rating, and the 1–5 distribution.
create function public.restaurant_feedback_daily(p_restaurant uuid, p_from date, p_to date)
returns table (day date, rating smallint, responses bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  with r as (select timezone from public.restaurants where id = p_restaurant)
  select (f.created_at at time zone r.timezone)::date, f.overall_rating, count(*)::bigint
  from public.feedback f, r
  where f.restaurant_id = p_restaurant
    and f.created_at >= (p_from::timestamp at time zone r.timezone)
    and f.created_at < ((p_to + 1)::timestamp at time zone r.timezone)
    and p_to >= p_from and p_to - p_from <= 366
  group by 1, 2;
$$;

revoke execute on function
  public.restaurant_engagement_daily(uuid, date, date),
  public.restaurant_scans_by_access_point(uuid, date, date),
  public.restaurant_feedback_daily(uuid, date, date)
from public, anon;
grant execute on function
  public.restaurant_engagement_daily(uuid, date, date),
  public.restaurant_scans_by_access_point(uuid, date, date),
  public.restaurant_feedback_daily(uuid, date, date)
to authenticated;
