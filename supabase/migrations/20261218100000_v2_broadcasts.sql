-- =============================================================================
-- V2 milestone M9: broadcasts (docs/v2/M9-broadcasts-plan.md, owner answers 2026-12-17). Additive.
-- Owners compose a message for a segment of their guests and send it now or at a set time, by web
-- push and email only (no WhatsApp, nothing automatic). Broadcasts belong to the Notification
-- engine; Identity, Loyalty and Analytics expose read-only helpers for the segments. Guests
-- receive a broadcast only with that restaurant's marketing consent for the channel; the weekly
-- engagement cap, quiet hours and a one-tap unsubscribe apply.
-- =============================================================================

insert into public.role_permissions (role, permission) values
  ('owner', 'broadcasts.send'), ('owner', 'broadcasts.view'), ('manager', 'broadcasts.view')
on conflict do nothing;

-- Owner decision 2026-12-17: a monthly broadcast quota per plan (data, editable by Super Admin).
update public.plans set limits = limits || '{"broadcasts_per_month": 2}'::jsonb, updated_at = now() where slug = 'starter';
update public.plans set limits = limits || '{"broadcasts_per_month": 8}'::jsonb, updated_at = now() where slug = 'growth';
update public.plans set limits = limits || '{"broadcasts_per_month": 30}'::jsonb, updated_at = now() where slug = 'chain';

-- -----------------------------------------------------------------------------
-- Identity: email marketing consent (owner decision 2026-12-17: an unticked opt-in per
-- restaurant; email broadcasts go only to guests who ticked it).
-- -----------------------------------------------------------------------------
alter table public.consents drop constraint consents_type_check;
alter table public.consents add constraint consents_type_check
  check (type in ('push', 'whatsapp_marketing', 'profile_data', 'email_marketing'));

create or replace function public.customer_set_consent(
  p_secret_hash text,
  p_restaurant uuid,
  p_type text,
  p_granted boolean,
  p_source text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer public.customers := app.customer_for_device(p_secret_hash);
  v_id uuid;
begin
  if v_customer.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if p_type not in ('push', 'whatsapp_marketing', 'profile_data', 'email_marketing')
     or ((p_type = 'profile_data') <> (p_restaurant is null))
     or coalesce(p_source, '') not in ('profile', 'prompt') then
    raise exception 'invalid_consent' using errcode = '22023';
  end if;
  if p_restaurant is not null and not exists (
    select 1 from public.restaurants where id = p_restaurant and status = 'active') then
    raise exception 'invalid_restaurant' using errcode = '22023';
  end if;
  -- Offers by email need an address to send them to.
  if p_type = 'email_marketing' and p_granted and v_customer.email is null then
    raise exception 'email_required' using errcode = '22023';
  end if;

  if p_granted then
    insert into public.consents (customer_id, restaurant_id, type, source)
    values (v_customer.id, p_restaurant, p_type, p_source)
    on conflict (customer_id, type, restaurant_id) where revoked_at is null do nothing
    returning id into v_id;
  else
    update public.consents set revoked_at = now()
    where customer_id = v_customer.id and type = p_type
      and restaurant_id is not distinct from p_restaurant and revoked_at is null
    returning id into v_id;
  end if;

  if v_id is not null then
    perform app.publish_event('consent.changed',
                              'consent.changed:' || v_id || case when p_granted then ':grant' else ':revoke' end,
                              jsonb_build_object('customer_id', v_customer.id, 'type', p_type, 'granted', p_granted),
                              p_restaurant, null, 'customer', v_customer.id, v_customer.id);
  end if;
  return app.customer_json(v_customer);
end;
$$;
revoke all on function public.customer_set_consent(text, uuid, text, boolean, text) from public, anon, authenticated;
grant execute on function public.customer_set_consent(text, uuid, text, boolean, text) to service_role;

-- Identity read API for broadcasts: guests with a marketing consent for this restaurant. Flags
-- only (never the address); the birth month is for the birthday segment.
create or replace function public.identity_marketing_audience(p_restaurant uuid)
returns table (customer_id uuid, push boolean, email boolean, birth_month smallint)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id,
         bool_or(k.type = 'push'),
         bool_or(k.type = 'email_marketing' and c.email is not null),
         c.birth_month::smallint
    from public.consents k
    join public.customers c on c.id = k.customer_id
   where k.restaurant_id = p_restaurant and k.revoked_at is null and c.deleted_at is null
     and k.type in ('push', 'email_marketing')
   group by c.id, c.birth_month;
$$;
revoke all on function public.identity_marketing_audience(uuid) from public, anon, authenticated;

-- Checked again just before each broadcast message goes out: the guest may have unsubscribed or
-- deleted their profile since it was queued. The address is returned only for email.
create or replace function public.identity_broadcast_contact(p_customer uuid, p_restaurant uuid, p_channel text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select jsonb_build_object('allowed', true, 'email', case when p_channel = 'email' then c.email end)
      from public.customers c
     where c.id = p_customer and c.deleted_at is null
       and (p_channel = 'push' or c.email is not null)
       and exists (select 1 from public.consents k
                    where k.customer_id = c.id and k.restaurant_id = p_restaurant and k.revoked_at is null
                      and k.type = case p_channel when 'push' then 'push' when 'email' then 'email_marketing' end)
  ), jsonb_build_object('allowed', false));
