-- V2 customers (M4) smoke test. Always rolls back. Success = error message starting with "ALL_PASSED".
-- Stages, verification (expiry, idempotent message id, single use), merge, consents per restaurant,
-- self-service delete, and that nobody but the service role can reach customer tables or RPCs.
do $$
declare
  dev_a text := repeat('a', 64); dev_b text := repeat('b', 64); dev_c text := repeat('c', 64);
  code1 text := repeat('1', 64); code2 text := repeat('2', 64); code3 text := repeat('3', 64); code4 text := repeat('4', 64);
  num text := '+923001234567';
  r uuid; r_off uuid; u_owner uuid := gen_random_uuid();
  res jsonb; a uuid; b uuid; req uuid; n int; txt text; ok text := '';
begin
  insert into public.restaurants (name, slug, status) values ('Cust Cafe', 'cust-cafe-smoke', 'active') returning id into r;
  insert into public.restaurants (name, slug, status) values ('Cust Off', 'cust-off-smoke', 'suspended') returning id into r_off;

  -- 1. Opt-in creates an anonymous customer with platform-wide profile_data consent.
  res := public.customer_create(dev_a);
  a := (res ->> 'id')::uuid;
  if res ->> 'stage' <> 'anonymous' or jsonb_array_length(res -> 'consents') <> 1
     or res -> 'consents' -> 0 ->> 'type' <> 'profile_data' then raise exception 'FAIL create: %', res; end if;
  if public.customer_get(repeat('f', 64)) is not null then raise exception 'FAIL unknown-device'; end if;
  select count(*) into n from public.events where type = 'customer.created' and subject_id = a;
  if n <> 1 then raise exception 'FAIL created-event'; end if;
  ok := ok || 'create ';

  -- 2. Stages and profile validation; events carry field names, never values.
  res := public.customer_update_profile(dev_a, '  Ayesha ', null, null, null);
  if res ->> 'stage' <> 'identified' or res ->> 'name' <> 'Ayesha' then raise exception 'FAIL identified: %', res; end if;
  begin
    perform public.customer_update_profile(dev_a, 'Ayesha', null, 2, 30);
    raise exception 'FAIL feb-30';
  exception when check_violation then null;
  end;
  begin
    perform public.customer_update_profile(dev_a, 'Ayesha', 'not-an-email', null, null);
    raise exception 'FAIL bad-email';
  exception when check_violation then null;
  end;
  res := public.customer_update_profile(dev_a, 'Ayesha', 'Ayesha@Example.com', 2, 29);
  if res ->> 'email' <> 'ayesha@example.com' or res ->> 'stage' <> 'identified' then raise exception 'FAIL email: %', res; end if;
  select payload::text into txt from public.events
  where type = 'customer.profile_updated' and subject_id = a and payload -> 'fields' ? 'email';
  if txt is null or txt not like '%"birthday"%' or txt like '%ayesha@%' or txt like '%Ayesha%' then
    raise exception 'FAIL profile-event-payload: %', txt;
  end if;
  ok := ok || 'stages ';

  -- 3. Verification: wrong/expired/used codes do nothing; the right one verifies once.
  res := public.customer_start_verification(dev_a, code1);
  req := (res ->> 'request_id')::uuid;
  if public.customer_complete_verification(code2, num, 'wamid.1') <> 'no_match' then raise exception 'FAIL wrong-code'; end if;
  update public.verification_requests set expires_at = now() - interval '1 second' where id = req;
  if public.customer_complete_verification(code1, num, 'wamid.2') <> 'expired' then raise exception 'FAIL expired'; end if;
  if public.customer_verification_status(dev_a, req) <> 'expired' then raise exception 'FAIL status-expired'; end if;
  res := public.customer_start_verification(dev_a, code3);
  req := (res ->> 'request_id')::uuid;
  if public.customer_complete_verification(code3, num, 'wamid.3') <> 'verified' then raise exception 'FAIL verify'; end if;
  if public.customer_complete_verification(code3, num, 'wamid.3') <> 'duplicate' then raise exception 'FAIL dup-message'; end if;
  if public.customer_complete_verification(code3, num, 'wamid.4') <> 'no_match' then raise exception 'FAIL code-reuse'; end if;
  if public.customer_verification_status(dev_a, req) <> 'verified' then raise exception 'FAIL status-verified'; end if;
  res := public.customer_get(dev_a);
  if res ->> 'stage' <> 'complete' or res ->> 'whatsapp' <> num then raise exception 'FAIL complete: %', res; end if;
  begin
    perform public.customer_complete_verification(code3, '923001234567', 'wamid.5');
    raise exception 'FAIL bad-number';
  exception when invalid_parameter_value then null;
  end;
  select count(*) into n from public.events where type = 'customer.verified' and subject_id = a;
  if n <> 1 then raise exception 'FAIL verified-event'; end if;
  ok := ok || 'verify ';

  -- 4. Consents are per restaurant (profile_data platform-wide); grant/revoke publish once each.
  res := public.customer_set_consent(dev_a, r, 'push', true, 'prompt');
  res := public.customer_set_consent(dev_a, r, 'push', true, 'prompt');  -- no duplicate
  if jsonb_array_length(res -> 'consents') <> 2 then raise exception 'FAIL consent-grant: %', res; end if;
  if not public.customer_has_consent(a, r, 'push') then raise exception 'FAIL has-consent'; end if;
  if public.customer_has_consent(a, null, 'push') then raise exception 'FAIL platform-push'; end if;
  begin
    perform public.customer_set_consent(dev_a, null, 'push', true, 'prompt');
    raise exception 'FAIL push-needs-restaurant';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.customer_set_consent(dev_a, r_off, 'push', true, 'prompt');
    raise exception 'FAIL suspended-restaurant';
  exception when invalid_parameter_value then null;
  end;
  perform public.customer_set_consent(dev_a, r, 'push', false, 'profile');
  if public.customer_has_consent(a, r, 'push') then raise exception 'FAIL revoke'; end if;
  perform public.customer_set_consent(dev_a, r, 'push', true, 'profile');
  select count(*) into n from public.consents where customer_id = a and type = 'push';
  if n <> 2 then raise exception 'FAIL consent-history: %', n; end if;
  select count(*) into n from public.events where type = 'consent.changed' and restaurant_id = r;
  if n <> 3 then raise exception 'FAIL consent-events: %', n; end if;
  ok := ok || 'consents ';

  -- 5. Merge: a second browser verifies the same number → it joins the existing customer.
  res := public.customer_create(dev_b);
  b := (res ->> 'id')::uuid;
  perform public.customer_update_profile(dev_b, 'Ayesha K', null, null, null);
  perform public.customer_set_consent(dev_b, r, 'whatsapp_marketing', true, 'prompt');
  res := public.customer_start_verification(dev_b, code4);
  req := (res ->> 'request_id')::uuid;
  if public.customer_complete_verification(code4, num, 'wamid.6') <> 'merged' then raise exception 'FAIL merge'; end if;
  if public.customer_verification_status(dev_b, req) <> 'verified' then raise exception 'FAIL merge-status'; end if;
  res := public.customer_get(dev_b);
  if (res ->> 'id')::uuid <> a or res ->> 'name' <> 'Ayesha' then raise exception 'FAIL device-moved: %', res; end if;
  if not public.customer_has_consent(a, r, 'whatsapp_marketing') then raise exception 'FAIL consent-moved'; end if;
  select count(*) into n from public.consents where customer_id = a and type = 'profile_data' and revoked_at is null;
  if n <> 1 then raise exception 'FAIL profile-consent-dedup'; end if;
  select count(*) into n from public.customers where id = b and merged_into = a and deleted_at is not null and name is null;
  if n <> 1 then raise exception 'FAIL merged-row-wiped'; end if;
  select count(*) into n from public.events where type = 'customer.merged'
    and payload ->> 'from_customer_id' = b::text and payload ->> 'into_customer_id' = a::text;
  if n <> 1 then raise exception 'FAIL merged-event'; end if;
  ok := ok || 'merge ';

  -- 6. Nobody but the service role reaches customer data.
  insert into auth.users (id, email, aud, role) values (u_owner, 'cust-owner@t.mooko', 'authenticated', 'authenticated');
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at) values (r, u_owner, 'owner', 'active', now());
  perform set_config('request.jwt.claims', json_build_object('sub', u_owner, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  foreach txt in array array['customers', 'customer_devices', 'verification_requests', 'consents'] loop
    begin
      execute format('select count(*) from public.%I', txt) into n;
      raise exception 'FAIL owner-reads %', txt;
    exception when insufficient_privilege then null;
    end;
  end loop;
  begin
    perform public.customer_get(dev_a);
    raise exception 'FAIL owner-rpc';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
  begin
    perform public.customer_complete_verification(code1, num, 'wamid.x');
    raise exception 'FAIL anon-complete';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  ok := ok || 'rls ';

  -- 7. Self-service delete wipes personal data on every device.
  if not public.customer_delete(dev_a) then raise exception 'FAIL delete'; end if;
  if public.customer_get(dev_a) is not null or public.customer_get(dev_b) is not null then raise exception 'FAIL devices-forgotten'; end if;
  select count(*) into n from public.customers where id = a and deleted_at is not null and whatsapp_e164 is null and email is null;
  if n <> 1 then raise exception 'FAIL wiped'; end if;
  select count(*) into n from public.consents where customer_id = a and revoked_at is null;
  if n <> 0 then raise exception 'FAIL consents-revoked'; end if;
  select count(*) into n from public.verification_requests where customer_id = a;
  if n <> 0 then raise exception 'FAIL requests-deleted'; end if;
  -- The number is free again: a new customer can verify it.
  res := public.customer_create(dev_c);
  perform public.customer_start_verification(dev_c, repeat('5', 64));
  if public.customer_complete_verification(repeat('5', 64), num, 'wamid.7') <> 'verified' then raise exception 'FAIL number-freed'; end if;
  ok := ok || 'delete ';

  raise exception 'ALL_PASSED: %', ok;
end $$;
