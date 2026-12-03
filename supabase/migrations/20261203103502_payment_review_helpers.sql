-- Admin starts reviewing a pending payment.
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

-- Admin leaves an internal review note (never visible to the owner).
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
