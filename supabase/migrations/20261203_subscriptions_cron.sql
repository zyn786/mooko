-- Subscription maintenance cron. Applied separately because pg_cron must be
-- enabled in the Supabase dashboard (Database → Extensions) first. Everything
-- is guarded so this migration succeeds either way.

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron present, scheduling subscription maintenance';
  else
    begin
      create extension if not exists pg_cron;
    exception when others then
      raise notice 'pg_cron not available yet: %', sqlerrm;
      return;
    end;
  end if;
end $$;

-- Expire elapsed trials and paid periods. Per-request entitlement checks do NOT
-- depend on this; cron keeps statuses and notifications in sync.
create or replace function public.subscriptions_maintenance()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.restaurant_subscriptions
    set status = 'expired', updated_at = now()
    where (status = 'trialing' and trial_ends_at is not null and trial_ends_at <= now())
       or (status in ('active', 'past_due') and current_period_end is not null and current_period_end <= now());
end;
$$;
revoke all on function public.subscriptions_maintenance() from public;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if not exists (select 1 from cron.job where jobname = 'subscriptions-maintenance') then
      perform cron.schedule('subscriptions-maintenance', '0 * * * *', 'select public.subscriptions_maintenance();');
    end if;
  end if;
end $$;
