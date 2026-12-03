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
