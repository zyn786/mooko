-- =============================================================================
-- Mooko — Phase 3: public restaurant profile
-- Social links (public), Wi-Fi (encrypted, never readable by anon), helpers.
-- =============================================================================

-- Visible publicly = restaurant approved AND published.
create function app.is_public_restaurant(p_restaurant uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.restaurants r
                 where r.id = p_restaurant and r.status = 'active' and r.is_published);
$$;
revoke execute on function app.is_public_restaurant(uuid) from public, anon, authenticated;
grant usage on schema app to anon;
grant execute on function app.is_public_restaurant(uuid) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Social links
-- -----------------------------------------------------------------------------
create table public.restaurant_social_links (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  platform       text not null check (platform in ('instagram', 'facebook', 'tiktok', 'whatsapp', 'youtube', 'x')),
  url            text not null check (url ~ '^https://' and char_length(url) <= 2048),
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (restaurant_id, platform)
);
create trigger restaurant_social_links_updated_at before update on public.restaurant_social_links
  for each row execute function app.set_updated_at();

alter table public.restaurant_social_links enable row level security;
revoke all on public.restaurant_social_links from anon, authenticated;
grant select on public.restaurant_social_links to anon;
grant select, insert, delete on public.restaurant_social_links to authenticated;
grant update (url, sort_order) on public.restaurant_social_links to authenticated;

create policy social_select_anon on public.restaurant_social_links for select to anon
  using ((select app.is_public_restaurant(restaurant_id)));
create policy social_select on public.restaurant_social_links for select to authenticated
  using (
    restaurant_id in (select app.my_restaurant_ids())
    or (select app.is_super_admin())
    or app.is_public_restaurant(restaurant_id)
  );
create policy social_insert on public.restaurant_social_links for insert to authenticated
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));
create policy social_update on public.restaurant_social_links for update to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')))
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));
create policy social_delete on public.restaurant_social_links for delete to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));

-- -----------------------------------------------------------------------------
-- Wi-Fi. Password is AES-256-GCM ciphertext produced by the app server
-- (APP_ENCRYPTION_KEY never reaches the database). No anon policy exists:
-- guests get the password only through the rate-limited server route.
-- -----------------------------------------------------------------------------
create table public.restaurant_wifi (
  id                   uuid primary key default gen_random_uuid(),
  restaurant_id        uuid not null references public.restaurants (id) on delete cascade,
  branch_id            uuid,
  ssid                 text not null check (char_length(ssid) between 1 and 32),
  password_ciphertext  text check (password_ciphertext ~ '^v1:[A-Za-z0-9_-]+$'),
  security             text not null default 'WPA' check (security in ('WPA', 'WEP', 'nopass')),
  is_visible           boolean not null default true,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  foreign key (branch_id, restaurant_id)
    references public.restaurant_branches (id, restaurant_id) on delete cascade,
  check (security = 'nopass' or password_ciphertext is not null)
);
create unique index restaurant_wifi_restaurant_uq on public.restaurant_wifi (restaurant_id) where branch_id is null;
create unique index restaurant_wifi_branch_uq on public.restaurant_wifi (branch_id) where branch_id is not null;
create index restaurant_wifi_branch_restaurant_idx on public.restaurant_wifi (branch_id, restaurant_id);
create trigger restaurant_wifi_updated_at before update on public.restaurant_wifi
  for each row execute function app.set_updated_at();

alter table public.restaurant_wifi enable row level security;
revoke all on public.restaurant_wifi from anon, authenticated;
grant select, insert, delete on public.restaurant_wifi to authenticated;
grant update (ssid, password_ciphertext, security, is_visible) on public.restaurant_wifi to authenticated;

create policy wifi_select on public.restaurant_wifi for select to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')) or (select app.is_super_admin()));
create policy wifi_insert on public.restaurant_wifi for insert to authenticated
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));
create policy wifi_update on public.restaurant_wifi for update to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')))
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));
create policy wifi_delete on public.restaurant_wifi for delete to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));

-- Public pages only need to know whether to show the Wi-Fi button.
create function public.restaurant_has_wifi(p_restaurant uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_public_restaurant(p_restaurant)
     and exists (select 1 from public.restaurant_wifi w
                 where w.restaurant_id = p_restaurant and w.branch_id is null and w.is_visible);
$$;
revoke execute on function public.restaurant_has_wifi(uuid) from public;
grant execute on function public.restaurant_has_wifi(uuid) to anon, authenticated;
