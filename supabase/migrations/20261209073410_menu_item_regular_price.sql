-- Discounts: an item's regular price, shown struck through next to price_minor (what guests pay).
-- Minor units like price_minor. Only for single-price items (not with size options), and only
-- when it is actually higher than the price, so a "discount" can't show a higher number.

alter table public.menu_items
  add column compare_at_price_minor bigint;

alter table public.menu_items
  add constraint menu_items_compare_at_price_check check (
    compare_at_price_minor is null
    or (
      compare_at_price_minor > price_minor
      and compare_at_price_minor <= 100000000000
      and jsonb_array_length(variants) = 0
    )
  );

-- Owners/managers update items through RLS + column grants; extend the grant.
grant update (compare_at_price_minor) on public.menu_items to authenticated;

comment on column public.menu_items.compare_at_price_minor is
  'Regular price before a discount (minor units); null = no discount. Must be > price_minor.';
