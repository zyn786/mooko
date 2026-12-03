-- Subscription + manual payment smoke test. Always rolls back. Success = "ALL_PASSED".
-- Run against staging (e.g. Supabase MCP execute_sql or psql); never leaves data behind.
do $$
declare
  owner uuid := gen_random_uuid();
  owner2 uuid := gen_random_uuid();
  mgr uuid := gen_random_uuid();
  invitee uuid := gen_random_uuid();
  admin uuid := gen_random_uuid();
  rest uuid; rest2 uuid; rest3 uuid; plan uuid; starter uuid; method uuid; method_usd uuid;
  pay uuid; pay2 uuid; outcome text;
  first_end timestamptz;
  n int; ok text := '';
begin
  insert into auth.users (id, email, aud, role) values
    (owner, 'sub-owner@t.mooko', 'authenticated', 'authenticated'),
    (owner2, 'sub-owner2@t.mooko', 'authenticated', 'authenticated'),
    (mgr, 'sub-mgr@t.mooko', 'authenticated', 'authenticated'),
    (invitee, 'sub-invitee@t.mooko', 'authenticated', 'authenticated'),
    (admin, 'sub-admin@t.mooko', 'authenticated', 'authenticated');
  insert into public.profiles (id, email) values
    (owner, 'sub-owner@t.mooko'), (owner2, 'sub-owner2@t.mooko'), (mgr, 'sub-mgr@t.mooko'),
    (invitee, 'sub-invitee@t.mooko'), (admin, 'sub-admin@t.mooko')
  on conflict (id) do nothing; -- the auth.users trigger may have created them already
  insert into public.user_roles (user_id, role) values (admin, 'super_admin');
  insert into public.plans (slug, name, price_minor, price_yearly_minor, currency, billing_period, is_active)
    values ('smoke-plan', 'Smoke', 100000, 1000000, 'PKR', 'monthly', true) returning id into plan;
  insert into public.plans (slug, name, price_minor, currency, billing_period, is_active)
    values ('smoke-free', 'Smoke Free', 0, 'PKR', 'monthly', true) returning id into starter;
  insert into public.payment_methods (name, account_number, currency, is_active)
    values ('Smoke Bank', '123456789', 'PKR', true) returning id into method;
  insert into public.payment_methods (name, account_number, currency, is_active)
    values ('Smoke USD', '987654321', 'USD', true) returning id into method_usd;

  -- Registration creates a published restaurant with a 30-day trial (D1).
  perform set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  execute 'set local role authenticated';
  rest := public.register_restaurant('Smoke Cafe', 'smoke-cafe', 'Lahore', '+923001234567', '', null);
  select count(*) into n from public.restaurants where id = rest and status = 'active' and is_published;
  if n <> 1 then raise exception 'FAIL published'; end if;
  select count(*) into n from public.restaurant_subscriptions
    where restaurant_id = rest and status = 'trialing' and trial_ends_at > now() + interval '29 days';
  if n <> 1 then raise exception 'FAIL trial'; end if;
  ok := ok || 'register_trial ';

  perform set_config('request.jwt.claims', json_build_object('sub', owner2, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  rest2 := public.register_restaurant('Smoke Two', 'smoke-two', 'Karachi', '+923001234568', '', null);

  -- Admin-created restaurants (owner invite flow) also get exactly one trial.
  perform set_config('request.jwt.claims', json_build_object('sub', admin, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  rest3 := public.admin_create_restaurant('Smoke Three', 'smoke-three', null, invitee);
  select count(*) into n from public.restaurant_subscriptions
    where restaurant_id = rest3 and status = 'trialing' and trial_ends_at > now() + interval '29 days';
  if n <> 1 then raise exception 'FAIL admin-create-trial'; end if;
  ok := ok || 'admin_create_trial ';

  -- Non-owner (manager) cannot submit a payment.
  execute 'reset role';
  insert into public.restaurant_members (restaurant_id, user_id, role, status) values (rest, mgr, 'manager', 'active');
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', mgr, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  begin
    perform public.submit_payment(rest, plan, method, 100000, 'PKR', 'REF-001', current_date, null, null, null);
    raise exception 'FAIL manager-submit';
  exception when others then
    if sqlerrm <> 'not_authorized' then raise; end if;
  end;
  ok := ok || 'manager_blocked ';

  -- Strict validation: amount, currency, interval and free plans come from the server.
  perform set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  begin
    perform public.submit_payment(rest, plan, method, 99999, 'PKR', 'REF-X1', null, null, null, null);
    raise exception 'FAIL amount';
  exception when others then
    if sqlerrm <> 'amount_mismatch' then raise; end if;
  end;
  begin
    perform public.submit_payment(rest, plan, method_usd, 100000, 'PKR', 'REF-X2', null, null, null, null);
    raise exception 'FAIL currency';
  exception when others then
    if sqlerrm <> 'currency_mismatch' then raise; end if;
  end;
  begin
    perform public.submit_payment(rest, plan, method, 100000, 'PKR', 'REF-X3', null, null, null, 'one_time');
    raise exception 'FAIL interval';
  exception when others then
    if sqlerrm <> 'invalid_interval' then raise; end if;
  end;
  begin
    perform public.submit_payment(rest, starter, method, 1, 'PKR', 'REF-X4', null, null, null, null);
    raise exception 'FAIL free-plan';
  exception when others then
    if sqlerrm <> 'plan_not_purchasable' then raise; end if;
  end;
  ok := ok || 'strict_amount ';

  -- Owner submits; a second open request is blocked; the subscription stays a trial.
  pay := public.submit_payment(rest, plan, method, 100000, 'pkr', 'REF-001', current_date, null, 'first', null);
  select count(*) into n from public.subscription_payments
    where id = pay and status = 'pending' and billing_interval = 'monthly' and currency = 'PKR';
  if n <> 1 then raise exception 'FAIL submit'; end if;
  begin
    perform public.submit_payment(rest, plan, method, 100000, 'PKR', 'REF-002', null, null, null, null);
    raise exception 'FAIL open-request';
  exception when others then
    if sqlerrm <> 'payment_pending' then raise; end if;
  end;
  select count(*) into n from public.restaurant_subscriptions where restaurant_id = rest and status = 'trialing';
  if n <> 1 then raise exception 'FAIL pending-activated'; end if;
  ok := ok || 'pending_no_activation ';

  -- Same reference on the same method from another restaurant is a duplicate.
  perform set_config('request.jwt.claims', json_build_object('sub', owner2, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  begin
    perform public.submit_payment(rest2, plan, method, 100000, 'PKR', 'ref-001', null, null, null, null);
    raise exception 'FAIL dup';
  exception when unique_violation then null;
  end;
  ok := ok || 'dup_ref_blocked ';

  -- Cross-tenant: owner2 can't see restaurant 1's payment or its proof files.
  select count(*) into n from public.subscription_payments where id = pay;
  if n <> 0 then raise exception 'FAIL cross-tenant-payment'; end if;
  execute 'reset role';
  insert into storage.objects (bucket_id, name) values ('payment-proofs', rest::text || '/proof.png');
  execute 'set local role authenticated';
  select count(*) into n from storage.objects where bucket_id = 'payment-proofs' and name = rest::text || '/proof.png';
  if n <> 0 then raise exception 'FAIL cross-tenant-proof-read'; end if;
  begin
    insert into storage.objects (bucket_id, name) values ('payment-proofs', rest::text || '/planted.png');
    raise exception 'FAIL cross-tenant-proof-write';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  select count(*) into n from storage.objects where bucket_id = 'payment-proofs' and name = rest::text || '/proof.png';
  if n <> 1 then raise exception 'FAIL owner-proof-read'; end if;
  ok := ok || 'proof_isolated ';

  -- Owner cannot approve, move subscription dates or change payment status.
  begin
    perform public.admin_review_payment(pay, true, null);
    raise exception 'FAIL owner-approve';
  exception when others then
    if sqlerrm <> 'not_authorized' then raise; end if;
  end;
  begin
    update public.restaurant_subscriptions set trial_ends_at = now() + interval '10 years' where restaurant_id = rest;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL owner-edit-sub'; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    update public.subscription_payments set status = 'approved' where id = pay;
    raise exception 'FAIL owner-edit-payment';
  exception when insufficient_privilege then null;
  end;
  ok := ok || 'owner_cannot_tamper ';

  -- Manager cannot read the payment (RLS is owner-or-super-admin only).
  perform set_config('request.jwt.claims', json_build_object('sub', mgr, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  select count(*) into n from public.subscription_payments where id = pay;
  if n <> 0 then raise exception 'FAIL rls-manager-read'; end if;
  ok := ok || 'rls_manager_hidden ';

  -- Super admin approves: atomic activation, double-approve blocked.
  perform set_config('request.jwt.claims', json_build_object('sub', admin, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  outcome := public.admin_review_payment(pay, true, null);
  if outcome <> 'activated' then raise exception 'FAIL outcome-activated: %', outcome; end if;
  select count(*) into n from public.subscription_payments where id = pay and status = 'approved' and reviewed_by = admin;
  if n <> 1 then raise exception 'FAIL approve'; end if;
  select current_period_end into first_end from public.restaurant_subscriptions
    where restaurant_id = rest and status = 'active' and price_snapshot_minor = 100000
      and current_period_end between now() + interval '27 days' and now() + interval '32 days';
  if first_end is null then raise exception 'FAIL active-sub'; end if;
  select count(*) into n from public.restaurant_subscriptions where restaurant_id = rest and status = 'trialing';
  if n <> 0 then raise exception 'FAIL trial-not-closed'; end if;
  begin
    perform public.admin_review_payment(pay, true, null);
    raise exception 'FAIL double';
  exception when others then
    if sqlerrm <> 'already_reviewed' then raise; end if;
  end;
  ok := ok || 'approve_once ';

  -- Rejection: needs a reason, never activates, owner can resubmit.
  perform set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  pay2 := public.submit_payment(rest, plan, method, 1000000, 'PKR', 'REF-003', null, null, null, 'yearly');
  perform set_config('request.jwt.claims', json_build_object('sub', admin, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  begin
    perform public.admin_review_payment(pay2, false, '  ');
    raise exception 'FAIL reason';
  exception when others then
    if sqlerrm <> 'reason_required' then raise; end if;
  end;
  outcome := public.admin_review_payment(pay2, false, 'Proof unreadable');
  if outcome <> 'rejected' then raise exception 'FAIL outcome-rejected'; end if;
  select count(*) into n from public.restaurant_subscriptions
    where restaurant_id = rest and status = 'active' and current_period_end = first_end;
  if n <> 1 then raise exception 'FAIL reject-changed-sub'; end if;
  ok := ok || 'reject_no_change ';

  -- Renewal (yearly): new period starts where the paid one ends; outcome = renewed.
  perform set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  pay2 := public.submit_payment(rest, plan, method, 1000000, 'PKR', 'REF-004', null, null, null, 'yearly');
  perform set_config('request.jwt.claims', json_build_object('sub', admin, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  outcome := public.admin_review_payment(pay2, true, null);
  if outcome <> 'renewed' then raise exception 'FAIL outcome-renewed: %', outcome; end if;
  select count(*) into n from public.restaurant_subscriptions
    where restaurant_id = rest and status = 'active' and current_period_start = first_end
      and current_period_end = first_end + interval '1 year' and price_snapshot_minor = 1000000;
  if n <> 1 then raise exception 'FAIL renewal-period'; end if;
  ok := ok || 'renewal ';

  -- Entitlement helper: service side only; anon/authenticated can't probe it.
  execute 'reset role';
  if not public.has_active_subscription(rest) then raise exception 'FAIL entitlement'; end if;
  if has_function_privilege('anon', 'public.has_active_subscription(uuid)', 'execute')
     or has_function_privilege('authenticated', 'public.has_active_subscription(uuid)', 'execute') then
    raise exception 'FAIL entitlement-exposed';
  end if;
  ok := ok || 'entitlement ';

  raise exception 'ALL_PASSED: %', ok;
end $$;
