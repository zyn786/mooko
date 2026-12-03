-- Subscription reminder emails: pg_net (if enabled) pokes the app's internal
-- cron endpoint hourly; the app sends + dedupes emails. Guarded so this
-- migration succeeds even before pg_net is enabled in the dashboard.

do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_net') then
    begin
      create extension if not exists pg_net;
    exception when others then
      raise notice 'pg_net not available yet: %', sqlerrm;
      return;
    end;
  end if;
end $$;

-- Cron secret lives in Vault. Set the real value in production:
--   select vault.create_secret('app-cron-secret', '<same as CRON_SECRET on the app host>');
-- (replaces the placeholder below after deploy)
select vault.create_secret('app-cron-secret', 'unset')
where not exists (select 1 from vault.decrypted_secrets where name = 'app-cron-secret');

do $outer$
begin
  if exists (select 1 from pg_extension where extname in ('pg_net', 'pg_cron')) then
    if not exists (select 1 from cron.job where jobname = 'subscriptions-emails') then
      perform cron.schedule(
        'subscriptions-emails',
        '0 * * * *',
        $inner$select net.http_post(
          url := 'https://mooko.app/api/cron/subscriptions',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || coalesce((select decrypted_secret from vault.decrypted_secrets where name = 'app-cron-secret'), 'unset')
          ),
          body := '{}'::jsonb
        );$inner$
      );
    end if;
  end if;
end $outer$;
