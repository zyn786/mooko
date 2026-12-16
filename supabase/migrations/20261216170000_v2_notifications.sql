-- =============================================================================
-- V2 M6: Notification engine (docs/v2/M6-notifications.md). Additive.
-- The engine decides who gets which message on which channel, checks they may receive it, sends
-- it through a provider (web push, email) and records the result. Rules and push templates are
-- config rows. Also: read-only helpers that Identity and Loyalty expose to it, and the
-- owner.signed_up event in register_restaurant (owner decision 2026-12-16).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Tables (Notification engine)
-- -----------------------------------------------------------------------------
create table public.notification_templates (
  key        text not null check (key ~ '^[a-z][a-z0-9_]{1,40}$'),
  channel    text not null check (channel in ('push', 'email')),
  locale     text not null default 'en' check (locale ~ '^[a-z]{2}$'),
  title      text not null check (char_length(title) between 1 and 120),
  body       text not null check (char_length(body) between 1 and 300),
  updated_at timestamptz not null default now(),
  primary key (key, channel, locale)
);

-- restaurant_id null = platform default. A restaurant row overrides only `enabled` (owners switch
-- guest messages on or off); everything else comes from the default with the same rule_key.
create table public.notification_rules (
  id               uuid primary key default gen_random_uuid(),
  restaurant_id    uuid references public.restaurants (id) on delete cascade,
  rule_key         text not null check (rule_key ~ '^[a-z][a-z0-9_]{1,40}$'),
  event_type       text not null check (event_type ~ '^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$'),
  template_key     text not null,
  channel          text not null check (channel in ('push', 'email')),
  recipient        text not null check (recipient in ('customer', 'owners', 'actor')),
  class            text not null check (class in ('transactional', 'engagement')),
  conditions       jsonb not null default '{}'::jsonb check (jsonb_typeof(conditions) = 'object'),
  priority         smallint not null default 100,
  owner_can_toggle boolean not null default false,
  enabled          boolean not null default true,
  updated_at       timestamptz not null default now(),
  updated_by       uuid references public.profiles (id) on delete set null
);
create unique index notification_rules_key_uidx on public.notification_rules (restaurant_id, rule_key) nulls not distinct;
create index notification_rules_event_idx on public.notification_rules (event_type) where restaurant_id is null;

create table public.push_subscriptions (
  id              uuid primary key default gen_random_uuid(),
  customer_id     uuid not null references public.customers (id) on delete cascade,
  endpoint        text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh          text not null check (p256dh ~ '^[A-Za-z0-9_-]{40,200}={0,2}$'),
  auth            text not null check (auth ~ '^[A-Za-z0-9_-]{16,50}={0,2}$'),
  platform        text not null default 'other' check (platform in ('android', 'ios', 'desktop', 'other')),
  created_at      timestamptz not null default now(),
  last_success_at timestamptz,
  revoked_at      timestamptz
);
create index push_subscriptions_customer_idx on public.push_subscriptions (customer_id) where revoked_at is null;

-- One row per event, recipient and channel: the handler's idempotency.
create table public.notifications (
  id                  uuid primary key default gen_random_uuid(),
  event_id            uuid not null,
  restaurant_id       uuid references public.restaurants (id) on delete cascade,
  rule_key            text not null,
  template_key        text not null,
  channel             text not null check (channel in ('push', 'email')),
  class               text not null check (class in ('transactional', 'engagement')),
  recipient_kind      text not null check (recipient_kind in ('customer', 'user')),
  recipient_id        uuid not null,
  status              text not null default 'queued' check (status in ('queued', 'sent', 'failed', 'suppressed')),
  reason              text check (char_length(reason) <= 60),
  -- Rendered title, body and link (ids and names only, never contact details).
  payload             jsonb not null default '{}'::jsonb,
  not_before          timestamptz,
  attempts            smallint not null default 0,
  provider_message_id text check (char_length(provider_message_id) <= 200),
  created_at          timestamptz not null default now(),
  sent_at             timestamptz
);
create unique index notifications_event_recipient_uidx on public.notifications (event_id, recipient_kind, recipient_id, channel);
create index notifications_due_idx on public.notifications (not_before) where status = 'queued' and not_before is not null;
create index notifications_cap_idx on public.notifications (recipient_id, restaurant_id, created_at desc) where class = 'engagement';

