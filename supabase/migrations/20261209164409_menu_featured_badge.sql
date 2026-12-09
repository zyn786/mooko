-- Featured menu on the guest profile page (/b/[slug]).
--
-- Owners already mark items Featured (menu_items.is_featured). This adds:
--   * featured_badge: the small label on the Featured card (Signature / Chef's pick / Popular).
--   * a cap of 6 featured items per restaurant, enforced in the DB (the Server Action checks
--     too, for a friendlier message). Existing rows over the cap are left alone; the cap only
--     applies when an item becomes featured.

alter table public.menu_items
  add column featured_badge text;

alter table public.menu_items
  add constraint menu_items_featured_badge_check
  check (featured_badge is null or featured_badge in ('signature', 'chefs_pick', 'popular'));

-- Owners/managers update items through RLS + column grants; extend the grant.
grant update (featured_badge) on public.menu_items to authenticated;

comment on column public.menu_items.featured_badge is
  'Label on the guest Featured card: signature | chefs_pick | popular; null = no label.';

create or replace function public.enforce_featured_limit()
returns trigger
language plpgsql
-- Definer: the count must see every item of the restaurant, whatever the caller's RLS.
-- It only reads and raises; it writes nothing.
security definer
set search_path = ''
as $$
begin
  if new.is_featured and (tg_op = 'INSERT' or not old.is_featured) then
    -- Per-restaurant lock for this transaction, so two concurrent saves can't both pass the count.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('featured:' || new.restaurant_id::text, 0));
    if (
      select count(*) from public.menu_items
      where restaurant_id = new.restaurant_id and is_featured and id <> new.id
    ) >= 6 then
      raise exception 'featured_limit_reached' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_featured_limit() from public, anon, authenticated;

drop trigger if exists enforce_featured_limit on public.menu_items;
create trigger enforce_featured_limit
  before insert or update of is_featured on public.menu_items
  for each row execute function public.enforce_featured_limit();
