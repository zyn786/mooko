-- =============================================================================
-- V2 milestone M5: Identity engine's SQL API for other engines (read-only), plus birthday events.
-- Loyalty (and later engines) call these instead of reading identity tables (CLAUDE.md: an engine
-- never reads another engine's tables; read-only queries go through its public API).
-- Additive; no table changes.
-- =============================================================================

-- Customer may redeem: WhatsApp-verified and not deleted.
create or replace function app.customer_is_verified(p_customer uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.customers
                 where id = p_customer and verified_at is not null and deleted_at is null);
$$;
revoke all on function app.customer_is_verified(uuid) from public, anon, authenticated;

-- Customer exists and is not deleted or merged away.
create or replace function app.customer_is_live(p_customer uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.customers where id = p_customer and deleted_at is null);
$$;
revoke all on function app.customer_is_live(uuid) from public, anon, authenticated;

-- Where the caller acts from: a live PIN staff session (device, its branch) or null.
create or replace function app.counter_context()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('restaurant_id', s.restaurant_id, 'branch_id', d.branch_id,
                            'device_id', s.device_id, 'member_id', s.member_id)
  from public.staff_sessions s join public.devices d on d.id = s.device_id
  where s.id = app.pin_session_id();
$$;
revoke all on function app.counter_context() from public, anon, authenticated;

-- The caller's active membership id in a restaurant, or null.
create or replace function app.my_member_id(p_restaurant uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.restaurant_members
  where restaurant_id = p_restaurant and user_id = (select auth.uid()) and status = 'active';
$$;
revoke all on function app.my_member_id(uuid) from public, anon, authenticated;

-- customers.listBirthdays as events: on the first day of a month, one customer.birthday per
-- customer born in that month (idempotent per customer and month). Run by the identity
-- engine's schedule.daily handler; schedule.daily fires once per restaurant, the key dedupes.
create or replace function public.customer_publish_birthdays(p_date date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer := 0;
  r record;
begin
  if p_date is null or extract(day from p_date) <> 1 then
    return 0;
  end if;
  for r in select id from public.customers
           where deleted_at is null and birth_month = extract(month from p_date)::smallint loop
    perform app.publish_event('customer.birthday', 'customer.birthday:' || r.id || ':' || to_char(p_date, 'YYYY-MM'),
                              jsonb_build_object('customer_id', r.id, 'month', to_char(p_date, 'YYYY-MM')),
                              null, null, 'system', null, r.id);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.customer_publish_birthdays(date) from public, anon, authenticated;
grant execute on function public.customer_publish_birthdays(date) to service_role;

insert into public.event_subscriptions (event_type, handler, active)
values ('schedule.daily', 'identity.onDailyBirthdays', true)
on conflict do nothing;
