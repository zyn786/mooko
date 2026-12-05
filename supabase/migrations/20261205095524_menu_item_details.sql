-- Menu item details: serving size, prep time, calories and size/price options.
--
-- variants: up to 6 options, e.g. [{"label":"Half","price_minor":120000},{"label":"Full","price_minor":220000}].
-- Prices are integer minor units (paisa), like price_minor. When options exist, price_minor
-- must equal the cheapest option, so lists and sorting can keep using price_minor ("from PKR …").
-- Stored on the item row so the item and its options save in one statement under the
-- existing RLS policies and column grants.

create or replace function app.menu_variants_ok(variants jsonb, price_minor bigint)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    jsonb_typeof(variants) = 'array'
    and jsonb_array_length(variants) <= 6
    and (
      jsonb_array_length(variants) = 0
      or (
        -- every option: exactly {label, price_minor}, label 1–30 chars, whole non-negative price
        not exists (
          select 1
          from jsonb_array_elements(variants) as v
          where jsonb_typeof(v) <> 'object'
             or (select count(*) from jsonb_object_keys(v)) <> 2
             or jsonb_typeof(v -> 'label') <> 'string'
             or char_length(btrim(v ->> 'label')) not between 1 and 30
             or jsonb_typeof(v -> 'price_minor') <> 'number'
             or (v ->> 'price_minor') !~ '^[0-9]{1,12}$'
             or (v ->> 'price_minor')::bigint > 100000000000
        )
        -- labels unique (case-insensitive)
        and (select count(distinct lower(btrim(v ->> 'label'))) from jsonb_array_elements(variants) as v)
            = jsonb_array_length(variants)
        -- the item's price is the cheapest option
        and price_minor = (select min((v ->> 'price_minor')::bigint) from jsonb_array_elements(variants) as v)
      )
    )
$$;

-- Evaluated by the CHECK constraint when owners/managers insert or update items.
revoke execute on function app.menu_variants_ok(jsonb, bigint) from public, anon, authenticated;
grant execute on function app.menu_variants_ok(jsonb, bigint) to authenticated, service_role;

alter table public.menu_items
  add column serving_size  text     check (char_length(serving_size) between 1 and 40),
  add column prep_minutes  smallint check (prep_minutes between 1 and 240),
  add column calories_kcal integer  check (calories_kcal between 0 and 10000),
  add column variants      jsonb    not null default '[]'::jsonb;

alter table public.menu_items
  add constraint menu_items_variants_check check (app.menu_variants_ok(variants, price_minor));

-- Owners/managers already update items through RLS + column grants; extend the grant.
-- Staff still have no UPDATE policy on menu_items, so they can't touch these.
grant update (serving_size, prep_minutes, calories_kcal, variants) on public.menu_items to authenticated;

comment on column public.menu_items.variants is
  'Size/price options [{label, price_minor}], max 6; price_minor = cheapest option when non-empty.';
