-- One permissive SELECT policy per role per table (performance advisor 0006).

drop policy profiles_select_self on public.profiles;
drop policy profiles_select_team on public.profiles;
drop policy profiles_select_admin on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or (select app.is_super_admin())
    or app.can_view_member_profile(id)
  );

drop policy user_roles_select_self on public.user_roles;
drop policy user_roles_select_admin on public.user_roles;
create policy user_roles_select on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select app.is_super_admin()));

drop policy business_categories_select_active on public.business_categories;
drop policy business_categories_select_admin on public.business_categories;
create policy business_categories_select_anon on public.business_categories for select to anon
  using (is_active);
create policy business_categories_select on public.business_categories for select to authenticated
  using (is_active or (select app.is_super_admin()));

drop policy restaurants_select_public on public.restaurants;
drop policy restaurants_select_member on public.restaurants;
drop policy restaurants_select_admin on public.restaurants;
create policy restaurants_select_anon on public.restaurants for select to anon
  using (status = 'active' and is_published);
create policy restaurants_select on public.restaurants for select to authenticated
  using (
    (status = 'active' and is_published)
    or id in (select app.my_restaurant_ids())
    or (select app.is_super_admin())
  );

drop policy branches_select_public on public.restaurant_branches;
drop policy branches_select_member on public.restaurant_branches;
drop policy branches_select_admin on public.restaurant_branches;
create policy branches_select_anon on public.restaurant_branches for select to anon
  using (is_active and exists (
    select 1 from public.restaurants r
    where r.id = restaurant_id and r.status = 'active' and r.is_published));
create policy branches_select on public.restaurant_branches for select to authenticated
  using (
    restaurant_id in (select app.my_restaurant_ids())
    or (select app.is_super_admin())
    or (is_active and exists (
          select 1 from public.restaurants r
          where r.id = restaurant_id and r.status = 'active' and r.is_published))
  );

drop policy members_select_self on public.restaurant_members;
drop policy members_select_manager on public.restaurant_members;
drop policy members_select_admin on public.restaurant_members;
create policy members_select on public.restaurant_members for select to authenticated
  using (
    user_id = (select auth.uid())
    or restaurant_id in (select app.my_restaurant_ids('{owner,manager}'))
    or (select app.is_super_admin())
  );

drop policy member_branches_select_manager on public.member_branches;
drop policy member_branches_select_self on public.member_branches;
drop policy member_branches_select_admin on public.member_branches;
create policy member_branches_select on public.member_branches for select to authenticated
  using (
    restaurant_id in (select app.my_restaurant_ids('{owner,manager}'))
    or member_id in (select m.id from public.restaurant_members m where m.user_id = (select auth.uid()))
    or (select app.is_super_admin())
  );

drop policy settings_select_member on public.restaurant_settings;
drop policy settings_select_admin on public.restaurant_settings;
create policy settings_select on public.restaurant_settings for select to authenticated
  using (restaurant_id in (select app.my_restaurant_ids()) or (select app.is_super_admin()));

drop policy audit_select_manager on public.audit_logs;
drop policy audit_select_admin on public.audit_logs;
create policy audit_select on public.audit_logs for select to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')) or (select app.is_super_admin()));
