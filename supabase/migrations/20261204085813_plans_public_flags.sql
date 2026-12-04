-- /pricing (anon) needs the Chain + "Most popular" flags. Column-level grant, like the rest of plans.
grant select (contact_sales, is_featured) on public.plans to anon;
