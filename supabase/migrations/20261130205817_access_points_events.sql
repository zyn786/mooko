-- =============================================================================
-- Mooko — Phase 5: QR / NFC access points + anonymous engagement events
-- Public scans/events are written only by the server (service role) behind
-- rate-limited routes; clients can read their own restaurant's data.
-- =============================================================================

create table public.access_points (
  id               uuid primary key default gen_random_uuid(),
  restaurant_id    uuid not null references public.restaurants (id) on delete cascade,
  branch_id        uuid,
  code             text not null unique check (code ~ '^[a-hj-km-np-z2-9]{10}$'),
  kind             text not null default 'qr' check (kind in ('qr', 'nfc')),
  label            text not null check (char_length(label) between 1 and 60),
  destination      text not null default 'profile' check (destination in ('profile', 'menu')),
  is_active        boolean not null default true,
  scan_count       bigint not null default 0,
  last_scanned_at  timestamptz,
  created_by       uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  foreign key (branch_id, restaurant_id) references public.restaurant_branches (id, restaurant_id) on delete set null (branch_id)
);
create index access_points_restaurant_idx on public.access_points (restaurant_id, created_at);
create index access_points_branch_restaurant_idx on public.access_points (branch_id, restaurant_id);
create index access_points_created_by_idx on public.access_points (created_by);
create trigger access_points_updated_at before update on public.access_points
  for each row execute function app.set_updated_at();

alter table public.access_points enable row level security;
revoke all on public.access_points from anon, authenticated;
grant select, insert on public.access_points to authenticated;
grant update (label, kind, destination, is_active, branch_id) on public.access_points to authenticated;

create policy access_points_select on public.access_points for select to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')) or (select app.is_super_admin()));
create policy access_points_insert on public.access_points for insert to authenticated
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')) and scan_count = 0);
create policy access_points_update on public.access_points for update to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')))
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));

-- -----------------------------------------------------------------------------
-- Engagement events (anonymous, append-only)
-- -----------------------------------------------------------------------------
create table public.engagement_events (
  id               bigint generated always as identity primary key,
  restaurant_id    uuid not null references public.restaurants (id) on delete cascade,
  access_point_id  uuid references public.access_points (id) on delete set null,
  type             text not null check (type in (
                     'scan', 'profile_view', 'menu_view', 'wifi_reveal', 'review_click',
                     'social_click', 'contact_click', 'directions_click')),
  session_hash     text check (char_length(session_hash) <= 64),
  created_at       timestamptz not null default now()
);
create index engagement_events_restaurant_type_idx on public.engagement_events (restaurant_id, type, created_at);
create index engagement_events_access_point_idx on public.engagement_events (access_point_id);

alter table public.engagement_events enable row level security;
revoke all on public.engagement_events from anon, authenticated;
grant select on public.engagement_events to authenticated;
create policy engagement_events_select on public.engagement_events for select to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')) or (select app.is_super_admin()));

-- Atomic scan bookkeeping, callable only by the server (service role).
create function public.record_scan(p_access_point uuid, p_session_hash text)
returns void
language sql
security invoker
set search_path = ''
as $$
  with ap as (
    update public.access_points
    set scan_count = scan_count + 1, last_scanned_at = now()
    where id = p_access_point
    returning id, restaurant_id
  )
  insert into public.engagement_events (restaurant_id, access_point_id, type, session_hash)
  select restaurant_id, id, 'scan', p_session_hash from ap;
$$;
revoke execute on function public.record_scan(uuid, text) from public, anon, authenticated;
grant execute on function public.record_scan(uuid, text) to service_role;
