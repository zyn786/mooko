-- =============================================================================
-- Fix the subscriptions-emails cron call (every run got 403 since 2026-12-03).
--
-- 1. 20261203104906 called vault.create_secret('app-cron-secret', 'unset'), but the signature is
--    create_secret(new_secret, new_name): it created a secret NAMED 'unset' whose value is the
--    text 'app-cron-secret'. The job looks up the name 'app-cron-secret', finds nothing and sends
--    "Bearer unset". Remove that row and create the placeholder under the right name.
-- 2. The job posted to https://mooko.app, which 308-redirects to https://www.mooko.app; the
--    redirect drops the Authorization header. Post to the canonical www host directly.
--
-- After this migration the owner sets the real value (same as CRON_SECRET in Vercel) in the
-- SQL editor, never in a migration:
--   select vault.update_secret(
--     (select id from vault.secrets where name = 'app-cron-secret'), '<CRON_SECRET>');
-- =============================================================================

delete from vault.secrets
where name = 'unset'
  and not exists (select 1 from vault.secrets where name = 'app-cron-secret');

select vault.create_secret('unset', 'app-cron-secret')
where not exists (select 1 from vault.secrets where name = 'app-cron-secret');

do $outer$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron')
     and exists (select 1 from pg_extension where extname = 'pg_net') then
    -- cron.schedule with an existing job name replaces that job's schedule and command.
    perform cron.schedule(
      'subscriptions-emails',
      '0 * * * *',
      $inner$select net.http_post(
        url := 'https://www.mooko.app/api/cron/subscriptions',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || coalesce((select decrypted_secret from vault.decrypted_secrets where name = 'app-cron-secret'), 'unset')
        ),
        body := '{}'::jsonb
      );$inner$
    );
  end if;
end $outer$;
