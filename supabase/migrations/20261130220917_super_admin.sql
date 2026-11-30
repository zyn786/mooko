-- =============================================================================
-- Mooko — Phase 8: Super Admin
-- Categories, plans, manual subscriptions, platform admins, admin owner recovery.
-- Every admin write requires app.is_super_admin() (role + MFA/AAL2) and is audited.
-- =============================================================================

-- Generic audit trigger for admin-managed tables.
create function app.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_restaurant uuid := nullif(v_row ->> 'restaurant_id', '')::uuid;
begin
  insert into public.audit_logs (actor_id, actor_role, action, target_type, target_id, restaurant_id, metadata)
  values (
    (select auth.uid()),
    case when (select app.is_super_admin()) then 'super_admin' else null end,
    tg_argv[0] || '.' || lower(tg_op),
    tg_argv[0],
    nullif(v_row ->> 'id', '')::uuid,
    v_restaurant,
    case when tg_op = 'UPDATE' then jsonb_build_object('changed', (
      select coalesce(jsonb_agg(k), '[]') from jsonb_object_keys(to_jsonb(new)) k
      where to_jsonb(new) -> k is distinct from to_jsonb(old) -> k and k <> 'updated_at'))
    else '{}'::jsonb end
  );
  return null;
end;
$$;

-- -----------------------------------------------------------------------------
-- Business categories: admins manage
-- -----------------------------------------------------------------------------
grant insert on public.business_categories to authenticated;
grant update (name, sort_order, is_active, default_settings, starter_template) on public.business_categories to authenticated;
create policy business_categories_insert_admin on public.business_categories for insert to authenticated
  with check ((select app.is_super_admin()));
create policy business_categories_update_admin on public.business_categories for update to authenticated
  using ((select app.is_super_admin())) with check ((select app.is_super_admin()));
create trigger business_categories_audit after insert or update on public.business_categories
  for each row execute function app.audit_row_change('business_category');

-- -----------------------------------------------------------------------------
-- Plans (manual; no automated billing in V1)
-- -----------------------------------------------------------------------------
create table public.plans (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 40),
  name            text not null check (char_length(name) between 2 and 60),
  description     text check (char_length(description) <= 300),
  price_minor     bigint not null default 0 check (price_minor >= 0),
  currency        char(3) not null default 'PKR',
  billing_period  text not null default 'monthly' check (billing_period in ('monthly', 'yearly', 'one_time')),
  limits          jsonb not null default '{}' check (jsonb_typeof(limits) = 'object'),
  is_active       boolean not null default true,
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create trigger plans_updated_at before update on public.plans for each row execute function app.set_updated_at();
create trigger plans_audit after insert or update on public.plans
  for each row execute function app.audit_row_change('plan');

alter table public.plans enable row level security;
revoke all on public.plans from anon, authenticated;
grant select, insert on public.plans to authenticated;
grant update (name, description, price_minor, billing_period, limits, is_active, sort_order) on public.plans to authenticated;

-- -----------------------------------------------------------------------------
-- Manual subscriptions
-- -----------------------------------------------------------------------------
create table public.restaurant_subscriptions (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  plan_id        uuid not null references public.plans (id) on delete restrict,
  status         text not null default 'active' check (status in ('trialing', 'active', 'past_due', 'cancelled', 'expired')),
  starts_at      date not null default current_date,
  ends_at        date,
  notes          text check (char_length(notes) <= 500),
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);
create unique index restaurant_subscriptions_current_uq on public.restaurant_subscriptions (restaurant_id)
  where status in ('trialing', 'active', 'past_due');
create index restaurant_subscriptions_restaurant_idx on public.restaurant_subscriptions (restaurant_id, created_at desc);
create index restaurant_subscriptions_plan_idx on public.restaurant_subscriptions (plan_id);
create index restaurant_subscriptions_created_by_idx on public.restaurant_subscriptions (created_by);
create trigger restaurant_subscriptions_updated_at before update on public.restaurant_subscriptions
  for each row execute function app.set_updated_at();
create trigger restaurant_subscriptions_audit after insert or update on public.restaurant_subscriptions
  for each row execute function app.audit_row_change('subscription');

