-- =============================================================================
-- Mooko — Phase 1 foundation
-- Identity, platform roles, restaurants (tenancy core), audit log, rate limits.
-- See DATABASE_DESIGN.md and SECURITY_MODEL.md.
-- =============================================================================

create extension if not exists citext with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- Private schema for helpers (not exposed through the Data API).
create schema if not exists app;
revoke all on schema app from public;
grant usage on schema app to authenticated, service_role;

-- New functions must not be callable by anon/authenticated unless granted explicitly.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema app revoke execute on functions from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------
create type public.platform_role as enum ('super_admin');
create type public.member_role as enum ('owner', 'manager', 'staff');
create type public.member_status as enum ('invited', 'active', 'deactivated');
create type public.restaurant_status as enum ('pending', 'active', 'suspended', 'archived');

-- -----------------------------------------------------------------------------
-- Generic triggers
-- -----------------------------------------------------------------------------
create function app.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create function app.forbid_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'append_only: % on % is not allowed', tg_op, tg_table_name
    using errcode = 'P0001';
end;
$$;

-- -----------------------------------------------------------------------------
-- Identity
-- -----------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text check (char_length(full_name) <= 120),
  email       extensions.citext not null unique,
  phone       text check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  avatar_url  text check (avatar_url ~ '^https://'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function app.set_updated_at();

-- Create / sync profile from auth.users. full_name comes from user metadata and is
-- display-only; it is never used for authorization.
create function app.handle_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.profiles (id, email, full_name)
    values (
      new.id,
      new.email,
      nullif(left(trim(new.raw_user_meta_data ->> 'full_name'), 120), '')
    )
    on conflict (id) do nothing;
  elsif new.email is distinct from old.email and new.email is not null then
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function app.handle_auth_user();
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row execute function app.handle_auth_user();

create table public.user_roles (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  role        public.platform_role not null,
  granted_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  revoked_at  timestamptz
);
create unique index user_roles_active_uq on public.user_roles (user_id, role) where revoked_at is null;
create index user_roles_granted_by_idx on public.user_roles (granted_by);

-- -----------------------------------------------------------------------------
-- Business categories (reference data)
-- -----------------------------------------------------------------------------
create table public.business_categories (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name              text not null check (char_length(name) between 2 and 60),
  default_settings  jsonb not null default '{}' check (jsonb_typeof(default_settings) = 'object'),
  starter_template  jsonb not null default '{}' check (jsonb_typeof(starter_template) = 'object'),
  sort_order        integer not null default 0,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create trigger business_categories_updated_at before update on public.business_categories
  for each row execute function app.set_updated_at();

insert into public.business_categories (slug, name, sort_order) values
  ('cafe', 'Café', 10),
  ('coffee-shop', 'Coffee shop', 20),
  ('restaurant', 'Restaurant', 30),
  ('bakery', 'Bakery', 40),
  ('fast-food', 'Fast food', 50),
  ('dessert-shop', 'Dessert shop', 60),
  ('other', 'Other hospitality', 100);

-- -----------------------------------------------------------------------------
-- Restaurants
-- -----------------------------------------------------------------------------
create table public.restaurants (
  id                  uuid primary key default gen_random_uuid(),
  slug                text not null unique
                        check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
                               and char_length(slug) between 3 and 48
                               and slug not in ('admin', 'api', 'app', 'auth', 'b', 'dashboard',
                                                'login', 'logout', 'register', 'super-admin',
                                                'terminal', 'wallet', 'www', 'mooko', 'support',
                                                'help', 'static', 'assets', 'new', 'edit')),
  name                text not null check (char_length(name) between 2 and 80),
  description         text check (char_length(description) <= 1000),
  category_id         uuid references public.business_categories (id) on delete set null,
  logo_url            text check (logo_url ~ '^https://'),
  cover_url           text check (cover_url ~ '^https://'),
  phone               text check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  email               extensions.citext,
  website             text check (website ~ '^https://'),
  address             text check (char_length(address) <= 300),
  city                text check (char_length(city) <= 80),
  country             char(2) not null default 'PK',
  currency            char(3) not null default 'PKR',
  timezone            text not null default 'Asia/Karachi',
  opening_hours       jsonb not null default '{}' check (jsonb_typeof(opening_hours) = 'object'),
  google_maps_url     text check (google_maps_url ~ '^https://'),
  google_review_url   text check (google_review_url ~ '^https://'),
  section_visibility  jsonb not null default '{}' check (jsonb_typeof(section_visibility) = 'object'),
  status              public.restaurant_status not null default 'pending',
  is_published        boolean not null default false,
  approved_at         timestamptz,
  suspended_at        timestamptz,
  archived_at         timestamptz,
  created_by          uuid references public.profiles (id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index restaurants_status_idx on public.restaurants (status);
create index restaurants_category_idx on public.restaurants (category_id);
create index restaurants_created_by_idx on public.restaurants (created_by);
create index restaurants_name_trgm_idx on public.restaurants using gin (name extensions.gin_trgm_ops);
create trigger restaurants_updated_at before update on public.restaurants
  for each row execute function app.set_updated_at();

create table public.restaurant_branches (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 80),
  address        text check (char_length(address) <= 300),
  city           text check (char_length(city) <= 80),
  phone          text check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  opening_hours  jsonb not null default '{}' check (jsonb_typeof(opening_hours) = 'object'),
  is_default     boolean not null default false,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (id, restaurant_id)
);
create index restaurant_branches_restaurant_idx on public.restaurant_branches (restaurant_id);
create unique index restaurant_branches_one_default_uq on public.restaurant_branches (restaurant_id) where is_default;
create trigger restaurant_branches_updated_at before update on public.restaurant_branches
  for each row execute function app.set_updated_at();

create table public.restaurant_members (
  id                 uuid primary key default gen_random_uuid(),
  restaurant_id      uuid not null references public.restaurants (id) on delete cascade,
  user_id            uuid references public.profiles (id) on delete cascade,
  invited_email      extensions.citext,
  role               public.member_role not null,
  status             public.member_status not null default 'invited',
  invited_by         uuid references public.profiles (id) on delete set null,
  invite_token_hash  text unique,
  invite_expires_at  timestamptz,
  activated_at       timestamptz,
  deactivated_at     timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (id, restaurant_id),
  unique (restaurant_id, user_id),
  check (user_id is not null or invited_email is not null),
  check (status <> 'active' or user_id is not null)
);
create index restaurant_members_user_idx on public.restaurant_members (user_id) where status = 'active';
create index restaurant_members_invited_by_idx on public.restaurant_members (invited_by);
create unique index restaurant_members_pending_invite_uq
  on public.restaurant_members (restaurant_id, invited_email) where status = 'invited';
create trigger restaurant_members_updated_at before update on public.restaurant_members
  for each row execute function app.set_updated_at();

-- A restaurant that has had an active owner must always keep at least one.
-- Deferred so an ownership transfer can happen inside one transaction.
create function app.ensure_active_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'owner' and old.status = 'active'
     and exists (select 1 from public.restaurants r where r.id = old.restaurant_id)
     and not exists (
       select 1 from public.restaurant_members m
       where m.restaurant_id = old.restaurant_id and m.role = 'owner' and m.status = 'active'
     )
  then
    raise exception 'last_owner: restaurant % must keep at least one active owner', old.restaurant_id
      using errcode = 'P0001';
  end if;
  return null;
end;
$$;

create constraint trigger restaurant_members_keep_owner
  after update or delete on public.restaurant_members
  deferrable initially deferred
  for each row execute function app.ensure_active_owner();

-- Branch assignments. Empty set = access to all branches of the restaurant.
create table public.member_branches (
  member_id      uuid not null,
  branch_id      uuid not null,
  restaurant_id  uuid not null,
  created_at     timestamptz not null default now(),
  primary key (member_id, branch_id),
  foreign key (member_id, restaurant_id)
    references public.restaurant_members (id, restaurant_id) on delete cascade,
  foreign key (branch_id, restaurant_id)
    references public.restaurant_branches (id, restaurant_id) on delete cascade
);
create index member_branches_branch_idx on public.member_branches (branch_id, restaurant_id);
create index member_branches_member_restaurant_idx on public.member_branches (member_id, restaurant_id);

create table public.restaurant_settings (
  restaurant_id       uuid primary key references public.restaurants (id) on delete cascade,
  notification_prefs  jsonb not null default '{}' check (jsonb_typeof(notification_prefs) = 'object'),
  privacy_prefs       jsonb not null default '{}' check (jsonb_typeof(privacy_prefs) = 'object'),
  locale              text not null default 'en',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create trigger restaurant_settings_updated_at before update on public.restaurant_settings
  for each row execute function app.set_updated_at();

-- -----------------------------------------------------------------------------
-- Audit log (append-only)
-- -----------------------------------------------------------------------------
create table public.audit_logs (
  id             bigint generated always as identity primary key,
  actor_id       uuid references public.profiles (id) on delete set null,
  actor_role     text,
  action         text not null check (action ~ '^[a-z_]+(\.[a-z_]+)+$'),
  target_type    text,
  target_id      uuid,
  restaurant_id  uuid references public.restaurants (id) on delete set null,
  request_id     uuid,
  ip_hash        text,
  metadata       jsonb not null default '{}' check (jsonb_typeof(metadata) = 'object'),
  created_at     timestamptz not null default now()
);
create index audit_logs_restaurant_idx on public.audit_logs (restaurant_id, created_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id, created_at desc);
create index audit_logs_action_idx on public.audit_logs (action, created_at desc);
create trigger audit_logs_append_only before update or delete on public.audit_logs
  for each row execute function app.forbid_mutation();

-- -----------------------------------------------------------------------------
-- Rate limiting (fixed window, Postgres-backed)
-- -----------------------------------------------------------------------------
create table app.rate_limits (
  bucket        text not null,
  window_start  timestamptz not null,
  hits          integer not null default 0,
  primary key (bucket, window_start)
);
alter table app.rate_limits enable row level security;

-- Returns true when the call is allowed.
create function app.check_rate_limit(p_bucket text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  insert into app.rate_limits as rl (bucket, window_start, hits)
  values (p_bucket, v_window, 1)
  on conflict (bucket, window_start) do update set hits = rl.hits + 1
  returning rl.hits into v_hits;
  return v_hits <= p_limit;
end;
$$;

-- Server-side entry point (service role only) for rate limits keyed by IP etc.
create function public.rate_limit_hit(p_bucket text, p_limit integer, p_window_seconds integer)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select app.check_rate_limit(p_bucket, p_limit, p_window_seconds);
$$;

-- -----------------------------------------------------------------------------
-- Authorization helpers (SECURITY DEFINER: read membership tables without
-- recursing through their RLS policies). Every helper is scoped to auth.uid().
-- -----------------------------------------------------------------------------
create function app.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
           select 1 from public.user_roles ur
           where ur.user_id = (select auth.uid())
             and ur.role = 'super_admin'
             and ur.revoked_at is null)
         and coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2';
$$;

-- Restaurants where the caller is an active member with one of the given roles.
create function app.my_restaurant_ids(p_roles public.member_role[] default '{owner,manager,staff}')
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.restaurant_id
  from public.restaurant_members m
  where m.user_id = (select auth.uid())
    and m.status = 'active'
    and m.role = any (p_roles);
$$;

create function app.has_role(p_restaurant uuid, p_roles public.member_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.restaurant_members m
    where m.restaurant_id = p_restaurant
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.role = any (p_roles));
$$;

create function app.can_access_branch(p_restaurant uuid, p_branch uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.restaurant_members m
    where m.restaurant_id = p_restaurant
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and (
        m.role in ('owner', 'manager')
        or not exists (select 1 from public.member_branches mb where mb.member_id = m.id)
        or exists (select 1 from public.member_branches mb
                   where mb.member_id = m.id and mb.branch_id = p_branch)
      ));
$$;

-- Owners/managers may see profiles of people who belong to their restaurants.
create function app.can_view_member_profile(p_profile uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.restaurant_members target
    join public.restaurant_members me
      on me.restaurant_id = target.restaurant_id
     and me.user_id = (select auth.uid())
     and me.status = 'active'
     and me.role in ('owner', 'manager')
    where target.user_id = p_profile);
$$;

create function app.audit(
  p_action text,
  p_target_type text default null,
  p_target_id uuid default null,
  p_restaurant uuid default null,
  p_metadata jsonb default '{}'
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.audit_logs (actor_id, action, target_type, target_id, restaurant_id, metadata)
  values ((select auth.uid()), p_action, p_target_type, p_target_id, p_restaurant, coalesce(p_metadata, '{}'));
$$;

-- -----------------------------------------------------------------------------
-- Function privileges
-- -----------------------------------------------------------------------------
revoke execute on all functions in schema app from public, anon, authenticated;
grant execute on function
  app.is_super_admin(),
  app.my_restaurant_ids(public.member_role[]),
  app.has_role(uuid, public.member_role[]),
  app.can_access_branch(uuid, uuid),
  app.can_view_member_profile(uuid)
to authenticated;

revoke execute on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;

-- -----------------------------------------------------------------------------
-- Table privileges (least privilege on top of RLS)
-- -----------------------------------------------------------------------------
revoke all on
  public.profiles, public.user_roles, public.business_categories, public.restaurants,
  public.restaurant_branches, public.restaurant_members, public.member_branches,
  public.restaurant_settings, public.audit_logs
from anon, authenticated;

grant select on public.business_categories, public.restaurants, public.restaurant_branches to anon;

grant select on
  public.profiles, public.user_roles, public.business_categories, public.restaurants,
  public.restaurant_branches, public.restaurant_members, public.member_branches,
  public.restaurant_settings, public.audit_logs
to authenticated;

grant update (full_name, phone, avatar_url) on public.profiles to authenticated;

-- Restaurant status/approval columns are changed only through admin RPCs.
grant update (slug, name, description, category_id, logo_url, cover_url, phone, email, website,
              address, city, opening_hours, google_maps_url, google_review_url,
              section_visibility, is_published)
  on public.restaurants to authenticated;

grant insert, update (name, address, city, phone, opening_hours, is_active)
  on public.restaurant_branches to authenticated;
grant update (notification_prefs, privacy_prefs, locale) on public.restaurant_settings to authenticated;

-- -----------------------------------------------------------------------------
-- Row level security
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.business_categories enable row level security;
alter table public.restaurants enable row level security;
alter table public.restaurant_branches enable row level security;
alter table public.restaurant_members enable row level security;
alter table public.member_branches enable row level security;
alter table public.restaurant_settings enable row level security;
alter table public.audit_logs enable row level security;

-- profiles
create policy profiles_select_self on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_select_team on public.profiles for select to authenticated
  using ((select app.can_view_member_profile(id)));
create policy profiles_select_admin on public.profiles for select to authenticated
  using ((select app.is_super_admin()));
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- user_roles: users can see their own platform roles; admins see all. No client writes.
create policy user_roles_select_self on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));
create policy user_roles_select_admin on public.user_roles for select to authenticated
  using ((select app.is_super_admin()));

-- business_categories
create policy business_categories_select_active on public.business_categories for select to anon, authenticated
  using (is_active);
create policy business_categories_select_admin on public.business_categories for select to authenticated
  using ((select app.is_super_admin()));

-- restaurants
create policy restaurants_select_public on public.restaurants for select to anon, authenticated
  using (status = 'active' and is_published);
create policy restaurants_select_member on public.restaurants for select to authenticated
  using (id in (select app.my_restaurant_ids()));
create policy restaurants_select_admin on public.restaurants for select to authenticated
  using ((select app.is_super_admin()));
create policy restaurants_update_manager on public.restaurants for update to authenticated
  using (id in (select app.my_restaurant_ids('{owner,manager}')) and status in ('pending', 'active'))
  with check (id in (select app.my_restaurant_ids('{owner,manager}')));

-- restaurant_branches
create policy branches_select_public on public.restaurant_branches for select to anon, authenticated
  using (is_active and exists (
    select 1 from public.restaurants r
    where r.id = restaurant_id and r.status = 'active' and r.is_published));
create policy branches_select_member on public.restaurant_branches for select to authenticated
  using (restaurant_id in (select app.my_restaurant_ids()));
create policy branches_select_admin on public.restaurant_branches for select to authenticated
  using ((select app.is_super_admin()));
create policy branches_insert_manager on public.restaurant_branches for insert to authenticated
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')) and not is_default);
create policy branches_update_manager on public.restaurant_branches for update to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')))
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));

-- restaurant_members: writes only through RPCs (Phase 2).
create policy members_select_self on public.restaurant_members for select to authenticated
  using (user_id = (select auth.uid()));
create policy members_select_manager on public.restaurant_members for select to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));
create policy members_select_admin on public.restaurant_members for select to authenticated
  using ((select app.is_super_admin()));

-- member_branches
create policy member_branches_select_manager on public.member_branches for select to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));
create policy member_branches_select_self on public.member_branches for select to authenticated
  using (member_id in (select m.id from public.restaurant_members m where m.user_id = (select auth.uid())));
create policy member_branches_select_admin on public.member_branches for select to authenticated
  using ((select app.is_super_admin()));

-- restaurant_settings
create policy settings_select_member on public.restaurant_settings for select to authenticated
  using (restaurant_id in (select app.my_restaurant_ids()));
create policy settings_update_manager on public.restaurant_settings for update to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')))
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));
create policy settings_select_admin on public.restaurant_settings for select to authenticated
  using ((select app.is_super_admin()));

-- audit_logs: read-only, restaurant-scoped for owners/managers.
create policy audit_select_manager on public.audit_logs for select to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));
create policy audit_select_admin on public.audit_logs for select to authenticated
  using ((select app.is_super_admin()));
