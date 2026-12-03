-- Subscription + manual payment smoke test. Always rolls back. Success = "ALL_PASSED".
do $$
declare
  owner uuid := gen_random_uuid();
  other uuid := gen_random_uuid();
  admin uuid := gen_random_uuid();
  rest uuid; plan uuid; method uuid; pay uuid;
  n int; ok text := '';
begin
  insert into auth.users (id, email, aud, role) values
    (owner, 'sub-owner@t.mooko', 'authenticated', 'authenticated'),
    (other, 'sub-other@t.mooko', 'authenticated', 'authenticated'),
    (admin, 'sub-admin@t.mooko', 'authenticated', 'authenticated');
  insert into public.profiles (id, email) values
    (owner, 'sub-owner@t.mooko'), (other, 'sub-other@t.mooko'), (admin, 'sub-admin@t.mooko');
  insert into public.user_roles (user_id, role) values (admin, 'super_admin');
  insert into public.plans (slug, name, price_minor, billing_period, is_active)
    values ('smoke-plan', 'Smoke', 100000, 'monthly', true) returning id into plan;
  insert into public.payment_methods (name, account_number, is_active)
    values ('Smoke Bank', '123456789', true) returning id into method;

  -- Registration creates a published restaurant with a 30-day trial (D1).
  perform set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  execute 'set local role authenticated';
  rest := public.register_restaurant('Smoke Cafe', 'smoke-cafe', 'Lahore', '+923001234567', '', null);
  select count(*) into n from public.restaurants where id = rest and status = 'active' and is_published;
  if n <> 1 then raise exception 'FAIL published'; end if;
  select count(*) into n from public.restaurant_subscriptions
    where restaurant_id = rest and status = 'trialing' and trial_ends_at > now();
  if n <> 1 then raise exception 'FAIL trial'; end if;
  ok := ok || 'register ';

  -- Non-owner (manager) cannot submit a payment.
  insert into public.restaurant_members (restaurant_id, user_id, role, status) values (rest, other, 'manager', 'active');
  perform set_config('request.jwt.claims', json_build_object('sub', other, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  begin
    perform public.submit_payment(rest, plan, method, 100000, 'PKR', 'REF-001', current_date, null, null);
    raise exception 'FAIL manager-submit';
  exception when others then
    if sqlerrm <> 'not_authorized' then raise; end if;
  end;
  ok := ok || 'manager_blocked ';

  -- Owner submits; duplicate reference blocked.
  perform set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  pay := public.submit_payment(rest, plan, method, 100000, 'PKR', 'REF-001', current_date, null, null);
  begin
    perform public.submit_payment(rest, plan, method, 100000, 'PKR', 'REF-001', current_date, null, null);
    raise exception 'FAIL dup';
  exception when unique_violation then null;
  end;
  ok := ok || 'dup_blocked ';

  -- Owner cannot approve.
  begin
    perform public.admin_review_payment(pay, true, null);
    raise exception 'FAIL owner-approve';
  exception when others then
    if sqlerrm <> 'not_authorized' then raise; end if;
  end;
  ok := ok || 'owner_cannot_approve ';

  -- Manager cannot read the payment (RLS is owner-or-super-admin only).
  perform set_config('request.jwt.claims', json_build_object('sub', other, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  select count(*) into n from public.subscription_payments where id = pay;
  if n <> 0 then raise exception 'FAIL rls-manager-read'; end if;
  ok := ok || 'rls_manager_hidden ';

  -- Super admin approves: atomic activation, double-approve blocked.
  perform set_config('request.jwt.claims', json_build_object('sub', admin, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  perform public.admin_review_payment(pay, true, null);
  select count(*) into n from public.subscription_payments where id = pay and status = 'approved' and reviewed_by = admin;
  if n <> 1 then raise exception 'FAIL approve'; end if;
  select count(*) into n from public.restaurant_subscriptions
    where restaurant_id = rest and status = 'active' and current_period_end > now() and price_snapshot_minor = 100000;
  if n <> 1 then raise exception 'FAIL active-sub'; end if;
  begin
    perform public.admin_review_payment(pay, true, null);
    raise exception 'FAIL double';
  exception when others then
    if sqlerrm <> 'already_reviewed' then raise; end if;
  end;
  ok := ok || 'double_blocked ';

  -- Entitlement helper reflects the active subscription.
  if not public.has_active_subscription(rest) then raise exception 'FAIL entitlement'; end if;
  ok := ok || 'entitlement ';

  raise exception 'ALL_PASSED: %', ok;
end $$;
