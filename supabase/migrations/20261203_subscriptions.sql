-- Subscriptions: 30-day trial, manual payments, entitlement enforcement.
-- Spec: docs/SUBSCRIPTION_SYSTEM_AUDIT_AND_PLAN.md (owner approved 2026-12-03).
-- D1 decided: open registration — restaurants publish immediately, no approval step.

-- ---------------------------------------------------------------------------
-- plans: yearly price option (monthly stays price_minor)
-- ---------------------------------------------------------------------------
alter table public.plans
  add column price_yearly_minor bigint check (price_yearly_minor >= 0);
grant update (price_yearly_minor) on public.plans to authenticated;

-- ---------------------------------------------------------------------------
-- payment_methods: SUPER_ADMIN-configured manual payment options
-- ---------------------------------------------------------------------------
create table public.payment_methods (
  id              uuid primary key default gen_random_uuid(),
  name            text not null check (char_length(name) between 2 and 80),
  provider        text check (char_length(provider) <= 60),
  account_holder  text check (char_length(account_holder) <= 120),
  bank_name       text check (char_length(bank_name) <= 120),
  account_number  text check (char_length(account_number) <= 80),
  iban            text check (char_length(iban) <= 80),
  wallet_number   text check (char_length(wallet_number) <= 80),
  instructions    text check (char_length(instructions) <= 1000),
  currency        char(3) not null default 'PKR',
  is_active       boolean not null default true,
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (account_number is not null or iban is not null or wallet_number is not null)
);
create trigger payment_methods_updated_at before update on public.payment_methods
  for each row execute function app.set_updated_at();
create trigger payment_methods_audit after insert or update on public.payment_methods
  for each row execute function app.audit_row_change('payment_method');
create index payment_methods_active_idx on public.payment_methods (is_active, sort_order);

alter table public.payment_methods enable row level security;
revoke all on public.payment_methods from anon, authenticated;
grant select on public.payment_methods to authenticated;
-- Owners see active methods (billing page); admins see all (RLS or super_admin).
create policy payment_methods_select on public.payment_methods for select
  using (is_active or (select app.is_super_admin()));
-- Writes go through admin_save_payment_method / admin_delete_payment_method only.