alter table public.notification_templates enable row level security;
alter table public.notification_rules enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.notifications enable row level security;
-- RPCs only (service role for the engine; owner RPCs re-check the role).
revoke all on public.notification_templates, public.notification_rules, public.push_subscriptions, public.notifications
  from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Config: push templates (English) and the platform rules shipped in M6
-- -----------------------------------------------------------------------------
insert into public.notification_templates (key, channel, title, body) values
  ('stamp_earned', 'push', '{{restaurant}}', 'Stamp added: {{stamps}} of {{required}}. {{left}} more for {{reward}}.'),
  ('stamp_one_left', 'push', '{{restaurant}}', 'One more stamp and {{reward}} is yours.'),
  ('reward_ready', 'push', '{{restaurant}}', 'Your reward is ready: {{reward}}. Show your card at the counter.'),
  ('birthday_treat', 'push', 'Happy birthday from {{restaurant}}', '{{reward}} is waiting for you. Show your card at the counter.')
on conflict do nothing;

-- Rules for one event are tried in priority order; the first that may be sent wins, so a guest
-- gets at most one message per event. Email rules use the typed templates of the shared mailer
-- (M2 decision), named by template_key.
insert into public.notification_rules
  (restaurant_id, rule_key, event_type, template_key, channel, recipient, class, conditions, priority, owner_can_toggle) values
  (null, 'stamp_one_left', 'stamp.earned', 'stamp_one_left', 'push', 'customer', 'engagement', '{"stamps_left": 1}', 10, true),
  (null, 'stamp_earned', 'stamp.earned', 'stamp_earned', 'push', 'customer', 'transactional', '{"stamps_left_min": 1}', 20, true),
  (null, 'reward_ready', 'reward.issued', 'reward_ready', 'push', 'customer', 'transactional', '{"kinds": ["stamp_card", "perk_profile"]}', 10, true),
  (null, 'birthday_treat', 'reward.issued', 'birthday_treat', 'push', 'customer', 'engagement', '{"kinds": ["perk_birthday"]}', 10, true),
  (null, 'pin_locked', 'staff.pin_locked', 'pin_locked', 'email', 'owners', 'transactional', '{}', 10, false),
  (null, 'welcome', 'owner.signed_up', 'welcome', 'email', 'actor', 'transactional', '{}', 10, false)
on conflict do nothing;

insert into public.event_subscriptions (event_type, handler, active) values
  ('stamp.earned', 'notification.onStampEarned', true),
  ('reward.issued', 'notification.onRewardIssued', true),
  ('staff.pin_locked', 'notification.onPinLocked', true),
  ('owner.signed_up', 'notification.onOwnerSignedUp', true),
  ('customer.merged', 'notification.onCustomerMerged', true),
  ('consent.changed', 'notification.onConsentChanged', true)
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- Engine RPCs (service role)
-- -----------------------------------------------------------------------------
-- Effective rules for an event at a restaurant, in the order to try them.
create or replace function public.notification_rules_for(p_restaurant uuid, p_event_type text)
returns table (rule_key text, template_key text, channel text, recipient text, class text, conditions jsonb, enabled boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select d.rule_key, d.template_key, d.channel, d.recipient, d.class, d.conditions, coalesce(o.enabled, d.enabled)
  from public.notification_rules d
  left join public.notification_rules o on o.rule_key = d.rule_key and o.restaurant_id = p_restaurant
  where d.restaurant_id is null and d.event_type = p_event_type
  order by d.priority, d.rule_key;
$$;
revoke all on function public.notification_rules_for(uuid, text) from public, anon, authenticated;

-- Records the decision for one event and recipient (idempotent). Engagement messages are capped
-- per recipient and restaurant over 7 days; the count and the insert are serialised per recipient.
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
       select count(*) from public.notifications
        where recipient_id = p_recipient and restaurant_id is not distinct from p_restaurant and class = 'engagement'
          and status in ('queued', 'sent') and created_at > now() - interval '7 days') >= p_week_cap then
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

