-- =============================================================================
-- The subscriptions-emails job no longer hard-codes the production URL.
--
-- Before: every copy of this database (local stack, branch, restored dump) posted to
-- https://www.mooko.app/api/cron/subscriptions every hour. Now the job calls
-- app.run_subscriptions_cron(), which reads the app's base URL from the Vault secret
-- 'app-base-url' and does nothing unless both that URL and 'app-cron-secret' are set
-- (the placeholder 'unset' counts as not set).
--
-- 'app-base-url' is seeded with the production URL only where a real cron secret is already
-- stored, so production keeps calling itself and fresh copies stay quiet. To point a database
-- somewhere else (or set it later), in the SQL editor:
--   select vault.create_secret('https://www.mooko.app', 'app-base-url');   -- first time
--   select vault.update_secret(
--     (select id from vault.secrets where name = 'app-base-url'), 'https://www.mooko.app');
-- Additive: one function, one Vault row where a secret exists, the job's command replaced.
-- Revert: re-run the cron.schedule block of 20261212100000_fix_cron_secret_and_url.sql.
-- =============================================================================

create or replace function app.run_subscriptions_cron()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_base   text;
  v_secret text;
begin
  select decrypted_secret into v_base from vault.decrypted_secrets where name = 'app-base-url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'app-cron-secret';
  if v_base is null or v_base !~ '^https://[a-z0-9.-]+$'
     or v_secret is null or v_secret = '' or v_secret = 'unset' then
    return null; -- not configured for this database: no request
  end if;
  return net.http_post(
    url := v_base || '/api/cron/subscriptions',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    body := '{}'::jsonb
  );
end;
$$;
revoke all on function app.run_subscriptions_cron() from public, anon, authenticated;

select vault.create_secret('https://www.mooko.app', 'app-base-url')
where not exists (select 1 from vault.secrets where name = 'app-base-url')
  and exists (
    select 1 from vault.decrypted_secrets
    where name = 'app-cron-secret' and decrypted_secret is not null and decrypted_secret not in ('', 'unset')
  );

do $outer$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron')
     and exists (select 1 from pg_extension where extname = 'pg_net') then
    -- Same job name: replaces the command, keeps the hourly schedule.
    perform cron.schedule('subscriptions-emails', '0 * * * *', 'select app.run_subscriptions_cron();');
  end if;
end $outer$;
