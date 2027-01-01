import "server-only"
import { isV2Enabled } from "@/config/flags"
import type { EventHandler } from "@/lib/engines/events"
import { friendlyDbError } from "@/lib/errors"
import { qrSvgDataUrl } from "@/lib/qr"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import {
  hashCounterCode,
  LOYALTY_ERRORS,
  newCounterCode,
  parseCounterCode,
  qrPayload,
  type Offer,
  type StampBlock,
  type StampTemplate,
} from "./core"

/**
 * Loyalty engine (V2, M5; docs/v2/M5-loyalty-plan.md). Owns loyalty_programs, loyalty_cards,
 * loyalty_rewards, loyalty_transactions (the ledger) and loyalty_counter_codes. Customer ids
 * come from the Identity engine's API (the caller passes them); this engine never reads identity
 * tables. Every change goes through SECURITY DEFINER RPCs that re-check the caller.
 */

export { offerHeadline, parseCounterCode, STAMP_BLOCK_MESSAGES, type Offer, type StampBlock, type StampTemplate } from "./core"

export type Result<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string; field?: string }

export function isLoyaltyEnabled(): boolean {
  return isV2Enabled("LOYALTY")
}

function rpcError(error: { code?: string; message?: string; details?: string | null; hint?: string | null }, context: string) {
  const known = LOYALTY_ERRORS[error.message ?? ""]
  if (known) return { ok: false as const, ...known }
  return { ok: false as const, error: friendlyDbError(error, context) }
}

const UNAVAILABLE = "Loyalty isn't available right now. Please try again."

function admin() {
  const client = createAdminClient()
  if (!client) throw new Error("Loyalty engine needs SUPABASE_SERVICE_ROLE_KEY")
  return client
}

// ---------------------------------------------------------------------------------------------
// Owners and managers: programs (programs.create / update / pause / preview)
// ---------------------------------------------------------------------------------------------

export type ProgramKind = "stamp_card" | "perk_birthday" | "perk_profile"

export type Program = {
  id: string
  kind: ProgramKind
  template: StampTemplate | null
  status: "active" | "paused"
  stampsRequired: number | null
  rewardLabel: string
  itemLabel: string | null
  cooldownHours: number
  dailyCap: number
  stampExpiryDays: number | null
  rewardValidDays: number
  branchIds: string[]
  version: number
}

export async function getPrograms(restaurantId: string): Promise<Program[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("loyalty_programs")
    .select(
      "id, kind, template, status, stamps_required, reward_label, item_label, cooldown_hours, daily_cap, stamp_expiry_days, reward_valid_days, branch_ids, version",
    )
    .eq("restaurant_id", restaurantId)
  if (error) throw new Error(`Failed to load loyalty programs: ${error.message}`)
  return (data ?? []).map((p) => ({
    id: p.id,
    kind: p.kind as ProgramKind,
    template: p.template as StampTemplate | null,
    status: p.status as Program["status"],
    stampsRequired: p.stamps_required,
    rewardLabel: p.reward_label,
    itemLabel: p.item_label,
    cooldownHours: p.cooldown_hours,
    dailyCap: p.daily_cap,
    stampExpiryDays: p.stamp_expiry_days,
    rewardValidDays: p.reward_valid_days,
    branchIds: p.branch_ids,
    version: p.version,
  }))
}

export type ProgramInput = {
  restaurantId: string
  kind: ProgramKind
  template: StampTemplate | null
  stampsRequired: number | null
  rewardLabel: string
  itemLabel: string | null
  cooldownHours: number
  dailyCap: number
  stampExpiryDays: number | null
  rewardValidDays: number
  branchIds: string[]
  status: "active" | "paused"
}

