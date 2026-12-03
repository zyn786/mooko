alter table public.subscription_payments
  add column submitter_note text check (char_length(submitter_note) <= 1000);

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
