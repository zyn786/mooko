-- Owner decision 2026-12-01: X (Twitter) is no longer a supported social platform.
delete from public.restaurant_social_links where platform = 'x';

alter table public.restaurant_social_links drop constraint restaurant_social_links_platform_check;
alter table public.restaurant_social_links add constraint restaurant_social_links_platform_check
  check (platform in ('instagram', 'facebook', 'tiktok', 'whatsapp', 'youtube'));