export async function saveProgram(input: ProgramInput): Promise<Result> {
  const supabase = await createClient()
  const { error } = await supabase.rpc("loyalty_save_program", {
    p_restaurant: input.restaurantId,
    p_kind: input.kind,
    // Unused for perks; the generated types don't mark the arguments nullable.
    p_template: input.template as string,
    p_stamps_required: input.stampsRequired as number,
    p_reward_label: input.rewardLabel,
    p_item_label: input.itemLabel as string,
    p_cooldown_hours: input.cooldownHours,
    p_daily_cap: input.dailyCap,
    p_stamp_expiry_days: input.stampExpiryDays as number,
    p_reward_valid_days: input.rewardValidDays,
    p_branch_ids: input.branchIds,
    p_status: input.status,
  })
  if (error) return rpcError(error, "loyalty.program.save")
  return { ok: true, message: input.status === "paused" ? "Saved. It's paused." : "Saved." }
}

// ---------------------------------------------------------------------------------------------
// Guests: offer, card, wallet, counter code
// ---------------------------------------------------------------------------------------------

export type PublicOffer = Offer & { perks: { kind: Exclude<ProgramKind, "stamp_card">; rewardLabel: string }[] }

type OfferRow = {
  template: StampTemplate
  stamps_required: number
  reward_label: string
  item_label: string | null
  perks: { kind: Exclude<ProgramKind, "stamp_card">; reward_label: string }[]
}

function toOffer(row: OfferRow | null): PublicOffer | null {
  if (!row) return null
  return {
    template: row.template,
    stampsRequired: row.stamps_required,
    rewardLabel: row.reward_label,
    itemLabel: row.item_label,
    perks: row.perks.map((p) => ({ kind: p.kind, rewardLabel: p.reward_label })),
  }
}

/** The active stamp card and perks of a restaurant (no customer data), or null. */
export async function getPublicOffer(restaurantId: string): Promise<PublicOffer | null> {
  const { data, error } = await admin().rpc("loyalty_public_offer", { p_restaurant: restaurantId })
  if (error) throw new Error(`Failed to load loyalty offer: ${error.message}`)
  return toOffer(data as OfferRow | null)
}

export type Reward = { id: string; label: string; redeemBy: string }

export type CardView = {
  offer: PublicOffer | null
  card: { id: string; stamps: number; completedCount: number } | null
  rewards: Reward[]
  verified: boolean
}

type RewardRow = { id: string; label: string; redeem_by: string }
const toRewards = (rows: RewardRow[] | undefined): Reward[] =>
  (rows ?? []).map((r) => ({ id: r.id, label: r.label, redeemBy: r.redeem_by }))

/** Read API for other engines (Notification): where a card stands. Null when it doesn't exist. */
export type CardProgress = {
  restaurantId: string
  restaurantName: string
  slug: string
  timeZone: string
  customerId: string
  required: number | null
  rewardLabel: string
}
export async function getCardProgress(cardId: string): Promise<CardProgress | null> {
  const { data, error } = await admin().rpc("loyalty_card_progress", { p_card: cardId })
  if (error) throw new Error(`Failed to load card progress: ${error.message}`)
  const d = data as { restaurant_id: string; restaurant_name: string; slug: string; time_zone: string; customer_id: string; required: number | null; reward_label: string } | null
  return d
    ? { restaurantId: d.restaurant_id, restaurantName: d.restaurant_name, slug: d.slug, timeZone: d.time_zone, customerId: d.customer_id, required: d.required, rewardLabel: d.reward_label }
    : null
}

/** Read API for other engines (Notification): one reward. Null when it doesn't exist. */
export type RewardSummary = {
  restaurantId: string
  restaurantName: string
  slug: string
  timeZone: string
  customerId: string
  label: string
  kind: "stamp_card" | "perk_birthday" | "perk_profile"
  status: "available" | "redeemed" | "expired"
}
export async function getRewardSummary(rewardId: string): Promise<RewardSummary | null> {
  const { data, error } = await admin().rpc("loyalty_reward_summary", { p_reward: rewardId })
  if (error) throw new Error(`Failed to load reward: ${error.message}`)
  const d = data as { restaurant_id: string; restaurant_name: string; slug: string; time_zone: string; customer_id: string; label: string; kind: RewardSummary["kind"]; status: RewardSummary["status"] } | null
  return d
    ? { restaurantId: d.restaurant_id, restaurantName: d.restaurant_name, slug: d.slug, timeZone: d.time_zone, customerId: d.customer_id, label: d.label, kind: d.kind, status: d.status }
    : null
}
/** wallet.get for one restaurant. Null when the customer no longer exists. */
export async function getCardView(customerId: string, restaurantId: string): Promise<CardView | null> {
  const { data, error } = await admin().rpc("loyalty_card_view", { p_customer: customerId, p_restaurant: restaurantId })
  if (error) throw new Error(`Failed to load loyalty card: ${error.message}`)
  if (!data) return null
  const row = data as {
    offer: OfferRow | null
    card: { id: string; stamps: number; completed_count: number } | null
    rewards: RewardRow[]
    verified: boolean
  }
  return {
    offer: toOffer(row.offer),
    card: row.card ? { id: row.card.id, stamps: row.card.stamps, completedCount: row.card.completed_count } : null,
    rewards: toRewards(row.rewards),
    verified: row.verified,
  }
}

