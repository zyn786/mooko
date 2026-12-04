-- Mooko's own link page (mooko.app/b/mooko). Single row, public read, Super Admin edit.
create table public.brand_page (
  id              boolean primary key default true check (id),
  subtitle        text not null default '' check (char_length(subtitle) <= 80),
  intro           text not null default '' check (char_length(intro) <= 300),
  cta_label       text not null default 'Start your free trial' check (char_length(cta_label) between 2 and 40),
  cta_note        text not null default '' check (char_length(cta_note) <= 80),
  show_whatsapp   boolean not null default true,
  show_email      boolean not null default true,
  links           jsonb not null default '[]' check (jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 8),
  features_title  text not null default '' check (char_length(features_title) <= 60),
  features        jsonb not null default '[]' check (jsonb_typeof(features) = 'array' and jsonb_array_length(features) <= 6),
  updated_at      timestamptz not null default now()
);
create trigger brand_page_updated_at before update on public.brand_page for each row execute function app.set_updated_at();
create trigger brand_page_audit after update on public.brand_page
  for each row execute function app.audit_row_change('brand_page');

alter table public.brand_page enable row level security;
revoke all on public.brand_page from anon, authenticated;
grant select on public.brand_page to anon, authenticated;
grant update (subtitle, intro, cta_label, cta_note, show_whatsapp, show_email, links, features_title, features)
  on public.brand_page to authenticated;
create policy brand_page_select on public.brand_page for select to anon, authenticated using (true);
create policy brand_page_update_admin on public.brand_page for update to authenticated
  using ((select app.is_super_admin())) with check ((select app.is_super_admin()));

insert into public.brand_page (subtitle, intro, cta_label, cta_note, links, features_title, features) values (
  'Restaurant software · Made in Pakistan',
  'Your menu, Wi-Fi, hours and guest feedback behind one QR code or NFC tag. Just like this page.',
  'Start your free trial',
  '30 days free · No card needed · Cancel anytime',
  '[{"label":"Plans and pricing","hint":"PKR, no setup fee","href":"/pricing","icon":"receipt"},
    {"label":"How it works","hint":"Live in about 10 minutes","href":"/#how-it-works","icon":"sparkles"},
    {"label":"Owner sign in","hint":"Manage your page","href":"/login","icon":"login"}]',
  'What your guests get',
  '[{"title":"Digital menu","body":"Photos, prices and search. Update it in seconds.","icon":"menu"},
    {"title":"Wi-Fi in one tap","body":"No more spelling out the password.","icon":"wifi"},
    {"title":"Private feedback","body":"Hear about problems before they become reviews.","icon":"feedback"},
    {"title":"QR and NFC","body":"Print-ready table cards. Codes never need reprinting.","icon":"qr"}]'
);
