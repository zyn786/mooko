-- =============================================================================
-- V2 customer identity: verify guests whose WhatsApp number is hidden.
--
-- WhatsApp usernames (2026): when a guest has one, Meta may leave the phone number out of the
-- webhook and send only a business-scoped user id ("PK.1349…"). Those guests could never verify.
-- customers.whatsapp_user_id now stores that id beside the number, and either one verifies.
--
-- * The number stays the first match, then the user id. If one message links two profiles (number on
--   one, user id on the other), both are the same sender and are joined.
-- * A hidden number is kept only while the user id is the same; another account clears it.
-- * The user id is never returned to the browser.
--
-- Additive for data: one nullable column. Two checks are widened (a verified guest has a number or a
-- user id; deleted rows keep neither) and customer_complete_verification gets a fourth, optional
-- argument, so existing three-argument calls keep working.
-- Revert: restore the function and customer_delete from 20261216140000_v2_customers.sql; the column
-- can only be dropped once no guest is verified by user id alone.
-- =============================================================================

alter table public.customers
  add column whatsapp_user_id text unique check (whatsapp_user_id ~ '^[A-Z]{2}\.(ENT\.)?[A-Za-z0-9]{1,128}$');
comment on column public.customers.whatsapp_user_id is
  'Meta business-scoped user id of the verified sender. Changes when the guest changes number.';

alter table public.customers drop constraint customers_check;
alter table public.customers add constraint customers_verified_identity_check
  check ((verified_at is null) = (whatsapp_e164 is null and whatsapp_user_id is null));
alter table public.customers add constraint customers_deleted_user_id_check
  check (deleted_at is null or whatsapp_user_id is null);

-- Joins one customer into another: devices and consents move, empty fields are filled, the old row is
-- wiped and points to the survivor. Other engines follow through customer.merged.
create or replace function app.customer_merge(p_from uuid, p_into uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_from public.customers;
  r record;
begin
  select * into v_from from public.customers where id = p_from;
  update public.customer_devices set customer_id = p_into where customer_id = p_from;
  for r in select * from public.consents where customer_id = p_from and revoked_at is null loop
    if exists (select 1 from public.consents k where k.customer_id = p_into and k.type = r.type
               and k.restaurant_id is not distinct from r.restaurant_id and k.revoked_at is null) then
      update public.consents set revoked_at = now() where id = r.id;
    else
      update public.consents set customer_id = p_into where id = r.id;
    end if;
  end loop;
  update public.verification_requests set status = 'cancelled', completed_at = now()
  where customer_id = p_from and status = 'pending';
  update public.customers
  set name = null, whatsapp_e164 = null, whatsapp_user_id = null, verified_at = null, email = null,
      birth_month = null, birth_day = null, merged_into = p_into, deleted_at = now()
  where id = p_from;
  -- Customers merged earlier into p_from now point to the survivor, never to a wiped row.
  update public.customers set merged_into = p_into where merged_into = p_from;
  update public.customers c
  set name = coalesce(c.name, v_from.name),
      email = coalesce(c.email, v_from.email),
      birth_month = case when c.birth_month is null then v_from.birth_month else c.birth_month end,
      birth_day = case when c.birth_month is null then v_from.birth_day else c.birth_day end
  where c.id = p_into;
  perform app.publish_event('customer.merged', 'customer.merged:' || p_from || ':' || p_into,
                            jsonb_build_object('from_customer_id', p_from, 'into_customer_id', p_into),
                            null, null, 'customer', p_into, p_into);
end;
$$;
revoke all on function app.customer_merge(uuid, uuid) from public, anon, authenticated;

-- Replaced by the version below (a default argument beside the old one would be ambiguous).
drop function public.customer_complete_verification(text, text, text);

-- Called by the WhatsApp webhook after the signature check. Idempotent on the message id.
-- The sender is a number, a business-scoped user id, or both.
-- Returns: verified | merged | already | duplicate | no_match | expired.
create function public.customer_complete_verification(
  p_code_hash text,
  p_whatsapp text,
  p_message_id text,
  p_whatsapp_user text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.verification_requests;
  v_customer public.customers;
  v_by_number public.customers;
  v_by_user public.customers;
  v_into public.customers;
  v_known boolean;
  v_merged boolean := false;
begin
  if (p_whatsapp is null and p_whatsapp_user is null)
     or p_whatsapp !~ '^\+[1-9][0-9]{7,14}$'
     or p_whatsapp_user !~ '^[A-Z]{2}\.(ENT\.)?[A-Za-z0-9]{1,128}$'
     or coalesce(p_message_id, '') = '' or char_length(p_message_id) > 200 then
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
  select * into v_by_number from public.customers where whatsapp_e164 = p_whatsapp and deleted_at is null for update;
  select * into v_by_user from public.customers where whatsapp_user_id = p_whatsapp_user and deleted_at is null for update;

  update public.verification_requests
  set status = 'verified', message_id = p_message_id, completed_at = now()
  where id = v_request.id;

  -- The profile that already holds this sender survives.
  if v_by_number.id is not null then
    v_into := v_by_number;
  elsif v_by_user.id is not null then
    v_into := v_by_user;
  else
    v_into := v_customer;
  end if;
  v_known := v_by_number.id is not null or v_by_user.id is not null;

  if v_by_user.id is not null and v_by_user.id <> v_into.id then
    perform app.customer_merge(v_by_user.id, v_into.id);
    v_merged := true;
  end if;
  if v_customer.id <> v_into.id and v_customer.id is distinct from v_by_user.id then
    perform app.customer_merge(v_customer.id, v_into.id);
    v_merged := true;
  end if;

  update public.customers
  set whatsapp_e164 = case
        when p_whatsapp is not null then p_whatsapp
        when whatsapp_user_id = p_whatsapp_user then whatsapp_e164
      end,
      whatsapp_user_id = case
        when p_whatsapp_user is not null then p_whatsapp_user
        when whatsapp_e164 = p_whatsapp then whatsapp_user_id
      end,
      verified_at = now()
  where id = v_into.id;

  if v_merged then
    return 'merged';
  end if;
  if v_known then
    return 'already';
  end if;
  perform app.publish_event('customer.verified', 'customer.verified:' || v_request.id,
                            jsonb_build_object('customer_id', v_customer.id),
                            null, null, 'customer', v_customer.id, v_customer.id);
  return 'verified';
end;
$$;
revoke all on function public.customer_complete_verification(text, text, text, text) from public, anon, authenticated;
grant execute on function public.customer_complete_verification(text, text, text, text) to service_role;

-- Same as before, and wipes the user id.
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
  set name = null, whatsapp_e164 = null, whatsapp_user_id = null, verified_at = null, email = null,
      birth_month = null, birth_day = null, deleted_at = now()
  where id = v_customer.id;
  return true;
end;
$$;
revoke all on function public.customer_delete(text) from public, anon, authenticated;
grant execute on function public.customer_delete(text) to service_role;