$$;
revoke all on function public.identity_broadcast_contact(uuid, uuid, text) from public, anon, authenticated;

-- One-tap unsubscribe from a broadcast (the link carries the message id; the Notification engine
-- resolves it to the guest and restaurant first). Returns whether a consent was revoked.
create or replace function public.identity_revoke_marketing_consent(p_customer uuid, p_restaurant uuid, p_type text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_type not in ('push', 'email_marketing') then
    raise exception 'invalid_consent' using errcode = '22023';
  end if;
  update public.consents set revoked_at = now()
   where customer_id = p_customer and restaurant_id = p_restaurant and type = p_type and revoked_at is null
  returning id into v_id;
  if v_id is null then
    return false;
  end if;
  perform app.publish_event('consent.changed', 'consent.changed:' || v_id || ':revoke',
                            jsonb_build_object('customer_id', p_customer, 'type', p_type, 'granted', false),
                            p_restaurant, null, 'customer', p_customer, p_customer);
  return true;
end;
$$;
revoke all on function public.identity_revoke_marketing_consent(uuid, uuid, text) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Loyalty and Analytics read APIs for segments
-- -----------------------------------------------------------------------------
create or replace function public.loyalty_reward_waiting_customers(p_restaurant uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select distinct customer_id from public.loyalty_rewards
   where restaurant_id = p_restaurant and status = 'available' and redeem_by > now();
$$;
revoke all on function public.loyalty_reward_waiting_customers(uuid) from public, anon, authenticated;

-- Guests Analytics has seen at this restaurant (visits, stamps, orders), and whether the last time
-- was on or after p_since. Built by the daily rollup, so today's guests appear tomorrow.
create or replace function public.analytics_customer_recency(p_restaurant uuid, p_since timestamptz)
returns table (customer_id uuid, recent boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select s.customer_id, s.last_seen >= p_since
    from public.analytics_customer_stats s
   where s.restaurant_id = p_restaurant;
$$;
revoke all on function public.analytics_customer_recency(uuid, timestamptz) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Notification engine: broadcasts
-- -----------------------------------------------------------------------------
create table public.broadcasts (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  -- {"kind": "all" | "visited_30d" | "lapsed_30d" | "reward_waiting" | "birthday_month"}
  segment        jsonb not null check (jsonb_typeof(segment) = 'object'),
  channels       text[] not null check (cardinality(channels) between 1 and 2 and channels <@ array['push', 'email']),
  -- {"title", "body", "url"}: what the owner wrote and where a tap opens (the restaurant's page).
  template       jsonb not null check (jsonb_typeof(template) = 'object'),
  status         text not null default 'scheduled'
                   check (status in ('scheduled', 'sending', 'sent', 'cancelled', 'failed')),
  reason         text check (char_length(reason) <= 60),
  scheduled_at   timestamptz not null,
  audience_count integer check (audience_count >= 0),
  capped_count   integer not null default 0 check (capped_count >= 0),
  sent_count     integer not null default 0 check (sent_count >= 0),
  failed_count   integer not null default 0 check (failed_count >= 0),
  skipped_count  integer not null default 0 check (skipped_count >= 0),
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  claimed_at     timestamptz,
  enqueued_at    timestamptz,
  finished_at    timestamptz,
  cancelled_at   timestamptz,
  cancelled_by   uuid references public.profiles (id) on delete set null
);
create index broadcasts_restaurant_idx on public.broadcasts (restaurant_id, scheduled_at desc);
create index broadcasts_due_idx on public.broadcasts (scheduled_at) where status in ('scheduled', 'sending');
create index broadcasts_created_by_idx on public.broadcasts (created_by);
create index broadcasts_cancelled_by_idx on public.broadcasts (cancelled_by);

alter table public.broadcasts enable row level security;
revoke all on public.broadcasts from public, anon, authenticated;

-- The month a broadcast counts against: its send time's month in the restaurant's time zone.
create or replace function app.broadcasts_in_month(p_restaurant uuid, p_at timestamptz)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
    from public.broadcasts b
    join public.restaurants r on r.id = b.restaurant_id
   where b.restaurant_id = p_restaurant and b.status <> 'cancelled'
     and date_trunc('month', b.scheduled_at at time zone coalesce(nullif(r.timezone, ''), 'Asia/Karachi'))
         = date_trunc('month', p_at at time zone coalesce(nullif(r.timezone, ''), 'Asia/Karachi'));
$$;
revoke all on function app.broadcasts_in_month(uuid, timestamptz) from public, anon, authenticated;

create or replace function app.usage_count(p_restaurant uuid, p_kind text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case p_kind
    when 'branches' then (select count(*) from public.restaurant_branches where restaurant_id = p_restaurant)
    when 'menu_items' then (select count(*) from public.menu_items where restaurant_id = p_restaurant)
    when 'team_members' then (select count(*) from public.restaurant_members
                               where restaurant_id = p_restaurant and status in ('active', 'invited'))
    -- One row per unique code: reprinting the same QR/tag never adds a row.
    when 'access_points' then (select count(*) from public.access_points where restaurant_id = p_restaurant)
    when 'tables' then (select count(*) from public.order_tables where restaurant_id = p_restaurant and active)
    -- This calendar month, in the restaurant's time zone.
    when 'broadcasts_per_month' then app.broadcasts_in_month(p_restaurant, now())
  end::integer;
$$;

-- Owners: create (send now, or at a time up to 14 days ahead).
create or replace function public.broadcast_create(
  p_restaurant uuid,
  p_segment text,
  p_channels text[],
  p_title text,
  p_body text,
  p_scheduled_at timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slug text;
  v_at timestamptz := coalesce(p_scheduled_at, now());
  v_raw jsonb;
  v_channels text[];
  v_id uuid;
begin
  if not app.can(p_restaurant, 'broadcasts.send') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  select slug into v_slug from public.restaurants where id = p_restaurant and status = 'active';
  if v_slug is null then
    raise exception 'restaurant_not_active' using errcode = '22023';
  end if;
  if p_segment is null or p_segment not in ('all', 'visited_30d', 'lapsed_30d', 'reward_waiting', 'birthday_month') then
    raise exception 'invalid_segment' using errcode = '22023';
  end if;
  select array_agg(distinct c order by c) into v_channels from unnest(p_channels) c;
  if v_channels is null or not (v_channels <@ array['push', 'email']) then
    raise exception 'invalid_channels' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(p_title, ''))) not between 1 and 60
     or char_length(btrim(coalesce(p_body, ''))) not between 1 and 200 then
    raise exception 'invalid_message' using errcode = '22023';
  end if;
  if v_at < now() - interval '5 minutes' or v_at > now() + interval '14 days' then
    raise exception 'invalid_schedule' using errcode = '22023';
  end if;

  -- One at a time per restaurant, so two quick sends can't both pass the quota.
  perform pg_advisory_xact_lock(hashtextextended('broadcast:' || p_restaurant::text, 0));
  v_raw := app.current_limits(p_restaurant) -> 'broadcasts_per_month';
  if jsonb_typeof(v_raw) = 'number' and app.broadcasts_in_month(p_restaurant, v_at) >= (v_raw #>> '{}')::integer then
    raise exception 'plan_limit_reached' using errcode = 'P0001', detail = 'broadcasts_per_month', hint = (v_raw #>> '{}');
  end if;

  insert into public.broadcasts (restaurant_id, segment, channels, template, scheduled_at, created_by)
  values (p_restaurant, jsonb_build_object('kind', p_segment), v_channels,
          jsonb_build_object('title', btrim(p_title), 'body', btrim(p_body), 'url', '/b/' || v_slug),
          greatest(v_at, now()), auth.uid())
  returning id into v_id;
  perform app.audit('broadcast.create', 'broadcast', v_id, p_restaurant,
                    jsonb_build_object('segment', p_segment, 'channels', v_channels,
                                       'scheduled', p_scheduled_at is not null));
  return jsonb_build_object('id', v_id);
end;
$$;
revoke all on function public.broadcast_create(uuid, text, text[], text, text, timestamptz) from public, anon;
grant execute on function public.broadcast_create(uuid, text, text[], text, text, timestamptz) to authenticated;

create or replace function public.broadcast_cancel(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_restaurant uuid;
begin
  select restaurant_id into v_restaurant from public.broadcasts where id = p_id;
  if v_restaurant is null or not app.can(v_restaurant, 'broadcasts.send') then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  update public.broadcasts set status = 'cancelled', cancelled_at = now(), cancelled_by = auth.uid()
   where id = p_id and status = 'scheduled';
  if not found then
    raise exception 'not_cancellable' using errcode = '22023';
  end if;
  perform app.audit('broadcast.cancel', 'broadcast', p_id, v_restaurant, '{}'::jsonb);
end;
$$;
revoke all on function public.broadcast_cancel(uuid) from public, anon;
grant execute on function public.broadcast_cancel(uuid) to authenticated;

-- Owners and managers: this month's quota and the latest 50 broadcasts with their counts.
create or replace function public.broadcast_list(p_restaurant uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_limits jsonb;
begin
  if not app.can(p_restaurant, 'broadcasts.view') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  v_limits := app.current_limits(p_restaurant);
  return jsonb_build_object(
    'used', app.usage_count(p_restaurant, 'broadcasts_per_month'),
    'limit', case when jsonb_typeof(v_limits -> 'broadcasts_per_month') = 'number' then v_limits -> 'broadcasts_per_month' end,
    'can_send', app.can(p_restaurant, 'broadcasts.send'),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', b.id, 'segment', b.segment ->> 'kind', 'channels', to_jsonb(b.channels),
               'title', b.template ->> 'title', 'body', b.template ->> 'body', 'status', b.status, 'reason', b.reason,
               'scheduled_at', b.scheduled_at, 'finished_at', b.finished_at, 'audience', b.audience_count,
               'sent', b.sent_count, 'failed', b.failed_count, 'skipped', b.skipped_count + b.capped_count,
               'created_by', p.full_name)
             order by b.scheduled_at desc)
        from (select * from public.broadcasts where restaurant_id = p_restaurant
               order by scheduled_at desc limit 50) b
        left join public.profiles p on p.id = b.created_by
    ), '[]'::jsonb));
end;
$$;
revoke all on function public.broadcast_list(uuid) from public, anon;
grant execute on function public.broadcast_list(uuid) to authenticated;

-- Engine (service role): due broadcasts, leased for 10 minutes so a crashed tick is picked up again.
create or replace function public.broadcast_claim_due(p_limit integer)
returns jsonb
language sql
security definer
set search_path = ''
as $$
  with due as (
    select id from public.broadcasts
     where (status = 'scheduled' and scheduled_at <= now())
        or (status = 'sending' and enqueued_at is null and claimed_at < now() - interval '10 minutes')
     order by scheduled_at
     limit least(greatest(coalesce(p_limit, 5), 1), 20)
     for update skip locked
  ), claimed as (
    update public.broadcasts b set status = 'sending', claimed_at = now()
      from due where b.id = due.id
    returning b.*
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', c.id, 'restaurant_id', c.restaurant_id, 'segment', c.segment ->> 'kind', 'channels', to_jsonb(c.channels),
           'template', c.template, 'restaurant_name', r.name, 'restaurant_active', r.status = 'active',
           'time_zone', coalesce(nullif(r.timezone, ''), 'Asia/Karachi'))), '[]'::jsonb)
    from claimed c join public.restaurants r on r.id = c.restaurant_id;
$$;
revoke all on function public.broadcast_claim_due(integer) from public, anon, authenticated;

-- Engine: one queued notification per guest and channel. A guest over the weekly engagement cap
-- for this restaurant is skipped (a broadcast counts once, whichever channels it uses).
create or replace function public.broadcast_enqueue(p_broadcast uuid, p_recipients jsonb, p_not_before timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_b public.broadcasts;
  v_name text;
  v_payload jsonb;
  v_rec record;
  v_audience integer := 0;
  v_capped integer := 0;
  v_seen uuid[] := '{}';
begin
  select * into v_b from public.broadcasts where id = p_broadcast for update;
  if v_b.id is null or v_b.status <> 'sending' or v_b.enqueued_at is not null then
    return jsonb_build_object('result', 'skipped');
  end if;
  select name into v_name from public.restaurants where id = v_b.restaurant_id;
  v_payload := jsonb_build_object('title', v_b.template ->> 'title', 'body', v_b.template ->> 'body',
                                  'url', v_b.template ->> 'url', 'tag', 'broadcast:' || v_b.id, 'restaurant', v_name);

  for v_rec in
    select distinct (r ->> 'customer_id')::uuid as customer_id, r ->> 'channel' as channel
      from jsonb_array_elements(coalesce(p_recipients, '[]'::jsonb)) r
     where r ->> 'channel' = any (v_b.channels) and r ->> 'customer_id' ~ '^[0-9a-f-]{36}$'
     order by 1, 2
  loop
    if not v_rec.customer_id = any (v_seen) then
      v_seen := v_seen || v_rec.customer_id;
      v_audience := v_audience + 1;
    end if;
    perform pg_advisory_xact_lock(hashtextextended('notify:' || v_rec.customer_id::text, 0));
    if (select count(distinct n.event_id) from public.notifications n
         where n.recipient_id = v_rec.customer_id and n.restaurant_id = v_b.restaurant_id and n.class = 'engagement'
           and n.status in ('queued', 'sent') and n.created_at > now() - interval '7 days'
           and n.event_id <> v_b.id) >= 2 then
      v_capped := v_capped + 1;
      continue;
    end if;
    insert into public.notifications (event_id, restaurant_id, rule_key, template_key, channel, class, recipient_kind,
                                      recipient_id, payload, not_before)
    values (v_b.id, v_b.restaurant_id, 'broadcast', 'broadcast', v_rec.channel, 'engagement', 'customer',
            v_rec.customer_id, v_payload, coalesce(p_not_before, now()))
    on conflict do nothing;
  end loop;

  update public.broadcasts set audience_count = v_audience, capped_count = v_capped, enqueued_at = now()
   where id = v_b.id;
  return jsonb_build_object('result', 'enqueued', 'audience', v_audience, 'capped', v_capped);
end;
$$;
revoke all on function public.broadcast_enqueue(uuid, jsonb, timestamptz) from public, anon, authenticated;

-- Engine: a broadcast that can't go out (restaurant no longer active).
create or replace function public.broadcast_fail(p_broadcast uuid, p_reason text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.broadcasts set status = 'failed', reason = left(nullif(p_reason, ''), 60), finished_at = now()
   where id = p_broadcast and status = 'sending';
$$;
revoke all on function public.broadcast_fail(uuid, text) from public, anon, authenticated;

-- Engine: counts from the messages; done once none is queued.
create or replace function public.broadcast_settle()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_done integer;
begin
  with stats as (
    select b.id,
           count(*) filter (where n.status = 'sent') as sent,
           count(*) filter (where n.status = 'failed') as failed,
           count(*) filter (where n.status = 'suppressed') as skipped,
           count(*) filter (where n.status = 'queued') as queued
      from public.broadcasts b
      left join public.notifications n on n.event_id = b.id and n.rule_key = 'broadcast'
     where b.status = 'sending' and b.enqueued_at is not null
     group by b.id
  ), upd as (
    update public.broadcasts b
       set sent_count = s.sent, failed_count = s.failed, skipped_count = s.skipped,
           status = case when s.queued = 0 then 'sent' else 'sending' end,
           finished_at = case when s.queued = 0 then now() end
      from stats s where b.id = s.id
    returning b.status
  )
  select count(*) filter (where status = 'sent') into v_done from upd;
  return v_done;
end;
$$;
revoke all on function public.broadcast_settle() from public, anon, authenticated;

-- Engine: who an unsubscribe link (a broadcast message id) belongs to.
create or replace function public.broadcast_unsubscribe_target(p_notification uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('customer_id', n.recipient_id, 'restaurant_id', n.restaurant_id, 'channel', n.channel,
                            'restaurant_name', r.name, 'restaurant_slug', r.slug)
    from public.notifications n join public.restaurants r on r.id = n.restaurant_id
   where n.id = p_notification and n.rule_key = 'broadcast' and n.recipient_kind = 'customer';
$$;
revoke all on function public.broadcast_unsubscribe_target(uuid) from public, anon, authenticated;

-- The weekly cap counts messages, not channels: one event (a broadcast sent by push and email)
-- counts once. Otherwise unchanged from M6.
create or replace function public.notification_record(
  p_event uuid,
  p_rule text,
  p_template text,
  p_restaurant uuid,
  p_recipient_kind text,
  p_recipient uuid,
  p_channel text,
  p_class text,
  p_week_cap integer,
  p_payload jsonb,
  p_not_before timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.notifications;
begin
  perform pg_advisory_xact_lock(hashtextextended('notify:' || p_recipient::text, 0));
  select * into v_row from public.notifications
   where event_id = p_event and recipient_kind = p_recipient_kind and recipient_id = p_recipient and channel = p_channel;
  if found then
    return jsonb_build_object('result', 'duplicate', 'id', v_row.id, 'status', v_row.status, 'not_before', v_row.not_before,
                              'payload', v_row.payload);
  end if;
  if p_class = 'engagement' and p_week_cap is not null and (
       select count(distinct event_id) from public.notifications
        where recipient_id = p_recipient and restaurant_id is not distinct from p_restaurant and class = 'engagement'
          and status in ('queued', 'sent') and created_at > now() - interval '7 days'
          and event_id <> p_event) >= p_week_cap then
    return jsonb_build_object('result', 'capped');
  end if;
  insert into public.notifications (event_id, restaurant_id, rule_key, template_key, channel, class, recipient_kind,
                                    recipient_id, payload, not_before)
  values (p_event, p_restaurant, p_rule, p_template, p_channel, p_class, p_recipient_kind, p_recipient,
          coalesce(p_payload, '{}'::jsonb), p_not_before)
  returning * into v_row;
  return jsonb_build_object('result', 'recorded', 'id', v_row.id, 'status', v_row.status, 'not_before', v_row.not_before,
                            'payload', v_row.payload);
end;
$$;
revoke all on function public.notification_record(uuid, text, text, uuid, text, uuid, text, text, integer, jsonb, timestamptz)
  from public, anon, authenticated;

-- Engine: which of these guests have a browser that takes push (for audience counts).
create or replace function public.push_customers_with_device(p_customers uuid[])
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select distinct customer_id from public.push_subscriptions
   where customer_id = any (p_customers) and revoked_at is null;
$$;
revoke all on function public.push_customers_with_device(uuid[]) from public, anon, authenticated;