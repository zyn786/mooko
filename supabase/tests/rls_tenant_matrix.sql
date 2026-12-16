-- Cross-tenant RLS matrix (Phase 10). Always rolls back. Success = "ALL_PASSED".
-- Seeds one row in every tenant table for restaurant A, then checks, table by table:
--   1. owner of restaurant B sees none of A's rows and can't update/delete them;
--   2. B can't insert rows into A (incl. making itself a member);
--   3. anon sees nothing while A is unpublished;
--   4. once A is published, anon sees only public data (never Wi-Fi secrets, feedback,
--      team, billing, settings, events or audit rows);
--   5. A's own owner sees A's data (positive control, so the matrix isn't vacuous).
do $$
declare
  owner_a uuid := gen_random_uuid();
  owner_b uuid := gen_random_uuid();
  rest_a uuid; rest_b uuid; branch_a uuid; member_a uuid; menu_a uuid; cat_a uuid;
  plan uuid; method uuid; device_a uuid; cust_a uuid; prog_a uuid; card_a uuid; reward_a uuid;
  t text; n int; ok text := '';
  tenant_tables text[] := array[
    'access_points', 'analytics_customer_stats', 'analytics_daily', 'analytics_hourly', 'audit_logs', 'consents', 'devices', 'engagement_events', 'events', 'feedback', 'member_branches',
    'loyalty_cards', 'loyalty_counter_codes', 'loyalty_programs', 'loyalty_rewards', 'loyalty_transactions',
    'menu_categories', 'menu_import_runs', 'menu_items', 'menus', 'notification_rules', 'notification_user_prefs', 'notifications',
    'analytics_item_daily', 'order_tables', 'orders', 'broadcasts', 'restaurant_branches', 'restaurant_members',
    'restaurant_settings', 'restaurant_social_links', 'restaurant_subscriptions', 'restaurant_wifi',
    'staff_pins', 'staff_sessions', 'subscription_notifications', 'subscription_payments'
  ];
  -- Public once published (guest pages read these through RLS).
  public_tables text[] := array['menu_categories', 'menu_items', 'menus', 'restaurant_branches', 'restaurant_social_links'];
  -- Owner-visible tables (positive control). Notifications are service-role only by design.
  owner_tables text[] := array[
    'access_points', 'devices', 'engagement_events', 'feedback', 'loyalty_programs', 'member_branches', 'menu_categories', 'menu_items',
    'menus', 'restaurant_branches', 'restaurant_members', 'restaurant_settings', 'restaurant_social_links',
    'restaurant_subscriptions', 'restaurant_wifi', 'subscription_payments'
  ];
begin
  -- Every tenant table in public must be in the matrix (a new table fails this test until added).
  select count(*) into n from information_schema.columns c
    join information_schema.tables tb on tb.table_schema = c.table_schema and tb.table_name = c.table_name
    where c.table_schema = 'public' and c.column_name = 'restaurant_id' and tb.table_type = 'BASE TABLE'
      and c.table_name <> all (tenant_tables);
  if n <> 0 then raise exception 'FAIL matrix-incomplete: % tenant table(s) not covered', n; end if;

  insert into auth.users (id, email, aud, role) values
    (owner_a, 'rls-a@t.mooko', 'authenticated', 'authenticated'),
    (owner_b, 'rls-b@t.mooko', 'authenticated', 'authenticated');
  insert into public.profiles (id, email) values (owner_a, 'rls-a@t.mooko'), (owner_b, 'rls-b@t.mooko')
    on conflict (id) do nothing;

  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', owner_a, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  rest_a := public.register_restaurant('RLS A', 'rls-a-cafe', 'Lahore', '+923001110001', '', null);
  perform set_config('request.jwt.claims', json_build_object('sub', owner_b, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  rest_b := public.register_restaurant('RLS B', 'rls-b-cafe', 'Lahore', '+923001110002', '', null);
  execute 'reset role';

  -- Lift A's branch limit (plan triggers run before RLS checks): the outsider branch insert below
  -- must be refused by RLS, not by the plan limit.
  update public.restaurant_subscriptions set custom_limits = '{"branches": null}'::jsonb where restaurant_id = rest_a;

  -- Seed one row per tenant table for A (as postgres).
  select id into branch_a from public.restaurant_branches where restaurant_id = rest_a limit 1;
  select id into member_a from public.restaurant_members where restaurant_id = rest_a and user_id = owner_a;
  insert into public.member_branches (member_id, branch_id, restaurant_id) values (member_a, branch_a, rest_a);
  insert into public.menus (restaurant_id) values (rest_a) returning id into menu_a;
  insert into public.menu_categories (restaurant_id, menu_id, name) values (rest_a, menu_a, 'Drinks') returning id into cat_a;
  insert into public.menu_items (restaurant_id, category_id, name, price_minor) values (rest_a, cat_a, 'Chai', 30000);
  insert into public.access_points (restaurant_id, code, label) values (rest_a, 'rsaxcdefgh', 'Table 1');
  insert into public.engagement_events (restaurant_id, type) values (rest_a, 'scan');
  perform app.publish_event('rls.tested', 'rls-matrix:' || rest_a, '{}'::jsonb, rest_a);
  insert into public.devices (restaurant_id, branch_id, label, secret_hash) values (rest_a, branch_a, 'Counter', repeat('c', 64)) returning id into device_a;
  insert into public.staff_pins (member_id, restaurant_id, pin_hmac) values (member_a, rest_a, repeat('d', 64));
  insert into public.staff_sessions (restaurant_id, member_id, device_id) values (rest_a, member_a, device_a);
  cust_a := (public.customer_create(repeat('9', 64)) ->> 'id')::uuid;
  perform public.customer_set_consent(repeat('9', 64), rest_a, 'push', true, 'prompt');
  insert into public.loyalty_programs (restaurant_id, kind, template, stamps_required, reward_label)
    values (rest_a, 'stamp_card', 'visit', 5, 'Free chai') returning id into prog_a;
  card_a := public.loyalty_join(cust_a, rest_a);
  perform public.loyalty_issue_counter_code(cust_a, rest_a, repeat('8', 64));
  insert into public.loyalty_rewards (restaurant_id, program_id, customer_id, card_id, label, redeem_by)
    values (rest_a, prog_a, cust_a, card_a, 'Free chai', now() + interval '30 days') returning id into reward_a;
  insert into public.loyalty_transactions (restaurant_id, program_id, program_version, customer_id, reward_id, kind, amount,
                                           actor_type, idempotency_key)
    values (rest_a, prog_a, 1, cust_a, reward_a, 'reward_issued', 0, 'system', 'rls-matrix');
  insert into public.menu_import_runs (restaurant_id) values (rest_a);
  insert into public.analytics_daily (restaurant_id, day, visits) values (rest_a, current_date, 3);
  insert into public.analytics_hourly (restaurant_id, day, hour, visits) values (rest_a, current_date, 12, 3);
  insert into public.analytics_customer_stats (customer_id, restaurant_id, first_seen, last_seen) values (cust_a, rest_a, now(), now());
  insert into public.notification_user_prefs (user_id, restaurant_id, rule_key, enabled) values (owner_a, rest_a, 'weekly_digest', false);
  insert into public.analytics_item_daily (restaurant_id, day, menu_item_id, qty, orders) values (rest_a, current_date, gen_random_uuid(), 2, 1);
  insert into public.order_tables (restaurant_id, branch_id, label, tag_code) values (rest_a, branch_a, 'Table 1', 'rsatabcdex');
  insert into public.orders (restaurant_id, branch_id, table_id, customer_id, ticket, local_day, total_minor, currency, client_key)
    select rest_a, branch_a, t.id, cust_a, 1, current_date, 30000, 'PKR', gen_random_uuid() from public.order_tables t where t.restaurant_id = rest_a;
  insert into public.broadcasts (restaurant_id, segment, channels, template, scheduled_at)
    values (rest_a, '{"kind": "all"}', array['push'], '{"title": "Hi", "body": "B", "url": "/b/a"}', now());
  insert into public.notification_rules (restaurant_id, rule_key, event_type, template_key, channel, recipient, class, enabled)
    values (rest_a, 'stamp_earned', 'stamp.earned', 'stamp_earned', 'push', 'customer', 'transactional', false);
  insert into public.notifications (event_id, restaurant_id, rule_key, template_key, channel, class, recipient_kind, recipient_id)
    values (gen_random_uuid(), rest_a, 'stamp_earned', 'stamp_earned', 'push', 'transactional', 'customer', cust_a);
  insert into public.feedback (restaurant_id, overall_rating, message) values (rest_a, 2, 'private complaint');
  insert into public.restaurant_social_links (restaurant_id, platform, url) values (rest_a, 'instagram', 'https://instagram.com/rlsa');
  insert into public.restaurant_wifi (restaurant_id, ssid, password_ciphertext) values (rest_a, 'RLS-A-WIFI', 'v1:secret');
  insert into public.subscription_notifications (restaurant_id, kind, dedupe_key) values (rest_a, 'trial_reminder', 'rls');
  insert into public.plans (slug, name, price_minor, currency, billing_period, is_active)
    values ('rls-plan', 'RLS', 100000, 'PKR', 'monthly', true) returning id into plan;
  insert into public.payment_methods (name, account_number, currency, is_active)
    values ('RLS Bank', '1', 'PKR', true) returning id into method;
  insert into public.subscription_payments (restaurant_id, plan_id, payment_method_id, amount_minor, transaction_reference)
    values (rest_a, plan, method, 100000, 'RLS-REF-1');
  update public.restaurants set is_published = false where id = rest_a;

  -- 1. Outsider owner B: no reads, no updates, no deletes on A.
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', owner_b, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  select count(*) into n from public.restaurants where id = rest_a;
  if n <> 0 then raise exception 'FAIL outsider-read restaurants'; end if;
  foreach t in array tenant_tables loop
    begin
      execute format('select count(*) from public.%I where restaurant_id = $1', t) into n using rest_a;
    exception when insufficient_privilege then n := 0; -- no grant at all is stricter than RLS
    end;
    if n <> 0 then raise exception 'FAIL outsider-read %', t; end if;
    begin
      execute format('update public.%I set restaurant_id = restaurant_id where restaurant_id = $1', t) using rest_a;
      get diagnostics n = row_count;
      if n <> 0 then raise exception 'FAIL outsider-update %', t; end if;
    exception when insufficient_privilege then null;
    end;
    begin
      execute format('delete from public.%I where restaurant_id = $1', t) using rest_a;
      get diagnostics n = row_count;
      if n <> 0 then raise exception 'FAIL outsider-delete %', t; end if;
    exception when insufficient_privilege then null;
    end;
  end loop;
  begin
    update public.restaurants set name = 'pwned' where id = rest_a;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL outsider-update restaurants'; end if;
  exception when insufficient_privilege then null;
  end;
  ok := ok || 'outsider_read_write ';

  -- 2. Outsider can't plant rows in A (each must be refused by privileges/RLS).
  begin insert into public.restaurant_members (restaurant_id, user_id, role, status) values (rest_a, owner_b, 'owner', 'active');
    raise exception 'FAIL outsider-insert restaurant_members'; exception when insufficient_privilege then null; end;
  begin insert into public.menus (restaurant_id) values (rest_a);
    raise exception 'FAIL outsider-insert menus'; exception when insufficient_privilege then null; end;
  begin insert into public.menu_categories (restaurant_id, menu_id, name) values (rest_a, menu_a, 'X');
    raise exception 'FAIL outsider-insert menu_categories'; exception when insufficient_privilege then null; end;
  begin insert into public.menu_items (restaurant_id, category_id, name, price_minor) values (rest_a, cat_a, 'X', 1);
    raise exception 'FAIL outsider-insert menu_items'; exception when insufficient_privilege then null; end;
  begin insert into public.access_points (restaurant_id, code, label) values (rest_a, 'rsaxcdefgk', 'X');
    raise exception 'FAIL outsider-insert access_points'; exception when insufficient_privilege then null; end;
  begin insert into public.restaurant_social_links (restaurant_id, platform, url) values (rest_a, 'facebook', 'https://facebook.com/x');
    raise exception 'FAIL outsider-insert restaurant_social_links'; exception when insufficient_privilege then null; end;
  begin insert into public.restaurant_wifi (restaurant_id, ssid, security) values (rest_a, 'EVIL', 'nopass');
    raise exception 'FAIL outsider-insert restaurant_wifi'; exception when insufficient_privilege then null; end;
  begin insert into public.restaurant_branches (restaurant_id, name) values (rest_a, 'Evil branch');
    raise exception 'FAIL outsider-insert restaurant_branches'; exception when insufficient_privilege then null; end;
  begin insert into public.restaurant_subscriptions (restaurant_id, plan_id, status) values (rest_a, plan, 'active');
    raise exception 'FAIL outsider-insert restaurant_subscriptions'; exception when insufficient_privilege then null; end;
  begin insert into public.subscription_payments (restaurant_id, plan_id, payment_method_id, amount_minor, transaction_reference)
      values (rest_a, plan, method, 100000, 'RLS-EVIL');
    raise exception 'FAIL outsider-insert subscription_payments'; exception when insufficient_privilege then null; end;
  begin insert into public.feedback (restaurant_id, overall_rating) values (rest_a, 1);
    raise exception 'FAIL outsider-insert feedback'; exception when insufficient_privilege then null; end;
  begin insert into public.engagement_events (restaurant_id, type) values (rest_a, 'scan');
    raise exception 'FAIL outsider-insert engagement_events'; exception when insufficient_privilege then null; end;
  begin insert into public.events (type, restaurant_id, idempotency_key) values ('rls.evil', rest_a, 'rls-evil');
    raise exception 'FAIL outsider-insert events'; exception when insufficient_privilege then null; end;
  begin insert into public.devices (restaurant_id, branch_id, label, secret_hash) values (rest_a, branch_a, 'Evil', repeat('e', 64));
    raise exception 'FAIL outsider-insert devices'; exception when insufficient_privilege then null; end;
  begin insert into public.loyalty_programs (restaurant_id, kind, reward_label) values (rest_a, 'perk_profile', 'Evil');
    raise exception 'FAIL outsider-insert loyalty_programs'; exception when insufficient_privilege then null; end;
  begin update public.staff_pins set failed_attempts = 0 where restaurant_id = rest_a;
    raise exception 'FAIL outsider-update staff_pins'; exception when insufficient_privilege then null; end;
  ok := ok || 'outsider_insert ';

  -- 3. Anon, A unpublished: nothing.
  execute 'reset role';
  execute 'set local role anon';
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  select count(*) into n from public.restaurants where id = rest_a;
  if n <> 0 then raise exception 'FAIL anon-read unpublished restaurants'; end if;
  foreach t in array tenant_tables loop
    begin
      execute format('select count(*) from public.%I where restaurant_id = $1', t) into n using rest_a;
      if n <> 0 then raise exception 'FAIL anon-read unpublished %', t; end if;
    exception when insufficient_privilege then null;
    end;
  end loop;
  ok := ok || 'anon_unpublished ';

  -- 4. Anon, A published: only guest-facing tables.
  execute 'reset role';
  update public.restaurants set is_published = true where id = rest_a;
  execute 'set local role anon';
  select count(*) into n from public.restaurants where id = rest_a;
  if n <> 1 then raise exception 'FAIL anon-read published restaurant'; end if;
  foreach t in array tenant_tables loop
    begin
      execute format('select count(*) from public.%I where restaurant_id = $1', t) into n using rest_a;
    exception when insufficient_privilege then n := 0;
    end;
    if t = any (public_tables) then
      if n = 0 then raise exception 'FAIL anon-missing public %', t; end if;
    elsif n <> 0 then
      raise exception 'FAIL anon-leak %', t;
    end if;
  end loop;
  ok := ok || 'anon_published_public_only ';

  -- 5. Positive control: A's owner sees A's data.
  execute 'reset role';
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', owner_a, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  foreach t in array owner_tables loop
    execute format('select count(*) from public.%I where restaurant_id = $1', t) into n using rest_a;
    if n = 0 then raise exception 'FAIL owner-cannot-see %', t; end if;
  end loop;
  begin
    select count(*) into n from public.subscription_notifications where restaurant_id = rest_a;
  exception when insufficient_privilege then n := 0;
  end;
  if n <> 0 then raise exception 'FAIL notifications-visible'; end if;
  -- The V2 event log is service role + Super Admin only, even for the restaurant's own owner.
  select count(*) into n from public.events where restaurant_id = rest_a;
  if n <> 0 then raise exception 'FAIL events-visible-to-owner'; end if;
  -- PIN hashes and staff session rows are readable by nobody but the definer RPCs.
  foreach t in array array['consents', 'loyalty_cards', 'loyalty_counter_codes', 'loyalty_rewards', 'loyalty_transactions',
                           'menu_import_runs', 'notification_rules', 'notifications', 'staff_pins', 'staff_sessions',
                           'analytics_daily', 'analytics_hourly', 'analytics_customer_stats', 'notification_user_prefs',
                           'analytics_item_daily', 'order_tables', 'orders', 'broadcasts'] loop
    begin
      execute format('select count(*) from public.%I where restaurant_id = $1', t) into n using rest_a;
      raise exception 'FAIL %-readable-by-owner', t;
    exception when insufficient_privilege then null;
    end;
  end loop;
  ok := ok || 'owner_control ';

  raise exception 'ALL_PASSED: %', ok;
end $$;
