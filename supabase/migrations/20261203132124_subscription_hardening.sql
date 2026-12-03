-- Subscription hardening (Phase 10 audit, 2026-12-03).
-- 1. Drop stale RPC overloads left by earlier iterations.
-- 2. Admin-created restaurants (owner-invite flow) get the 30-day trial.
-- 3. Plans: feature list.
-- 4. Payments: billing interval + strict amount/currency validation, one open request per restaurant.
-- 5. Approval: period from the paid interval, price snapshot from the paid amount, returns
--    'activated' | 'renewed' | 'rejected' so the app picks the right email.
-- 6. Notification kinds for renewal + admin alerts.
-- 7. Covering indexes for subscription FKs.
-- 8. Entitlement RPC is server-only (service role); pg_net moves out of public.

-- 1 ---------------------------------------------------------------------------
drop function if exists public.submit_payment(uuid, uuid, uuid, bigint, char, text, date, text);
drop function if exists public.submit_payment(uuid, uuid, uuid, bigint, char, text, date, text, text);
drop function if exists public.admin_save_payment_method(uuid, text, text, text, text, text, text, text, text, char, boolean, integer);
drop function if exists public.admin_create_restaurant(text, text, uuid, text, text, text);
drop function if exists public.register_restaurant(text, text, uuid, text, text, text);

-- 2 ---------------------------------------------------------------------------
create or replace function public.admin_create_restaurant(
  p_name text,
  p_slug text,
  p_category uuid,
  p_owner uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
  v_defaults jsonb := '{}';
begin
  if not (select app.is_super_admin()) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = p_owner) then
    raise exception 'owner_not_found' using errcode = 'P0001';
  end if;

  if p_category is not null then
    select default_settings into v_defaults
    from public.business_categories where id = p_category and is_active;
    if not found then
      raise exception 'category_not_found' using errcode = 'P0001';
    end if;
  end if;

  insert into public.restaurants (name, slug, category_id, created_by)
  values (trim(p_name), lower(trim(p_slug)), p_category, v_uid)
  returning id into v_id;

  insert into public.restaurant_branches (restaurant_id, name, is_default)
  values (v_id, 'Main branch', true);

  -- Category defaults are copied once; later category edits never overwrite.
  insert into public.restaurant_settings (restaurant_id, notification_prefs, privacy_prefs)
  values (
    v_id,
    coalesce(v_defaults -> 'notification_prefs', '{}'),
    coalesce(v_defaults -> 'privacy_prefs', '{}')
  );

  insert into public.restaurant_members (restaurant_id, user_id, role, status, invited_by, invite_expires_at)
  values (v_id, p_owner, 'owner', 'invited', v_uid, now() + interval '14 days');

  -- Every restaurant gets exactly one initial 30-day trial (same as self-signup).
  insert into public.restaurant_subscriptions
    (restaurant_id, plan_id, status, trial_started_at, trial_ends_at, created_by)
  select v_id, p.id, 'trialing', now(), now() + interval '30 days', v_uid
  from public.plans p where p.slug = 'starter' and p.is_active;
  if not found then
    raise exception 'trial_plan_missing' using errcode = 'P0001';
  end if;

  perform app.audit('restaurant.create', 'restaurant', v_id, v_id,
                    jsonb_build_object('slug', lower(trim(p_slug)), 'owner_id', p_owner, 'trial', '30d'));
  return v_id;
end;
$$;
revoke all on function public.admin_create_restaurant(text, text, uuid, uuid) from public;
grant execute on function public.admin_create_restaurant(text, text, uuid, uuid) to authenticated;

-- 3 ---------------------------------------------------------------------------
alter table public.plans
  add column features text[] not null default '{}'
    check (cardinality(features) <= 20 and array_position(features, null) is null);
grant update (features) on public.plans to authenticated;

-- 4 ---------------------------------------------------------------------------
alter table public.subscription_payments
  add column billing_interval text not null default 'monthly'
    check (billing_interval in ('monthly', 'yearly', 'one_time'));