-- ---------------------------------------------------------------------------
-- subscription_payments: manual payment verification requests
-- ---------------------------------------------------------------------------
create table public.subscription_payments (
  id                     uuid primary key default gen_random_uuid(),
  restaurant_id          uuid not null references public.restaurants (id) on delete cascade,
  subscription_id        uuid references public.restaurant_subscriptions (id) on delete set null,
  plan_id                uuid not null references public.plans (id) on delete restrict,
  payment_method_id      uuid not null references public.payment_methods (id) on delete restrict,
  amount_minor           bigint not null check (amount_minor > 0),
  currency               char(3) not null default 'PKR',
  transaction_reference  text not null check (char_length(transaction_reference) between 3 and 120),
  payment_date           date,
  proof_storage_path     text check (char_length(proof_storage_path) <= 500),
  status                 text not null default 'pending'
                         check (status in ('pending', 'under_review', 'approved', 'rejected', 'cancelled')),
  submitter_note         text check (char_length(submitter_note) <= 1000),
  submitted_at           timestamptz not null default now(),
  reviewed_at            timestamptz,
  reviewed_by            uuid references public.profiles (id) on delete set null,
  rejection_reason       text check (char_length(rejection_reason) <= 500),
  internal_note          text check (char_length(internal_note) <= 1000),
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create trigger subscription_payments_updated_at before update on public.subscription_payments
  for each row execute function app.set_updated_at();
create trigger subscription_payments_audit after insert or update on public.subscription_payments
  for each row execute function app.audit_row_change('payment');
create index subscription_payments_restaurant_idx on public.subscription_payments (restaurant_id, created_at desc);
create index subscription_payments_status_idx on public.subscription_payments (status, created_at desc);
-- Duplicate transaction references blocked while a payment is live (not rejected/cancelled).
create unique index subscription_payments_active_ref_uq on public.subscription_payments
  (payment_method_id, upper(transaction_reference))
  where status in ('pending', 'under_review', 'approved');

alter table public.subscription_payments enable row level security;
revoke all on public.subscription_payments from anon, authenticated;
grant select on public.subscription_payments to authenticated;
-- Owner (own restaurant) or super_admin reads; all writes via RPCs only.
create policy subscription_payments_select on public.subscription_payments for select
  using (
    restaurant_id in (select app.my_restaurant_ids('{owner}'))
    or (select app.is_super_admin())
  );

-- ---------------------------------------------------------------------------
-- subscription_notifications: email dedupe ledger (reminders / payment emails)
-- ---------------------------------------------------------------------------
create table public.subscription_notifications (
  id             bigint generated always as identity primary key,
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  kind           text not null check (kind in (
                   'trial_reminder', 'trial_expired', 'paid_reminder', 'subscription_expired',
                   'payment_submitted', 'payment_approved', 'payment_rejected',
                   'subscription_activated'
                 )),
  dedupe_key     text not null,
  sent_at        timestamptz not null default now(),
  unique (restaurant_id, kind, dedupe_key)
);
alter table public.subscription_notifications enable row level security;
revoke all on public.subscription_notifications from anon, authenticated;
-- Service-role / cron only. No user-facing reads.

-- ---------------------------------------------------------------------------
-- restaurant_subscriptions: trial + period timestamps, price snapshot
-- ---------------------------------------------------------------------------
alter table public.restaurant_subscriptions
  add column trial_started_at      timestamptz,
  add column trial_ends_at         timestamptz,
  add column current_period_start  timestamptz,
  add column current_period_end    timestamptz,
  add column price_snapshot_minor  bigint check (price_snapshot_minor >= 0),
  add column price_snapshot_currency char(3),
  add column activated_by          uuid references public.profiles (id) on delete set null;

-- Existing active/published restaurants (pre-subscription era) get an indefinite
-- active subscription on the starter plan so entitlement checks never break them.
insert into public.restaurant_subscriptions
  (restaurant_id, plan_id, status, current_period_start, current_period_end, created_by)
select r.id, pl.id, 'active', now(), now() + interval '100 years', r.created_by
from public.restaurants r
join (select id from public.plans where slug = 'starter' limit 1) pl on true
where r.status = 'active' and r.is_published
  and not exists (select 1 from public.restaurant_subscriptions s where s.restaurant_id = r.id);

-- ---------------------------------------------------------------------------
-- Entitlement check: true while any current subscription is within its window.
-- Legacy rows (no current_period_end) count as active when ends_at is open.
-- ---------------------------------------------------------------------------
create or replace function public.has_active_subscription(p_restaurant uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.restaurant_subscriptions s
    where s.restaurant_id = p_restaurant
      and (
        (s.status = 'trialing' and s.trial_ends_at is not null and s.trial_ends_at > now())
        or (s.status in ('active', 'past_due') and s.current_period_end is not null and s.current_period_end > now())
        or (s.status in ('active', 'past_due') and s.current_period_end is null
            and (s.ends_at is null or s.ends_at >= current_date))
      )
  );
$$;
revoke all on function public.has_active_subscription(uuid) from public;
grant execute on function public.has_active_subscription(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- register_restaurant (D1): open registration — active + published + 30-day trial
-- ---------------------------------------------------------------------------
create or replace function public.register_restaurant(
  p_name text,
  p_slug text,
  p_city text,
  p_phone text,
  p_address text,
  p_category uuid default null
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
  if v_uid is null then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = v_uid) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if (select count(*) from public.restaurants where created_by = v_uid) >= 3 then
    raise exception 'limit_reached' using errcode = 'P0001';
  end if;

  if p_category is not null then
    select default_settings into v_defaults
    from public.business_categories where id = p_category and is_active;
    if not found then
      raise exception 'category_not_found' using errcode = 'P0001';
    end if;
  end if;

  insert into public.restaurants (name, slug, category_id, city, phone, address, created_by, status, is_published)
  values (trim(p_name), lower(trim(p_slug)), p_category, nullif(trim(p_city), ''), nullif(p_phone, ''),
          nullif(trim(p_address), ''), v_uid, 'active', true)
  returning id into v_id;

  insert into public.restaurant_branches (restaurant_id, name, is_default, city, address, phone)
  values (v_id, 'Main branch', true, nullif(trim(p_city), ''), nullif(trim(p_address), ''), nullif(p_phone, ''));

  insert into public.restaurant_settings (restaurant_id, notification_prefs, privacy_prefs)
  values (v_id, coalesce(v_defaults -> 'notification_prefs', '{}'), coalesce(v_defaults -> 'privacy_prefs', '{}'));

  -- Ownership active immediately; email already verified to get here.
  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at)
  values (v_id, v_uid, 'owner', 'active', now());

  -- 30-day free trial, full access (spec §1/§7).
  insert into public.restaurant_subscriptions
    (restaurant_id, plan_id, status, trial_started_at, trial_ends_at, created_by)
  select v_id, p.id, 'trialing', now(), now() + interval '30 days', v_uid
  from public.plans p where p.slug = 'starter' and p.is_active;
  if not found then
    raise exception 'trial_plan_missing' using errcode = 'P0001';
  end if;

  perform app.audit('restaurant.register', 'restaurant', v_id, v_id,
                    jsonb_build_object('slug', lower(trim(p_slug)), 'self_signup', true, 'trial', '30d'));
  return v_id;
end;
$$;
revoke all on function public.register_restaurant(text, text, text, text, text, uuid) from public;
grant execute on function public.register_restaurant(text, text, text, text, text, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- admin_create_restaurant: admin-created restaurants also get a trial
-- ---------------------------------------------------------------------------
create or replace function public.admin_create_restaurant(
  p_name text,
  p_slug text,
  p_category uuid,
  p_city text,
  p_phone text,
  p_address text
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

  if p_category is not null then
    select default_settings into v_defaults
    from public.business_categories where id = p_category and is_active;
    if not found then
      raise exception 'category_not_found' using errcode = 'P0001';
    end if;
  end if;

  insert into public.restaurants (name, slug, category_id, city, phone, address, created_by, status, is_published)
  values (trim(p_name), lower(trim(p_slug)), p_category, nullif(trim(p_city), ''), nullif(p_phone, ''),
          nullif(trim(p_address), ''), v_uid, 'active', true)
  returning id into v_id;

  insert into public.restaurant_branches (restaurant_id, name, is_default, city, address, phone)
  values (v_id, 'Main branch', true, nullif(trim(p_city), ''), nullif(trim(p_address), ''), nullif(p_phone, ''));

  insert into public.restaurant_settings (restaurant_id, notification_prefs, privacy_prefs)
  values (v_id, coalesce(v_defaults -> 'notification_prefs', '{}'), coalesce(v_defaults -> 'privacy_prefs', '{}'));

  insert into public.restaurant_subscriptions
    (restaurant_id, plan_id, status, trial_started_at, trial_ends_at, created_by)
  select v_id, p.id, 'trialing', now(), now() + interval '30 days', v_uid
  from public.plans p where p.slug = 'starter' and p.is_active;

  perform app.audit('restaurant.admin_create', 'restaurant', v_id, v_id,
                    jsonb_build_object('slug', lower(trim(p_slug)), 'trial', '30d'));
  return v_id;
end;
$$;
revoke all on function public.admin_create_restaurant(text, text, uuid, text, text, text) from public;
grant execute on function public.admin_create_restaurant(text, text, uuid, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- submit_payment: owner submits a manual-payment verification request
-- ---------------------------------------------------------------------------
create or replace function public.submit_payment(
  p_restaurant uuid,
  p_plan uuid,
  p_method uuid,
  p_amount bigint,
  p_currency char(3),
  p_reference text,
  p_payment_date date,
  p_proof_path text,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.restaurant_members m
                 where m.restaurant_id = p_restaurant and m.user_id = v_uid
                   and m.role = 'owner' and m.status = 'active') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.plans where id = p_plan and is_active) then
    raise exception 'plan_not_found' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.payment_methods where id = p_method and is_active) then
    raise exception 'method_not_found' using errcode = 'P0001';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'invalid_amount' using errcode = 'P0001';
  end if;
  if p_reference is null or length(trim(p_reference)) < 3 then
    raise exception 'invalid_reference' using errcode = 'P0001';
  end if;

  insert into public.subscription_payments
    (restaurant_id, plan_id, payment_method_id, amount_minor, currency,
     transaction_reference, payment_date, proof_storage_path, submitter_note, status)
  values (p_restaurant, p_plan, p_method, p_amount, upper(p_currency),
          trim(p_reference), p_payment_date, p_proof_path, nullif(trim(p_note), ''), 'pending')
  returning id into v_id;

  perform app.audit('payment.submit', 'payment', v_id, p_restaurant,
                    jsonb_build_object('plan', p_plan, 'method', p_method,
                                       'amount_minor', p_amount, 'currency', upper(p_currency)));
  return v_id;
end;
$$;
revoke all on function public.submit_payment(uuid, uuid, uuid, bigint, char, text, date, text, text) from public;
grant execute on function public.submit_payment(uuid, uuid, uuid, bigint, char, text, date, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- admin_review_payment: atomic approve/reject (idempotent; only pending/under_review)
-- Approve → cancel current subscription, insert active period from plan, mark approved.
-- Reject  → requires reason; subscription untouched.
-- ---------------------------------------------------------------------------
create or replace function public.admin_review_payment(
  p_id uuid,
  p_approve boolean,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  pay record;
  v_sub uuid;
  v_prev_end timestamptz;
begin
  if not (select app.is_super_admin()) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  select * into pay from public.subscription_payments where id = p_id for update;
  if not found then
    raise exception 'payment_not_found' using errcode = 'P0001';
  end if;
  if pay.status not in ('pending', 'under_review') then
    raise exception 'already_reviewed' using errcode = 'P0001';
  end if;

  if p_approve then
    -- Keep renewal continuity: extend from the end of the previous period if in future.
    select max(greatest(
             coalesce(current_period_end, 'epoch'),
             (ends_at + 1)::timestamptz))
      into v_prev_end
      from public.restaurant_subscriptions
      where restaurant_id = pay.restaurant_id and status in ('trialing', 'active', 'past_due');

    update public.restaurant_subscriptions
      set status = 'cancelled', updated_at = now()
      where restaurant_id = pay.restaurant_id and status in ('trialing', 'active', 'past_due');

    insert into public.restaurant_subscriptions
      (restaurant_id, plan_id, status, current_period_start, current_period_end,
       price_snapshot_minor, price_snapshot_currency, activated_by, created_by)
    select pay.restaurant_id, pay.plan_id, 'active',
           greatest(now(), coalesce(v_prev_end, now())),
           greatest(now(), coalesce(v_prev_end, now())) + case pl.billing_period
             when 'yearly' then interval '1 year'
             when 'one_time' then interval '100 years'
             else interval '1 month' end,
           pl.price_minor, pl.currency, v_uid, v_uid
      from public.plans pl where pl.id = pay.plan_id
    returning id into v_sub;

    update public.subscription_payments
      set status = 'approved', reviewed_at = now(), reviewed_by = v_uid,
          rejection_reason = null, subscription_id = v_sub
      where id = p_id;

    perform app.audit('payment_verification.approve', 'payment', p_id, pay.restaurant_id,
                      jsonb_build_object('subscription', v_sub, 'plan', pay.plan_id,
                                         'amount_minor', pay.amount_minor, 'currency', pay.currency));
  else
    if p_reason is null or length(trim(p_reason)) = 0 then
      raise exception 'reason_required' using errcode = 'P0001';
    end if;
    update public.subscription_payments
      set status = 'rejected', reviewed_at = now(), reviewed_by = v_uid,
          rejection_reason = trim(p_reason)
      where id = p_id;

    perform app.audit('payment_verification.reject', 'payment', p_id, pay.restaurant_id,
                      jsonb_build_object('reason', trim(p_reason)));
  end if;
end;
$$;
revoke all on function public.admin_review_payment(uuid, boolean, text) from public;
grant execute on function public.admin_review_payment(uuid, boolean, text) to authenticated;

-- ---------------------------------------------------------------------------
-- admin_extend_trial: documented trial extension
-- ---------------------------------------------------------------------------
create or replace function public.admin_extend_trial(
  p_restaurant uuid,
  p_days integer,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
begin
  if not (select app.is_super_admin()) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_days is null or p_days < 1 or p_days > 365 then
    raise exception 'invalid_days' using errcode = 'P0001';
  end if;
  if p_reason is null or length(trim(p_reason)) = 0 then
    raise exception 'reason_required' using errcode = 'P0001';
  end if;

  update public.restaurant_subscriptions
    set trial_ends_at = greatest(coalesce(trial_ends_at, now()), now()) + make_interval(days => p_days),
        notes = trim(p_reason),
        updated_at = now()
    where restaurant_id = p_restaurant and status = 'trialing';
  if not found then
    raise exception 'no_active_trial' using errcode = 'P0001';
  end if;

  perform app.audit('subscription.trial_extended', 'restaurant', p_restaurant, p_restaurant,
                    jsonb_build_object('days', p_days, 'reason', trim(p_reason)));
end;
$$;
revoke all on function public.admin_extend_trial(uuid, integer, text) from public;
grant execute on function public.admin_extend_trial(uuid, integer, text) to authenticated;

-- ---------------------------------------------------------------------------
-- admin_save_payment_method / admin_delete_payment_method
-- ---------------------------------------------------------------------------
create or replace function public.admin_save_payment_method(
  p_name text,
  p_provider text default null,
  p_account_holder text default null,
  p_bank_name text default null,
  p_account_number text default null,
  p_iban text default null,
  p_wallet_number text default null,
  p_instructions text default null,
  p_currency char(3) default 'PKR',
  p_is_active boolean default true,
  p_sort_order integer default 0,
  p_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := coalesce(p_id, gen_random_uuid());
begin
  if not (select app.is_super_admin()) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_id is null then
    insert into public.payment_methods
      (id, name, provider, account_holder, bank_name, account_number, iban, wallet_number,
       instructions, currency, is_active, sort_order)
    values (v_id, trim(p_name), nullif(trim(p_provider), ''), nullif(trim(p_account_holder), ''),
            nullif(trim(p_bank_name), ''), nullif(trim(p_account_number), ''), nullif(trim(p_iban), ''),
            nullif(trim(p_wallet_number), ''), nullif(trim(p_instructions), ''), upper(p_currency),
            p_is_active, p_sort_order);
  else
    update public.payment_methods
      set name = trim(p_name),
          provider = nullif(trim(p_provider), ''),
          account_holder = nullif(trim(p_account_holder), ''),
          bank_name = nullif(trim(p_bank_name), ''),
          account_number = nullif(trim(p_account_number), ''),
          iban = nullif(trim(p_iban), ''),
          wallet_number = nullif(trim(p_wallet_number), ''),
          instructions = nullif(trim(p_instructions), ''),
          currency = upper(p_currency),
          is_active = p_is_active,
          sort_order = p_sort_order,
          updated_at = now()
      where id = v_id;
    if not found then
      raise exception 'method_not_found' using errcode = 'P0001';
    end if;
  end if;
  perform app.audit('payment_method.save', 'payment_method', v_id, null,
                    jsonb_build_object('name', trim(p_name), 'is_active', p_is_active));
  return v_id;
end;
$$;
revoke all on function public.admin_save_payment_method(text, text, text, text, text, text, text, text, char, boolean, integer, uuid) from public;
grant execute on function public.admin_save_payment_method(text, text, text, text, text, text, text, text, char, boolean, integer, uuid) to authenticated;

create or replace function public.admin_delete_payment_method(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  if not (select app.is_super_admin()) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  select name into v_name from public.payment_methods where id = p_id;
  if not found then
    raise exception 'method_not_found' using errcode = 'P0001';
  end if;
  -- FK restrict on subscription_payments.payment_method_id blocks deletes with history.
  delete from public.payment_methods where id = p_id;
  perform app.audit('payment_method.delete', 'payment_method', p_id, null,
                    jsonb_build_object('name', v_name));
end;
$$;
revoke all on function public.admin_delete_payment_method(uuid) from public;
grant execute on function public.admin_delete_payment_method(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- admin_start_payment_review / admin_note_payment: review workflow helpers
-- ---------------------------------------------------------------------------
create or replace function public.admin_start_payment_review(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  pay record;
begin
  if not (select app.is_super_admin()) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  select * into pay from public.subscription_payments where id = p_id for update;
  if not found then
    raise exception 'payment_not_found' using errcode = 'P0001';
  end if;
  if pay.status <> 'pending' then
    raise exception 'already_reviewed' using errcode = 'P0001';
  end if;
  update public.subscription_payments set status = 'under_review', updated_at = now() where id = p_id;
  perform app.audit('payment_verification.start_review', 'payment', p_id, pay.restaurant_id, jsonb_build_object());
end;
$$;
revoke all on function public.admin_start_payment_review(uuid) from public;
grant execute on function public.admin_start_payment_review(uuid) to authenticated;

create or replace function public.admin_note_payment(p_id uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  pay record;
begin
  if not (select app.is_super_admin()) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  select * into pay from public.subscription_payments where id = p_id for update;
  if not found then
    raise exception 'payment_not_found' using errcode = 'P0001';
  end if;
  update public.subscription_payments
    set internal_note = nullif(trim(p_note), ''), updated_at = now()
    where id = p_id;
end;
$$;
revoke all on function public.admin_note_payment(uuid, text) from public;
grant execute on function public.admin_note_payment(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Private storage bucket for payment proofs
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

create policy payment_proofs_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1]::uuid in (
      select restaurant_id from public.restaurant_members
      where user_id = (select auth.uid()) and role = 'owner' and status = 'active'
    )
  );
create policy payment_proofs_select on storage.objects for select to authenticated
  using (
    bucket_id = 'payment-proofs'
    and (
      (storage.foldername(name))[1]::uuid in (
        select restaurant_id from public.restaurant_members
        where user_id = (select auth.uid()) and role = 'owner' and status = 'active'
      )
      or (select app.is_super_admin())
    )
  );