-- A suppressed decision (rule off, no consent, no device...) is recorded so a redelivery stops early.
create or replace function public.notification_finish(p_id uuid, p_status text, p_reason text, p_provider_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_status not in ('sent', 'failed', 'suppressed') then
    raise exception 'invalid_status' using errcode = '22023';
  end if;
  update public.notifications
     set status = p_status, reason = left(nullif(p_reason, ''), 60), provider_message_id = left(nullif(p_provider_id, ''), 200),
         sent_at = case when p_status = 'sent' then now() end, not_before = null
   where id = p_id and status = 'queued';
end;
$$;
revoke all on function public.notification_finish(uuid, text, text, text) from public, anon, authenticated;

-- Deferred messages (quiet hours) that are due: leased for 10 minutes so parallel ticks don't
-- send twice; the engine gives up after 5 attempts.
create or replace function public.notification_claim_due(p_limit integer)
returns setof public.notifications
language sql
security definer
set search_path = ''
as $$
  with due as (
    select id from public.notifications
     where status = 'queued' and not_before is not null and not_before <= now()
     order by not_before
     limit least(greatest(coalesce(p_limit, 20), 1), 100)
     for update skip locked
  )
  update public.notifications n
     set not_before = now() + interval '10 minutes', attempts = n.attempts + 1
    from due where n.id = due.id
  returning n.*;
$$;
revoke all on function public.notification_claim_due(integer) from public, anon, authenticated;

-- Push subscriptions. The app resolves the customer from the device cookie (Identity API) first.
create or replace function public.push_subscribe(p_customer uuid, p_endpoint text, p_p256dh text, p_auth text, p_platform text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.push_subscriptions (customer_id, endpoint, p256dh, auth, platform)
  values (p_customer, p_endpoint, p_p256dh, p_auth, coalesce(p_platform, 'other'))
  on conflict (endpoint) do update
     set customer_id = excluded.customer_id, p256dh = excluded.p256dh, auth = excluded.auth,
         platform = excluded.platform, revoked_at = null
  returning id into v_id;
  -- At most 10 browsers per guest: the oldest drop off.
  update public.push_subscriptions set revoked_at = now()
   where customer_id = p_customer and revoked_at is null and id in (
     select id from public.push_subscriptions where customer_id = p_customer and revoked_at is null
      order by created_at desc offset 10);
  return v_id;
end;
$$;
revoke all on function public.push_subscribe(uuid, text, text, text, text) from public, anon, authenticated;

create or replace function public.push_unsubscribe(p_customer uuid, p_endpoint text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.push_subscriptions set revoked_at = now()
   where customer_id = p_customer and endpoint = p_endpoint and revoked_at is null;
$$;
revoke all on function public.push_unsubscribe(uuid, text) from public, anon, authenticated;

create or replace function public.push_subscriptions_for(p_customer uuid)
returns table (id uuid, endpoint text, p256dh text, auth text)
language sql
stable
security definer
set search_path = ''
as $$
  select id, endpoint, p256dh, auth from public.push_subscriptions
   where customer_id = p_customer and revoked_at is null order by created_at desc;
$$;
revoke all on function public.push_subscriptions_for(uuid) from public, anon, authenticated;

-- 404/410 from the push service: the browser dropped the subscription.
create or replace function public.push_mark(p_id uuid, p_ok boolean)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.push_subscriptions
     set last_success_at = case when p_ok then now() else last_success_at end,
         revoked_at = case when p_ok then revoked_at else coalesce(revoked_at, now()) end
   where id = p_id;
$$;
revoke all on function public.push_mark(uuid, boolean) from public, anon, authenticated;

-- customer.merged: the surviving customer keeps the devices.
create or replace function public.notification_on_customer_merged(p_from uuid, p_into uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.push_subscriptions set customer_id = p_into where customer_id = p_from;
$$;
revoke all on function public.notification_on_customer_merged(uuid, uuid) from public, anon, authenticated;

-- consent.changed with profile_data revoked (the guest deleted their profile): forget their devices.
create or replace function public.notification_forget_customer(p_customer uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.push_subscriptions set revoked_at = now() where customer_id = p_customer and revoked_at is null;
$$;
revoke all on function public.notification_forget_customer(uuid) from public, anon, authenticated;

-- Push templates by key (English).
create or replace function public.notification_templates_for(p_keys text[])
returns table (key text, title text, body text)
language sql
stable
security definer
set search_path = ''
as $$
  select key, title, body from public.notification_templates where channel = 'push' and locale = 'en' and key = any (p_keys);
$$;
revoke all on function public.notification_templates_for(text[]) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Owner RPCs: guest messages on or off (owners and managers), with the text for a preview.
-- -----------------------------------------------------------------------------
create or replace function public.notification_guest_rules(p_restaurant uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not app.has_role(p_restaurant, array['owner', 'manager']::public.member_role[]) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'rule_key', d.rule_key, 'event_type', d.event_type, 'class', d.class,
             'enabled', coalesce(o.enabled, d.enabled), 'title', t.title, 'body', t.body)
           order by d.event_type desc, d.priority)
      from public.notification_rules d
      left join public.notification_rules o on o.rule_key = d.rule_key and o.restaurant_id = p_restaurant
      join public.notification_templates t on t.key = d.template_key and t.channel = d.channel and t.locale = 'en'
     where d.restaurant_id is null and d.owner_can_toggle), '[]'::jsonb);
end;
$$;
revoke all on function public.notification_guest_rules(uuid) from public, anon;
grant execute on function public.notification_guest_rules(uuid) to authenticated;

create or replace function public.notification_set_rule(p_restaurant uuid, p_rule_key text, p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_default public.notification_rules;
begin
  if not app.has_role(p_restaurant, array['owner', 'manager']::public.member_role[]) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  select * into v_default from public.notification_rules
   where restaurant_id is null and rule_key = p_rule_key and owner_can_toggle;
  if not found or p_enabled is null then
    raise exception 'invalid_rule' using errcode = '22023';
  end if;
  insert into public.notification_rules (restaurant_id, rule_key, event_type, template_key, channel, recipient, class,
                                         conditions, priority, owner_can_toggle, enabled, updated_by)
  values (p_restaurant, v_default.rule_key, v_default.event_type, v_default.template_key, v_default.channel,
          v_default.recipient, v_default.class, v_default.conditions, v_default.priority, true, p_enabled, auth.uid())
  on conflict (restaurant_id, rule_key) do update
     set enabled = excluded.enabled, updated_at = now(), updated_by = excluded.updated_by;
  perform app.audit('notification_rule.set', 'restaurant', p_restaurant, p_restaurant,
                    jsonb_build_object('rule', p_rule_key, 'enabled', p_enabled));
end;
$$;
revoke all on function public.notification_set_rule(uuid, text, boolean) from public, anon;
grant execute on function public.notification_set_rule(uuid, text, boolean) to authenticated;

-- -----------------------------------------------------------------------------
-- Identity read API for the engine (service role): consent, owner contacts, PIN-lock details.
-- -----------------------------------------------------------------------------
create or replace function public.identity_customer_has_consent(p_customer uuid, p_type text, p_restaurant uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.consents
     where customer_id = p_customer and type = p_type and restaurant_id is not distinct from p_restaurant
       and revoked_at is null);
$$;
revoke all on function public.identity_customer_has_consent(uuid, text, uuid) from public, anon, authenticated;

-- Active owners with an email address, plus the restaurant's name and time zone.
create or replace function public.identity_owner_contacts(p_restaurant uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'restaurant_name', r.name, 'time_zone', coalesce(nullif(r.timezone, ''), 'Asia/Karachi'),
    'owners', coalesce((
      select jsonb_agg(jsonb_build_object('user_id', p.id, 'email', p.email, 'name', p.full_name) order by m.created_at)
        from public.restaurant_members m join public.profiles p on p.id = m.user_id
       where m.restaurant_id = r.id and m.role = 'owner' and m.status = 'active' and p.email is not null), '[]'::jsonb))
  from public.restaurants r where r.id = p_restaurant;
$$;
revoke all on function public.identity_owner_contacts(uuid) from public, anon, authenticated;

create or replace function public.identity_pin_lock_details(p_member uuid, p_device uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'staff_name', coalesce(m.display_name, 'A staff member'),
    'device_label', coalesce((select d.label from public.devices d where d.id = p_device and d.restaurant_id = m.restaurant_id), 'a counter device'),
    'branch_name', coalesce((select b.name from public.devices d join public.restaurant_branches b on b.id = d.branch_id
                               where d.id = p_device and d.restaurant_id = m.restaurant_id), 'your restaurant'))
  from public.restaurant_members m where m.id = p_member;
$$;
revoke all on function public.identity_pin_lock_details(uuid, uuid) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Loyalty read API for the engine (service role)
-- -----------------------------------------------------------------------------
create or replace function public.loyalty_card_progress(p_card uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('restaurant_id', c.restaurant_id, 'restaurant_name', r.name, 'slug', r.slug,
                            'time_zone', coalesce(nullif(r.timezone, ''), 'Asia/Karachi'),
                            'customer_id', c.customer_id, 'required', p.stamps_required, 'reward_label', p.reward_label)
  from public.loyalty_cards c
  join public.loyalty_programs p on p.id = c.program_id
  join public.restaurants r on r.id = c.restaurant_id
  where c.id = p_card;
$$;
revoke all on function public.loyalty_card_progress(uuid) from public, anon, authenticated;

create or replace function public.loyalty_reward_summary(p_reward uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('restaurant_id', w.restaurant_id, 'restaurant_name', r.name, 'slug', r.slug,
                            'time_zone', coalesce(nullif(r.timezone, ''), 'Asia/Karachi'),
                            'customer_id', w.customer_id, 'label', w.label, 'kind', p.kind, 'status', w.status)
  from public.loyalty_rewards w
  join public.loyalty_programs p on p.id = w.program_id
  join public.restaurants r on r.id = w.restaurant_id
  where w.id = p_reward;
$$;
revoke all on function public.loyalty_reward_summary(uuid) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- owner.signed_up: register_restaurant publishes it in the same transaction (same function as
-- 20261203101105, plus the publish). With V2 off the event waits, undelivered.
-- -----------------------------------------------------------------------------
create or replace function public.register_restaurant(
  p_name text,
  p_slug text,
  p_city text,
  p_phone text,
  p_address text,
  p_category uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
  v_defaults jsonb := '{}';
begin
  if v_uid is null then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = v_uid) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if (select count(*) from public.restaurants where created_by = v_uid) >= 3 then
    raise exception 'limit_reached' using errcode = 'P0001';
  end if;

  if p_category is not null then
    select default_settings into v_defaults
    from public.business_categories where id = p_category and is_active;
    if not found then
      raise exception 'category_not_found' using errcode = 'P0001';
    end if;
  end if;

  insert into public.restaurants (name, slug, category_id, city, phone, address, created_by, status, is_published)
  values (trim(p_name), lower(trim(p_slug)), p_category, nullif(trim(p_city), ''), nullif(p_phone, ''),
          nullif(trim(p_address), ''), v_uid, 'active', true)
  returning id into v_id;

  insert into public.restaurant_branches (restaurant_id, name, is_default, city, address, phone)
  values (v_id, 'Main branch', true, nullif(trim(p_city), ''), nullif(trim(p_address), ''), nullif(p_phone, ''));

  insert into public.restaurant_settings (restaurant_id, notification_prefs, privacy_prefs)
  values (v_id, coalesce(v_defaults -> 'notification_prefs', '{}'), coalesce(v_defaults -> 'privacy_prefs', '{}'));

  insert into public.restaurant_members (restaurant_id, user_id, role, status, activated_at)
  values (v_id, v_uid, 'owner', 'active', now());

  insert into public.restaurant_subscriptions
    (restaurant_id, plan_id, status, trial_started_at, trial_ends_at, created_by)
  select v_id, p.id, 'trialing', now(), now() + interval '30 days', v_uid
  from public.plans p where p.slug = 'starter' and p.is_active;
  if not found then
    raise exception 'trial_plan_missing' using errcode = 'P0001';
  end if;

  perform app.audit('restaurant.register', 'restaurant', v_id, v_id,
                    jsonb_build_object('slug', lower(trim(p_slug)), 'self_signup', true, 'trial', '30d'));
  perform app.publish_event('owner.signed_up', 'owner.signed_up:' || v_id,
                            jsonb_build_object('restaurant_id', v_id, 'user_id', v_uid),
                            v_id, null, 'user', v_uid, v_uid);
  return v_id;
end;
$$;
revoke all on function public.register_restaurant(text, text, text, text, text, uuid) from public;
grant execute on function public.register_restaurant(text, text, text, text, text, uuid) to authenticated;
