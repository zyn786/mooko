-- D18: self-signup. A signed-in (email-verified) user registers their own restaurant.
-- It starts PENDING and unpublished; a Super Admin approves it. One pending restaurant
-- per person; at most 3 self-registered restaurants per person overall (abuse cap).
create or replace function public.register_restaurant(
  p_name text,
  p_slug text,
  p_category uuid,
  p_city text,
  p_phone text,
  p_address text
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
  if exists (select 1 from public.restaurants where created_by = v_uid and status = 'pending') then
    raise exception 'pending_exists' using errcode = 'P0001';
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
          nullif(trim(p_address), ''), v_uid, 'pending', false)
  returning id into v_id;

  insert into public.restaurant_branches (restaurant_id, name, is_default, city, address, phone)
  values (v_id, 'Main branch', true, nullif(trim(p_city), ''), nullif(trim(p_address), ''), nullif(p_phone, ''));

  insert into public.restaurant_settings (restaurant_id, notification_prefs, privacy_prefs)
  values (v_id, coalesce(v_defaults -> 'notification_prefs', '{}'), coalesce(v_defaults -> 'privacy_prefs', '{}'));

  -- The registrant verified their email to get here, so ownership is active at once.
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at)
  values (v_id, v_uid, 'owner', 'active', now());

  perform app.audit('restaurant.register', 'restaurant', v_id, v_id,
                    jsonb_build_object('slug', lower(trim(p_slug)), 'self_signup', true));
  return v_id;
end;
$$;
revoke all on function public.register_restaurant(text, text, uuid, text, text, text) from public;
grant execute on function public.register_restaurant(text, text, uuid, text, text, text) to authenticated;
