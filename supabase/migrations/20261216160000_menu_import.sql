-- =============================================================================
-- Menu scan import (owner request 2026-12-16; docs/menu-import.md). Additive.
-- Owners and managers photograph or upload their menu; an AI reads it; they review the draft and
-- add it to their menu. ADD ONLY (owner decision): nothing existing is changed or deleted.
-- Prices arrive as bigint minor units, like every other menu write. The plan-limit trigger on
-- menu_items applies as usual, so an import never goes past the plan.
-- =============================================================================

-- Usage log: one row per scan started. Drives the daily scan limit (protects the AI bill).
create table public.menu_import_runs (
  id            uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  user_id       uuid references auth.users (id) on delete set null,
  status        text not null default 'started' check (status in ('started', 'ok', 'error')),
  pages         smallint not null default 0 check (pages between 0 and 20),
  items_found   integer not null default 0 check (items_found between 0 and 10000),
  error_code    text check (char_length(error_code) <= 40),
  created_at    timestamptz not null default now(),
  finished_at   timestamptz
);
create index menu_import_runs_restaurant_created_idx on public.menu_import_runs (restaurant_id, created_at desc);
alter table public.menu_import_runs enable row level security;
-- No grants: RPCs only.
revoke all on public.menu_import_runs from public, anon, authenticated;

