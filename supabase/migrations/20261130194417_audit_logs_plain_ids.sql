-- Audit rows are append-only. FK "on delete set null" performs an UPDATE, which the
-- append-only trigger rejects, so deleting a user or restaurant with audit history
-- would fail. Audit rows keep the original ids as plain values instead.
alter table public.audit_logs drop constraint audit_logs_actor_id_fkey;
alter table public.audit_logs drop constraint audit_logs_restaurant_id_fkey;
comment on column public.audit_logs.actor_id is 'auth user id at the time of the action (no FK: history must survive deletion)';
comment on column public.audit_logs.restaurant_id is 'restaurant id at the time of the action (no FK: history must survive deletion)';