alter table public.restaurant_subscriptions enable row level security;
revoke all on public.restaurant_subscriptions from anon, authenticated;
grant select, insert on public.restaurant_subscriptions to authenticated;
grant update (status, ends_at, notes) on public.restaurant_subscriptions to authenticated;

-- Plans: admins manage; owners can read the plan their restaurant is on.
create policy plans_select on public.plans for select to authenticated
  using (
    (select app.is_super_admin())
    or id in (select s.plan_id from public.restaurant_subscriptions s
              where s.restaurant_id in (select app.my_restaurant_ids('{owner}')))
  );
create policy plans_insert on public.plans for insert to authenticated with check ((select app.is_super_admin()));
create policy plans_update on public.plans for update to authenticated
  using ((select app.is_super_admin())) with check ((select app.is_super_admin()));

create policy subscriptions_select on public.restaurant_subscriptions for select to authenticated
  using ((select app.is_super_admin()) or restaurant_id in (select app.my_restaurant_ids('{owner}')));
create policy subscriptions_insert on public.restaurant_subscriptions for insert to authenticated
  with check ((select app.is_super_admin()));
create policy subscriptions_update on public.restaurant_subscriptions for update to authenticated
  using ((select app.is_super_admin())) with check ((select app.is_super_admin()));

insert into public.plans (slug, name, description, price_minor, limits, sort_order) values
  ('starter', 'Starter', 'One location: profile, menu, QR/NFC, feedback.', 0,
   '{"branches": 1, "menu_items": 150, "access_points": 10, "team_members": 3}', 10),
  ('growth', 'Growth', 'Multiple branches and larger menus.', 0,
   '{"branches": 5, "menu_items": 500, "access_points": 100, "team_members": 15}', 20);

-- -----------------------------------------------------------------------------
-- Admin RPCs
-- -----------------------------------------------------------------------------

-- Recover access: add (or re-invite) an owner to any restaurant.
create function public.admin_add_owner(p_restaurant uuid, p_user uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not (select app.is_super_admin()) then
    raise exception 'not_authorized' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where id = p_user) then
    raise exception 'user_not_found' using errcode = 'P0001';
  end if;
  insert into public.restaurant_members (restaurant_id, user_id, role, status, invited_by, invite_expires_at)
  values (p_restaurant, p_user, 'owner', 'invited', (select auth.uid()), now() + interval '14 days')
  on conflict (restaurant_id, user_id) do update
    set role = 'owner',
        status = case when public.restaurant_members.status = 'active' then 'active'::public.member_status else 'invited' end,
        invite_expires_at = case when public.restaurant_members.status = 'active' then null else now() + interval '14 days' end,
        deactivated_at = null
  returning id into v_id;
  perform app.audit('member.admin_add_owner', 'restaurant_member', v_id, p_restaurant,
                    jsonb_build_object('user_id', p_user));
  return v_id;
end;
$$;

-- Grant or revoke the platform super_admin role.
create function public.admin_set_platform_admin(p_user uuid, p_grant boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select app.is_super_admin()) then
    raise exception 'not_authorized' using errcode = 'P0001';
  end if;
  if p_grant then
    if not exists (select 1 from public.profiles where id = p_user) then
      raise exception 'user_not_found' using errcode = 'P0001';
    end if;
    insert into public.user_roles (user_id, role, granted_by)
    values (p_user, 'super_admin', (select auth.uid()))
    on conflict (user_id, role) where revoked_at is null do nothing;
  else
    if p_user = (select auth.uid()) then
      raise exception 'cannot_revoke_self' using errcode = 'P0001';
    end if;
    if (select count(*) from public.user_roles where role = 'super_admin' and revoked_at is null) <= 1 then
      raise exception 'last_admin' using errcode = 'P0001';
    end if;
    update public.user_roles set revoked_at = now()
    where user_id = p_user and role = 'super_admin' and revoked_at is null;
  end if;
  perform app.audit(case when p_grant then 'admin.grant' else 'admin.revoke' end, 'profile', p_user, null, '{}');
end;
$$;

revoke execute on function public.admin_add_owner(uuid, uuid), public.admin_set_platform_admin(uuid, boolean)
  from public, anon;
grant execute on function public.admin_add_owner(uuid, uuid), public.admin_set_platform_admin(uuid, boolean)
  to authenticated;
