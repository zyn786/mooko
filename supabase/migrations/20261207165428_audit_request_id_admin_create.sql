-- 1. Audit "request reference": every audit row written during one app request carries the same
--    id, sent by the server Supabase client as `x-request-id` (see src/lib/supabase/request-id.ts).
--    The header is client-controlled (anyone calling PostgREST directly can set it), so it is a
--    support/correlation aid only, never a security signal. Anything that is not a UUID is ignored.
create or replace function app.request_id()
returns uuid
language sql
stable
set search_path = ''
as $$
  select case
    when h ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then h::uuid
  end
  from (select nullif(current_setting('request.headers', true), '')::json ->> 'x-request-id' as h) s
$$;
revoke all on function app.request_id() from public, anon, authenticated;

create or replace function app.audit(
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
  insert into public.audit_logs (actor_id, action, target_type, target_id, restaurant_id, metadata, request_id)
  values ((select auth.uid()), p_action, p_target_type, p_target_id, p_restaurant, coalesce(p_metadata, '{}'),
          app.request_id());
$$;

create or replace function app.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_restaurant uuid := nullif(v_row ->> 'restaurant_id', '')::uuid;
  v_id text := v_row ->> 'id';
begin
  insert into public.audit_logs (actor_id, actor_role, action, target_type, target_id, restaurant_id, metadata, request_id)
  values (
    (select auth.uid()),
    case when (select app.is_super_admin()) then 'super_admin' else null end,
    tg_argv[0] || '.' || lower(tg_op),
    tg_argv[0],
    case when v_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then v_id::uuid end,
    v_restaurant,
    case when tg_op = 'UPDATE' then jsonb_build_object('changed', (
      select coalesce(jsonb_agg(k), '[]') from jsonb_object_keys(to_jsonb(new)) k
      where to_jsonb(new) -> k is distinct from to_jsonb(old) -> k and k <> 'updated_at'))
    else '{}'::jsonb end,
    app.request_id()
  );
  return null;
end;
$$;

create index if not exists audit_logs_request_idx on public.audit_logs (request_id) where request_id is not null;

-- 2. Admin create restaurant: optional phone, city, address (also on the main branch) and
--    whether it starts approved. Defaults keep the old behaviour (pending, no contact details).
drop function if exists public.admin_create_restaurant(text, text, uuid, uuid);

create function public.admin_create_restaurant(
  p_name text,
  p_slug text,
  p_category uuid,
  p_owner uuid,
  p_phone text default null,
  p_city text default null,
  p_address text default null,
  p_approve boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
  v_defaults jsonb := '{}';
  v_phone text := nullif(trim(p_phone), '');
  v_city text := nullif(trim(p_city), '');
  v_address text := nullif(trim(p_address), '');
begin
  if not (select app.is_super_admin()) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = p_owner) then
    raise exception 'owner_not_found' using errcode = 'P0001';
  end if;

  if p_category is not null then
    select default_settings into v_defaults
    from public.business_categories where id = p_category and is_active;
    if not found then
      raise exception 'category_not_found' using errcode = 'P0001';
    end if;
  end if;

  -- Column checks validate phone (E.164), city and address lengths.
  insert into public.restaurants (name, slug, category_id, created_by, phone, city, address, status, approved_at)
  values (trim(p_name), lower(trim(p_slug)), p_category, v_uid, v_phone, v_city, v_address,
          case when p_approve then 'active'::public.restaurant_status else 'pending'::public.restaurant_status end,
          case when p_approve then now() end)
  returning id into v_id;

  insert into public.restaurant_branches (restaurant_id, name, is_default, phone, city, address)
  values (v_id, 'Main branch', true, v_phone, v_city, v_address);

  -- Category defaults are copied once; later category edits never overwrite.
  insert into public.restaurant_settings (restaurant_id, notification_prefs, privacy_prefs)
  values (
    v_id,
    coalesce(v_defaults -> 'notification_prefs', '{}'),
    coalesce(v_defaults -> 'privacy_prefs', '{}')
  );

  insert into public.restaurant_members (restaurant_id, user_id, role, status, invited_by, invite_expires_at)
  values (v_id, p_owner, 'owner', 'invited', v_uid, now() + interval '14 days');

  -- Every restaurant gets exactly one initial 30-day trial (same as self-signup).
  insert into public.restaurant_subscriptions
    (restaurant_id, plan_id, status, trial_started_at, trial_ends_at, created_by)
  select v_id, p.id, 'trialing', now(), now() + interval '30 days', v_uid
  from public.plans p where p.slug = 'starter' and p.is_active;
  if not found then
    raise exception 'trial_plan_missing' using errcode = 'P0001';
  end if;

  perform app.audit('restaurant.create', 'restaurant', v_id, v_id,
                    jsonb_build_object('slug', lower(trim(p_slug)), 'owner_id', p_owner, 'trial', '30d',
                                       'approved', p_approve));
  return v_id;
end;
$$;
revoke all on function public.admin_create_restaurant(text, text, uuid, uuid, text, text, text, boolean) from public, anon;
grant execute on function public.admin_create_restaurant(text, text, uuid, uuid, text, text, text, boolean) to authenticated;
