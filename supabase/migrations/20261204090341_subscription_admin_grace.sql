-- Manual subscription control + 7-day grace (owner brief 2026-12-04, step 4).
-- * Statuses: trialing, active, past_due, suspended (+ cancelled/expired kept for history).
-- * A paid period that ends without renewal becomes past_due; the guest page keeps working
--   for 7 days after current_period_end, then shows "temporarily unavailable".
-- * admin_set_subscription: Super Admin sets plan, status, renewal date and custom limits in
--   place (audited). Reactivation at any time = set status active with a new renewal date.

alter table public.restaurant_subscriptions drop constraint if exists restaurant_subscriptions_status_check;
alter table public.restaurant_subscriptions add constraint restaurant_subscriptions_status_check
  check (status in ('trialing', 'active', 'past_due', 'suspended', 'cancelled', 'expired'));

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
        -- Paid (or overdue): live until 7 days after the period end (grace).
        or (s.status in ('active', 'past_due') and s.current_period_end is not null
            and s.current_period_end + interval '7 days' > now())
        -- Open-ended / legacy rows without a period end.
        or (s.status in ('active', 'past_due') and s.current_period_end is null
            and (s.ends_at is null or s.ends_at >= current_date))
      )
  );
$$;

create or replace function public.subscriptions_maintenance()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.restaurant_subscriptions
    set status = 'expired', updated_at = now()
    where status = 'trialing' and trial_ends_at is not null and trial_ends_at <= now();
  -- Period ended, not renewed: overdue (still live during grace).
  update public.restaurant_subscriptions
    set status = 'past_due', updated_at = now()
    where status = 'active' and current_period_end is not null and current_period_end <= now();
  -- Grace over.
  update public.restaurant_subscriptions
    set status = 'expired', updated_at = now()
    where status = 'past_due' and current_period_end is not null
      and current_period_end + interval '7 days' <= now();
end;
$$;

