-- =============================================================================
-- V2 milestone M8: table orders (docs/v2/M8-orders-plan.md, owner answers 2026-12-17). Additive.
-- Order engine tables and RPCs; Loyalty's stamp per paid order; Notification's device pushes and
-- order rules; Analytics' order numbers. Each engine still writes only its own tables; the Order
-- engine reads the menu catalogue (V1) for the name and price snapshot.
-- =============================================================================

insert into public.role_permissions (role, permission) values
  ('owner', 'orders.handle'), ('manager', 'orders.handle'), ('pin_staff', 'orders.handle'),
  ('owner', 'orders.void'), ('manager', 'orders.void'),
  ('owner', 'orders.tables'), ('manager', 'orders.tables')
on conflict do nothing;

-- Owner decision 2026-12-17: table tags get their own plan limit (access points keep theirs).
update public.plans set limits = limits || '{"tables": 15}'::jsonb, updated_at = now() where slug = 'starter';
update public.plans set limits = limits || '{"tables": 50}'::jsonb, updated_at = now() where slug = 'growth';

-- -----------------------------------------------------------------------------
-- Order engine tables. RLS on, no client grants: everything goes through the RPCs below.
-- -----------------------------------------------------------------------------
create table public.order_tables (
  id             uuid primary key default app.uuid_v7(),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  branch_id      uuid not null references public.restaurant_branches (id) on delete cascade,
  label          text not null check (char_length(label) between 1 and 40 and label = btrim(label)),
  -- Per-table secret in the QR/NFC URL (/o/<code>), same alphabet as access points.
  tag_code       text not null unique check (tag_code ~ '^[abcdefghjkmnpqrstuvwxyz23456789]{10}$'),
  active         boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create unique index order_tables_label_uidx on public.order_tables (branch_id, lower(label));
create index order_tables_restaurant_idx on public.order_tables (restaurant_id);
create trigger order_tables_updated_at before update on public.order_tables
  for each row execute function app.set_updated_at();

create table public.orders (
  id             uuid primary key default app.uuid_v7(),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  branch_id      uuid not null references public.restaurant_branches (id) on delete cascade,
  table_id       uuid not null references public.order_tables (id) on delete cascade,
  customer_id    uuid not null references public.customers (id),
  -- Short number for the counter, per branch and local day (#1, #2…).
  ticket         integer not null check (ticket > 0),
  local_day      date not null,
  status         text not null default 'new'
                 check (status in ('new', 'preparing', 'served', 'paid', 'cancelled', 'voided')),
  total_minor    bigint not null check (total_minor >= 0),
  currency       char(3) not null,
  note           text check (char_length(note) between 1 and 140),
  client_key     uuid not null unique,
  placed_at      timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  accepted_at    timestamptz,
  served_at      timestamptz,
  paid_at        timestamptz,
  closed_at      timestamptz,
  close_reason   text check (char_length(close_reason) between 1 and 140),
  unique (branch_id, local_day, ticket)
);
create index orders_open_idx on public.orders (branch_id, placed_at) where status in ('new', 'preparing', 'served');
create index orders_table_idx on public.orders (table_id, status);
create index orders_customer_idx on public.orders (customer_id, placed_at desc);
create index orders_restaurant_idx on public.orders (restaurant_id, placed_at desc);
create index orders_branch_day_idx on public.orders (branch_id, local_day);
create trigger orders_updated_at before update on public.orders
  for each row execute function app.set_updated_at();

create table public.order_items (
  id                uuid primary key default app.uuid_v7(),
  order_id          uuid not null references public.orders (id) on delete cascade,
  menu_item_id      uuid references public.menu_items (id) on delete set null,
  name              text not null check (char_length(name) between 1 and 200),
  variant_label     text check (char_length(variant_label) between 1 and 60),
  unit_price_minor  bigint not null check (unit_price_minor >= 0),
  qty               smallint not null check (qty between 1 and 20),
  line_total_minor  bigint not null check (line_total_minor >= 0),
  note              text check (char_length(note) between 1 and 140),
  position          smallint not null check (position between 1 and 20),
  unique (order_id, position)
);
create index order_items_menu_item_idx on public.order_items (menu_item_id);

create table public.order_status_history (
  id           uuid primary key default app.uuid_v7(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  from_status  text,
  to_status    text not null,
  actor_type   text not null check (actor_type in ('customer', 'staff', 'user', 'system')),
  actor_user   uuid references public.profiles (id) on delete set null,
  device_id    uuid references public.devices (id) on delete set null,
  at           timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, at);
create index order_status_history_actor_idx on public.order_status_history (actor_user);
create index order_status_history_device_idx on public.order_status_history (device_id);

alter table public.order_tables enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
revoke all on public.order_tables, public.orders, public.order_items, public.order_status_history
  from public, anon, authenticated;

-- Same function as 20261204081145 plus 'tables' (active tables only: a switched-off table frees its seat).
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
    when 'tables' then (select count(*) from public.order_tables where restaurant_id = p_restaurant and active)
  end::integer;
$$;

-- Plan limit for tables: new active tables and switching one back on.
create or replace function app.order_tables_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_raw jsonb;
begin
  if not new.active or (tg_op = 'UPDATE' and old.active) or app.is_super_admin() then
    return new;
  end if;
  v_raw := app.current_limits(new.restaurant_id) -> 'tables';
  if v_raw is null or jsonb_typeof(v_raw) <> 'number' then
    return new;
  end if;
  perform 1 from public.restaurants where id = new.restaurant_id for update;
  if app.usage_count(new.restaurant_id, 'tables') >= (v_raw #>> '{}')::integer then
    raise exception 'plan_limit_reached' using errcode = 'P0001', detail = 'tables', hint = (v_raw #>> '{}');
  end if;
  return new;
end;
$$;
revoke all on function app.order_tables_limit() from public, anon, authenticated;
create trigger order_tables_plan_limit before insert or update of active on public.order_tables
  for each row execute function app.order_tables_limit();

-- -----------------------------------------------------------------------------
-- Internal helpers
-- -----------------------------------------------------------------------------

-- Who acts on a branch's orders: a live PIN session acts on its device's branch only; owners and
-- managers on any branch they may access. Raises unless the caller has the permission.
create or replace function app.order_actor(p_restaurant uuid, p_branch uuid, p_permission text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ctx jsonb := app.counter_context();
begin
  if p_restaurant is null or not app.can(p_restaurant, p_permission) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not app.check_rate_limit('orders:staff:' || (select auth.uid()), 240, 60) then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  if v_ctx is not null then
    if (v_ctx ->> 'restaurant_id')::uuid <> p_restaurant
       or (p_branch is not null and (v_ctx ->> 'branch_id')::uuid <> p_branch) then
      raise exception 'not_authorized' using errcode = '42501';
    end if;
    return jsonb_build_object('actor_type', 'staff', 'branch_id', v_ctx -> 'branch_id', 'device_id', v_ctx -> 'device_id');
  end if;
  if p_branch is null or not exists (select 1 from public.restaurant_branches where id = p_branch and restaurant_id = p_restaurant)
     or not app.can_access_branch(p_restaurant, p_branch) then
    raise exception 'invalid_branch' using errcode = '22023';
  end if;
  return jsonb_build_object('actor_type', 'user', 'branch_id', p_branch, 'device_id', null);
end;
$$;
revoke all on function app.order_actor(uuid, uuid, text) from public, anon, authenticated;

-- The order as the live board and the status page show it (no customer details).
create or replace function app.order_json(p_order public.orders)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p_order.id, 'ticket', p_order.ticket, 'status', p_order.status,
    'table', (select t.label from public.order_tables t where t.id = p_order.table_id),
    'total_minor', p_order.total_minor, 'currency', p_order.currency, 'note', p_order.note,
    'placed_at', p_order.placed_at, 'accepted_at', p_order.accepted_at, 'served_at', p_order.served_at,
    'paid_at', p_order.paid_at, 'closed_at', p_order.closed_at, 'close_reason', p_order.close_reason,
    'items', coalesce((select jsonb_agg(jsonb_build_object('name', i.name, 'variant', i.variant_label, 'qty', i.qty,
                                                           'unit_price_minor', i.unit_price_minor,
                                                           'line_total_minor', i.line_total_minor, 'note', i.note)
                                        order by i.position)
                         from public.order_items i where i.order_id = p_order.id), '[]'::jsonb));
$$;
revoke all on function app.order_json(public.orders) from public, anon, authenticated;

-- Item ids and quantities for order.paid / order.voided payloads (Analytics' top items).
create or replace function app.order_item_counts(p_order uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('menu_item_id', menu_item_id, 'qty', qty)), '[]'::jsonb)
  from (select menu_item_id, sum(qty)::integer as qty from public.order_items
         where order_id = p_order and menu_item_id is not null group by menu_item_id) x;
$$;
revoke all on function app.order_item_counts(uuid) from public, anon, authenticated;

-- Moves an order and writes its history row and event. Caller holds the row lock.
create or replace function app.order_transition(p_order public.orders, p_to text, p_actor jsonb, p_reason text)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
  v_actor_type text := p_actor ->> 'actor_type';
  v_actor_user uuid := case when v_actor_type = 'customer' then null else (select auth.uid()) end;
  v_actor_id uuid := case when v_actor_type = 'customer' then p_order.customer_id else (select auth.uid()) end;
  v_device uuid := (p_actor ->> 'device_id')::uuid;
  v_key text := 'order.' || p_to || ':' || p_order.id;
begin
  update public.orders
     set status = p_to,
         accepted_at = case when p_to = 'preparing' then now() else accepted_at end,
         served_at = case when p_to = 'served' then now() else served_at end,
         paid_at = case when p_to = 'paid' then now() else paid_at end,
         closed_at = case when p_to in ('cancelled', 'voided') then now() else closed_at end,
         close_reason = case when p_to in ('cancelled', 'voided') then p_reason else close_reason end
   where id = p_order.id
  returning * into v_order;
  insert into public.order_status_history (order_id, from_status, to_status, actor_type, actor_user, device_id)
  values (p_order.id, p_order.status, p_to, v_actor_type, v_actor_user, v_device);

  if p_to in ('preparing', 'served') then
    perform app.publish_event('order.status_changed', v_key,
                              jsonb_build_object('order_id', v_order.id, 'customer_id', v_order.customer_id,
                                                 'table_id', v_order.table_id, 'ticket', v_order.ticket,
                                                 'from', p_order.status, 'to', p_to),
                              v_order.restaurant_id, v_order.branch_id, v_actor_type, v_actor_id, v_order.customer_id);
  elsif p_to = 'paid' then
    perform app.publish_event('order.paid', v_key,
                              jsonb_build_object('order_id', v_order.id, 'customer_id', v_order.customer_id,
                                                 'ticket', v_order.ticket, 'total_minor', v_order.total_minor,
                                                 'currency', v_order.currency, 'items', app.order_item_counts(v_order.id)),
                              v_order.restaurant_id, v_order.branch_id, v_actor_type, v_actor_id, v_order.customer_id);
  elsif p_to = 'cancelled' then
    perform app.publish_event('order.cancelled', v_key,
                              jsonb_build_object('order_id', v_order.id, 'customer_id', v_order.customer_id,
                                                 'ticket', v_order.ticket, 'from', p_order.status, 'by', v_actor_type),
                              v_order.restaurant_id, v_order.branch_id, v_actor_type, v_actor_id, v_order.customer_id);
  elsif p_to = 'voided' then
    perform app.publish_event('order.voided', v_key,
                              jsonb_build_object('order_id', v_order.id, 'customer_id', v_order.customer_id,
                                                 'ticket', v_order.ticket, 'total_minor', v_order.total_minor,
                                                 'currency', v_order.currency, 'items', app.order_item_counts(v_order.id)),
                              v_order.restaurant_id, v_order.branch_id, v_actor_type, v_actor_id, v_order.customer_id);
  end if;
  return v_order;
end;
$$;
revoke all on function app.order_transition(public.orders, text, jsonb, text) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Guest side (service role; the server resolves the customer from the httpOnly cookie)
-- -----------------------------------------------------------------------------

-- tables.resolve: what a scanned tag points at, or null (unknown, switched off, page not live).
create or replace function public.order_table_lookup(p_tag text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('table_id', t.id, 'label', t.label, 'restaurant_id', r.id, 'slug', r.slug,
                            'restaurant_name', r.name, 'branch_id', b.id, 'branch_name', b.name,
                            'currency', r.currency, 'time_zone', coalesce(nullif(r.timezone, ''), 'Asia/Karachi'),
                            'open_orders', (select count(*) from public.orders o
                                             where o.table_id = t.id and o.status in ('new', 'preparing', 'served')))
  from public.order_tables t
  join public.restaurant_branches b on b.id = t.branch_id and b.is_active
  join public.restaurants r on r.id = t.restaurant_id and r.status = 'active' and r.is_published
  where t.tag_code = lower(p_tag) and t.active;
$$;
revoke all on function public.order_table_lookup(text) from public, anon, authenticated;
grant execute on function public.order_table_lookup(text) to service_role;

-- orders.place(tableTag, items, clientKey). Names and prices come from the menu now; the order
-- keeps them as a snapshot. A repeated client key returns the first order (double tap).
create or replace function public.order_place(p_tag text, p_customer uuid, p_client_key uuid, p_items jsonb, p_note text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.orders;
  v_table public.order_tables;
  v_restaurant public.restaurants;
  v_tz text;
  v_day date;
  v_ticket integer;
  v_order uuid;
  v_line jsonb;
  v_pos integer := 0;
  v_item record;
  v_variant text;
  v_price bigint;
  v_qty integer;
  v_note text;
  v_currency text;
  v_total bigint := 0;
  v_count integer := 0;
begin
  if p_client_key is null then
    raise exception 'invalid_key' using errcode = '22023';
  end if;
  select * into v_existing from public.orders where client_key = p_client_key;
  if v_existing.id is not null then
    if v_existing.customer_id <> p_customer then
      raise exception 'invalid_key' using errcode = '22023';
    end if;
    return jsonb_build_object('order_id', v_existing.id, 'repeat', true);
  end if;
  if not app.customer_is_live(p_customer) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  select t.* into v_table from public.order_tables t
   where t.tag_code = lower(coalesce(p_tag, '')) and t.active
     and exists (select 1 from public.restaurant_branches b where b.id = t.branch_id and b.is_active)
   for update;
  select * into v_restaurant from public.restaurants r
   where r.id = v_table.restaurant_id and r.status = 'active' and r.is_published;
  if v_table.id is null or v_restaurant.id is null then
    raise exception 'table_not_found' using errcode = 'P0002';
  end if;
  if not app.check_rate_limit('orders:customer:' || p_customer, 6, 600) then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  -- At most 3 open orders per table (default).
  if (select count(*) from public.orders where table_id = v_table.id and status in ('new', 'preparing', 'served')) >= 3 then
    raise exception 'table_busy' using errcode = 'P0001';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'invalid_items' using errcode = '22023';
  end if;
  if p_note is not null and (char_length(btrim(p_note)) not between 1 and 140) then
    raise exception 'invalid_note' using errcode = '22023';
  end if;

  v_tz := coalesce(nullif(v_restaurant.timezone, ''), 'Asia/Karachi');
  v_day := (now() at time zone v_tz)::date;
  perform pg_advisory_xact_lock(hashtextextended('orders:ticket:' || v_table.branch_id || ':' || v_day, 0));
  select coalesce(max(ticket), 0) + 1 into v_ticket from public.orders where branch_id = v_table.branch_id and local_day = v_day;

  insert into public.orders (restaurant_id, branch_id, table_id, customer_id, ticket, local_day, total_minor, currency,
                             note, client_key)
  values (v_restaurant.id, v_table.branch_id, v_table.id, p_customer, v_ticket, v_day, 0, coalesce(v_restaurant.currency, 'PKR'),
          nullif(btrim(p_note), ''), p_client_key)
  returning id into v_order;

  for v_line in select value from jsonb_array_elements(p_items) loop
    v_pos := v_pos + 1;
    v_qty := case when jsonb_typeof(v_line -> 'qty') = 'number' then (v_line ->> 'qty')::integer end;
    v_variant := nullif(btrim(coalesce(v_line ->> 'variant', '')), '');
    v_note := nullif(btrim(coalesce(v_line ->> 'note', '')), '');
    if v_qty is null or v_qty not between 1 and 20 or coalesce(v_line ->> 'menu_item_id', '') !~ '^[0-9a-f-]{36}$'
       or char_length(coalesce(v_note, '')) > 140 then
      raise exception 'invalid_items' using errcode = '22023';
    end if;
    select i.id, i.name, i.price_minor, i.currency, i.variants into v_item
      from public.menu_items i
      join public.menu_categories c on c.id = i.category_id and c.is_visible
     where i.id = (v_line ->> 'menu_item_id')::uuid and i.restaurant_id = v_restaurant.id
       and i.is_visible and i.is_available;
    if v_item.id is null then
      raise exception 'item_unavailable' using errcode = 'P0001', detail = v_line ->> 'menu_item_id';
    end if;
    if jsonb_typeof(v_item.variants) = 'array' and jsonb_array_length(v_item.variants) > 0 then
      select (v ->> 'price_minor')::bigint into v_price from jsonb_array_elements(v_item.variants) v
       where v ->> 'label' = v_variant limit 1;
      if v_price is null then
        raise exception 'item_unavailable' using errcode = 'P0001', detail = v_line ->> 'menu_item_id';
      end if;
    else
      if v_variant is not null then
        raise exception 'item_unavailable' using errcode = 'P0001', detail = v_line ->> 'menu_item_id';
      end if;
      v_price := v_item.price_minor;
    end if;
    v_currency := coalesce(v_currency, v_item.currency);
    if v_item.currency <> v_currency then
      raise exception 'invalid_items' using errcode = '22023';
    end if;
    insert into public.order_items (order_id, menu_item_id, name, variant_label, unit_price_minor, qty, line_total_minor, note, position)
    values (v_order, v_item.id, v_item.name, v_variant, v_price, v_qty, v_price * v_qty, v_note, v_pos);
    v_total := v_total + v_price * v_qty;
    v_count := v_count + v_qty;
    v_price := null;
  end loop;

  update public.orders set total_minor = v_total, currency = v_currency where id = v_order;
  insert into public.order_status_history (order_id, from_status, to_status, actor_type)
  values (v_order, null, 'new', 'customer');
  perform app.publish_event('order.placed', 'order.placed:' || v_order,
                            jsonb_build_object('order_id', v_order, 'customer_id', p_customer, 'table_id', v_table.id,
                                               'ticket', v_ticket, 'total_minor', v_total, 'currency', v_currency,
                                               'item_count', v_count),
                            v_restaurant.id, v_table.branch_id, 'customer', p_customer, p_customer);
  return jsonb_build_object('order_id', v_order, 'repeat', false);
end;
$$;
revoke all on function public.order_place(text, uuid, uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.order_place(text, uuid, uuid, jsonb, text) to service_role;

-- orders.get for the guest who placed it; null for anyone else.
create or replace function public.order_for_customer(p_order uuid, p_customer uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select app.order_json(o) || jsonb_build_object('restaurant_id', r.id, 'restaurant_name', r.name, 'slug', r.slug,
                                                 'tag_code', t.tag_code, 'table_active', t.active)
  from public.orders o
  join public.restaurants r on r.id = o.restaurant_id
  join public.order_tables t on t.id = o.table_id
  where o.id = p_order and o.customer_id = p_customer and app.customer_is_live(p_customer);
$$;
revoke all on function public.order_for_customer(uuid, uuid) from public, anon, authenticated;
grant execute on function public.order_for_customer(uuid, uuid) to service_role;

-- orders.cancel by the guest: only while staff haven't accepted it.
create or replace function public.order_cancel_by_customer(p_order uuid, p_customer uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order and customer_id = p_customer for update;
  if v_order.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if v_order.status = 'cancelled' then
    return 'cancelled';
  end if;
  if v_order.status <> 'new' then
    raise exception 'too_late' using errcode = 'P0001';
  end if;
  perform app.order_transition(v_order, 'cancelled', jsonb_build_object('actor_type', 'customer'), null);
  return 'cancelled';
end;
$$;
revoke all on function public.order_cancel_by_customer(uuid, uuid) from public, anon, authenticated;
grant execute on function public.order_cancel_by_customer(uuid, uuid) to service_role;

-- -----------------------------------------------------------------------------
-- Staff side (authenticated: PIN session on a registered device, or an owner/manager)
-- -----------------------------------------------------------------------------

-- orders.listLive(branchId): open orders plus today's closed ones. A PIN session always gets its
-- device's branch; owners and managers pass one.
create or replace function public.order_live(p_restaurant uuid, p_branch uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor jsonb := app.order_actor(p_restaurant, p_branch, 'orders.handle');
  v_branch uuid := (v_actor ->> 'branch_id')::uuid;
  v_tz text;
  v_day date;
begin
  select coalesce(nullif(r.timezone, ''), 'Asia/Karachi') into v_tz from public.restaurants r where r.id = p_restaurant;
  v_day := (now() at time zone v_tz)::date;
  return jsonb_build_object(
    'branch_id', v_branch,
    'now', now(),
    'can_void', app.can(p_restaurant, 'orders.void'),
    'late_after_seconds', 120,
    'open', coalesce((select jsonb_agg(app.order_json(o) order by o.placed_at)
                        from public.orders o
                       where o.branch_id = v_branch and o.status in ('new', 'preparing', 'served')), '[]'::jsonb),
    'closed', coalesce((select jsonb_agg(app.order_json(o) order by o.updated_at desc)
                          from (select * from public.orders
                                 where branch_id = v_branch and local_day = v_day and status in ('paid', 'cancelled', 'voided')
                                 order by updated_at desc limit 30) o), '[]'::jsonb),
    'today', (select jsonb_build_object('placed', count(*),
                                        'paid', count(*) filter (where status = 'paid'),
                                        'paid_minor', coalesce(sum(total_minor) filter (where status = 'paid'), 0))
                from public.orders where branch_id = v_branch and local_day = v_day));
end;
$$;
revoke all on function public.order_live(uuid, uuid) from public, anon;
grant execute on function public.order_live(uuid, uuid) to authenticated;

-- orders.advance / orders.cancel by staff. Same target twice = no change (double tap).
create or replace function public.order_advance(p_order uuid, p_to text, p_reason text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
  v_actor jsonb;
begin
  select * into v_order from public.orders where id = p_order for update;
  if v_order.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  v_actor := app.order_actor(v_order.restaurant_id, v_order.branch_id, 'orders.handle');
  if v_order.status = p_to then
    return v_order.status;
  end if;
  if not ((v_order.status = 'new' and p_to in ('preparing', 'cancelled'))
          or (v_order.status = 'preparing' and p_to in ('served', 'cancelled'))
          or (v_order.status = 'served' and p_to = 'paid')) then
    raise exception 'invalid_transition' using errcode = 'P0001';
  end if;
  if p_to = 'cancelled' and p_reason is not null and char_length(btrim(p_reason)) not between 1 and 140 then
    raise exception 'invalid_reason' using errcode = '22023';
  end if;
  perform app.order_transition(v_order, p_to, v_actor, nullif(btrim(coalesce(p_reason, '')), ''));
  return p_to;
end;
$$;
revoke all on function public.order_advance(uuid, text, text) from public, anon;
grant execute on function public.order_advance(uuid, text, text) to authenticated;

-- orders.void: owners and managers undo a paid order (Loyalty takes the stamp back). Audited.
create or replace function public.order_void(p_order uuid, p_reason text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
  v_actor jsonb;
begin
  select * into v_order from public.orders where id = p_order for update;
  if v_order.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  v_actor := app.order_actor(v_order.restaurant_id, v_order.branch_id, 'orders.void');
  if v_order.status = 'voided' then
    return 'voided';
  end if;
  if v_order.status <> 'paid' then
    raise exception 'invalid_transition' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(p_reason, ''))) not between 3 and 140 then
    raise exception 'invalid_reason' using errcode = '22023';
  end if;
  perform app.order_transition(v_order, 'voided', v_actor, btrim(p_reason));
  perform app.audit('order.void', 'order', v_order.id, v_order.restaurant_id,
                    jsonb_build_object('ticket', v_order.ticket, 'total_minor', v_order.total_minor));
  return 'voided';
end;
$$;
revoke all on function public.order_void(uuid, text) from public, anon;
grant execute on function public.order_void(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- Tables (owners and managers): tables.list / create / printTags
-- -----------------------------------------------------------------------------
create or replace function public.order_tables_list(p_restaurant uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_limits jsonb;
begin
  if not app.can(p_restaurant, 'orders.tables') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  v_limits := app.current_limits(p_restaurant);
  return jsonb_build_object(
    'used', app.usage_count(p_restaurant, 'tables'),
    'limit', case when jsonb_typeof(v_limits -> 'tables') = 'number' then v_limits -> 'tables' end,
    'branches', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name) order by b.is_default desc, b.created_at)
                            from public.restaurant_branches b
                           where b.restaurant_id = p_restaurant and b.is_active and app.can_access_branch(p_restaurant, b.id)),
                         '[]'::jsonb),
    'tables', coalesce((select jsonb_agg(jsonb_build_object(
                                 'id', t.id, 'branch_id', t.branch_id, 'label', t.label, 'tag_code', t.tag_code,
                                 'active', t.active,
                                 'has_orders', exists (select 1 from public.orders o where o.table_id = t.id),
                                 'open_orders', (select count(*) from public.orders o
                                                  where o.table_id = t.id and o.status in ('new', 'preparing', 'served')))
                               order by t.branch_id, t.created_at)
                          from public.order_tables t
                         where t.restaurant_id = p_restaurant and app.can_access_branch(p_restaurant, t.branch_id)),
                       '[]'::jsonb));
end;
$$;
revoke all on function public.order_tables_list(uuid) from public, anon;
grant execute on function public.order_tables_list(uuid) to authenticated;

create or replace function app.order_table_for_manager(p_table uuid)
returns public.order_tables
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_table public.order_tables;
begin
  select * into v_table from public.order_tables where id = p_table for update;
  if v_table.id is null or not app.can(v_table.restaurant_id, 'orders.tables')
     or not app.can_access_branch(v_table.restaurant_id, v_table.branch_id) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  return v_table;
end;
$$;
revoke all on function app.order_table_for_manager(uuid) from public, anon, authenticated;

create or replace function public.order_table_create(p_restaurant uuid, p_branch uuid, p_label text, p_tag text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not app.can(p_restaurant, 'orders.tables') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.restaurant_branches where id = p_branch and restaurant_id = p_restaurant and is_active)
     or not app.can_access_branch(p_restaurant, p_branch) then
    raise exception 'invalid_branch' using errcode = '22023';
  end if;
  if exists (select 1 from public.order_tables where branch_id = p_branch and lower(label) = lower(btrim(p_label))) then
    raise exception 'label_taken' using errcode = 'P0001';
  end if;
  insert into public.order_tables (restaurant_id, branch_id, label, tag_code)
  values (p_restaurant, p_branch, btrim(p_label), p_tag)
  returning id into v_id;
  perform app.audit('order_table.create', 'order_table', v_id, p_restaurant, jsonb_build_object('label', btrim(p_label)));
  return v_id;
end;
$$;
revoke all on function public.order_table_create(uuid, uuid, text, text) from public, anon;
grant execute on function public.order_table_create(uuid, uuid, text, text) to authenticated;

-- Rename, switch on or off, or give the table a new tag (old stickers stop working).
create or replace function public.order_table_update(p_table uuid, p_label text, p_active boolean, p_new_tag text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_table public.order_tables := app.order_table_for_manager(p_table);
begin
  if p_label is not null and lower(btrim(p_label)) <> lower(v_table.label)
     and exists (select 1 from public.order_tables where branch_id = v_table.branch_id and lower(label) = lower(btrim(p_label))) then
    raise exception 'label_taken' using errcode = 'P0001';
  end if;
  update public.order_tables
     set label = coalesce(btrim(p_label), label),
         active = coalesce(p_active, active),
         tag_code = coalesce(p_new_tag, tag_code)
   where id = p_table;
  perform app.audit('order_table.update', 'order_table', p_table, v_table.restaurant_id,
                    jsonb_build_object('label', p_label, 'active', p_active, 'new_tag', p_new_tag is not null));
end;
$$;
revoke all on function public.order_table_update(uuid, text, boolean, text) from public, anon;
grant execute on function public.order_table_update(uuid, text, boolean, text) to authenticated;

-- Only a table that never had an order can be deleted; otherwise switch it off.
create or replace function public.order_table_delete(p_table uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_table public.order_tables := app.order_table_for_manager(p_table);
begin
  if exists (select 1 from public.orders where table_id = p_table) then
    raise exception 'has_orders' using errcode = 'P0001';
  end if;
  delete from public.order_tables where id = p_table;
  perform app.audit('order_table.delete', 'order_table', p_table, v_table.restaurant_id,
                    jsonb_build_object('label', v_table.label));
end;
$$;
revoke all on function public.order_table_delete(uuid) from public, anon;
grant execute on function public.order_table_delete(uuid) to authenticated;

-- Notification engine read API: what a push about this order shows (service role).
create or replace function public.order_summary(p_order uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('order_id', o.id, 'ticket', o.ticket, 'status', o.status, 'table', t.label,
                            'total_minor', o.total_minor, 'currency', o.currency,
                            'item_count', (select coalesce(sum(qty), 0) from public.order_items i where i.order_id = o.id),
                            'restaurant_id', r.id, 'restaurant_name', r.name, 'branch_id', o.branch_id,
                            'time_zone', coalesce(nullif(r.timezone, ''), 'Asia/Karachi'))
  from public.orders o
  join public.order_tables t on t.id = o.table_id
  join public.restaurants r on r.id = o.restaurant_id
  where o.id = p_order;
$$;
revoke all on function public.order_summary(uuid) from public, anon, authenticated;
grant execute on function public.order_summary(uuid) to service_role;

-- customer.merged: orders move to the surviving profile (idempotent: a second run moves nothing).
create or replace function public.order_on_customer_merged(p_from uuid, p_into uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.orders set customer_id = p_into where customer_id = p_from;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.order_on_customer_merged(uuid, uuid) from public, anon, authenticated;
grant execute on function public.order_on_customer_merged(uuid, uuid) to service_role;

-- -----------------------------------------------------------------------------
-- Identity read API: a branch's registered, unrevoked devices (for order alerts).
-- -----------------------------------------------------------------------------
create or replace function public.identity_branch_devices(p_branch uuid)
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(d.id), '{}') from public.devices d where d.branch_id = p_branch and d.revoked_at is null;
$$;
revoke all on function public.identity_branch_devices(uuid) from public, anon, authenticated;
grant execute on function public.identity_branch_devices(uuid) to service_role;

-- A device credential (cookie) check: the device id if valid, else null.
create or replace function public.identity_device_check(p_device uuid, p_secret_hash text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select d.id from public.devices d
   where d.id = p_device and d.secret_hash = p_secret_hash and d.revoked_at is null;
$$;
revoke all on function public.identity_device_check(uuid, text) from public, anon, authenticated;
grant execute on function public.identity_device_check(uuid, text) to service_role;

-- -----------------------------------------------------------------------------
-- Loyalty: one stamp per paid order; a void takes it back (new ledger kind).
-- -----------------------------------------------------------------------------
alter table public.loyalty_transactions drop constraint loyalty_transactions_kind_check;
alter table public.loyalty_transactions add constraint loyalty_transactions_kind_check
  check (kind in ('stamp_earned', 'reward_issued', 'reward_redeemed', 'reward_expired', 'stamps_expired',
                  'merged_in', 'merged_out', 'stamp_reversed'));

create or replace function public.loyalty_card_ledger_stamps(p_card uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(amount), 0)::integer from public.loyalty_transactions
  where card_id = p_card and kind in ('stamp_earned', 'reward_issued', 'stamps_expired', 'merged_in', 'merged_out', 'stamp_reversed');
$$;

-- order.paid → stamp (card created if needed). Same branch, cooldown and daily-cap rules as the
-- counter; a blocked stamp is simply not given. Returns the outcome (for tests and logs).
create or replace function public.loyalty_on_order_paid(p_customer uuid, p_restaurant uuid, p_branch uuid, p_order uuid,
                                                        p_actor uuid, p_event uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_program public.loyalty_programs;
  v_card public.loyalty_cards;
  v_key text := 'order:' || p_order;
  v_block text;
begin
  if exists (select 1 from public.loyalty_transactions where idempotency_key = v_key) then
    return 'repeat';
  end if;
  if not app.customer_is_live(p_customer) then
    return 'no_customer';
  end if;
  select * into v_program from public.loyalty_programs
   where restaurant_id = p_restaurant and kind = 'stamp_card' and status = 'active';
  if v_program.id is null then
    return 'no_program';
  end if;
  insert into public.loyalty_cards (restaurant_id, program_id, customer_id)
  values (p_restaurant, v_program.id, p_customer)
  on conflict (program_id, customer_id) where status = 'active' do nothing;
  select * into v_card from public.loyalty_cards
   where program_id = v_program.id and customer_id = p_customer and status = 'active' for update;
  v_block := app.loyalty_stamp_block(v_card, v_program, p_branch);
  if v_block is not null then
    return v_block;
  end if;
  update public.loyalty_cards set stamps = stamps + 1, last_stamp_at = now() where id = v_card.id returning * into v_card;
  insert into public.loyalty_transactions (restaurant_id, program_id, program_version, customer_id, card_id, kind, amount,
                                           stamps_after, actor_type, actor_user, branch_id, source_event_id, idempotency_key)
  values (p_restaurant, v_program.id, v_program.version, p_customer, v_card.id, 'stamp_earned', 1, v_card.stamps,
          'staff', p_actor, p_branch, p_event, v_key);
  perform app.publish_event('stamp.earned', 'stamp.earned:' || v_key,
                            jsonb_build_object('card_id', v_card.id, 'customer_id', p_customer, 'program_id', v_program.id,
                                               'stamps', v_card.stamps, 'order_id', p_order),
                            p_restaurant, p_branch, 'staff', p_actor, p_customer);
  perform app.loyalty_settle_card(v_card.id, v_key, 'staff', p_actor, null, p_branch, p_event);
  perform app.loyalty_grant_profile_perk(p_customer, p_restaurant, p_event);
  return 'stamped';
end;
$$;
revoke all on function public.loyalty_on_order_paid(uuid, uuid, uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.loyalty_on_order_paid(uuid, uuid, uuid, uuid, uuid, uuid) to service_role;

-- order.voided → the order's stamp comes off the card (never below 0; issued rewards stay).
create or replace function public.loyalty_on_order_voided(p_order uuid, p_event uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_stamp public.loyalty_transactions;
  v_card public.loyalty_cards;
  v_key text := 'order:' || p_order || ':void';
  v_amount integer;
begin
  select * into v_stamp from public.loyalty_transactions where idempotency_key = 'order:' || p_order;
  if v_stamp.id is null then
    return 'no_stamp';
  end if;
  if exists (select 1 from public.loyalty_transactions where idempotency_key = v_key) then
    return 'repeat';
  end if;
  select * into v_card from public.loyalty_cards where id = v_stamp.card_id for update;
  v_amount := case when v_card.stamps > 0 then -1 else 0 end;
  update public.loyalty_cards set stamps = stamps + v_amount where id = v_card.id returning * into v_card;
  insert into public.loyalty_transactions (restaurant_id, program_id, program_version, customer_id, card_id, kind, amount,
                                           stamps_after, actor_type, branch_id, source_event_id, idempotency_key)
  values (v_stamp.restaurant_id, v_stamp.program_id, v_stamp.program_version, v_stamp.customer_id, v_card.id,
          'stamp_reversed', v_amount, v_card.stamps, 'system', v_stamp.branch_id, p_event, v_key);
  return 'reversed';
end;
$$;
revoke all on function public.loyalty_on_order_voided(uuid, uuid) from public, anon, authenticated;
grant execute on function public.loyalty_on_order_voided(uuid, uuid) to service_role;

-- -----------------------------------------------------------------------------
-- Notifications: counter devices get order alerts; guests get order status pushes.
-- -----------------------------------------------------------------------------
alter table public.push_subscriptions alter column customer_id drop not null;
alter table public.push_subscriptions
  add column device_id uuid references public.devices (id) on delete cascade;
alter table public.push_subscriptions
  add constraint push_subscriptions_owner_check check ((customer_id is null) <> (device_id is null));
create index push_subscriptions_device_idx on public.push_subscriptions (device_id) where revoked_at is null;

alter table public.notification_rules drop constraint notification_rules_recipient_check;
alter table public.notification_rules add constraint notification_rules_recipient_check
  check (recipient in ('customer', 'owners', 'actor', 'devices'));
alter table public.notifications drop constraint notifications_recipient_kind_check;
alter table public.notifications add constraint notifications_recipient_kind_check
  check (recipient_kind in ('customer', 'user', 'branch'));

-- Same as 20261216170000; a browser that was a counter device before becomes the guest's.
create or replace function public.push_subscribe(p_customer uuid, p_endpoint text, p_p256dh text, p_auth text, p_platform text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.push_subscriptions (customer_id, endpoint, p256dh, auth, platform)
  values (p_customer, p_endpoint, p_p256dh, p_auth, coalesce(p_platform, 'other'))
  on conflict (endpoint) do update
     set customer_id = excluded.customer_id, device_id = null, p256dh = excluded.p256dh, auth = excluded.auth,
         platform = excluded.platform, revoked_at = null
  returning id into v_id;
  -- At most 10 browsers per guest: the oldest drop off.
  update public.push_subscriptions set revoked_at = now()
   where customer_id = p_customer and revoked_at is null and id in (
     select id from public.push_subscriptions where customer_id = p_customer and revoked_at is null
      order by created_at desc offset 10);
  return v_id;
end;
$$;

create or replace function public.push_subscribe_device(p_device uuid, p_endpoint text, p_p256dh text, p_auth text, p_platform text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.push_subscriptions (device_id, endpoint, p256dh, auth, platform)
  values (p_device, p_endpoint, p_p256dh, p_auth, coalesce(p_platform, 'other'))
  on conflict (endpoint) do update
     set device_id = excluded.device_id, customer_id = null, p256dh = excluded.p256dh, auth = excluded.auth,
         platform = excluded.platform, revoked_at = null
  returning id into v_id;
  -- One browser per device.
  update public.push_subscriptions set revoked_at = now()
   where device_id = p_device and revoked_at is null and id <> v_id;
  return v_id;
end;
$$;
revoke all on function public.push_subscribe_device(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.push_subscribe_device(uuid, text, text, text, text) to service_role;

create or replace function public.push_unsubscribe_device(p_device uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.push_subscriptions set revoked_at = now() where device_id = p_device and revoked_at is null;
$$;
revoke all on function public.push_unsubscribe_device(uuid) from public, anon, authenticated;
grant execute on function public.push_unsubscribe_device(uuid) to service_role;

create or replace function public.push_device_targets(p_devices uuid[])
returns table (id uuid, endpoint text, p256dh text, auth text)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.endpoint, s.p256dh, s.auth from public.push_subscriptions s
   where s.device_id = any (p_devices) and s.revoked_at is null;
$$;
revoke all on function public.push_device_targets(uuid[]) from public, anon, authenticated;
grant execute on function public.push_device_targets(uuid[]) to service_role;

insert into public.notification_templates (key, channel, locale, title, body) values
  ('order_new', 'push', 'en', 'New order #{{ticket}} · {{table}}', '{{items}} items · {{total}}. Tap to open the orders.'),
  ('order_preparing', 'push', 'en', '{{restaurant}}', 'Your order #{{ticket}} is being prepared.'),
  ('order_served', 'push', 'en', '{{restaurant}}', 'Your order #{{ticket}} is on its way.'),
  ('order_cancelled', 'push', 'en', '{{restaurant}}', 'Your order #{{ticket}} was cancelled. Please ask the staff.')
on conflict do nothing;

insert into public.notification_rules (restaurant_id, rule_key, event_type, template_key, channel, recipient, class,
                                       conditions, priority, owner_can_toggle) values
  (null, 'order_placed', 'order.placed', 'order_new', 'push', 'devices', 'transactional', '{}', 10, false),
  (null, 'order_preparing', 'order.status_changed', 'order_preparing', 'push', 'customer', 'transactional',
   '{"kinds": ["preparing"]}', 10, false),
  (null, 'order_served', 'order.status_changed', 'order_served', 'push', 'customer', 'transactional',
   '{"kinds": ["served"]}', 10, false),
  (null, 'order_cancelled', 'order.cancelled', 'order_cancelled', 'push', 'customer', 'transactional',
   '{"kinds": ["staff", "user"]}', 10, false)
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- Analytics: order numbers (paid orders and revenue; a void counts on the day of the void).
-- -----------------------------------------------------------------------------
alter table public.analytics_daily
  add column orders_placed integer not null default 0 check (orders_placed >= 0),
  add column orders_paid integer not null default 0,
  add column revenue_paid_minor bigint not null default 0;

create table public.analytics_item_daily (
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  branch_id     uuid references public.restaurant_branches (id) on delete cascade,
  day           date not null,
  menu_item_id  uuid not null,
  qty           integer not null,
  orders        integer not null
);
create unique index analytics_item_daily_uidx on public.analytics_item_daily (restaurant_id, branch_id, day, menu_item_id) nulls not distinct;
create index analytics_item_daily_day_idx on public.analytics_item_daily (restaurant_id, day);
alter table public.analytics_item_daily enable row level security;
revoke all on public.analytics_item_daily from public, anon, authenticated;

-- Same as 20261216180000 plus order.placed as a guest-day and the order columns.
create or replace function public.analytics_recompute_day(p_restaurant uuid, p_day date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tz text;
  v_start timestamptz;
  v_end timestamptz;
begin
  select coalesce(nullif(r.timezone, ''), 'Asia/Karachi') into v_tz from public.restaurants r where r.id = p_restaurant;
  if v_tz is null or p_day is null then
    return;
  end if;
  v_start := p_day::timestamp at time zone v_tz;
  v_end := (p_day + 1)::timestamp at time zone v_tz;
  perform pg_advisory_xact_lock(hashtextextended('analytics:' || p_restaurant::text, 0));

  -- Guest-days: a page/card open, a stamp or an order. Branch = the first event of the day that has one.
  create temporary table if not exists pg_temp.analytics_guest_day (
    customer_id uuid primary key, first_at timestamptz, branch_id uuid) on commit drop;
  truncate pg_temp.analytics_guest_day;
  insert into pg_temp.analytics_guest_day (customer_id, first_at, branch_id)
  select g.customer_id, g.first_at,
         (select e2.branch_id from public.events e2
           where e2.restaurant_id = p_restaurant and e2.occurred_at >= v_start and e2.occurred_at < v_end
             and e2.type in ('visit.recorded', 'stamp.earned', 'order.placed') and e2.branch_id is not null
             and (e2.payload ->> 'customer_id')::uuid = g.customer_id
           order by e2.occurred_at limit 1)
  from (
    select (e.payload ->> 'customer_id')::uuid as customer_id, min(e.occurred_at) as first_at
      from public.events e
     where e.restaurant_id = p_restaurant and e.occurred_at >= v_start and e.occurred_at < v_end
       and e.type in ('visit.recorded', 'stamp.earned', 'order.placed')
       and e.payload ->> 'customer_id' ~ '^[0-9a-f-]{36}$'
     group by 1
  ) g
  where exists (select 1 from public.customers c where c.id = g.customer_id);

  insert into public.analytics_customer_stats (customer_id, restaurant_id, first_seen, last_seen)
  select customer_id, p_restaurant, first_at, first_at from pg_temp.analytics_guest_day
  on conflict (customer_id, restaurant_id) do update
     set first_seen = least(public.analytics_customer_stats.first_seen, excluded.first_seen),
         last_seen = greatest(public.analytics_customer_stats.last_seen, excluded.last_seen);

  delete from public.analytics_daily where restaurant_id = p_restaurant and day = p_day;
  delete from public.analytics_hourly where restaurant_id = p_restaurant and day = p_day;
  delete from public.analytics_item_daily where restaurant_id = p_restaurant and day = p_day;

  insert into public.analytics_daily (restaurant_id, branch_id, day, visits, new_customers, returning_customers,
                                      stamps_earned, rewards_issued, rewards_redeemed, cards_completed,
                                      orders_placed, orders_paid, revenue_paid_minor)
  select p_restaurant, k.branch_id, p_day,
         coalesce(v.visits, 0), coalesce(v.new_customers, 0), coalesce(v.visits, 0) - coalesce(v.new_customers, 0),
         coalesce(l.stamps, 0), coalesce(l.issued, 0), coalesce(l.redeemed, 0), coalesce(l.completed, 0),
         coalesce(l.placed, 0), coalesce(l.paid, 0) - coalesce(l.voided, 0), coalesce(l.revenue, 0)
  from (
    select branch_id from pg_temp.analytics_guest_day
    union
    select e.branch_id from public.events e
     where e.restaurant_id = p_restaurant and e.occurred_at >= v_start and e.occurred_at < v_end
       and e.type in ('stamp.earned', 'reward.issued', 'reward.redeemed', 'card.completed',
                      'order.placed', 'order.paid', 'order.voided')
  ) k
  left join (
    select d.branch_id, count(*)::integer as visits,
           count(*) filter (where s.first_seen >= v_start and s.first_seen < v_end)::integer as new_customers
      from pg_temp.analytics_guest_day d
      join public.analytics_customer_stats s on s.customer_id = d.customer_id and s.restaurant_id = p_restaurant
     group by d.branch_id
  ) v on v.branch_id is not distinct from k.branch_id
  left join (
    select e.branch_id,
           count(*) filter (where e.type = 'stamp.earned')::integer as stamps,
           count(*) filter (where e.type = 'reward.issued')::integer as issued,
           count(*) filter (where e.type = 'reward.redeemed')::integer as redeemed,
           count(*) filter (where e.type = 'card.completed')::integer as completed,
           count(*) filter (where e.type = 'order.placed')::integer as placed,
           count(*) filter (where e.type = 'order.paid')::integer as paid,
           count(*) filter (where e.type = 'order.voided')::integer as voided,
           coalesce(sum(case e.type when 'order.paid' then (e.payload ->> 'total_minor')::bigint
                                    when 'order.voided' then -(e.payload ->> 'total_minor')::bigint end), 0)::bigint as revenue
      from public.events e
     where e.restaurant_id = p_restaurant and e.occurred_at >= v_start and e.occurred_at < v_end
       and e.type in ('stamp.earned', 'reward.issued', 'reward.redeemed', 'card.completed',
                      'order.placed', 'order.paid', 'order.voided')
     group by e.branch_id
  ) l on l.branch_id is not distinct from k.branch_id
  where exists (select 1 from public.restaurant_branches b where b.id = k.branch_id) or k.branch_id is null;

  insert into public.analytics_hourly (restaurant_id, branch_id, day, hour, visits)
  select p_restaurant, d.branch_id, p_day, extract(hour from d.first_at at time zone v_tz)::smallint, count(*)::integer
    from pg_temp.analytics_guest_day d
   where d.branch_id is null or exists (select 1 from public.restaurant_branches b where b.id = d.branch_id)
   group by d.branch_id, 4;

  insert into public.analytics_item_daily (restaurant_id, branch_id, day, menu_item_id, qty, orders)
  select p_restaurant, x.branch_id, p_day, x.menu_item_id, sum(x.qty)::integer, sum(x.orders)::integer
    from (
      select e.branch_id, (i ->> 'menu_item_id')::uuid as menu_item_id,
             case e.type when 'order.paid' then 1 else -1 end * (i ->> 'qty')::integer as qty,
             case e.type when 'order.paid' then 1 else -1 end as orders
        from public.events e, jsonb_array_elements(coalesce(e.payload -> 'items', '[]'::jsonb)) i
       where e.restaurant_id = p_restaurant and e.occurred_at >= v_start and e.occurred_at < v_end
         and e.type in ('order.paid', 'order.voided') and i ->> 'menu_item_id' ~ '^[0-9a-f-]{36}$'
    ) x
   where x.branch_id is null or exists (select 1 from public.restaurant_branches b where b.id = x.branch_id)
   group by x.branch_id, x.menu_item_id;
end;
$$;
revoke all on function public.analytics_recompute_day(uuid, date) from public, anon, authenticated;

-- Dashboard read for orders (owners and managers; managers limited to their branches).
-- Top items carry the menu's current name (a removed item shows as such).
create or replace function public.analytics_order_summary(p_restaurant uuid, p_from date, p_to date, p_branch uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role public.member_role;
  v_member uuid;
  v_allowed uuid[];
  v_tz text;
  v_today date;
begin
  select m.role, m.id into v_role, v_member from public.restaurant_members m
   where m.restaurant_id = p_restaurant and m.user_id = v_uid and m.status = 'active';
  if v_role is null or v_role not in ('owner', 'manager') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 366 then
    raise exception 'invalid_range' using errcode = '22023';
  end if;
  if v_role = 'manager' then
    select array_agg(mb.branch_id) into v_allowed from public.member_branches mb where mb.member_id = v_member;
  end if;
  if p_branch is not null and (
       not exists (select 1 from public.restaurant_branches b where b.id = p_branch and b.restaurant_id = p_restaurant)
       or (v_allowed is not null and not p_branch = any (v_allowed))) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  select coalesce(nullif(r.timezone, ''), 'Asia/Karachi') into v_tz from public.restaurants r where r.id = p_restaurant;
  v_today := (now() at time zone v_tz)::date;

  return (
    with scope as (
      select * from public.analytics_daily d
       where d.restaurant_id = p_restaurant
         and (p_branch is null or d.branch_id = p_branch)
         and (v_allowed is null or d.branch_id = any (v_allowed))
    ), items as (
      select i.menu_item_id, sum(i.qty)::integer as qty, sum(i.orders)::integer as orders
        from public.analytics_item_daily i
       where i.restaurant_id = p_restaurant and i.day between p_from and p_to
         and (p_branch is null or i.branch_id = p_branch)
         and (v_allowed is null or i.branch_id = any (v_allowed))
       group by i.menu_item_id
      having sum(i.qty) > 0
    )
    select jsonb_build_object(
      'currency', (select r.currency from public.restaurants r where r.id = p_restaurant),
      'totals', (select jsonb_build_object('orders_placed', coalesce(sum(orders_placed), 0),
                                           'orders_paid', coalesce(sum(orders_paid), 0),
                                           'revenue_paid_minor', coalesce(sum(revenue_paid_minor), 0))
                   from scope where day between p_from and p_to),
      'today', (select jsonb_build_object('orders_placed', coalesce(sum(orders_placed), 0),
                                          'orders_paid', coalesce(sum(orders_paid), 0),
                                          'revenue_paid_minor', coalesce(sum(revenue_paid_minor), 0))
                  from scope where day = v_today),
      'series', (select jsonb_agg(jsonb_build_object('day', g.day, 'orders', coalesce(s.orders, 0),
                                                     'revenue_minor', coalesce(s.revenue, 0)) order by g.day)
                   from generate_series(p_from, p_to, interval '1 day') g(day)
                   left join (select day, sum(orders_paid)::integer as orders, sum(revenue_paid_minor)::bigint as revenue
                                from scope group by day) s on s.day = g.day::date),
      'top_items', coalesce((select jsonb_agg(jsonb_build_object('menu_item_id', t.menu_item_id, 'name', mi.name,
                                                                 'qty', t.qty, 'orders', t.orders)
                                              order by t.qty desc, t.orders desc)
                               from (select * from items order by qty desc, orders desc limit 5) t
                               left join public.menu_items mi on mi.id = t.menu_item_id and mi.restaurant_id = p_restaurant),
                            '[]'::jsonb)));
end;
$$;
revoke all on function public.analytics_order_summary(uuid, date, date, uuid) from public, anon;
grant execute on function public.analytics_order_summary(uuid, date, date, uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Subscriptions (handlers registered in code; inactive rows would skip them)
-- -----------------------------------------------------------------------------
insert into public.event_subscriptions (event_type, handler, active) values
  ('customer.merged', 'order.onCustomerMerged', true),
  ('order.paid', 'loyalty.onOrderPaid', true),
  ('order.voided', 'loyalty.onOrderVoided', true),
  ('order.placed', 'notification.onOrderPlaced', true),
  ('order.status_changed', 'notification.onOrderStatusChanged', true),
  ('order.cancelled', 'notification.onOrderCancelled', true),
  ('order.placed', 'analytics.onOrderPlaced', true),
  ('order.paid', 'analytics.onOrderPaid', true),
  ('order.voided', 'analytics.onOrderVoided', true)
on conflict do nothing;
