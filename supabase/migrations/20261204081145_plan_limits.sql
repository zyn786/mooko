-- Plan limits (owner brief 2026-12-04).
-- Source of truth: public.plans.limits (admin-editable, D38). Keys: branches, menu_items,
-- team_members, access_points. A missing/null key = unlimited.
-- Per-restaurant overrides (Chain = custom limits): restaurant_subscriptions.custom_limits.
-- Enforcement: BEFORE INSERT triggers, so every write path (server actions, RPCs, direct
-- PostgREST calls) is covered. Only NEW rows are blocked: existing menus/codes/branches
-- over the limit (e.g. after a downgrade) keep working and stay visible.

alter table public.plans
  add column if not exists contact_sales boolean not null default false,
  add column if not exists is_featured boolean not null default false;

comment on column public.plans.contact_sales is 'Custom-priced plan (Chain): shown with "Contact us", never purchasable in-app.';
comment on column public.plans.is_featured is 'Highlighted on the pricing page ("Most popular").';

alter table public.restaurant_subscriptions
  add column if not exists custom_limits jsonb;

alter table public.restaurant_subscriptions
  drop constraint if exists restaurant_subscriptions_custom_limits_object;
alter table public.restaurant_subscriptions
  add constraint restaurant_subscriptions_custom_limits_object
  check (custom_limits is null or jsonb_typeof(custom_limits) = 'object');

comment on column public.restaurant_subscriptions.custom_limits is
  'Per-restaurant limit overrides (same keys as plans.limits). Used for Chain / special deals.';

-- Brief prices and limits (PKR minor units).
update public.plans
  set price_minor = 149900,
      limits = '{"branches": 1, "menu_items": 50, "team_members": 5, "access_points": 5}'::jsonb,
      is_featured = false, contact_sales = false, sort_order = 1, updated_at = now()
  where slug = 'starter';

update public.plans
  set price_minor = 299900,
      limits = '{"branches": 3, "menu_items": 150, "team_members": 10, "access_points": 25}'::jsonb,
      is_featured = true, contact_sales = false, sort_order = 2, updated_at = now()
  where slug = 'growth';

insert into public.plans (slug, name, description, price_minor, currency, billing_period, limits, is_active, sort_order, contact_sales, features)
values ('chain', 'Chain', 'For groups with many branches. Limits and price agreed with you.', 0, 'PKR', 'monthly', '{}'::jsonb, true, 3, true, '{}')
on conflict (slug) do update
  set contact_sales = true, sort_order = 3, updated_at = now();

-- Current subscription row for a restaurant (latest that isn't cancelled).
create or replace function app.current_limits(p_restaurant uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.limits || coalesce(s.custom_limits, '{}'::jsonb)
       from public.restaurant_subscriptions s
       join public.plans p on p.id = s.plan_id
      where s.restaurant_id = p_restaurant and s.status <> 'cancelled'
      order by s.created_at desc
      limit 1),
    -- No subscription row (legacy): Starter limits.
    (select p.limits from public.plans p where p.slug = 'starter'),
    '{}'::jsonb
  );
$$;

create or replace function app.usage_count(p_restaurant uuid, p_kind text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case p_kind
    when 'branches' then (select count(*) from public.restaurant_branches where restaurant_id = p_restaurant)
    when 'menu_items' then (select count(*) from public.menu_items where restaurant_id = p_restaurant)
    when 'team_members' then (select count(*) from public.restaurant_members
                               where restaurant_id = p_restaurant and status in ('active', 'invited'))
    -- One row per unique code: reprinting the same QR/tag never adds a row.
    when 'access_points' then (select count(*) from public.access_points where restaurant_id = p_restaurant)
  end::integer;
$$;

create or replace function app.enforce_plan_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind text := tg_argv[0];
  v_limit integer;
  v_used integer;
  v_raw jsonb;
begin
  -- Team: only rows that take a seat (new invites/actives, or re-activating someone).
  if tg_table_name = 'restaurant_members' then
    if new.status not in ('active', 'invited') then
      return new;
    end if;
    if tg_op = 'UPDATE' and old.status in ('active', 'invited') then
      return new;
    end if;
  end if;

  -- Platform admins can always add (support, migrations).
  if app.is_super_admin() then
    return new;
  end if;

  v_raw := app.current_limits(new.restaurant_id) -> v_kind;
  if v_raw is null or jsonb_typeof(v_raw) <> 'number' then
    return new; -- unlimited
  end if;
  v_limit := (v_raw #>> '{}')::integer;

  -- Serialise concurrent inserts for this restaurant so two requests can't both pass.
  perform 1 from public.restaurants where id = new.restaurant_id for update;

  v_used := app.usage_count(new.restaurant_id, v_kind);
  if v_used >= v_limit then
    raise exception 'plan_limit_reached'
      using errcode = 'P0001', detail = v_kind, hint = v_limit::text;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_plan_limit on public.restaurant_branches;
create trigger enforce_plan_limit before insert on public.restaurant_branches
  for each row execute function app.enforce_plan_limit('branches');

drop trigger if exists enforce_plan_limit on public.menu_items;
create trigger enforce_plan_limit before insert on public.menu_items
  for each row execute function app.enforce_plan_limit('menu_items');

drop trigger if exists enforce_plan_limit on public.access_points;
create trigger enforce_plan_limit before insert on public.access_points
  for each row execute function app.enforce_plan_limit('access_points');

drop trigger if exists enforce_plan_limit on public.restaurant_members;
create trigger enforce_plan_limit before insert or update of status on public.restaurant_members
  for each row execute function app.enforce_plan_limit('team_members');

-- Usage for the dashboard (members of the restaurant, or platform admins).
create or replace function public.plan_usage(p_restaurant uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_limits jsonb;
  v_out jsonb := '{}'::jsonb;
  v_kind text;
begin
  if (select auth.uid()) is null
     or not (app.has_role(p_restaurant, array['owner', 'manager', 'staff']::public.member_role[]) or app.is_super_admin()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  v_limits := app.current_limits(p_restaurant);
  foreach v_kind in array array['branches', 'menu_items', 'team_members', 'access_points'] loop
    v_out := v_out || jsonb_build_object(
      v_kind,
      jsonb_build_object(
        'used', app.usage_count(p_restaurant, v_kind),
        'limit', case when jsonb_typeof(v_limits -> v_kind) = 'number' then v_limits -> v_kind else null end
      )
    );
  end loop;
  return v_out;
end;
$$;

revoke all on function public.plan_usage(uuid) from public, anon;
grant execute on function public.plan_usage(uuid) to authenticated;
revoke all on function app.current_limits(uuid) from public, anon, authenticated;
revoke all on function app.usage_count(uuid, text) from public, anon, authenticated;
revoke all on function app.enforce_plan_limit() from public, anon, authenticated;

-- E2E fixtures run far past Starter limits by design; give them a custom (Chain-style) override.
-- No-op in production (no such restaurants).
update public.restaurant_subscriptions s
  set custom_limits = '{"branches": 1000, "menu_items": 10000, "team_members": 1000, "access_points": 10000}'::jsonb
  from public.restaurants r
  where r.id = s.restaurant_id and r.slug in ('e2e-cafe', 'e2e-other-cafe', 'e2e-status-cafe') and s.status <> 'cancelled';