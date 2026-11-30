-- =============================================================================
-- Mooko — Phase 6: private guest feedback
-- Guests submit through a rate-limited server action (service role insert after
-- validation). Owners/managers read their own restaurant's feedback and change
-- its status; reviewer + timestamp are stamped by trigger, not by the client.
-- =============================================================================

create table public.feedback (
  id                 uuid primary key default gen_random_uuid(),
  restaurant_id      uuid not null references public.restaurants (id) on delete cascade,
  overall_rating     smallint not null check (overall_rating between 1 and 5),
  food_rating        smallint check (food_rating between 1 and 5),
  service_rating     smallint check (service_rating between 1 and 5),
  atmosphere_rating  smallint check (atmosphere_rating between 1 and 5),
  message            text check (char_length(message) <= 2000),
  contact_name       text check (char_length(contact_name) <= 80),
  contact_email      extensions.citext check (char_length(contact_email) <= 254),
  contact_phone      text check (contact_phone ~ '^\+[1-9][0-9]{7,14}$'),
  status             text not null default 'new' check (status in ('new', 'reviewed', 'archived')),
  reviewed_by        uuid references public.profiles (id) on delete set null,
  reviewed_at        timestamptz,
  session_hash       text check (char_length(session_hash) <= 64),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index feedback_restaurant_status_idx on public.feedback (restaurant_id, status, created_at desc);
create index feedback_restaurant_created_idx on public.feedback (restaurant_id, created_at desc);
create index feedback_reviewed_by_idx on public.feedback (reviewed_by);
create trigger feedback_updated_at before update on public.feedback
  for each row execute function app.set_updated_at();

-- Stamp who handled the feedback; clients can only change `status`.
create function app.stamp_feedback_review()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    if new.status = 'new' then
      new.reviewed_by := null;
      new.reviewed_at := null;
    else
      new.reviewed_by := (select auth.uid());
      new.reviewed_at := now();
    end if;
  end if;
  return new;
end;
$$;
create trigger feedback_stamp_review before update on public.feedback
  for each row execute function app.stamp_feedback_review();

alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant select on public.feedback to authenticated;
grant update (status) on public.feedback to authenticated;

create policy feedback_select on public.feedback for select to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')) or (select app.is_super_admin()));
create policy feedback_update on public.feedback for update to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')))
  with check (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')));
