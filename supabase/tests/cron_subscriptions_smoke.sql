-- subscriptions-emails job: no request unless this database has its own base URL and a real
-- cron secret. Always rolls back (raises). Success = "ALL_PASSED". Local database only.
do $$
declare
  secret_id uuid;
  ok text := '';
begin
  if (select command from cron.job where jobname = 'subscriptions-emails') is distinct from 'select app.run_subscriptions_cron();' then
    raise exception 'FAIL job-command';
  end if;
  if (select command from cron.job where jobname = 'subscriptions-emails') ~ 'mooko\.app' then
    raise exception 'FAIL job-hardcodes-url';
  end if;
  ok := ok || 'job ';

  -- Start from a known state: placeholder secret, no base URL.
  select id into secret_id from vault.secrets where name = 'app-cron-secret';
  if secret_id is null then
    secret_id := vault.create_secret('unset', 'app-cron-secret');
  else
    perform vault.update_secret(secret_id, 'unset');
  end if;
  delete from vault.secrets where name = 'app-base-url';

  if app.run_subscriptions_cron() is not null then raise exception 'FAIL posts-when-unconfigured'; end if;
  ok := ok || 'unconfigured ';

  perform vault.update_secret(secret_id, 'smoke-secret');
  if app.run_subscriptions_cron() is not null then raise exception 'FAIL posts-without-url'; end if;
  ok := ok || 'no-url ';

  perform vault.create_secret('http://insecure.example', 'app-base-url');
  if app.run_subscriptions_cron() is not null then raise exception 'FAIL posts-to-non-https'; end if;
  ok := ok || 'https-only ';

  perform vault.update_secret((select id from vault.secrets where name = 'app-base-url'), 'https://smoke.example');
  if app.run_subscriptions_cron() is null then raise exception 'FAIL no-post-when-configured'; end if;
  if (select url from net.http_request_queue order by id desc limit 1) <> 'https://smoke.example/api/cron/subscriptions' then
    raise exception 'FAIL wrong-url';
  end if;
  ok := ok || 'configured ';

  perform vault.update_secret(secret_id, 'unset');
  if app.run_subscriptions_cron() is not null then raise exception 'FAIL posts-with-placeholder-secret'; end if;
  ok := ok || 'placeholder ';

  if has_function_privilege('anon', 'app.run_subscriptions_cron()', 'execute')
     or has_function_privilege('authenticated', 'app.run_subscriptions_cron()', 'execute') then
    raise exception 'FAIL function-exposed';
  end if;
  ok := ok || 'grants ';

  raise exception 'ALL_PASSED: %', ok;
end $$;
