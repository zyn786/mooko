-- Menu item tags: a fixed set of labels guests see as icons on an item.
--
-- V1 set (owner decision 2026-12-09): spicy, veg, new. No allergen tags: a missing
-- "contains nuts" would read as "nut-free". Adding a tag later = new migration that
-- replaces the check constraint.
-- Stored on the item row, so it saves with the item under the existing RLS policies.

alter table public.menu_items
  add column tags text[] not null default '{}'::text[];

alter table public.menu_items
  add constraint menu_items_tags_check check (
    tags <@ array['spicy', 'veg', 'new']::text[]
    and cardinality(tags) <= 3
    and array_position(tags, null) is null
  );

-- Owners/managers update items through RLS + column grants; extend the grant.
-- Staff have no UPDATE policy on menu_items, so they can't change tags.
grant update (tags) on public.menu_items to authenticated;

comment on column public.menu_items.tags is
  'Guest-facing labels: subset of {spicy, veg, new}.';