create or replace function public.admin_set_subscription(
  p_restaurant uuid,
  p_plan uuid,
  p_status text,
  p_renews_at timestamptz default null,
  p_custom_limits jsonb default null,
  p_clear_custom_limits boolean default false,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  cur record;
  v_id uuid;
  v_limits jsonb;
  v_key text;
begin
  if not (select app.is_super_admin()) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_status not in ('trialing', 'active', 'past_due', 'suspended') then
    raise exception 'invalid_status' using errcode = 'P0001';
  end if;
  if p_status in ('trialing', 'past_due') and p_renews_at is null then
    raise exception 'renewal_date_required' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.restaurants where id = p_restaurant) then
    raise exception 'restaurant_not_found' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.plans where id = p_plan) then
    raise exception 'plan_not_found' using errcode = 'P0001';
  end if;
  if p_custom_limits is not null then
    if jsonb_typeof(p_custom_limits) <> 'object' then
      raise exception 'invalid_limits' using errcode = 'P0001';
    end if;
    for v_key in select jsonb_object_keys(p_custom_limits) loop
      if v_key not in ('branches', 'menu_items', 'team_members', 'access_points')
         or jsonb_typeof(p_custom_limits -> v_key) not in ('number', 'null')
         or (jsonb_typeof(p_custom_limits -> v_key) = 'number' and (p_custom_limits ->> v_key)::numeric < 0) then
        raise exception 'invalid_limits' using errcode = 'P0001';
      end if;
    end loop;
  end if;

  -- Serialise with payment approvals for this restaurant.
  perform 1 from public.restaurants where id = p_restaurant for update;

  select * into cur from public.restaurant_subscriptions
    where restaurant_id = p_restaurant and status <> 'cancelled'
    order by created_at desc limit 1
    for update;

  v_limits := case
    when p_clear_custom_limits then null
    when p_custom_limits is not null then p_custom_limits
    when cur.id is not null then cur.custom_limits
    else null end;

  if cur.id is null then
    insert into public.restaurant_subscriptions
      (restaurant_id, plan_id, status, trial_started_at, trial_ends_at,
       current_period_start, current_period_end, custom_limits, notes, created_by, activated_by)
    values (p_restaurant, p_plan, p_status,
            case when p_status = 'trialing' then now() end,
            case when p_status = 'trialing' then p_renews_at end,
            case when p_status in ('active', 'past_due') then now() end,
            case when p_status in ('active', 'past_due') then p_renews_at end,
            v_limits, nullif(trim(p_note), ''), v_uid,
            case when p_status = 'active' then v_uid end)
    returning id into v_id;
  else
    update public.restaurant_subscriptions
      set plan_id = p_plan,
          status = p_status,
          trial_started_at = case when p_status = 'trialing' then coalesce(cur.trial_started_at, now()) else cur.trial_started_at end,
          trial_ends_at = case when p_status = 'trialing' then p_renews_at else cur.trial_ends_at end,
          current_period_start = case when p_status in ('active', 'past_due')
                                      then coalesce(cur.current_period_start, now()) else cur.current_period_start end,
          current_period_end = case when p_status in ('active', 'past_due') then p_renews_at else cur.current_period_end end,
          ends_at = null,
          custom_limits = v_limits,
          notes = coalesce(nullif(trim(p_note), ''), cur.notes),
          activated_by = case when p_status = 'active' then v_uid else cur.activated_by end,
          updated_at = now()
      where id = cur.id
      returning id into v_id;
    -- One live row per restaurant.
    update public.restaurant_subscriptions
      set status = 'cancelled', updated_at = now()
      where restaurant_id = p_restaurant and id <> v_id and status not in ('cancelled', 'expired');
  end if;

  perform app.audit('subscription.admin_set', 'subscription', v_id, p_restaurant,
    jsonb_build_object(
      'from', case when cur.id is null then null else jsonb_build_object(
        'plan', cur.plan_id, 'status', cur.status,
        'renews_at', coalesce(cur.current_period_end, cur.trial_ends_at), 'custom_limits', cur.custom_limits) end,
      'to', jsonb_build_object('plan', p_plan, 'status', p_status, 'renews_at', p_renews_at, 'custom_limits', v_limits),
      'note', nullif(trim(p_note), '')));
  return v_id;
end;
$$;

revoke all on function public.admin_set_subscription(uuid, uuid, text, timestamptz, jsonb, boolean, text) from public, anon;
grant execute on function public.admin_set_subscription(uuid, uuid, text, timestamptz, jsonb, boolean, text) to authenticated;

-- Payment approval: keep a restaurant's custom (Chain) limits on the new row, and clear a
-- suspension too (approving a payment reactivates).
create or replace function public.admin_review_payment(p_id uuid, p_approve boolean, p_reason text default null)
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
  v_custom jsonb;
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

  select max(greatest(
           coalesce(current_period_end, 'epoch'),
           (ends_at + 1)::timestamptz))
    into v_prev_end
    from public.restaurant_subscriptions
    where restaurant_id = pay.restaurant_id and status in ('active', 'past_due');
  v_start := greatest(now(), coalesce(v_prev_end, now()));

  select custom_limits into v_custom
    from public.restaurant_subscriptions
    where restaurant_id = pay.restaurant_id and status <> 'cancelled'
    order by created_at desc limit 1;

  update public.restaurant_subscriptions
    set status = 'cancelled', updated_at = now()
    where restaurant_id = pay.restaurant_id and status in ('trialing', 'active', 'past_due', 'suspended');

  insert into public.restaurant_subscriptions
    (restaurant_id, plan_id, status, current_period_start, current_period_end,
     price_snapshot_minor, price_snapshot_currency, activated_by, created_by, custom_limits)
  values (pay.restaurant_id, pay.plan_id, 'active', v_start,
          v_start + case pay.billing_interval
            when 'yearly' then interval '1 year'
            when 'one_time' then interval '100 years'
            else interval '1 month' end,
          pay.amount_minor, pay.currency, v_uid, v_uid, v_custom)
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