/** One stamp from the ledger. `number` is its place on the card it was put on. */
export type Stamp = { at: string; number: number; from: "order" | "counter" }

/** Drops stamps taken back (a voided order) and the rows that took them back. */
function withoutTakenBack<T extends { kind: string; idempotency_key: string }>(rows: T[]): T[] {
  const takenBack = new Set(rows.filter((t) => t.kind === "stamp_reversed").map((t) => t.idempotency_key))
  return rows.filter((t) => t.kind !== "stamp_reversed" && !takenBack.has(`${t.idempotency_key}:void`))
}

/** The newest stamps of a card, without those taken back (a voided order). Empty when they can't be read: the card opens anyway. */
export async function getStamps(cardId: string): Promise<Stamp[]> {
  const { data, error } = await admin()
    .from("loyalty_transactions")
    .select("kind, idempotency_key, stamps_after, created_at")
    .eq("card_id", cardId)
    .in("kind", ["stamp_earned", "stamp_reversed"])
    .order("created_at", { ascending: false })
    .limit(40)
  if (error) {
    console.error("loyalty.stamps", error.message)
    return []
  }
  return withoutTakenBack(data)
    .filter((t) => t.kind === "stamp_earned")
    .map((t) => ({ at: t.created_at, number: t.stamps_after ?? 0, from: t.idempotency_key.startsWith("order:") ? "order" : "counter" }))
}

/** One line of a guest's history, at any restaurant: a stamp earned or a reward used. */
export type Activity = { id: string; restaurantId: string; at: string } & ({ kind: "stamp"; number: number } | { kind: "reward"; label: string })

/** What the guest earned and used lately, newest first. Empty when it can't be read: the profile opens anyway. */
export async function getActivity(customerId: string): Promise<Activity[]> {
  const { data, error } = await admin()
    .from("loyalty_transactions")
    .select("id, restaurant_id, kind, idempotency_key, stamps_after, created_at, reward:loyalty_rewards(label)")
    .eq("customer_id", customerId)
    .in("kind", ["stamp_earned", "stamp_reversed", "reward_redeemed"])
    .order("created_at", { ascending: false })
    .limit(60)
  if (error) {
    console.error("loyalty.activity", error.message)
    return []
  }
  return withoutTakenBack(data).map((t) => ({
    id: t.id,
    restaurantId: t.restaurant_id,
    at: t.created_at,
    ...(t.kind === "stamp_earned" ? { kind: "stamp", number: t.stamps_after ?? 0 } : { kind: "reward", label: t.reward?.label ?? "Reward" }),
  }))
}

/** cards.getOrCreate. */
export async function joinCard(customerId: string, restaurantId: string): Promise<Result> {
  const { error } = await admin().rpc("loyalty_join", { p_customer: customerId, p_restaurant: restaurantId })
  if (error) return rpcError(error, "loyalty.join")
  return { ok: true, message: "You're in. Show your card at the counter to collect stamps." }
}

export type WalletCard = {
  restaurantId: string
  slug: string
  name: string
  logoUrl: string | null
  stamps: number
  stampsRequired: number
  rewardLabel: string
  paused: boolean
  rewards: number
}