update public.subscription_payments sp
  set billing_interval = pl.billing_period
  from public.plans pl
  where pl.id = sp.plan_id and sp.billing_interval <> pl.billing_period;

-- One open verification request per restaurant (pending or under review).
create unique index subscription_payments_one_open_uq on public.subscription_payments (restaurant_id)
  where status in ('pending', 'under_review');

create or replace function public.submit_payment(
  p_restaurant uuid,
  p_plan uuid,
  p_method uuid,
  p_amount bigint,
  p_currency char(3),
  p_reference text,
  p_payment_date date default null,
  p_proof_path text default null,
  p_note text default null,
  p_interval text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
  pl record;
  v_method_currency char(3);
  v_interval text;
  v_expected bigint;
begin
  if v_uid is null then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.restaurant_members m
                 where m.restaurant_id = p_restaurant and m.user_id = v_uid
                   and m.role = 'owner' and m.status = 'active') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  select * into pl from public.plans where id = p_plan and is_active;
  if not found then
    raise exception 'plan_not_found' using errcode = 'P0001';
  end if;
  select currency into v_method_currency from public.payment_methods where id = p_method and is_active;
  if not found then
    raise exception 'method_not_found' using errcode = 'P0001';
  end if;

  -- Expected amount comes from the plan, never from the client.
  v_interval := coalesce(nullif(trim(p_interval), ''), pl.billing_period);
  if v_interval = pl.billing_period then
    v_expected := pl.price_minor;
  elsif v_interval = 'yearly' and pl.price_yearly_minor is not null then
    v_expected := pl.price_yearly_minor;
  else
    raise exception 'invalid_interval' using errcode = 'P0001';
  end if;
  if v_expected is null or v_expected <= 0 then
    raise exception 'plan_not_purchasable' using errcode = 'P0001';
  end if;
  if upper(p_currency) <> pl.currency or v_method_currency <> pl.currency then
    raise exception 'currency_mismatch' using errcode = 'P0001';
  end if;
  if p_amount is null or p_amount <> v_expected then
    raise exception 'amount_mismatch' using errcode = 'P0001';
  end if;
  if p_reference is null or length(trim(p_reference)) < 3 then
    raise exception 'invalid_reference' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.subscription_payments
             where restaurant_id = p_restaurant and status in ('pending', 'under_review')) then
    raise exception 'payment_pending' using errcode = 'P0001';
  end if;

  insert into public.subscription_payments
    (restaurant_id, plan_id, payment_method_id, amount_minor, currency, billing_interval,
     transaction_reference, payment_date, proof_storage_path, submitter_note, status)
  values (p_restaurant, p_plan, p_method, p_amount, pl.currency, v_interval,
          trim(p_reference), p_payment_date, p_proof_path, nullif(trim(p_note), ''), 'pending')
  returning id into v_id;

  perform app.audit('payment.submit', 'payment', v_id, p_restaurant,
                    jsonb_build_object('plan', p_plan, 'method', p_method, 'interval', v_interval,
                                       'amount_minor', p_amount, 'currency', pl.currency));
  return v_id;
end;
$$;
revoke all on function public.submit_payment(uuid, uuid, uuid, bigint, char, text, date, text, text, text) from public;
grant execute on function public.submit_payment(uuid, uuid, uuid, bigint, char, text, date, text, text, text) to authenticated;

