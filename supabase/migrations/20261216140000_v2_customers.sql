-- =============================================================================
-- V2 milestone M4: customer identity (docs/v2/M4-customers-plan.md, approved 2026-12-16).
-- Additive: four new tables and service-role RPCs. Owned by the Identity engine.
--
-- Customers have no Supabase Auth user. A browser that opted in holds an httpOnly cookie
-- `<device id>.<secret>`; only SHA-256(secret) is stored. Every table here has RLS on and no
-- grants: restaurants never see customers, and the app reaches them only through the RPCs
-- below, granted to service_role and keyed by the cookie hash.
-- =============================================================================

create table public.customers (
  id            uuid primary key default app.uuid_v7(),
  name          text check (char_length(name) between 1 and 60),
  whatsapp_e164 text unique check (whatsapp_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  verified_at   timestamptz,
  email         text check (char_length(email) <= 254 and email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  birth_month   smallint check (birth_month between 1 and 12),
  birth_day     smallint check (birth_day between 1 and 31),
  merged_into   uuid references public.customers (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  -- A number is stored only once WhatsApp confirmed it.
  check ((whatsapp_e164 is null) = (verified_at is null)),
  check ((birth_month is null) = (birth_day is null)),
  check (birth_day <= case when birth_month = 2 then 29 when birth_month in (4, 6, 9, 11) then 30 else 31 end),
  -- Deleted (or merged) rows keep no personal data.
  check (deleted_at is null or (name is null and whatsapp_e164 is null and email is null and birth_month is null))
);
comment on table public.customers is 'V2 identity: guests who opted in. Birthday is month + day only.';
create index customers_merged_into_idx on public.customers (merged_into) where merged_into is not null;
create trigger customers_updated_at before update on public.customers
  for each row execute function app.set_updated_at();

create table public.customer_devices (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null references public.customers (id) on delete cascade,
  secret_hash  text not null unique check (secret_hash ~ '^[0-9a-f]{64}$'),
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index customer_devices_customer_idx on public.customer_devices (customer_id);

create table public.verification_requests (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null references public.customers (id) on delete cascade,
  code_hash    text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  status       text not null default 'pending' check (status in ('pending', 'verified', 'cancelled')),
  expires_at   timestamptz not null,
  message_id   text unique check (char_length(message_id) <= 200),
  created_at   timestamptz not null default now(),
  completed_at timestamptz
);
create index verification_requests_customer_idx on public.verification_requests (customer_id, created_at desc);

create table public.consents (
  id            uuid primary key default gen_random_uuid(),
  customer_id   uuid not null references public.customers (id) on delete cascade,
  restaurant_id uuid references public.restaurants (id) on delete cascade,
  type          text not null check (type in ('push', 'whatsapp_marketing', 'profile_data')),
  source        text not null check (source in ('profile', 'prompt', 'merge')),
  granted_at    timestamptz not null default now(),
  revoked_at    timestamptz,
  -- Marketing consents are given to one restaurant; profile data is platform-wide.
  check ((type = 'profile_data') = (restaurant_id is null))
);
create unique index consents_active_uidx on public.consents (customer_id, type, restaurant_id) nulls not distinct
  where revoked_at is null;
create index consents_restaurant_idx on public.consents (restaurant_id) where restaurant_id is not null;

alter table public.customers enable row level security;
alter table public.customer_devices enable row level security;
alter table public.verification_requests enable row level security;
alter table public.consents enable row level security;
revoke all on public.customers, public.customer_devices, public.verification_requests, public.consents
  from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------

-- The live customer for a device cookie hash (touches last_seen at most once a minute).
create or replace function app.customer_for_device(p_secret_hash text)
returns public.customers
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer public.customers;
begin
  select c.* into v_customer
  from public.customer_devices d join public.customers c on c.id = d.customer_id
  where d.secret_hash = p_secret_hash and c.deleted_at is null;
  if v_customer.id is not null then
    update public.customer_devices set last_seen_at = now()
    where secret_hash = p_secret_hash and last_seen_at < now() - interval '1 minute';
  end if;
  return v_customer;
end;
$$;
revoke all on function app.customer_for_device(text) from public, anon, authenticated;

create or replace function app.customer_stage(c public.customers)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when c.verified_at is not null and c.email is not null and c.birth_month is not null then 'complete'
    when c.verified_at is not null then 'verified'
    when c.name is not null then 'identified'
    else 'anonymous'
  end;
$$;
revoke all on function app.customer_stage(public.customers) from public, anon, authenticated;

create or replace function app.customer_json(c public.customers)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id,
    'stage', app.customer_stage(c),
    'name', c.name,
    'whatsapp', c.whatsapp_e164,
    'verified_at', c.verified_at,
    'email', c.email,
    'birth_month', c.birth_month,
    'birth_day', c.birth_day,
    'consents', coalesce((
      select jsonb_agg(jsonb_build_object('type', k.type, 'restaurant_id', k.restaurant_id, 'granted_at', k.granted_at)
                       order by k.granted_at)
      from public.consents k where k.customer_id = c.id and k.revoked_at is null), '[]'::jsonb));
$$;
revoke all on function app.customer_json(public.customers) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Profile
-- -----------------------------------------------------------------------------

-- Opt-in: creates the customer, its first device and the platform-wide profile_data consent.
create or replace function public.customer_create(p_secret_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer public.customers;
begin
  if coalesce(p_secret_hash, '') !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_secret' using errcode = '22023';
  end if;
  insert into public.customers default values returning * into v_customer;
  insert into public.customer_devices (customer_id, secret_hash) values (v_customer.id, p_secret_hash);
  insert into public.consents (customer_id, type, source) values (v_customer.id, 'profile_data', 'profile');
  perform app.publish_event('customer.created', 'customer.created:' || v_customer.id,
                            jsonb_build_object('customer_id', v_customer.id),
                            null, null, 'customer', v_customer.id, v_customer.id);
  perform app.publish_event('consent.changed', 'consent.changed:' || v_customer.id || ':profile_data:grant:' || v_customer.id,
                            jsonb_build_object('customer_id', v_customer.id, 'type', 'profile_data', 'granted', true),
                            null, null, 'customer', v_customer.id, v_customer.id);
  return app.customer_json(v_customer);
end;
$$;
revoke all on function public.customer_create(text) from public, anon, authenticated;
grant execute on function public.customer_create(text) to service_role;

create or replace function public.customer_get(p_secret_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer public.customers := app.customer_for_device(p_secret_hash);
begin
  if v_customer.id is null then
    return null;
  end if;
  return app.customer_json(v_customer);
end;
$$;
revoke all on function public.customer_get(text) from public, anon, authenticated;
grant execute on function public.customer_get(text) to service_role;

-- Sets name, email and birthday (null clears). Publishes the names of changed fields only.
create or replace function public.customer_update_profile(
  p_secret_hash text,
  p_name text,
  p_email text,
  p_birth_month integer,
  p_birth_day integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer public.customers := app.customer_for_device(p_secret_hash);
  v_name text := nullif(btrim(coalesce(p_name, '')), '');
  v_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  v_fields text[] := '{}';
begin
  if v_customer.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if v_name is distinct from v_customer.name then v_fields := array_append(v_fields, 'name'); end if;
  if v_email is distinct from v_customer.email then v_fields := array_append(v_fields, 'email'); end if;
  if p_birth_month is distinct from v_customer.birth_month or p_birth_day is distinct from v_customer.birth_day then
    v_fields := array_append(v_fields, 'birthday');
  end if;
  if cardinality(v_fields) = 0 then
    return app.customer_json(v_customer);
  end if;

  update public.customers
  set name = v_name, email = v_email, birth_month = p_birth_month::smallint, birth_day = p_birth_day::smallint
  where id = v_customer.id
  returning * into v_customer;

  perform app.publish_event('customer.profile_updated',
                            'customer.profile_updated:' || v_customer.id || ':' || app.uuid_v7(),
                            jsonb_build_object('customer_id', v_customer.id, 'fields', to_jsonb(v_fields)),
                            null, null, 'customer', v_customer.id, v_customer.id);
  return app.customer_json(v_customer);
end;
$$;
revoke all on function public.customer_update_profile(text, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.customer_update_profile(text, text, text, integer, integer) to service_role;

-- Self-service delete: wipes personal data, revokes consents, forgets devices and requests.
-- The row stays (empty) so references from other engines keep working.
create or replace function public.customer_delete(p_secret_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer public.customers := app.customer_for_device(p_secret_hash);
  r record;
begin
  if v_customer.id is null then
    return false;
  end if;
  for r in select id, type, restaurant_id from public.consents where customer_id = v_customer.id and revoked_at is null loop
    update public.consents set revoked_at = now() where id = r.id;
    perform app.publish_event('consent.changed', 'consent.changed:' || r.id || ':revoke',
                              jsonb_build_object('customer_id', v_customer.id, 'type', r.type, 'granted', false),
                              r.restaurant_id, null, 'customer', v_customer.id, v_customer.id);
  end loop;
  delete from public.verification_requests where customer_id = v_customer.id;
  delete from public.customer_devices where customer_id = v_customer.id;
  update public.customers
  set name = null, whatsapp_e164 = null, verified_at = null, email = null, birth_month = null, birth_day = null,
      deleted_at = now()
  where id = v_customer.id;
  return true;
end;
$$;
revoke all on function public.customer_delete(text) from public, anon, authenticated;
grant execute on function public.customer_delete(text) to service_role;

-- -----------------------------------------------------------------------------
-- Consents
-- -----------------------------------------------------------------------------
create or replace function public.customer_set_consent(
  p_secret_hash text,
  p_restaurant uuid,
  p_type text,
  p_granted boolean,
  p_source text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer public.customers := app.customer_for_device(p_secret_hash);
  v_id uuid;
begin
  if v_customer.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if p_type not in ('push', 'whatsapp_marketing', 'profile_data')
     or ((p_type = 'profile_data') <> (p_restaurant is null))
     or coalesce(p_source, '') not in ('profile', 'prompt') then
    raise exception 'invalid_consent' using errcode = '22023';
  end if;
  if p_restaurant is not null and not exists (
    select 1 from public.restaurants where id = p_restaurant and status = 'active') then
    raise exception 'invalid_restaurant' using errcode = '22023';
  end if;

  if p_granted then
    insert into public.consents (customer_id, restaurant_id, type, source)
    values (v_customer.id, p_restaurant, p_type, p_source)
    on conflict (customer_id, type, restaurant_id) where revoked_at is null do nothing
    returning id into v_id;
  else
    update public.consents set revoked_at = now()
    where customer_id = v_customer.id and type = p_type
      and restaurant_id is not distinct from p_restaurant and revoked_at is null
    returning id into v_id;
  end if;

  if v_id is not null then
    perform app.publish_event('consent.changed',
                              'consent.changed:' || v_id || case when p_granted then ':grant' else ':revoke' end,
                              jsonb_build_object('customer_id', v_customer.id, 'type', p_type, 'granted', p_granted),
                              p_restaurant, null, 'customer', v_customer.id, v_customer.id);
  end if;
  return app.customer_json(v_customer);
end;
$$;
revoke all on function public.customer_set_consent(text, uuid, text, boolean, text) from public, anon, authenticated;
grant execute on function public.customer_set_consent(text, uuid, text, boolean, text) to service_role;

-- consents.has, for the Notification engine (M6).
create or replace function public.customer_has_consent(p_customer uuid, p_restaurant uuid, p_type text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.consents k join public.customers c on c.id = k.customer_id
    where k.customer_id = p_customer and k.type = p_type and k.revoked_at is null
      and k.restaurant_id is not distinct from p_restaurant and c.deleted_at is null);
$$;
revoke all on function public.customer_has_consent(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.customer_has_consent(uuid, uuid, text) to service_role;

-- -----------------------------------------------------------------------------
-- WhatsApp verification
-- -----------------------------------------------------------------------------

-- Starts a 10-minute request; any earlier pending request of this customer is cancelled.
create or replace function public.customer_start_verification(p_secret_hash text, p_code_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer public.customers := app.customer_for_device(p_secret_hash);
  v_request public.verification_requests;
begin
  if v_customer.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if coalesce(p_code_hash, '') !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_code' using errcode = '22023';
  end if;
  update public.verification_requests set status = 'cancelled', completed_at = now()
  where customer_id = v_customer.id and status = 'pending';
  -- Keep only recent history (finished requests hold no personal data, but no reason to keep them).
  delete from public.verification_requests
  where customer_id = v_customer.id and status <> 'pending' and created_at < now() - interval '1 day';
  insert into public.verification_requests (customer_id, code_hash, expires_at)
  values (v_customer.id, p_code_hash, now() + interval '10 minutes')
  returning * into v_request;
  return jsonb_build_object('request_id', v_request.id, 'expires_at', v_request.expires_at);
end;
$$;
revoke all on function public.customer_start_verification(text, text) from public, anon, authenticated;
grant execute on function public.customer_start_verification(text, text) to service_role;

-- What the polling page asks. 'verified' also when this device's customer was merged away.
create or replace function public.customer_verification_status(p_secret_hash text, p_request uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer public.customers := app.customer_for_device(p_secret_hash);
  v_request public.verification_requests;
begin
  if v_customer.id is null then
    return 'not_found';
  end if;
  select r.* into v_request from public.verification_requests r
  where r.id = p_request
    and (r.customer_id = v_customer.id
         or exists (select 1 from public.customers m where m.id = r.customer_id and m.merged_into = v_customer.id));
  if v_request.id is null then
    return 'not_found';
  end if;
  if v_request.status = 'pending' and v_request.expires_at <= now() then
    return 'expired';
  end if;
  return v_request.status;
end;
$$;
revoke all on function public.customer_verification_status(text, uuid) from public, anon, authenticated;
grant execute on function public.customer_verification_status(text, uuid) to service_role;

-- Called by the WhatsApp webhook after the signature check. Idempotent on the message id.
-- Returns: verified | merged | already | duplicate | no_match | expired.
create or replace function public.customer_complete_verification(p_code_hash text, p_whatsapp text, p_message_id text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.verification_requests;
  v_customer public.customers;
  v_owner public.customers;
  r record;
begin
  if coalesce(p_whatsapp, '') !~ '^\+[1-9][0-9]{7,14}$' or coalesce(p_message_id, '') = ''
     or char_length(p_message_id) > 200 then
    raise exception 'invalid_message' using errcode = '22023';
  end if;
  if exists (select 1 from public.verification_requests where message_id = p_message_id) then
    return 'duplicate';
  end if;

  select * into v_request from public.verification_requests where code_hash = p_code_hash for update;
  if v_request.id is null or v_request.status <> 'pending' then
    return 'no_match';
  end if;
  if v_request.expires_at <= now() then
    return 'expired';
  end if;

  select * into v_customer from public.customers where id = v_request.customer_id and deleted_at is null for update;
  if v_customer.id is null then
    return 'no_match';
  end if;
  select * into v_owner from public.customers where whatsapp_e164 = p_whatsapp and deleted_at is null for update;

  update public.verification_requests
  set status = 'verified', message_id = p_message_id, completed_at = now()
  where id = v_request.id;

  if v_owner.id = v_customer.id then
    update public.customers set verified_at = now() where id = v_customer.id;
    return 'already';
  end if;

  if v_owner.id is null then
    update public.customers set whatsapp_e164 = p_whatsapp, verified_at = now() where id = v_customer.id;
    perform app.publish_event('customer.verified', 'customer.verified:' || v_request.id,
                              jsonb_build_object('customer_id', v_customer.id),
                              null, null, 'customer', v_customer.id, v_customer.id);
    return 'verified';
  end if;

  -- The number belongs to another customer: merge this one into it (the verified owner survives).
  update public.customer_devices set customer_id = v_owner.id where customer_id = v_customer.id;
  for r in select * from public.consents where customer_id = v_customer.id and revoked_at is null loop
    if exists (select 1 from public.consents k where k.customer_id = v_owner.id and k.type = r.type
               and k.restaurant_id is not distinct from r.restaurant_id and k.revoked_at is null) then
      update public.consents set revoked_at = now() where id = r.id;
    else
      update public.consents set customer_id = v_owner.id where id = r.id;
    end if;
  end loop;
  update public.verification_requests set status = 'cancelled', completed_at = now()
  where customer_id = v_customer.id and status = 'pending';
  update public.customers
  set name = coalesce(v_owner.name, v_customer.name),
      email = coalesce(v_owner.email, v_customer.email),
      birth_month = case when v_owner.birth_month is null then v_customer.birth_month else v_owner.birth_month end,
      birth_day = case when v_owner.birth_month is null then v_customer.birth_day else v_owner.birth_day end,
      verified_at = now()
  where id = v_owner.id;
  update public.customers
  set name = null, whatsapp_e164 = null, verified_at = null, email = null, birth_month = null, birth_day = null,
      merged_into = v_owner.id, deleted_at = now()
  where id = v_customer.id;
  perform app.publish_event('customer.merged', 'customer.merged:' || v_customer.id || ':' || v_owner.id,
                            jsonb_build_object('from_customer_id', v_customer.id, 'into_customer_id', v_owner.id),
                            null, null, 'customer', v_owner.id, v_owner.id);
  return 'merged';
end;
$$;
revoke all on function public.customer_complete_verification(text, text, text) from public, anon, authenticated;
grant execute on function public.customer_complete_verification(text, text, text) to service_role;
