-- =============================================================================
-- Mooko — Phase 4: digital menu
-- menus → menu_categories → menu_items. Money in integer minor units.
-- Composite FKs keep every child inside its restaurant.
-- =============================================================================

create table public.menus (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  name           text not null default 'Menu' check (char_length(name) between 1 and 60),
  is_active      boolean not null default true,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (id, restaurant_id)
);
create index menus_restaurant_idx on public.menus (restaurant_id, sort_order);
create trigger menus_updated_at before update on public.menus
  for each row execute function app.set_updated_at();

create table public.menu_categories (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  menu_id        uuid not null,
  name           text not null check (char_length(name) between 1 and 60),
  description    text check (char_length(description) <= 300),
  sort_order     integer not null default 0,
  is_visible     boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (id, restaurant_id),
  foreign key (menu_id, restaurant_id) references public.menus (id, restaurant_id) on delete cascade
);
create index menu_categories_menu_idx on public.menu_categories (menu_id, sort_order);
create index menu_categories_menu_restaurant_idx on public.menu_categories (menu_id, restaurant_id);
create index menu_categories_restaurant_idx on public.menu_categories (restaurant_id);
create trigger menu_categories_updated_at before update on public.menu_categories
  for each row execute function app.set_updated_at();

create table public.menu_items (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  category_id    uuid not null,
  name           text not null check (char_length(name) between 1 and 80),
  description    text check (char_length(description) <= 500),
  image_url      text check (image_url ~ '^https://'),
  price_minor    bigint not null check (price_minor >= 0 and price_minor <= 100000000000),
  currency       char(3) not null default 'PKR',
  is_available   boolean not null default true,
  is_visible     boolean not null default true,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  foreign key (category_id, restaurant_id) references public.menu_categories (id, restaurant_id) on delete cascade
);
create index menu_items_category_idx on public.menu_items (category_id, sort_order);
create index menu_items_category_restaurant_idx on public.menu_items (category_id, restaurant_id);
create index menu_items_restaurant_idx on public.menu_items (restaurant_id);
create trigger menu_items_updated_at before update on public.menu_items
  for each row execute function app.set_updated_at();

-- -----------------------------------------------------------------------------
-- Privileges + RLS
-- -----------------------------------------------------------------------------
alter table public.menus enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;

revoke all on public.menus, public.menu_categories, public.menu_items from anon, authenticated;
grant select on public.menus, public.menu_categories, public.menu_items to anon;
grant select, insert, delete on public.menus, public.menu_categories, public.menu_items to authenticated;
grant update (name, is_active, sort_order) on public.menus to authenticated;
grant update (name, description, sort_order, is_visible) on public.menu_categories to authenticated;
grant update (category_id, name, description, image_url, price_minor, currency, is_available, is_visible, sort_order)
  on public.menu_items to authenticated;

-- menus
create policy menus_select_anon on public.menus for select to anon
  using (is_active and (select app.is_public_restaurant(restaurant_id)));
create policy menus_select on public.menus for select to authenticated
  using (
    restaurant_id in (select app.my_restaurant_ids())
    or (select app.is_super_admin())
    or (is_active and app.is_public_restaurant(restaurant_id))
  );
create policy menus_insert on public.menus for insert to authenticated
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));
create policy menus_update on public.menus for update to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')))
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));
create policy menus_delete on public.menus for delete to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));

-- categories
create policy menu_categories_select_anon on public.menu_categories for select to anon
  using (is_visible and (select app.is_public_restaurant(restaurant_id)));
create policy menu_categories_select on public.menu_categories for select to authenticated
  using (
    restaurant_id in (select app.my_restaurant_ids())
    or (select app.is_super_admin())
    or (is_visible and app.is_public_restaurant(restaurant_id))
  );
create policy menu_categories_insert on public.menu_categories for insert to authenticated
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));
create policy menu_categories_update on public.menu_categories for update to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')))
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));
create policy menu_categories_delete on public.menu_categories for delete to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));

-- items
create policy menu_items_select_anon on public.menu_items for select to anon
  using (is_visible and (select app.is_public_restaurant(restaurant_id)));
create policy menu_items_select on public.menu_items for select to authenticated
  using (
    restaurant_id in (select app.my_restaurant_ids())
    or (select app.is_super_admin())
    or (is_visible and app.is_public_restaurant(restaurant_id))
  );
create policy menu_items_insert on public.menu_items for insert to authenticated
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));
create policy menu_items_update on public.menu_items for update to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')))
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));
create policy menu_items_delete on public.menu_items for delete to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));

-- -----------------------------------------------------------------------------
-- Reordering: one statement, SECURITY INVOKER (RLS + column grants still apply).
-- Rows not owned by the caller are silently untouched; the count is returned so
-- the server can detect a mismatch.
-- -----------------------------------------------------------------------------
create function public.reorder_menu_categories(p_menu uuid, p_ids uuid[])
returns integer
language sql
security invoker
set search_path = ''
as $$
  with updated as (
    update public.menu_categories c
    set sort_order = o.ord::integer
    from unnest(p_ids) with ordinality as o(id, ord)
    where c.id = o.id and c.menu_id = p_menu
    returning c.id
  )
  select count(*)::integer from updated;
$$;

create function public.reorder_menu_items(p_category uuid, p_ids uuid[])
returns integer
language sql
security invoker
set search_path = ''
as $$
  with updated as (
    update public.menu_items i
    set sort_order = o.ord::integer
    from unnest(p_ids) with ordinality as o(id, ord)
    where i.id = o.id and i.category_id = p_category
    returning i.id
  )
  select count(*)::integer from updated;
$$;

revoke execute on function public.reorder_menu_categories(uuid, uuid[]), public.reorder_menu_items(uuid, uuid[])
  from public, anon;
grant execute on function public.reorder_menu_categories(uuid, uuid[]), public.reorder_menu_items(uuid, uuid[])
  to authenticated;
