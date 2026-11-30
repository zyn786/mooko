-- Featured menu items (shown on the restaurant page and at the top of the menu).
alter table public.menu_items add column is_featured boolean not null default false;
grant update (is_featured) on public.menu_items to authenticated;
create index menu_items_featured_idx on public.menu_items (restaurant_id) where is_featured and is_visible;
