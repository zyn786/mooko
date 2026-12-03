-- Make p_category optional (defaulted args must come last in Postgres).
create or replace function public.register_restaurant(
  p_name text,
  p_slug text,
  p_city text,
  p_phone text,
  p_address text,
  p_category uuid default null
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
begin
  if v_uid is null then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = v_uid) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if (select count(*) from public.restaurants where created_by = v_uid) >= 3 then
    raise exception 'limit_reached' using errcode = 'P0001';
  end if;

  if p_category is not null then
    select default_settings into v_defaults
    from public.business_categories where id = p_category and is_active;
    if not found then
      raise exception 'category_not_found' using errcode = 'P0001';
    end if;
  end if;

  insert into public.restaurants (name, slug, category_id, city, phone, address, created_by, status, is_published)
  values (trim(p_name), lower(trim(p_slug)), p_category, nullif(trim(p_city), ''), nullif(p_phone, ''),
          nullif(trim(p_address), ''), v_uid, 'active', true)
  returning id into v_id;

  insert into public.restaurant_branches (restaurant_id, name, is_default, city, address, phone)
  values (v_id, 'Main branch', true, nullif(trim(p_city), ''), nullif(trim(p_address), ''), nullif(p_phone, ''));

  insert into public.restaurant_settings (restaurant_id, notification_prefs, privacy_prefs)
  values (v_id, coalesce(v_defaults -> 'notification_prefs', '{}'), coalesce(v_defaults -> 'privacy_prefs', '{}'));

  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at)
  values (v_id, v_uid, 'owner', 'active', now());

  insert into public.restaurant_subscriptions
    (restaurant_id, plan_id, status, trial_started_at, trial_ends_at, created_by)
  select v_id, p.id, 'trialing', now(), now() + interval '30 days', v_uid
  from public.plans p where p.slug = 'starter' and p.is_active;
  if not found then
    raise exception 'trial_plan_missing' using errcode = 'P0001';
  end if;

  perform app.audit('restaurant.register', 'restaurant', v_id, v_id,
                    jsonb_build_object('slug', lower(trim(p_slug)), 'self_signup', true, 'trial', '30d'));
  return v_id;
end;
$$;
revoke all on function public.register_restaurant(text, text, text, text, text, uuid) from public;
grant execute on function public.register_restaurant(text, text, text, text, text, uuid) to authenticated;
