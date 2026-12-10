-- Pre-launch cleanup of test data in PAYKARO (production). NOT a migration; never run automatically.
-- Owner-approved list 2026-12-11; run only after the owner says "delete now".
--
-- Deletes 10 restaurants (cascades to menus, feedback, members, events, Wi-Fi, subscriptions):
--   e2e-cafe, e2e-other-cafe, e2e-status-cafe, e2e-expired-cafe, e2e-signup-cafe-mx7n25g8,
--   e2e-big-cafe, demo-cafe, darwesh-cafe, zubyan-coffee, genxdigitizing
-- and 11 login accounts: test-style emails not belonging to any kept restaurant (incl. the test
-- super admin). Keeps cafe-praha, the real super admin and all non-test accounts. audit_logs stay.
--
-- Backup: schema backup_20261211 (private) holds a copy of every row this deletes, taken
-- 2026-12-11. Rows added since (e.g. new E2E runs or analytics events) are NOT in it, so refresh
-- step 1 first if time has passed.
--
-- Uploaded files in Supabase Storage (feedback photos, payment proofs) for these restaurants are
-- not removed by this script.

-- 1. (Optional) refresh the snapshot: drop schema backup_20261211 cascade; then re-run the
--    snapshot block from the 2026-12-11 session (see cleanup-report.md).

-- 2. Delete, with guards (whole block rolls back on any failed check).
do $$
declare n_r int; n_u int;
begin
  if exists (select 1 from public.restaurants where slug = 'cafe-praha' and id in (select id from backup_20261211.del_restaurant_ids)) then
    raise exception 'guard: cafe-praha is in the delete set';
  end if;
  if not exists (select 1 from public.user_roles ur where ur.revoked_at is null
                 and ur.user_id not in (select id from backup_20261211.del_user_ids)) then
    raise exception 'guard: no super admin would remain';
  end if;

  delete from public.restaurants where id in (select id from backup_20261211.del_restaurant_ids);
  get diagnostics n_r = row_count;
  delete from auth.users where id in (select id from backup_20261211.del_user_ids);
  get diagnostics n_u = row_count;

  if n_r <> 10 or n_u <> 11 then
    raise exception 'guard: deleted % restaurants and % users, expected 10 and 11; rolled back', n_r, n_u;
  end if;
end $$;

-- 3. Check.
select
  (select string_agg(slug, ', ') from public.restaurants) as remaining_restaurants,
  (select count(*) from auth.users) as users_left,
  (select count(*) from public.user_roles where revoked_at is null) as active_admin_roles;

-- 4. A few weeks after launch, when nothing needs restoring: drop schema backup_20261211 cascade;