/** wallet.get: one card per restaurant, no shared balance. */
export async function getWallet(customerId: string): Promise<WalletCard[]> {
  const { data, error } = await admin().rpc("loyalty_wallet", { p_customer: customerId })
  if (error) throw new Error(`Failed to load wallet: ${error.message}`)
  return ((data ?? []) as {
    restaurant_id: string
    slug: string
    name: string
    logo_url: string | null
    stamps: number
    stamps_required: number
    reward_label: string
    program_status: string
    rewards: number
  }[]).map((c) => ({
    restaurantId: c.restaurant_id,
    slug: c.slug,
    name: c.name,
    logoUrl: c.logo_url,
    stamps: c.stamps,
    stampsRequired: c.stamps_required,
    rewardLabel: c.reward_label,
    paused: c.program_status !== "active",
    rewards: c.rewards,
  }))
}

export type CounterCode = { code: string; qr: string; expiresAt: string }

/** A 5-minute, single-stamp code for the counter, with its QR as a data URL. */
export async function issueCounterCode(customerId: string, restaurantId: string): Promise<Result<CounterCode>> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const code = newCounterCode()
    const { data, error } = await admin().rpc("loyalty_issue_counter_code", {
      p_customer: customerId,
      p_restaurant: restaurantId,
      p_code_hash: hashCounterCode(code),
    })
    if (error?.code === "23505") continue
    if (error || !data) return error ? rpcError(error, "loyalty.code") : { ok: false, error: UNAVAILABLE }
    return { ok: true, data: { code, qr: await qrSvgDataUrl(qrPayload(code)), expiresAt: data } }
  }
  return { ok: false, error: UNAVAILABLE }
}

// ---------------------------------------------------------------------------------------------
// Counter: PIN staff on a registered device, or owners/managers from the dashboard (branch given)
// ---------------------------------------------------------------------------------------------

export type CounterCard = {
  stamps: number
  stampsRequired: number
  rewardLabel: string
  template: StampTemplate
  itemLabel: string | null
  canStamp: boolean
  stampBlock: StampBlock | null
  verified: boolean
  expiresAt: string
  rewards: Reward[]
}

const BAD_CODE = { ok: false as const, error: LOYALTY_ERRORS.code_invalid.error, field: "code" }

export async function openCard(input: { code: string; branchId: string | null }): Promise<Result<CounterCard>> {
  const code = parseCounterCode(input.code)
  if (!code) return BAD_CODE
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("loyalty_counter_open", {
    p_code_hash: hashCounterCode(code),
    p_branch: input.branchId as string,
  })
  if (error || !data) return error ? rpcError(error, "loyalty.counter.open") : BAD_CODE
  const row = data as {
    stamps: number
    stamps_required: number
    reward_label: string
    template: StampTemplate
    item_label: string | null
    can_stamp: boolean
    stamp_block: StampBlock | null
    verified: boolean
    expires_at: string
    rewards: RewardRow[]
  }
  return {
    ok: true,
    data: {
      stamps: row.stamps,
      stampsRequired: row.stamps_required,
      rewardLabel: row.reward_label,
      template: row.template,
      itemLabel: row.item_label,
      canStamp: row.can_stamp,
      stampBlock: row.stamp_block,
      verified: row.verified,
      expiresAt: row.expires_at,
      rewards: toRewards(row.rewards),
    },
  }
}

/** stamps.award (staff-confirmed). `key` is the tap's idempotency key: a retry gives one stamp. */
export async function addStamp(input: { code: string; branchId: string | null; key: string }): Promise<Result<{ stamps: number; rewardsIssued: number }>> {
  const code = parseCounterCode(input.code)
  if (!code) return BAD_CODE
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("loyalty_counter_stamp", {
    p_code_hash: hashCounterCode(code),
    p_branch: input.branchId as string,
    p_key: input.key,
  })
  if (error || !data) return error ? rpcError(error, "loyalty.counter.stamp") : { ok: false, error: UNAVAILABLE }
  const row = data as { stamps: number; rewards_issued: number }
  return {
    ok: true,
    data: { stamps: row.stamps, rewardsIssued: row.rewards_issued },
    message: row.rewards_issued > 0 ? "Stamp added. The card is complete: a reward was issued." : "Stamp added.",
  }
}

