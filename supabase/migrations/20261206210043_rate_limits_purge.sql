-- Rate-limit buckets were never deleted: one row per bucket per window, forever
-- (QR scans alone add one per guest IP per minute). Purge finished windows hourly.
-- Longest window in use is 1 hour; keep a day for debugging.

create index if not exists rate_limits_window_start_idx on app.rate_limits (window_start);

create or replace function app.purge_rate_limits()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer;
begin
  delete from app.rate_limits where window_start < now() - interval '1 day';
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;
revoke all on function app.purge_rate_limits() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if not exists (select 1 from cron.job where jobname = 'rate-limits-purge') then
      perform cron.schedule('rate-limits-purge', '17 * * * *', 'select app.purge_rate_limits();');
    end if;
  end if;
end $$;
