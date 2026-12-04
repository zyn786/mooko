-- "Made by" founder profile on mooko.app/b/mooko. Hidden while founder_name is empty.
alter table public.brand_page
  add column founder_name      text not null default '' check (char_length(founder_name) <= 60),
  add column founder_role      text not null default '' check (char_length(founder_role) <= 60),
  add column founder_bio       text not null default '' check (char_length(founder_bio) <= 400),
  add column founder_photo_url text check (founder_photo_url is null or (founder_photo_url ~ '^https://res\.cloudinary\.com/' and char_length(founder_photo_url) <= 500)),
  add column founder_link_url  text check (founder_link_url is null or (founder_link_url ~ '^https://' and char_length(founder_link_url) <= 300));
grant update (founder_name, founder_role, founder_bio, founder_photo_url, founder_link_url) on public.brand_page to authenticated;
