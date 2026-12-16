-- =============================================================================
-- V2 milestone M5: loyalty (docs/v2/M5-loyalty-plan.md, owner answers 2026-12-16).
-- New build (M0: no loyalty code existed). Additive. Owned by the Loyalty engine.
--
-- loyalty_transactions is THE ledger (CLAUDE.md): append-only, every stamp change writes a row in
-- the same transaction as the card cache, unique idempotency key on every row. Customer state is
-- read only through the Identity engine's SQL API (app.customer_is_verified, app.counter_context…).
-- =============================================================================

insert into public.role_permissions (role, permission) values
  ('owner', 'loyalty.manage'), ('manager', 'loyalty.manage'),
  ('owner', 'loyalty.counter'), ('manager', 'loyalty.counter'), ('pin_staff', 'loyalty.counter')
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------

-- One row per restaurant and kind: the stamp card and the two perks. Behaviour is data.
create table public.loyalty_programs (
  id                 uuid primary key default app.uuid_v7(),
  restaurant_id      uuid not null references public.restaurants (id) on delete cascade,
  kind               text not null check (kind in ('stamp_card', 'perk_birthday', 'perk_profile')),
  template           text check (template in ('visit', 'buy_x')),
  status             text not null default 'active' check (status in ('active', 'paused')),
  stamps_required    smallint check (stamps_required between 2 and 30),
  reward_label       text not null check (char_length(reward_label) between 1 and 60 and reward_label = btrim(reward_label)),
  item_label         text check (char_length(item_label) between 1 and 40 and item_label = btrim(item_label)),
  cooldown_hours     smallint not null default 4 check (cooldown_hours between 0 and 72),
  daily_cap          smallint not null default 1 check (daily_cap between 1 and 10),
  stamp_expiry_days  smallint check (stamp_expiry_days between 30 and 730),
  reward_valid_days  smallint not null default 30 check (reward_valid_days between 1 and 365),
  branch_ids         uuid[] not null default '{}' check (cardinality(branch_ids) <= 100 and array_position(branch_ids, null) is null),
  version            integer not null default 1,
  created_by         uuid references public.profiles (id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (restaurant_id, kind),
  check ((kind = 'stamp_card') = (template is not null)),
  check ((kind = 'stamp_card') = (stamps_required is not null)),
  check ((template = 'buy_x') = (item_label is not null))
);
create index loyalty_programs_created_by_idx on public.loyalty_programs (created_by);
create trigger loyalty_programs_updated_at before update on public.loyalty_programs
  for each row execute function app.set_updated_at();

-- One active card per customer per stamp program; stamps is a cache of the ledger.
create table public.loyalty_cards (
  id               uuid primary key default app.uuid_v7(),
  restaurant_id    uuid not null references public.restaurants (id) on delete cascade,
  program_id       uuid not null references public.loyalty_programs (id) on delete cascade,
  customer_id      uuid not null references public.customers (id),
  stamps           smallint not null default 0 check (stamps >= 0),
  completed_count  integer not null default 0 check (completed_count >= 0),
  last_stamp_at    timestamptz,
  status           text not null default 'active' check (status in ('active', 'closed')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  closed_at        timestamptz,
  check ((status = 'closed') = (closed_at is not null))
);
create unique index loyalty_cards_active_uidx on public.loyalty_cards (program_id, customer_id) where status = 'active';
create index loyalty_cards_customer_idx on public.loyalty_cards (customer_id);
create index loyalty_cards_restaurant_idx on public.loyalty_cards (restaurant_id);
create trigger loyalty_cards_updated_at before update on public.loyalty_cards
  for each row execute function app.set_updated_at();

create table public.loyalty_rewards (
  id                uuid primary key default app.uuid_v7(),
  restaurant_id     uuid not null references public.restaurants (id) on delete cascade,
  program_id        uuid not null references public.loyalty_programs (id) on delete cascade,
  customer_id       uuid not null references public.customers (id),
  card_id           uuid references public.loyalty_cards (id) on delete cascade,
  label             text not null check (char_length(label) between 1 and 60),
  status            text not null default 'available' check (status in ('available', 'redeemed', 'expired')),
  redeem_by         timestamptz not null,
  -- Perks are once per customer and occasion (profile bonus once, birthday once a year).
  perk_key          text unique check (char_length(perk_key) <= 200),
  issued_at         timestamptz not null default now(),
  redeemed_at       timestamptz,
  redeemed_by       uuid references public.profiles (id) on delete set null,
  redeemed_device   uuid references public.devices (id) on delete set null,
  redeemed_branch   uuid references public.restaurant_branches (id) on delete set null,
  check ((status = 'redeemed') = (redeemed_at is not null))
);
create index loyalty_rewards_customer_idx on public.loyalty_rewards (customer_id, restaurant_id);
create index loyalty_rewards_restaurant_idx on public.loyalty_rewards (restaurant_id, status);
create index loyalty_rewards_program_idx on public.loyalty_rewards (program_id);
create index loyalty_rewards_card_idx on public.loyalty_rewards (card_id);
create index loyalty_rewards_redeemed_by_idx on public.loyalty_rewards (redeemed_by);
create index loyalty_rewards_redeemed_device_idx on public.loyalty_rewards (redeemed_device);
create index loyalty_rewards_redeemed_branch_idx on public.loyalty_rewards (redeemed_branch);

-- The ledger. Stamp kinds change the card by `amount`; reward kinds record what happened (0).
create table public.loyalty_transactions (
  id                uuid primary key default app.uuid_v7(),
  restaurant_id     uuid not null references public.restaurants (id) on delete cascade,
  program_id        uuid not null references public.loyalty_programs (id) on delete cascade,
  program_version   integer not null,
  customer_id       uuid not null references public.customers (id),
  card_id           uuid references public.loyalty_cards (id) on delete cascade,
  reward_id         uuid references public.loyalty_rewards (id) on delete cascade,
  kind              text not null check (kind in ('stamp_earned', 'reward_issued', 'reward_redeemed', 'reward_expired',
                                                  'stamps_expired', 'merged_in', 'merged_out')),
  amount            integer not null,
  stamps_after      integer check (stamps_after >= 0),
  actor_type        text not null check (actor_type in ('staff', 'user', 'system')),
  actor_user        uuid references public.profiles (id) on delete set null,
  device_id         uuid references public.devices (id) on delete set null,
  branch_id         uuid references public.restaurant_branches (id) on delete set null,
  source_event_id   uuid,
  idempotency_key   text not null unique check (char_length(idempotency_key) between 1 and 200),
  created_at        timestamptz not null default now(),
  check ((card_id is null) = (stamps_after is null)),
  check (kind not in ('reward_issued', 'reward_redeemed', 'reward_expired') or reward_id is not null)
);
create index loyalty_transactions_card_idx on public.loyalty_transactions (card_id, created_at);
create index loyalty_transactions_restaurant_idx on public.loyalty_transactions (restaurant_id, created_at desc);
create index loyalty_transactions_program_idx on public.loyalty_transactions (program_id);
create index loyalty_transactions_customer_idx on public.loyalty_transactions (customer_id);
create index loyalty_transactions_reward_idx on public.loyalty_transactions (reward_id);
create index loyalty_transactions_actor_idx on public.loyalty_transactions (actor_user);
create index loyalty_transactions_device_idx on public.loyalty_transactions (device_id);
create index loyalty_transactions_branch_idx on public.loyalty_transactions (branch_id);
create index loyalty_transactions_event_idx on public.loyalty_transactions (source_event_id) where source_event_id is not null;

-- Append-only: no updates; deletes only as a cascade from a deleted restaurant (trigger depth > 1).
-- Set-null FKs (a removed device, branch or profile) are the one allowed kind of update.
create or replace function app.loyalty_ledger_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if pg_trigger_depth() > 1 then
      return old;
    end if;
    raise exception 'loyalty_transactions is append-only' using errcode = '42501';
  end if;
  if (new.id, new.restaurant_id, new.program_id, new.program_version, new.customer_id, new.card_id, new.reward_id,
      new.kind, new.amount, new.stamps_after, new.actor_type, new.source_event_id, new.idempotency_key, new.created_at)
     is distinct from
     (old.id, old.restaurant_id, old.program_id, old.program_version, old.customer_id, old.card_id, old.reward_id,
      old.kind, old.amount, old.stamps_after, old.actor_type, old.source_event_id, old.idempotency_key, old.created_at)
     or pg_trigger_depth() < 2 then
    raise exception 'loyalty_transactions is append-only' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger loyalty_transactions_append_only before update or delete on public.loyalty_transactions
  for each row execute function app.loyalty_ledger_guard();

-- Short-lived codes the customer's card shows as a QR (and as text) for the counter.
create table public.loyalty_counter_codes (
  code_hash      text primary key check (code_hash ~ '^[0-9a-f]{64}$'),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  card_id        uuid not null references public.loyalty_cards (id) on delete cascade,
  customer_id    uuid not null references public.customers (id),
  expires_at     timestamptz not null,
  stamped_at     timestamptz,
  created_at     timestamptz not null default now()
);
create index loyalty_counter_codes_card_idx on public.loyalty_counter_codes (card_id);
create index loyalty_counter_codes_customer_idx on public.loyalty_counter_codes (customer_id);
create index loyalty_counter_codes_restaurant_idx on public.loyalty_counter_codes (restaurant_id);

alter table public.loyalty_programs enable row level security;
alter table public.loyalty_cards enable row level security;
alter table public.loyalty_rewards enable row level security;
alter table public.loyalty_transactions enable row level security;
alter table public.loyalty_counter_codes enable row level security;
revoke all on public.loyalty_programs, public.loyalty_cards, public.loyalty_rewards, public.loyalty_transactions,
  public.loyalty_counter_codes from public, anon, authenticated;

-- Owners and managers read their programs (the editor). Everything else: RPCs only.
grant select on public.loyalty_programs to authenticated;
create policy loyalty_programs_select on public.loyalty_programs for select to authenticated
  using (restaurant_id in (select app.my_restaurant_ids('{owner,manager}')) or (select app.is_super_admin()));

-- -----------------------------------------------------------------------------
-- Internal helpers
-- -----------------------------------------------------------------------------

-- Start of "today" in the restaurant's time zone, as UTC.
create or replace function app.loyalty_local_day_start(p_restaurant uuid)
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select (date_trunc('day', now() at time zone tz)) at time zone tz
  from (select coalesce((select r.timezone from public.restaurants r
                         where r.id = p_restaurant and r.timezone in (select name from pg_catalog.pg_timezone_names)),
                        'Asia/Karachi') as tz) t;
$$;
revoke all on function app.loyalty_local_day_start(uuid) from public, anon, authenticated;

-- Issues one reward and its ledger row (+ reward.issued). Returns the reward id (existing on repeat).
create or replace function app.loyalty_issue_reward(
  p_program public.loyalty_programs,
  p_customer uuid,
  p_card uuid,
  p_amount integer,
  p_stamps_after integer,
  p_redeem_by timestamptz,
  p_perk_key text,
  p_key text,
  p_actor_type text,
  p_actor_user uuid,
  p_device uuid,
  p_branch uuid,
  p_event uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reward uuid;
begin
  -- A perk already given: nothing new (null). A repeated key: the reward it issued.
  if p_perk_key is not null and exists (select 1 from public.loyalty_rewards where perk_key = p_perk_key) then
    return null;
  end if;
  select reward_id into v_reward from public.loyalty_transactions where idempotency_key = p_key;
  if v_reward is not null then
    return v_reward;
  end if;
  insert into public.loyalty_rewards (restaurant_id, program_id, customer_id, card_id, label, redeem_by, perk_key)
  values (p_program.restaurant_id, p_program.id, p_customer, p_card, p_program.reward_label, p_redeem_by, p_perk_key)
  returning id into v_reward;
  insert into public.loyalty_transactions (restaurant_id, program_id, program_version, customer_id, card_id, reward_id,
                                           kind, amount, stamps_after, actor_type, actor_user, device_id, branch_id,
                                           source_event_id, idempotency_key)
  values (p_program.restaurant_id, p_program.id, p_program.version, p_customer, p_card, v_reward,
          'reward_issued', p_amount, p_stamps_after, p_actor_type, p_actor_user, p_device, p_branch, p_event, p_key);
  perform app.publish_event('reward.issued', 'reward.issued:' || v_reward,
                            jsonb_build_object('reward_id', v_reward, 'customer_id', p_customer, 'program_id', p_program.id),
                            p_program.restaurant_id, p_branch, p_actor_type, p_actor_user, p_customer);
  return v_reward;
end;
$$;
revoke all on function app.loyalty_issue_reward(public.loyalty_programs, uuid, uuid, integer, integer, timestamptz, text, text,
  text, uuid, uuid, uuid, uuid) from public, anon, authenticated;

-- Completes the card as often as its stamps allow (overflow carries over; a lowered threshold
-- completes on the next change). Caller holds the card row lock. Returns rewards issued.
create or replace function app.loyalty_settle_card(
  p_card uuid,
  p_key text,
  p_actor_type text,
  p_actor_user uuid,
  p_device uuid,
  p_branch uuid,
  p_event uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_card public.loyalty_cards;
  v_program public.loyalty_programs;
  v_issued integer := 0;
begin
  select * into v_card from public.loyalty_cards where id = p_card;
  select * into v_program from public.loyalty_programs where id = v_card.program_id;
  while v_card.status = 'active' and v_card.stamps >= v_program.stamps_required and v_issued < 10 loop
    v_card.stamps := v_card.stamps - v_program.stamps_required;
    perform app.loyalty_issue_reward(v_program, v_card.customer_id, v_card.id, -v_program.stamps_required, v_card.stamps,
                                     now() + make_interval(days => v_program.reward_valid_days), null,
                                     p_key || ':reward:' || v_issued, p_actor_type, p_actor_user, p_device, p_branch, p_event);
    update public.loyalty_cards set stamps = v_card.stamps, completed_count = completed_count + 1 where id = v_card.id;
    perform app.publish_event('card.completed', 'card.completed:' || p_key || ':' || v_issued,
                              jsonb_build_object('card_id', v_card.id, 'customer_id', v_card.customer_id,
                                                 'program_id', v_program.id),
                              v_program.restaurant_id, p_branch, p_actor_type, p_actor_user, v_card.customer_id);
    v_issued := v_issued + 1;
  end loop;
  return v_issued;
end;
$$;
revoke all on function app.loyalty_settle_card(uuid, text, text, uuid, uuid, uuid, uuid) from public, anon, authenticated;

-- Profile perk: once per customer and restaurant, when the customer is verified and holds a card.
create or replace function app.loyalty_grant_profile_perk(p_customer uuid, p_restaurant uuid, p_event uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_program public.loyalty_programs;
begin
  if not app.customer_is_verified(p_customer) then
    return null;
  end if;
  select * into v_program from public.loyalty_programs
  where restaurant_id = p_restaurant and kind = 'perk_profile' and status = 'active';
  if v_program.id is null or not exists (select 1 from public.loyalty_cards
                                         where restaurant_id = p_restaurant and customer_id = p_customer and status = 'active') then
    return null;
  end if;
  return app.loyalty_issue_reward(v_program, p_customer, null, 0, null,
                                  now() + make_interval(days => v_program.reward_valid_days),
                                  'profile:' || p_restaurant || ':' || p_customer,
                                  'perk:profile:' || p_restaurant || ':' || p_customer,
                                  'system', null, null, null, p_event);
end;
$$;
revoke all on function app.loyalty_grant_profile_perk(uuid, uuid, uuid) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Owners and managers: programs
-- -----------------------------------------------------------------------------
create or replace function public.loyalty_save_program(
  p_restaurant uuid,
  p_kind text,
  p_template text,
  p_stamps_required integer,
  p_reward_label text,
  p_item_label text,
  p_cooldown_hours integer,
  p_daily_cap integer,
  p_stamp_expiry_days integer,
  p_reward_valid_days integer,
  p_branch_ids uuid[],
  p_status text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_label text := btrim(coalesce(p_reward_label, ''));
  v_item text := nullif(btrim(coalesce(p_item_label, '')), '');
  v_branches uuid[] := coalesce(p_branch_ids, '{}');
begin
  if not app.can(p_restaurant, 'loyalty.manage') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_kind not in ('stamp_card', 'perk_birthday', 'perk_profile') or coalesce(p_status, '') not in ('active', 'paused') then
    raise exception 'invalid_program' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(v_branches) b
             where not exists (select 1 from public.restaurant_branches rb where rb.id = b and rb.restaurant_id = p_restaurant)) then
    raise exception 'invalid_branch' using errcode = '22023';
  end if;

  insert into public.loyalty_programs as lp (restaurant_id, kind, template, status, stamps_required, reward_label, item_label,
                                             cooldown_hours, daily_cap, stamp_expiry_days, reward_valid_days, branch_ids,
                                             created_by)
  values (p_restaurant, p_kind,
          case when p_kind = 'stamp_card' then p_template end, p_status,
          case when p_kind = 'stamp_card' then p_stamps_required::smallint end, v_label,
          case when p_kind = 'stamp_card' and p_template = 'buy_x' then v_item end,
          coalesce(p_cooldown_hours, 4)::smallint, coalesce(p_daily_cap, 1)::smallint, p_stamp_expiry_days::smallint,
          coalesce(p_reward_valid_days, 30)::smallint,
          case when p_kind = 'stamp_card' then v_branches else '{}' end, (select auth.uid()))
  on conflict (restaurant_id, kind) do update
    set template = excluded.template, status = excluded.status, stamps_required = excluded.stamps_required,
        reward_label = excluded.reward_label, item_label = excluded.item_label, cooldown_hours = excluded.cooldown_hours,
        daily_cap = excluded.daily_cap, stamp_expiry_days = excluded.stamp_expiry_days,
        reward_valid_days = excluded.reward_valid_days, branch_ids = excluded.branch_ids, version = lp.version + 1
  returning id into v_id;

  perform app.audit('loyalty_program.save', 'loyalty_program', v_id, p_restaurant,
                    jsonb_build_object('kind', p_kind, 'status', p_status));
  return v_id;
end;
$$;
revoke all on function public.loyalty_save_program(uuid, text, text, integer, text, text, integer, integer, integer, integer,
  uuid[], text) from public, anon;
grant execute on function public.loyalty_save_program(uuid, text, text, integer, text, text, integer, integer, integer, integer,
  uuid[], text) to authenticated;

-- -----------------------------------------------------------------------------
-- Customers (service role; the app passes the customer id from the Identity engine's API)
-- -----------------------------------------------------------------------------

-- Public offer for the guest page: the active stamp card and perks, nothing about customers.
create or replace function public.loyalty_public_offer(p_restaurant uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when exists (select 1 from public.loyalty_programs where restaurant_id = p_restaurant
                                                                   and kind = 'stamp_card' and status = 'active')
    then (select jsonb_build_object(
            'template', p.template, 'stamps_required', p.stamps_required, 'reward_label', p.reward_label,
            'item_label', p.item_label,
            'perks', coalesce((select jsonb_agg(jsonb_build_object('kind', k.kind, 'reward_label', k.reward_label) order by k.kind)
                               from public.loyalty_programs k
                               where k.restaurant_id = p_restaurant and k.kind <> 'stamp_card' and k.status = 'active'),
                              '[]'::jsonb))
          from public.loyalty_programs p where p.restaurant_id = p_restaurant and p.kind = 'stamp_card')
  end;
$$;
revoke all on function public.loyalty_public_offer(uuid) from public, anon, authenticated;
grant execute on function public.loyalty_public_offer(uuid) to service_role;

-- The customer's card at one restaurant: program, card (or null), open rewards.
create or replace function public.loyalty_card_view(p_customer uuid, p_restaurant uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'offer', public.loyalty_public_offer(p_restaurant),
    'card', (select jsonb_build_object('id', c.id, 'stamps', c.stamps, 'completed_count', c.completed_count,
                                       'last_stamp_at', c.last_stamp_at)
             from public.loyalty_cards c join public.loyalty_programs p on p.id = c.program_id
             where c.customer_id = p_customer and c.restaurant_id = p_restaurant and c.status = 'active'
               and p.kind = 'stamp_card'),
    'rewards', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'label', w.label, 'redeem_by', w.redeem_by)
                                          order by w.redeem_by)
                         from public.loyalty_rewards w
                         where w.customer_id = p_customer and w.restaurant_id = p_restaurant and w.status = 'available'
                           and w.redeem_by > now()), '[]'::jsonb),
    'verified', app.customer_is_verified(p_customer))
  where app.customer_is_live(p_customer);
$$;
revoke all on function public.loyalty_card_view(uuid, uuid) from public, anon, authenticated;
grant execute on function public.loyalty_card_view(uuid, uuid) to service_role;

-- Joins the restaurant's active stamp card (idempotent). Verified customers get the profile perk.
create or replace function public.loyalty_join(p_customer uuid, p_restaurant uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_program public.loyalty_programs;
  v_card uuid;
begin
  if not app.customer_is_live(p_customer) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select * into v_program from public.loyalty_programs
  where restaurant_id = p_restaurant and kind = 'stamp_card' and status = 'active'
    and exists (select 1 from public.restaurants r where r.id = p_restaurant and r.status = 'active');
  if v_program.id is null then
    raise exception 'program_inactive' using errcode = 'P0001';
  end if;
  insert into public.loyalty_cards (restaurant_id, program_id, customer_id)
  values (p_restaurant, v_program.id, p_customer)
  on conflict (program_id, customer_id) where status = 'active' do nothing
  returning id into v_card;
  if v_card is null then
    select id into v_card from public.loyalty_cards
    where program_id = v_program.id and customer_id = p_customer and status = 'active';
  end if;
  perform app.loyalty_grant_profile_perk(p_customer, p_restaurant, null);
  return v_card;
end;
$$;
revoke all on function public.loyalty_join(uuid, uuid) from public, anon, authenticated;
grant execute on function public.loyalty_join(uuid, uuid) to service_role;

-- Wallet: one entry per restaurant card (no shared balance across restaurants).
create or replace function public.loyalty_wallet(p_customer uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'restaurant_id', r.id, 'slug', r.slug, 'name', r.name, 'logo_url', r.logo_url,
           'stamps', c.stamps, 'stamps_required', p.stamps_required, 'reward_label', p.reward_label,
           'program_status', p.status,
           'rewards', (select count(*) from public.loyalty_rewards w
                       where w.customer_id = p_customer and w.restaurant_id = r.id and w.status = 'available'
                         and w.redeem_by > now()))
         order by c.last_stamp_at desc nulls last, c.created_at desc), '[]'::jsonb)
  from public.loyalty_cards c
  join public.loyalty_programs p on p.id = c.program_id
  join public.restaurants r on r.id = c.restaurant_id
  where c.customer_id = p_customer and c.status = 'active' and r.status = 'active' and app.customer_is_live(p_customer);
$$;
revoke all on function public.loyalty_wallet(uuid) from public, anon, authenticated;
grant execute on function public.loyalty_wallet(uuid) to service_role;

-- A 5-minute code for the counter (QR on the card). Older codes of this card stop working.
create or replace function public.loyalty_issue_counter_code(p_customer uuid, p_restaurant uuid, p_code_hash text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_card uuid;
  v_expires timestamptz := now() + interval '5 minutes';
begin
  if coalesce(p_code_hash, '') !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_code' using errcode = '22023';
  end if;
  select c.id into v_card from public.loyalty_cards c join public.loyalty_programs p on p.id = c.program_id
  where c.customer_id = p_customer and c.restaurant_id = p_restaurant and c.status = 'active' and p.kind = 'stamp_card';
  if v_card is null or not app.customer_is_live(p_customer) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  delete from public.loyalty_counter_codes where card_id = v_card or expires_at < now() - interval '1 day';
  insert into public.loyalty_counter_codes (code_hash, restaurant_id, card_id, customer_id, expires_at)
  values (p_code_hash, p_restaurant, v_card, p_customer, v_expires);
  return v_expires;
end;
$$;
revoke all on function public.loyalty_issue_counter_code(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.loyalty_issue_counter_code(uuid, uuid, text) to service_role;

-- -----------------------------------------------------------------------------
-- Counter (PIN staff on a registered device) and dashboard (owners, managers)
-- -----------------------------------------------------------------------------

-- Resolves who acts and where: a live PIN session uses its device's branch; owners and managers
-- name the branch. Raises unless the caller has loyalty.counter there. Rate limited per user.
create or replace function app.loyalty_counter_actor(p_restaurant uuid, p_branch uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ctx jsonb := app.counter_context();
begin
  if not app.can(p_restaurant, 'loyalty.counter') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not app.check_rate_limit('loyalty:counter:' || (select auth.uid()), 120, 60) then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  if v_ctx is not null then
    if (v_ctx ->> 'restaurant_id')::uuid <> p_restaurant then
      raise exception 'not_authorized' using errcode = '42501';
    end if;
    return jsonb_build_object('actor_type', 'staff', 'branch_id', v_ctx -> 'branch_id', 'device_id', v_ctx -> 'device_id');
  end if;
  if p_branch is null or not exists (select 1 from public.restaurant_branches where id = p_branch and restaurant_id = p_restaurant)
     or not app.can_access_branch(p_restaurant, p_branch) then
    raise exception 'invalid_branch' using errcode = '22023';
  end if;
  return jsonb_build_object('actor_type', 'user', 'branch_id', p_branch, 'device_id', null);
end;
$$;
revoke all on function app.loyalty_counter_actor(uuid, uuid) from public, anon, authenticated;

-- The live code's card, locked. Raises code_invalid for unknown or expired codes.
create or replace function app.loyalty_code_card(p_code_hash text)
returns public.loyalty_counter_codes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code public.loyalty_counter_codes;
begin
  select * into v_code from public.loyalty_counter_codes where code_hash = p_code_hash for update;
  if v_code.code_hash is null or v_code.expires_at <= now() or not app.customer_is_live(v_code.customer_id) then
    raise exception 'code_invalid' using errcode = 'P0001';
  end if;
  return v_code;
end;
$$;
revoke all on function app.loyalty_code_card(text) from public, anon, authenticated;

-- Why a stamp can't be added now, or null.
create or replace function app.loyalty_stamp_block(p_card public.loyalty_cards, p_program public.loyalty_programs, p_branch uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_program.status <> 'active' then 'paused'
    when cardinality(p_program.branch_ids) > 0 and not (p_branch = any (p_program.branch_ids)) then 'branch'
    when p_card.last_stamp_at is not null and p_program.cooldown_hours > 0
         and p_card.last_stamp_at > now() - make_interval(hours => p_program.cooldown_hours) then 'cooldown'
    when (select count(*) from public.loyalty_transactions t
          where t.card_id = p_card.id and t.kind = 'stamp_earned'
            and t.created_at >= app.loyalty_local_day_start(p_card.restaurant_id)) >= p_program.daily_cap then 'daily_cap'
  end;
$$;
revoke all on function app.loyalty_stamp_block(public.loyalty_cards, public.loyalty_programs, uuid) from public, anon, authenticated;

-- What the counter shows after scanning: card progress and open rewards. No customer details.
create or replace function public.loyalty_counter_open(p_code_hash text, p_branch uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code public.loyalty_counter_codes;
  v_card public.loyalty_cards;
  v_program public.loyalty_programs;
  v_actor jsonb;
  v_block text;
begin
  select * into v_code from public.loyalty_counter_codes where code_hash = p_code_hash;
  if v_code.code_hash is null then
    raise exception 'code_invalid' using errcode = 'P0001';
  end if;
  v_actor := app.loyalty_counter_actor(v_code.restaurant_id, p_branch);
  v_code := app.loyalty_code_card(p_code_hash);
  select * into v_card from public.loyalty_cards where id = v_code.card_id;
  select * into v_program from public.loyalty_programs where id = v_card.program_id;
  v_block := case when v_card.status <> 'active' then 'closed'
                  when v_code.stamped_at is not null then 'code_used'
                  else app.loyalty_stamp_block(v_card, v_program, (v_actor ->> 'branch_id')::uuid) end;
  return jsonb_build_object(
    'stamps', v_card.stamps, 'stamps_required', v_program.stamps_required, 'reward_label', v_program.reward_label,
    'template', v_program.template, 'item_label', v_program.item_label,
    'can_stamp', v_block is null, 'stamp_block', v_block,
    'verified', app.customer_is_verified(v_code.customer_id),
    'expires_at', v_code.expires_at,
    'rewards', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'label', w.label, 'redeem_by', w.redeem_by)
                                          order by w.redeem_by)
                         from public.loyalty_rewards w
                         where w.customer_id = v_code.customer_id and w.restaurant_id = v_code.restaurant_id
                           and w.status = 'available' and w.redeem_by > now()), '[]'::jsonb));
end;
$$;
revoke all on function public.loyalty_counter_open(text, uuid) from public, anon;
grant execute on function public.loyalty_counter_open(text, uuid) to authenticated;

-- stamps.award: one stamp per code, after cooldown, daily cap and branch checks. Idempotent.
create or replace function public.loyalty_counter_stamp(p_code_hash text, p_branch uuid, p_key uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code public.loyalty_counter_codes;
  v_card public.loyalty_cards;
  v_program public.loyalty_programs;
  v_actor jsonb;
  v_branch uuid;
  v_device uuid;
  v_block text;
  v_key text := 'stamp:' || p_key;
  v_issued integer;
begin
  if p_key is null then
    raise exception 'invalid_key' using errcode = '22023';
  end if;
  select * into v_code from public.loyalty_counter_codes where code_hash = p_code_hash;
  if v_code.code_hash is null then
    raise exception 'code_invalid' using errcode = 'P0001';
  end if;
  v_actor := app.loyalty_counter_actor(v_code.restaurant_id, p_branch);
  v_branch := (v_actor ->> 'branch_id')::uuid;
  v_device := (v_actor ->> 'device_id')::uuid;

  -- Replay of the same tap: return the card as it is now.
  if exists (select 1 from public.loyalty_transactions where idempotency_key = v_key) then
    select * into v_card from public.loyalty_cards where id = v_code.card_id;
    return jsonb_build_object('stamps', v_card.stamps, 'rewards_issued', 0, 'repeat', true);
  end if;

  v_code := app.loyalty_code_card(p_code_hash);
  select * into v_card from public.loyalty_cards where id = v_code.card_id for update;
  select * into v_program from public.loyalty_programs where id = v_card.program_id;
  v_block := case when v_card.status <> 'active' then 'closed'
                  when v_code.stamped_at is not null then 'code_used'
                  else app.loyalty_stamp_block(v_card, v_program, v_branch) end;
  if v_block is not null then
    raise exception '%', v_block using errcode = 'P0001';
  end if;

  update public.loyalty_cards set stamps = stamps + 1, last_stamp_at = now() where id = v_card.id
  returning * into v_card;
  update public.loyalty_counter_codes set stamped_at = now() where code_hash = p_code_hash;
  insert into public.loyalty_transactions (restaurant_id, program_id, program_version, customer_id, card_id, kind, amount,
                                           stamps_after, actor_type, actor_user, device_id, branch_id, idempotency_key)
  values (v_card.restaurant_id, v_program.id, v_program.version, v_card.customer_id, v_card.id, 'stamp_earned', 1,
          v_card.stamps, v_actor ->> 'actor_type', (select auth.uid()), v_device, v_branch, v_key);
  perform app.publish_event('stamp.earned', 'stamp.earned:' || p_key,
                            jsonb_build_object('card_id', v_card.id, 'customer_id', v_card.customer_id,
                                               'program_id', v_program.id, 'stamps', v_card.stamps),
                            v_card.restaurant_id, v_branch, v_actor ->> 'actor_type', (select auth.uid()), v_card.customer_id);
  v_issued := app.loyalty_settle_card(v_card.id, v_key, v_actor ->> 'actor_type', (select auth.uid()), v_device, v_branch, null);
  select * into v_card from public.loyalty_cards where id = v_card.id;
  return jsonb_build_object('stamps', v_card.stamps, 'rewards_issued', v_issued, 'repeat', false);
end;
$$;
revoke all on function public.loyalty_counter_stamp(text, uuid, uuid) from public, anon;
grant execute on function public.loyalty_counter_stamp(text, uuid, uuid) to authenticated;

-- rewards.redeem: the customer is present (live code) and WhatsApp-verified; works once.
create or replace function public.loyalty_counter_redeem(p_code_hash text, p_reward uuid, p_branch uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code public.loyalty_counter_codes;
  v_actor jsonb;
  v_reward public.loyalty_rewards;
  v_program public.loyalty_programs;
  v_branch uuid;
  v_device uuid;
begin
  select * into v_code from public.loyalty_counter_codes where code_hash = p_code_hash;
  if v_code.code_hash is null then
    raise exception 'code_invalid' using errcode = 'P0001';
  end if;
  v_actor := app.loyalty_counter_actor(v_code.restaurant_id, p_branch);
  v_branch := (v_actor ->> 'branch_id')::uuid;
  v_device := (v_actor ->> 'device_id')::uuid;
  v_code := app.loyalty_code_card(p_code_hash);
  if not app.customer_is_verified(v_code.customer_id) then
    raise exception 'not_verified' using errcode = 'P0001';
  end if;

  update public.loyalty_rewards
  set status = 'redeemed', redeemed_at = now(), redeemed_by = (select auth.uid()), redeemed_device = v_device,
      redeemed_branch = v_branch
  where id = p_reward and customer_id = v_code.customer_id and restaurant_id = v_code.restaurant_id
    and status = 'available' and redeem_by > now()
  returning * into v_reward;
  if v_reward.id is null then
    raise exception 'reward_unavailable' using errcode = 'P0001';
  end if;
  select * into v_program from public.loyalty_programs where id = v_reward.program_id;
  insert into public.loyalty_transactions (restaurant_id, program_id, program_version, customer_id, reward_id, kind, amount,
                                           actor_type, actor_user, device_id, branch_id, idempotency_key)
  values (v_reward.restaurant_id, v_program.id, v_program.version, v_reward.customer_id, v_reward.id, 'reward_redeemed', 0,
          v_actor ->> 'actor_type', (select auth.uid()), v_device, v_branch, 'redeem:' || v_reward.id);
  perform app.publish_event('reward.redeemed', 'reward.redeemed:' || v_reward.id,
                            jsonb_build_object('reward_id', v_reward.id, 'customer_id', v_reward.customer_id),
                            v_reward.restaurant_id, v_branch, v_actor ->> 'actor_type', (select auth.uid()), v_reward.customer_id);
  return v_reward.label;
end;
$$;
revoke all on function public.loyalty_counter_redeem(text, uuid, uuid) from public, anon;
grant execute on function public.loyalty_counter_redeem(text, uuid, uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Event handlers (service role; each idempotent on the event id)
-- -----------------------------------------------------------------------------

-- customer.verified → profile perk at every restaurant where the customer holds a card.
create or replace function public.loyalty_on_customer_verified(p_customer uuid, p_event uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer := 0;
  r record;
begin
  for r in select distinct restaurant_id from public.loyalty_cards where customer_id = p_customer and status = 'active' loop
    if app.loyalty_grant_profile_perk(p_customer, r.restaurant_id, p_event) is not null then
      v_count := v_count + 1;
    end if;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.loyalty_on_customer_verified(uuid, uuid) from public, anon, authenticated;
grant execute on function public.loyalty_on_customer_verified(uuid, uuid) to service_role;

-- customer.birthday {month: YYYY-MM} → birthday perk, valid to the end of that month (local).
create or replace function public.loyalty_on_customer_birthday(p_customer uuid, p_month text, p_event uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer := 0;
  v_tz text;
  r record;
begin
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then
    raise exception 'invalid_month' using errcode = '22023';
  end if;
  for r in select k.*, rest.timezone
           from public.loyalty_programs k join public.restaurants rest on rest.id = k.restaurant_id
           where k.kind = 'perk_birthday' and k.status = 'active' and rest.status = 'active'
             and exists (select 1 from public.loyalty_cards c
                         where c.restaurant_id = k.restaurant_id and c.customer_id = p_customer and c.status = 'active') loop
    v_tz := case when r.timezone in (select name from pg_catalog.pg_timezone_names) then r.timezone else 'Asia/Karachi' end;
    if app.loyalty_issue_reward(
         (select p from public.loyalty_programs p where p.id = r.id), p_customer, null, 0, null,
         ((to_date(p_month, 'YYYY-MM') + interval '1 month')::timestamp) at time zone v_tz,
         'birthday:' || r.restaurant_id || ':' || p_customer || ':' || p_month,
         'perk:birthday:' || r.restaurant_id || ':' || p_customer || ':' || p_month,
         'system', null, null, null, p_event) is not null then
      v_count := v_count + 1;
    end if;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.loyalty_on_customer_birthday(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.loyalty_on_customer_birthday(uuid, text, uuid) to service_role;

-- customer.merged → stamps and rewards move to the surviving customer; combined totals settle.
create or replace function public.loyalty_on_customer_merged(p_from uuid, p_into uuid, p_event uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_moved integer := 0;
  v_target public.loyalty_cards;
  v_program public.loyalty_programs;
  v_key text;
  c record;
begin
  if p_from is null or p_into is null or p_from = p_into or p_event is null then
    raise exception 'invalid_merge' using errcode = '22023';
  end if;
  for c in select * from public.loyalty_cards where customer_id = p_from and status = 'active' for update loop
    v_key := 'merge:' || p_event || ':' || c.id;
    continue when exists (select 1 from public.loyalty_transactions where idempotency_key like v_key || ':%');
    select * into v_program from public.loyalty_programs where id = c.program_id;
    select * into v_target from public.loyalty_cards
    where program_id = c.program_id and customer_id = p_into and status = 'active' for update;
    if v_target.id is null then
      -- The survivor has no card here: the card itself changes hands.
      update public.loyalty_cards set customer_id = p_into where id = c.id;
      insert into public.loyalty_transactions (restaurant_id, program_id, program_version, customer_id, card_id, kind, amount,
                                               stamps_after, actor_type, source_event_id, idempotency_key)
      values (c.restaurant_id, c.program_id, v_program.version, p_into, c.id, 'merged_in', 0, c.stamps, 'system', p_event,
              v_key || ':in');
    else
      insert into public.loyalty_transactions (restaurant_id, program_id, program_version, customer_id, card_id, kind, amount,
                                               stamps_after, actor_type, source_event_id, idempotency_key)
      values (c.restaurant_id, c.program_id, v_program.version, p_from, c.id, 'merged_out', -c.stamps, 0, 'system', p_event,
              v_key || ':out');
      update public.loyalty_cards set stamps = 0, status = 'closed', closed_at = now() where id = c.id;
      update public.loyalty_cards
      set stamps = stamps + c.stamps, last_stamp_at = greatest(last_stamp_at, c.last_stamp_at)
      where id = v_target.id
      returning * into v_target;
      insert into public.loyalty_transactions (restaurant_id, program_id, program_version, customer_id, card_id, kind, amount,
                                               stamps_after, actor_type, source_event_id, idempotency_key)
      values (c.restaurant_id, c.program_id, v_program.version, p_into, v_target.id, 'merged_in', c.stamps, v_target.stamps,
              'system', p_event, v_key || ':in');
      perform app.loyalty_settle_card(v_target.id, v_key, 'system', null, null, null, p_event);
    end if;
    v_moved := v_moved + 1;
  end loop;
  update public.loyalty_rewards set customer_id = p_into where customer_id = p_from and status = 'available';
  delete from public.loyalty_counter_codes where customer_id = p_from;
  return v_moved;
end;
$$;
revoke all on function public.loyalty_on_customer_merged(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.loyalty_on_customer_merged(uuid, uuid, uuid) to service_role;

-- schedule.daily → expire idle stamps (programs with an expiry) and overdue rewards.
create or replace function public.loyalty_on_daily(p_restaurant uuid, p_date date, p_event uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer := 0;
  c record;
  w record;
begin
  for c in select card.*, p.version, p.stamp_expiry_days
           from public.loyalty_cards card join public.loyalty_programs p on p.id = card.program_id
           where card.restaurant_id = p_restaurant and card.status = 'active' and card.stamps > 0
             and p.stamp_expiry_days is not null
             and coalesce(card.last_stamp_at, card.created_at) < now() - make_interval(days => p.stamp_expiry_days)
           for update of card loop
    insert into public.loyalty_transactions (restaurant_id, program_id, program_version, customer_id, card_id, kind, amount,
                                             stamps_after, actor_type, source_event_id, idempotency_key)
    values (p_restaurant, c.program_id, c.version, c.customer_id, c.id, 'stamps_expired', -c.stamps, 0, 'system', p_event,
            'expire:stamps:' || c.id || ':' || p_date)
    on conflict (idempotency_key) do nothing;
    if found then
      update public.loyalty_cards set stamps = 0 where id = c.id;
      v_count := v_count + 1;
    end if;
  end loop;
  for w in select r.*, p.version from public.loyalty_rewards r join public.loyalty_programs p on p.id = r.program_id
           where r.restaurant_id = p_restaurant and r.status = 'available' and r.redeem_by <= now()
           for update of r loop
    update public.loyalty_rewards set status = 'expired' where id = w.id;
    insert into public.loyalty_transactions (restaurant_id, program_id, program_version, customer_id, reward_id, kind, amount,
                                             actor_type, source_event_id, idempotency_key)
    values (p_restaurant, w.program_id, w.version, w.customer_id, w.id, 'reward_expired', 0, 'system', p_event,
            'expire:reward:' || w.id);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.loyalty_on_daily(uuid, date, uuid) from public, anon, authenticated;
grant execute on function public.loyalty_on_daily(uuid, date, uuid) to service_role;

-- Rebuilds a card's count from the ledger (tests and support checks): ledger is the truth.
create or replace function public.loyalty_card_ledger_stamps(p_card uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(amount), 0)::integer from public.loyalty_transactions
  where card_id = p_card and kind in ('stamp_earned', 'reward_issued', 'stamps_expired', 'merged_in', 'merged_out');
$$;
revoke all on function public.loyalty_card_ledger_stamps(uuid) from public, anon, authenticated;
grant execute on function public.loyalty_card_ledger_stamps(uuid) to service_role;

insert into public.event_subscriptions (event_type, handler, active) values
  ('customer.verified', 'loyalty.onCustomerVerified', true),
  ('customer.birthday', 'loyalty.onCustomerBirthday', true),
  ('customer.merged', 'loyalty.onCustomerMerged', true),
  ('schedule.daily', 'loyalty.onDailyExpiry', true)
on conflict do nothing;
