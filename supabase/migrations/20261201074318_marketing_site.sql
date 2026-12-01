-- Public pricing: anyone may read ACTIVE plans (marketing /pricing page).
grant select (id, slug, name, description, price_minor, billing_period, limits, sort_order, is_active)
  on public.plans to anon;
create policy plans_select_public on public.plans for select to anon using (is_active);
drop policy plans_select on public.plans;
create policy plans_select on public.plans for select to authenticated using (
  is_active
  or (select app.is_super_admin())
  or id in (
    select s.plan_id from public.restaurant_subscriptions s
    where s.restaurant_id in (select app.my_restaurant_ids('{owner}'))
  )
);

-- Contact form submissions. Written only by the server (service role) after validation,
-- honeypot and rate limits; readable/updatable only by Super Admins.
create table public.contact_requests (
  id              uuid primary key default gen_random_uuid(),
  name            text not null check (char_length(name) between 2 and 120),
  email           text not null check (char_length(email) <= 254),
  phone           text check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  restaurant_name text check (char_length(restaurant_name) <= 120),
  city            text check (char_length(city) <= 80),
  message         text not null check (char_length(message) between 10 and 2000),
  status          text not null default 'new' check (status in ('new', 'handled')),
  handled_by      uuid references public.profiles(id) on delete set null,
  handled_at      timestamptz,
  created_at      timestamptz not null default now()
);
create index contact_requests_created_idx on public.contact_requests (created_at desc);
create index contact_requests_handled_by_idx on public.contact_requests (handled_by);

alter table public.contact_requests enable row level security;
revoke all on public.contact_requests from anon, authenticated;
grant select on public.contact_requests to authenticated;
grant update (status) on public.contact_requests to authenticated;

create policy contact_requests_select on public.contact_requests for select to authenticated
  using ((select app.is_super_admin()));
create policy contact_requests_update on public.contact_requests for update to authenticated
  using ((select app.is_super_admin())) with check ((select app.is_super_admin()));

create or replace function app.stamp_contact_handled()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    new.handled_by := case when new.status = 'handled' then (select auth.uid()) else null end;
    new.handled_at := case when new.status = 'handled' then now() else null end;
  end if;
  return new;
end;
$$;
create trigger contact_requests_handled before update on public.contact_requests
  for each row execute function app.stamp_contact_handled();