-- 5 ---------------------------------------------------------------------------
drop function if exists public.admin_review_payment(uuid, boolean, text);
create function public.admin_review_payment(
  p_id uuid,
  p_approve boolean,
  p_reason text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  pay record;
  v_sub uuid;
  v_prev_end timestamptz;
  v_start timestamptz;
  v_renewal boolean;
begin
  if not (select app.is_super_admin()) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  -- Row lock serialises concurrent reviewers; the status check makes retries idempotent.
  select * into pay from public.subscription_payments where id = p_id for update;
  if not found then
    raise exception 'payment_not_found' using errcode = 'P0001';
  end if;
  if pay.status not in ('pending', 'under_review') then
    raise exception 'already_reviewed' using errcode = 'P0001';
  end if;

  if not p_approve then
    if p_reason is null or length(trim(p_reason)) = 0 then
      raise exception 'reason_required' using errcode = 'P0001';
    end if;
    update public.subscription_payments
      set status = 'rejected', reviewed_at = now(), reviewed_by = v_uid,
          rejection_reason = trim(p_reason)
      where id = p_id;
    perform app.audit('payment_verification.reject', 'payment', p_id, pay.restaurant_id,
                      jsonb_build_object('reason', trim(p_reason)));
    return 'rejected';
  end if;

  if not exists (select 1 from public.plans where id = pay.plan_id) then
    raise exception 'plan_not_found' using errcode = 'P0001';
  end if;

  v_renewal := exists (select 1 from public.subscription_payments
                       where restaurant_id = pay.restaurant_id and status = 'approved' and id <> p_id);

  -- Renewal continuity: a new period starts where the current paid one ends (never in the past).
  select max(greatest(
           coalesce(current_period_end, 'epoch'),
           (ends_at + 1)::timestamptz))
    into v_prev_end
    from public.restaurant_subscriptions
    where restaurant_id = pay.restaurant_id and status in ('active', 'past_due');
  v_start := greatest(now(), coalesce(v_prev_end, now()));

  update public.restaurant_subscriptions
    set status = 'cancelled', updated_at = now()
    where restaurant_id = pay.restaurant_id and status in ('trialing', 'active', 'past_due');

  insert into public.restaurant_subscriptions
    (restaurant_id, plan_id, status, current_period_start, current_period_end,
     price_snapshot_minor, price_snapshot_currency, activated_by, created_by)
  values (pay.restaurant_id, pay.plan_id, 'active', v_start,
          v_start + case pay.billing_interval
            when 'yearly' then interval '1 year'
            when 'one_time' then interval '100 years'
            else interval '1 month' end,
          pay.amount_minor, pay.currency, v_uid, v_uid)
  returning id into v_sub;

  update public.subscription_payments
    set status = 'approved', reviewed_at = now(), reviewed_by = v_uid,
        rejection_reason = null, subscription_id = v_sub
    where id = p_id;

  perform app.audit('payment_verification.approve', 'payment', p_id, pay.restaurant_id,
                    jsonb_build_object('subscription', v_sub, 'plan', pay.plan_id,
                                       'interval', pay.billing_interval, 'renewal', v_renewal,
                                       'amount_minor', pay.amount_minor, 'currency', pay.currency));
  return case when v_renewal then 'renewed' else 'activated' end;
end;
$$;
revoke all on function public.admin_review_payment(uuid, boolean, text) from public;
grant execute on function public.admin_review_payment(uuid, boolean, text) to authenticated;

-- 6 ---------------------------------------------------------------------------
alter table public.subscription_notifications drop constraint subscription_notifications_kind_check;
alter table public.subscription_notifications add constraint subscription_notifications_kind_check
  check (kind in (
    'trial_reminder', 'trial_expired', 'paid_reminder', 'subscription_expired',
    'payment_submitted', 'payment_approved', 'payment_rejected',
    'subscription_activated', 'subscription_renewed', 'admin_payment_submitted'
  ));

-- 7 ---------------------------------------------------------------------------
create index restaurant_subscriptions_activated_by_idx on public.restaurant_subscriptions (activated_by);
create index subscription_payments_plan_idx on public.subscription_payments (plan_id);
create index subscription_payments_reviewed_by_idx on public.subscription_payments (reviewed_by);
create index subscription_payments_subscription_idx on public.subscription_payments (subscription_id);

-- 8 ---------------------------------------------------------------------------
-- Entitlement is checked server-side with the service role only; anon/authenticated
-- callers don't need to probe subscription state.
revoke execute on function public.has_active_subscription(uuid) from anon, authenticated;
grant execute on function public.has_active_subscription(uuid) to service_role;

do $$
begin
  if exists (select 1 from pg_extension e join pg_namespace n on n.oid = e.extnamespace
             where e.extname = 'pg_net' and n.nspname = 'public') then
    drop extension pg_net;
    create extension pg_net schema extensions;
  end if;
end $$;