/** rewards.redeem: the reward's owner is present (live code) and verified. Works once. */
export async function redeemReward(input: { code: string; rewardId: string; branchId: string | null }): Promise<Result> {
  const code = parseCounterCode(input.code)
  if (!code) return BAD_CODE
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("loyalty_counter_redeem", {
    p_code_hash: hashCounterCode(code),
    p_reward: input.rewardId,
    p_branch: input.branchId as string,
  })
  if (error) return rpcError(error, "loyalty.counter.redeem")
  return { ok: true, message: `Redeemed: ${data}. Hand it over.` }
}

// ---------------------------------------------------------------------------------------------
// Event handlers (idempotent on the event id; no-ops while V2_LOYALTY is off)
// ---------------------------------------------------------------------------------------------

function idOf(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-f-]{36}$/i.test(value)) throw new Error("Event payload is missing an id")
  return value
}

function check(name: string, error: { message: string } | null) {
  if (error) throw new Error(`${name} failed: ${error.message}`)
}

export function registerLoyaltyHandlers(subscribe: (type: string, handler: string, fn: EventHandler) => void): void {
  const guarded =
    (fn: EventHandler): EventHandler =>
    async (event) => {
      if (isLoyaltyEnabled()) await fn(event)
    }

  subscribe(
    "customer.verified",
    "loyalty.onCustomerVerified",
    guarded(async (e) => {
      const { error } = await admin().rpc("loyalty_on_customer_verified", { p_customer: idOf(e.payload.customer_id), p_event: e.id })
      check("loyalty_on_customer_verified", error)
    }),
  )
  subscribe(
    "customer.birthday",
    "loyalty.onCustomerBirthday",
    guarded(async (e) => {
      const { error } = await admin().rpc("loyalty_on_customer_birthday", {
        p_customer: idOf(e.payload.customer_id),
        p_month: String(e.payload.month ?? ""),
        p_event: e.id,
      })
      check("loyalty_on_customer_birthday", error)
    }),
  )
  subscribe(
    "customer.merged",
    "loyalty.onCustomerMerged",
    guarded(async (e) => {
      const { error } = await admin().rpc("loyalty_on_customer_merged", {
        p_from: idOf(e.payload.from_customer_id),
        p_into: idOf(e.payload.into_customer_id),
        p_event: e.id,
      })
      check("loyalty_on_customer_merged", error)
    }),
  )
  subscribe(
    "schedule.daily",
    "loyalty.onDailyExpiry",
    guarded(async (e) => {
      if (!e.restaurantId) return
      const { error } = await admin().rpc("loyalty_on_daily", {
        p_restaurant: e.restaurantId,
        p_date: String(e.payload.date ?? ""),
        p_event: e.id,
      })
      check("loyalty_on_daily", error)
    }),
  )
  // Orders (M8): one stamp per paid order (staff marked it paid); a void takes it back.
  subscribe(
    "order.paid",
    "loyalty.onOrderPaid",
    guarded(async (e) => {
      if (!e.restaurantId) return
      const { error } = await admin().rpc("loyalty_on_order_paid", {
        p_customer: idOf(e.payload.customer_id),
        p_restaurant: e.restaurantId,
        p_branch: e.branchId as string,
        p_order: idOf(e.payload.order_id),
        p_actor: (e.actor.id ?? null) as string,
        p_event: e.id,
      })
      check("loyalty_on_order_paid", error)
    }),
  )
  subscribe(
    "order.voided",
    "loyalty.onOrderVoided",
    guarded(async (e) => {
      const { error } = await admin().rpc("loyalty_on_order_voided", { p_order: idOf(e.payload.order_id), p_event: e.id })
      check("loyalty_on_order_voided", error)
    }),
  )
}

/** Read API for the Notification engine (broadcasts, M9): guests with an unused, unexpired reward here. */
export async function getRewardWaitingCustomers(restaurantId: string): Promise<Set<string>> {
  const { data, error } = await admin().rpc("loyalty_reward_waiting_customers", { p_restaurant: restaurantId })
  if (error) throw new Error(`Failed to load guests with a reward: ${error.message}`)
  return new Set((data ?? []) as string[])
}