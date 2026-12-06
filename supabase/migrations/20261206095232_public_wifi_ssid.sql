-- Guest page shows the Wi-Fi network name on its tile (owner decision 2026-12-06).
-- Returns ONLY the SSID, only for restaurants that are already public and whose
-- restaurant-wide Wi-Fi is visible. The password stays encrypted and is revealed only
-- by POST /api/wifi.
create function public.restaurant_wifi_ssid(p_restaurant uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select w.ssid
  from public.restaurant_wifi w
  where w.restaurant_id = p_restaurant
    and w.branch_id is null
    and w.is_visible
    and app.is_public_restaurant(p_restaurant)
  limit 1;
$$;
revoke execute on function public.restaurant_wifi_ssid(uuid) from public;
grant execute on function public.restaurant_wifi_ssid(uuid) to anon, authenticated;