-- Starts a scan: owner or manager only, at most p_daily_limit scans per restaurant per 24 h.
create or replace function public.menu_import_start(p_restaurant uuid, p_daily_limit integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not app.has_role(p_restaurant, array['owner', 'manager']::public.member_role[]) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_daily_limit is null or p_daily_limit not between 1 and 100 then
    raise exception 'invalid_limit' using errcode = '22023';
  end if;
  -- Serialise concurrent starts for one restaurant so the limit can't be raced.
  perform pg_advisory_xact_lock(hashtextextended('menu_import:' || p_restaurant::text, 0));
  if (select count(*) from public.menu_import_runs
      where restaurant_id = p_restaurant and created_at > now() - interval '24 hours') >= p_daily_limit then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  insert into public.menu_import_runs (restaurant_id, user_id) values (p_restaurant, auth.uid())
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.menu_import_start(uuid, integer) from public, anon;
grant execute on function public.menu_import_start(uuid, integer) to authenticated;

-- Records how a scan ended. Only the user who started it, once.
create or replace function public.menu_import_finish(p_run uuid, p_status text, p_pages integer, p_items integer, p_error text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_status not in ('ok', 'error') then
    raise exception 'invalid_status' using errcode = '22023';
  end if;
  update public.menu_import_runs
     set status = p_status, pages = least(greatest(coalesce(p_pages, 0), 0), 20),
         items_found = least(greatest(coalesce(p_items, 0), 0), 10000),
         error_code = nullif(left(p_error, 40), ''), finished_at = now()
   where id = p_run and user_id = auth.uid() and status = 'started';
end;
$$;
revoke all on function public.menu_import_finish(uuid, text, integer, integer, text) from public, anon;
grant execute on function public.menu_import_finish(uuid, text, integer, integer, text) to authenticated;

-- Adds a reviewed menu in one transaction. p_menu:
--   {"categories": [{"name": text, "items": [{"name", "description", "price_minor", "variants": [{"label", "price_minor"}], "tags": [...]}]}]}
-- Categories with the same name (case-insensitive) in the restaurant's first menu are reused; the
-- rest are added at the end. Items go at the end of their category, available and visible.
-- Caps match the menu editor (50 categories, 500 items per menu). Table checks validate names,
-- prices, sizes and tags; any failure rolls the whole import back.
create or replace function public.menu_import_apply(p_restaurant uuid, p_menu jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_menu        uuid;
  v_currency    char(3);
  v_cat         jsonb;
  v_item        jsonb;
  v_cat_id      uuid;
  v_cat_order   integer;
  v_item_order  integer;
  v_new_cats    integer := 0;
  v_new_items   integer := 0;
  v_name        text;
  v_variants    jsonb;
  v_price       bigint;
begin
  if not app.has_role(p_restaurant, array['owner', 'manager']::public.member_role[]) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if jsonb_typeof(p_menu -> 'categories') is distinct from 'array'
     or jsonb_array_length(p_menu -> 'categories') = 0 then
    raise exception 'empty_menu' using errcode = '22023';
  end if;

  select currency into v_currency from public.restaurants where id = p_restaurant;

  select id into v_menu from public.menus where restaurant_id = p_restaurant order by sort_order, created_at limit 1;
  if v_menu is null then
    insert into public.menus (restaurant_id, name) values (p_restaurant, 'Menu') returning id into v_menu;
  end if;

  select coalesce(max(sort_order), -1) + 1 into v_cat_order from public.menu_categories where menu_id = v_menu;

  for v_cat in select * from jsonb_array_elements(p_menu -> 'categories') loop
    if jsonb_typeof(v_cat -> 'items') is distinct from 'array' or jsonb_array_length(v_cat -> 'items') = 0 then
      continue;
    end if;
    v_name := btrim(v_cat ->> 'name');
    if v_name is null or v_name = '' then
      raise exception 'invalid_category' using errcode = '22023';
    end if;

    v_cat_id := null;
    select id into v_cat_id from public.menu_categories
     where menu_id = v_menu and lower(btrim(name)) = lower(v_name)
     order by sort_order limit 1;
    if v_cat_id is null then
      insert into public.menu_categories (restaurant_id, menu_id, name, sort_order)
      values (p_restaurant, v_menu, v_name, v_cat_order)
      returning id into v_cat_id;
      v_cat_order := v_cat_order + 1;
      v_new_cats := v_new_cats + 1;
    end if;

    select coalesce(max(sort_order), -1) + 1 into v_item_order from public.menu_items where category_id = v_cat_id;

    for v_item in select * from jsonb_array_elements(v_cat -> 'items') loop
      v_variants := coalesce(v_item -> 'variants', '[]'::jsonb);
      if jsonb_typeof(v_item -> 'price_minor') is distinct from 'number' or (v_item ->> 'price_minor') !~ '^[0-9]{1,12}$' then
        raise exception 'invalid_price' using errcode = '22023';
      end if;
      v_price := (v_item ->> 'price_minor')::bigint;
      insert into public.menu_items
        (restaurant_id, category_id, name, description, price_minor, currency, variants, tags, sort_order)
      values (
        p_restaurant, v_cat_id, btrim(v_item ->> 'name'), nullif(btrim(v_item ->> 'description'), ''),
        v_price, coalesce(v_currency, 'PKR'), v_variants,
        coalesce(array(select jsonb_array_elements_text(coalesce(v_item -> 'tags', '[]'::jsonb))), '{}'),
        v_item_order
      );
      v_item_order := v_item_order + 1;
      v_new_items := v_new_items + 1;
    end loop;
  end loop;

  if v_new_items = 0 then
    raise exception 'empty_menu' using errcode = '22023';
  end if;
  if (select count(*) from public.menu_categories where menu_id = v_menu) > 50 then
    raise exception 'too_many_categories' using errcode = 'P0001';
  end if;
  if (select count(*) from public.menu_items i join public.menu_categories c on c.id = i.category_id
       where c.menu_id = v_menu) > 500 then
    raise exception 'too_many_items' using errcode = 'P0001';
  end if;

  perform app.audit('menu.imported', 'menu', v_menu, p_restaurant,
                    jsonb_build_object('categories', v_new_cats, 'items', v_new_items));
  return jsonb_build_object('categories', v_new_cats, 'items', v_new_items);
end;
$$;
revoke all on function public.menu_import_apply(uuid, jsonb) from public, anon;
grant execute on function public.menu_import_apply(uuid, jsonb) to authenticated;
