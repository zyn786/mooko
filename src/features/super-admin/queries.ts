import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { parsePlanUsage } from "@/features/subscriptions/limits"
import { monthlyCounts, monthlyRevenuePkr, pktMonthStart, revenuePeriodStarts, sumRevenuePkr } from "./revenue"
import type { Database, Json } from "@/types/database"

/* All queries rely on RLS: only super admins with an AAL2 session get rows. */

type RestaurantStatus = Database["public"]["Enums"]["restaurant_status"]
type MemberStatus = Database["public"]["Enums"]["member_status"]

export type AdminRestaurantRow = {
  id: string
  name: string
  slug: string
  status: RestaurantStatus
  isPublished: boolean
  category: string | null
  city: string | null
  createdAt: string
  owners: { email: string | null; status: MemberStatus }[]
  plan: string | null
  /** Current (trialing/active/past_due) subscription, if any. */
  subscription: { status: "trialing" | "active" | "past_due"; plan: string | null; endsAt: string | null } | null
  /** Same rule as has_active_subscription(): the guest page actually works. */
  entitled: boolean
  logoUrl: string | null
  /** Lifetime scans over all of its QR codes and NFC tags, and the latest one. */
  scans: number
  lastScanAt: string | null
}

export type AdminRestaurantSort = "newest" | "oldest" | "name"

const CURRENT_SUB = ["trialing", "active", "past_due"] as const

function isEntitled(sub: AdminRestaurantRow["subscription"], now: number) {
  if (!sub) return false
  if (sub.status === "trialing") return sub.endsAt != null && new Date(sub.endsAt).getTime() > now
  return sub.endsAt == null || new Date(sub.endsAt).getTime() > now
}

/** Restaurant counts per status tab. */
export async function countRestaurantsByStatus() {
  const supabase = await createClient()
  const head = { count: "exact" as const, head: true }
  const statuses = ["pending", "active", "suspended", "archived"] as const
  const results = await Promise.all(statuses.map((s) => supabase.from("restaurants").select("id", head).eq("status", s)))
  const counts = { all: 0, pending: 0, active: 0, suspended: 0, archived: 0 }
  results.forEach((r, i) => {
    if (r.error) throw new Error(`Failed to count restaurants: ${r.error.message}`)
    counts[statuses[i]] = r.count ?? 0
    counts.all += r.count ?? 0
  })
  return counts
}

export const ADMIN_PAGE_SIZE = 25

/**
 * Follow-up views (overview cards and the list's filter chips, UX audit Step 15): no plan, trial
 * ending within 7 days, no scan ever, not live yet (pending, or approved but not published).
 */
export type AdminPlanFilter = "none" | "trial-ending" | "never-scanned" | "not-live"

/** Trials that end within the next 7 days (the overview card and the list filter share this window). */
const TRIAL_ENDING_DAYS = 7

/** "Not live yet": waiting for approval, or approved but the owner hasn't published. */
const NOT_LIVE_STATUSES = ["pending", "active"] as const

export async function listRestaurantsForAdmin(
  opts: {
    q?: string
    status?: RestaurantStatus | "all"
    plan?: AdminPlanFilter | null
    sort?: AdminRestaurantSort
    page?: number
  } = {},
) {
  const supabase = await createClient()
  const page = Math.max(1, opts.page ?? 1)
  let query = supabase
    .from("restaurants")
    .select(
      // `current` and `scanned` exist only for the "no plan" and "never scanned" anti-joins below.
      "id, name, slug, status, is_published, city, logo_url, created_at, category:business_categories(name), members:restaurant_members(role, status, profile:profiles!restaurant_members_user_id_fkey(email)), subscriptions:restaurant_subscriptions(status, trial_ends_at, current_period_end, plan:plans(name)), codes:access_points(scan_count, last_scanned_at), current:restaurant_subscriptions(id), scanned:access_points(id)",
      { count: "exact" },
    )
  query =
    opts.sort === "name"
      ? query.order("name", { ascending: true }).order("created_at", { ascending: false })
      : query.order("created_at", { ascending: opts.sort === "oldest" })
  if (opts.status && opts.status !== "all") query = query.eq("status", opts.status)
  if (opts.plan === "none") {
    // Anti-join: restaurants with no trialing/active/past_due subscription. Archived ones are left out.
    query = query.in("current.status", CURRENT_SUB).is("current", null).neq("status", "archived")
  } else if (opts.plan === "trial-ending") {
    const ids = await trialEndingRestaurantIds(supabase)
    if (!ids.length) return { rows: [], total: 0 }
    query = query.in("id", ids)
  } else if (opts.plan === "never-scanned") {
    // Anti-join: no QR code or NFC tag with a scan. Archived ones are left out.
    query = query.gt("scanned.scan_count", 0).is("scanned", null).neq("status", "archived")
  } else if (opts.plan === "not-live") {
    query = query.in("status", NOT_LIVE_STATUSES).eq("is_published", false)
  }
  const q = opts.q?.trim()
  if (q) {
    // Escape PostgREST filter metacharacters; search name or slug.
    const safe = q.replace(/[%_,()*\\]/g, " ").slice(0, 60)
    query = query.or(`name.ilike.%${safe}%,slug.ilike.%${safe}%`)
  }
  const from = (page - 1) * ADMIN_PAGE_SIZE
  const { data, error, count } = await query.range(from, from + ADMIN_PAGE_SIZE - 1)
  if (error) throw new Error(`Failed to load restaurants: ${error.message}`)

  const now = Date.now()
  const rows: AdminRestaurantRow[] = (data ?? []).map((r) => {
    const cur = (r.subscriptions ?? []).find((s) => (CURRENT_SUB as readonly string[]).includes(s.status))
    const subscription = cur
      ? {
          status: cur.status as (typeof CURRENT_SUB)[number],
          plan: cur.plan?.name ?? null,
          endsAt: cur.status === "trialing" ? cur.trial_ends_at : cur.current_period_end,
        }
      : null
    return {
      id: r.id,
      name: r.name,
      slug: r.slug,
      status: r.status,
      isPublished: r.is_published,
      category: r.category?.name ?? null,
      city: r.city,
      createdAt: r.created_at,
      owners: (r.members ?? [])
        .filter((m) => m.role === "owner" && m.status !== "deactivated")
        .map((m) => ({ email: m.profile?.email ?? null, status: m.status })),
      plan: subscription?.plan ?? null,
      subscription,
      entitled: isEntitled(subscription, now),
      logoUrl: r.logo_url,
      scans: (r.codes ?? []).reduce((s, c) => s + c.scan_count, 0),
      lastScanAt: (r.codes ?? []).reduce<string | null>(
        (latest, c) => (c.last_scanned_at && (!latest || c.last_scanned_at > latest) ? c.last_scanned_at : latest),
        null,
      ),
    }
  })
  // Soonest-ending trial first (the list is short: at most a week of trials).
  if (opts.plan === "trial-ending") {
    rows.sort((a, b) => (a.subscription?.endsAt ?? "").localeCompare(b.subscription?.endsAt ?? ""))
  }
  return { rows, total: count ?? 0 }
}

async function trialEndingRestaurantIds(supabase: Awaited<ReturnType<typeof createClient>>, now = new Date()) {
  const { data, error } = await supabase
    .from("restaurant_subscriptions")
    .select("restaurant_id")
    .eq("status", "trialing")
    .gt("trial_ends_at", now.toISOString())
    .lte("trial_ends_at", new Date(now.getTime() + TRIAL_ENDING_DAYS * 86_400_000).toISOString())
  if (error) throw new Error(`Failed to load ending trials: ${error.message}`)
  return [...new Set((data ?? []).map((s) => s.restaurant_id))]
}

export async function getPlatformOverview() {
  const supabase = await createClient()
  const now = new Date()
  const head = { count: "exact" as const, head: true }
  const n = async (query: PromiseLike<{ count: number | null; error: { message: string } | null }>) => {
    const { count, error } = await query
    if (error) throw new Error(`Failed to load platform stats: ${error.message}`)
    return count ?? 0
  }
  const restaurants = () => supabase.from("restaurants").select("id", head)
  const subs = () => supabase.from("restaurant_subscriptions").select("id", head)
  const pays = () => supabase.from("subscription_payments").select("id", head)
  const weekAhead = new Date(now.getTime() + TRIAL_ENDING_DAYS * 86_400_000).toISOString()
  // Revenue = verified (approved) payments only, never pending/rejected (spec §12).
  // Window covers this calendar year and the last 6 months for the trend chart.
  const { monthStart, yearStart } = revenuePeriodStarts(now)
  const trendStart = pktMonthStart(now, 5)
  const windowStart = trendStart < yearStart ? trendStart : yearStart
  // One round trip: nothing here depends on anything else. Guest activity is loaded separately
  // (platform-analytics.ts) so these numbers never wait for it.
  const [
    total,
    active,
    pending,
    suspended,
    archived,
    teamMembers,
    trialing,
    subActive,
    pastDue,
    trialsEndingSoon,
    paymentsPending,
    paymentsApproved,
    paymentsRejected,
    recent,
    revenueRows,
    paidActive,
    branches,
    signups,
    noPlan,
    notLive,
  ] = await Promise.all([
    n(restaurants()),
    n(restaurants().eq("status", "active")),
    n(restaurants().eq("status", "pending")),
    n(restaurants().eq("status", "suspended")),
    n(restaurants().eq("status", "archived")),
    n(supabase.from("restaurant_members").select("id", head).eq("status", "active")),
    n(subs().eq("status", "trialing")),
    n(subs().eq("status", "active")),
    n(subs().eq("status", "past_due")),
    n(subs().eq("status", "trialing").gt("trial_ends_at", now.toISOString()).lte("trial_ends_at", weekAhead)),
    n(pays().in("status", ["pending", "under_review"])),
    n(pays().eq("status", "approved")),
    n(pays().eq("status", "rejected")),
    getAuditLog({ pageSize: 10 }),
    supabase
      .from("subscription_payments")
      .select("amount_minor, currency, reviewed_at")
      .eq("status", "approved")
      .gte("reviewed_at", windowStart.toISOString()),
    n(subs().eq("status", "active").not("price_snapshot_minor", "is", null)),
    n(supabase.from("restaurant_branches").select("id", head).eq("is_active", true)),
    supabase.from("restaurants").select("created_at").gte("created_at", trendStart.toISOString()),
    // Same anti-join as the "No plan" list filter, so the card's count matches the list it opens.
    n(
      supabase
        .from("restaurants")
        .select("id, current:restaurant_subscriptions(id)", head)
        .in("current.status", CURRENT_SUB)
        .is("current", null)
        .neq("status", "archived"),
    ),
    // Same filter as the "Not live yet" list view.
    n(restaurants().in("status", NOT_LIVE_STATUSES).eq("is_published", false)),
  ])
  // Conversion = paying ÷ restaurants past their free trial (paying, past due or without a plan).
  // Restaurants still on trial, archived ones and free/comp accounts (no price) are left out.
  const pastTrial = paidActive + pastDue + noPlan
  if (revenueRows.error) throw new Error(`Failed to load revenue: ${revenueRows.error.message}`)
  if (signups.error) throw new Error(`Failed to load registrations: ${signups.error.message}`)
  const rows = revenueRows.data ?? []
  const { month: revenueMonth, year: revenueYear } = sumRevenuePkr(rows, monthStart, yearStart)
  return {
    total,
    active,
    pending,
    suspended,
    archived,
    teamMembers,
    revenueTrend: monthlyRevenuePkr(rows, now, 6),
    branches,
    signupTrend: monthlyCounts((signups.data ?? []).map((r) => r.created_at), now, 6),
    trialing,
    subActive,
    pastDue,
    trialsEndingSoon,
    paymentsPending,
    paymentsApproved,
    paymentsRejected,
    noPlan,
    notLive,
    revenueMonth,
    revenueYear,
    /** null until some restaurant has finished its trial. */
    trialConversion: pastTrial > 0 ? Math.round((paidActive / pastTrial) * 100) : null,
    recent: recent.rows,
  }
}

export type AuditRow = {
  id: number
  action: string
  actorEmail: string | null
  actorRole: string | null
  targetType: string | null
  targetId: string | null
  restaurantId: string | null
  restaurantName: string | null
  metadata: Json
  createdAt: string
  /** Same for every row written during one app request (null for older rows and cron jobs). */
  requestId: string | null
}

export async function getAuditLog(
  opts: {
    page?: number
    pageSize?: number
    action?: string
    restaurantId?: string
    requestId?: string
    /** Leave out entries with no actor (database triggers, scheduled jobs). */
    hideAutomatic?: boolean
  } = {},
) {
  const supabase = await createClient()
  const size = opts.pageSize ?? 50
  const page = Math.max(1, opts.page ?? 1)
  let query = supabase
    .from("audit_logs")
    .select("id, action, actor_id, actor_role, target_type, target_id, restaurant_id, metadata, created_at, request_id", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
  // Prefix match. Escape LIKE metacharacters instead of stripping them: stripping "_"
  // turned "business_category." into "businesscategory." and matched nothing.
  if (opts.action) query = query.like("action", `${opts.action.replace(/[\\%_]/g, (c) => `\\${c}`)}%`)
  if (opts.restaurantId) query = query.eq("restaurant_id", opts.restaurantId)
  if (opts.requestId) query = query.eq("request_id", opts.requestId)
  if (opts.hideAutomatic) query = query.not("actor_id", "is", null)
  const from = (page - 1) * size
  const { data, error, count } = await query.range(from, from + size - 1)
  if (error) throw new Error(`Failed to load audit log: ${error.message}`)

  // Audit rows keep plain ids (no FKs), so resolve names separately.
  const actorIds = [...new Set((data ?? []).map((r) => r.actor_id).filter(Boolean) as string[])]
  const restaurantIds = [...new Set((data ?? []).map((r) => r.restaurant_id).filter(Boolean) as string[])]
  const [actors, restaurants] = await Promise.all([
    actorIds.length ? supabase.from("profiles").select("id, email").in("id", actorIds) : Promise.resolve({ data: [] }),
    restaurantIds.length
      ? supabase.from("restaurants").select("id, name").in("id", restaurantIds)
      : Promise.resolve({ data: [] }),
  ])
  const actorMap = new Map((actors.data ?? []).map((a) => [a.id, a.email]))
  const restaurantMap = new Map((restaurants.data ?? []).map((r) => [r.id, r.name]))

  const rows: AuditRow[] = (data ?? []).map((r) => ({
    id: r.id,
    action: r.action,
    actorEmail: r.actor_id ? (actorMap.get(r.actor_id) ?? "deleted user") : null,
    actorRole: r.actor_role,
    targetType: r.target_type,
    targetId: r.target_id,
    restaurantId: r.restaurant_id,
    restaurantName: r.restaurant_id ? (restaurantMap.get(r.restaurant_id) ?? "deleted restaurant") : null,
    metadata: r.metadata,
    createdAt: r.created_at,
    requestId: r.request_id,
  }))
  return { rows, total: count ?? 0, pageSize: size }
}

/**
 * What every tab of a restaurant's admin page needs (header, plan badge, owner). Each tab loads
 * its own extra data with the getAdminRestaurant* helpers below, so a tab never waits for another.
 */
/** The restaurant's name for the detail page's browser title; null when unknown. Admins only (RLS). */
export async function getRestaurantNameForAdmin(id: string): Promise<string | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const supabase = await createClient()
  const { data } = await supabase.from("restaurants").select("name").eq("id", id).maybeSingle()
  return data?.name ?? null
}

export async function getRestaurantDetailForAdmin(id: string) {
  const supabase = await createClient()
  const [restaurant, team, branches, subscriptions, plans, menuItems, codes] = await Promise.all([
    supabase.from("restaurants").select("*, category:business_categories(name)").eq("id", id).maybeSingle(),
    supabase
      .from("restaurant_members")
      .select("id, role, status, activated_at, display_name, profile:profiles!restaurant_members_user_id_fkey(email, full_name)")
      .eq("restaurant_id", id)
      .order("created_at"),
    supabase
      .from("restaurant_branches")
      .select("id, name, city, is_default, is_active")
      .eq("restaurant_id", id)
      .order("created_at"),
    supabase
      .from("restaurant_subscriptions")
      .select(
        "id, status, starts_at, ends_at, trial_ends_at, current_period_end, custom_limits, notes, created_at, plan:plans(id, name)",
      )
      .eq("restaurant_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("plans").select("id, name, is_active, limits").order("sort_order"),
    supabase.from("menu_items").select("id", { count: "exact", head: true }).eq("restaurant_id", id),
    supabase.from("access_points").select("id", { count: "exact", head: true }).eq("restaurant_id", id),
  ])
  if (restaurant.error) throw new Error(`Failed to load restaurant: ${restaurant.error.message}`)
  if (!restaurant.data) return null
  return {
    restaurant: restaurant.data,
    team: team.data ?? [],
    branches: branches.data ?? [],
    subscriptions: subscriptions.data ?? [],
    plans: plans.data ?? [],
    counts: {
      menuItems: menuItems.count ?? 0,
      accessPoints: codes.count ?? 0,
    },
  }
}

/** Profile tab: social links and Wi-Fi networks. The password column is never selected (not even encrypted). */
export async function getAdminRestaurantProfile(id: string) {
  const supabase = await createClient()
  const [socials, wifi] = await Promise.all([
    supabase.from("restaurant_social_links").select("platform, url").eq("restaurant_id", id).order("sort_order"),
    supabase
      .from("restaurant_wifi")
      .select("id, ssid, security, is_visible, branch:restaurant_branches(name)")
      .eq("restaurant_id", id),
  ])
  if (socials.error) throw new Error(`Failed to load social links: ${socials.error.message}`)
  if (wifi.error) throw new Error(`Failed to load Wi-Fi: ${wifi.error.message}`)
  return {
    socials: socials.data ?? [],
    wifi: (wifi.data ?? []).map((w) => ({
      id: w.id,
      ssid: w.ssid,
      security: w.security,
      isVisible: w.is_visible,
      // "nopass" = open network; WPA/WEP networks have a password.
      hasPassword: w.security !== "nopass",
      branch: w.branch?.name ?? null,
    })),
  }
}

/** QR codes & NFC tags with lifetime scans, newest first. */
export async function getAdminRestaurantCodes(id: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("access_points")
    .select("id, label, kind, code, is_active, scan_count, last_scanned_at, created_at, branch:restaurant_branches(name)")
    .eq("restaurant_id", id)
    .order("created_at", { ascending: false })
  if (error) throw new Error(`Failed to load codes: ${error.message}`)
  return (data ?? []).map((c) => ({
    id: c.id,
    label: c.label,
    kind: c.kind,
    code: c.code,
    isActive: c.is_active,
    scans: c.scan_count,
    lastScannedAt: c.last_scanned_at,
    createdAt: c.created_at,
    branch: c.branch?.name ?? null,
  }))
}

/** Plan tab: usage against the plan's limits and every payment the restaurant submitted. */
export async function getAdminRestaurantBilling(id: string) {
  const supabase = await createClient()
  const [usage, payments] = await Promise.all([
    supabase.rpc("plan_usage", { p_restaurant: id }),
    supabase
      .from("subscription_payments")
      .select(
        "id, status, amount_minor, currency, billing_interval, payment_date, submitted_at, reviewed_at, transaction_reference, plan:plans(name), method:payment_methods(name)",
      )
      .eq("restaurant_id", id)
      .order("submitted_at", { ascending: false })
      .limit(50),
  ])
  if (usage.error) throw new Error(`Failed to load plan usage: ${usage.error.message}`)
  if (payments.error) throw new Error(`Failed to load payments: ${payments.error.message}`)
  return { usage: parsePlanUsage(usage.data), payments: payments.data ?? [] }
}

export const SUBSCRIPTION_STATUSES = ["trialing", "active", "past_due", "suspended", "cancelled", "expired"] as const
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number]
export const CURRENT_SUBSCRIPTION: SubscriptionStatus[] = ["trialing", "active", "past_due"]

export type AdminSubscriptionRow = {
  id: string
  status: string
  startsAt: string
  endsAt: string | null
  trialEndsAt: string | null
  /** End of the paid period (current_period_end, or legacy ends_at). */
  paidThrough: string | null
  notes: string | null
  plan: { name: string; priceMinor: number; billingPeriod: string } | null
  restaurant: { id: string; name: string; slug: string; createdAt: string } | null
  ownerEmail: string | null
  lastPayment: { amountMinor: number; currency: string; reviewedAt: string | null } | null
}

/** All subscriptions across restaurants ("current" = trialing/active/past_due). */
export async function listSubscriptionsForAdmin(opts: { status?: SubscriptionStatus | "current" | "all"; page?: number } = {}) {
  const supabase = await createClient()
  const page = Math.max(1, opts.page ?? 1)
  let query = supabase
    .from("restaurant_subscriptions")
    .select(
      "id, status, starts_at, ends_at, trial_ends_at, current_period_end, notes, plan:plans(name, price_minor, billing_period), restaurant:restaurants(id, name, slug, created_at)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
  const status = opts.status ?? "current"
  if (status === "current") query = query.in("status", CURRENT_SUBSCRIPTION)
  else if (status !== "all") query = query.eq("status", status)
  const from = (page - 1) * ADMIN_PAGE_SIZE
  const { data, error, count } = await query.range(from, from + ADMIN_PAGE_SIZE - 1)
  if (error) throw new Error(`Failed to load subscriptions: ${error.message}`)

  const restaurantIds = [...new Set((data ?? []).map((s) => s.restaurant?.id).filter(Boolean) as string[])]
  const [owners, payments] = restaurantIds.length
    ? await Promise.all([
        supabase
          .from("restaurant_members")
          .select("restaurant_id, profiles!restaurant_members_user_id_fkey(email)")
          .in("restaurant_id", restaurantIds)
          .eq("role", "owner")
          .in("status", ["active", "invited"]),
        supabase
          .from("subscription_payments")
          .select("restaurant_id, amount_minor, currency, reviewed_at")
          .in("restaurant_id", restaurantIds)
          .eq("status", "approved")
          .order("reviewed_at", { ascending: false }),
      ])
    : [null, null]
  if (owners?.error) throw new Error(`Failed to load owners: ${owners.error.message}`)
  if (payments?.error) throw new Error(`Failed to load payments: ${payments.error.message}`)
  const ownerBy = new Map<string, string>()
  for (const o of owners?.data ?? []) {
    if (o.profiles?.email && !ownerBy.has(o.restaurant_id)) ownerBy.set(o.restaurant_id, o.profiles.email)
  }
  const lastPaymentBy = new Map<string, AdminSubscriptionRow["lastPayment"]>()
  for (const p of payments?.data ?? []) {
    if (!lastPaymentBy.has(p.restaurant_id)) {
      lastPaymentBy.set(p.restaurant_id, { amountMinor: p.amount_minor, currency: p.currency, reviewedAt: p.reviewed_at })
    }
  }

  const rows: AdminSubscriptionRow[] = (data ?? []).map((s) => ({
    id: s.id,
    status: s.status,
    startsAt: s.starts_at,
    endsAt: s.ends_at,
    trialEndsAt: s.trial_ends_at,
    paidThrough: s.status === "trialing" ? null : (s.current_period_end ?? s.ends_at),
    notes: s.notes,
    plan: s.plan ? { name: s.plan.name, priceMinor: s.plan.price_minor, billingPeriod: s.plan.billing_period } : null,
    restaurant: s.restaurant
      ? { id: s.restaurant.id, name: s.restaurant.name, slug: s.restaurant.slug, createdAt: s.restaurant.created_at }
      : null,
    ownerEmail: s.restaurant ? (ownerBy.get(s.restaurant.id) ?? null) : null,
    lastPayment: s.restaurant ? (lastPaymentBy.get(s.restaurant.id) ?? null) : null,
  }))
  return { rows, total: count ?? 0 }
}

export type ContactRequest = {
  id: string
  name: string
  email: string
  phone: string | null
  restaurantName: string | null
  city: string | null
  message: string
  status: "new" | "handled"
  createdAt: string
}

export async function listContactRequests(opts: { status: "new" | "handled" | "all"; page: number }) {
  const supabase = await createClient()
  let query = supabase
    .from("contact_requests")
    .select("id, name, email, phone, restaurant_name, city, message, status, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
  if (opts.status !== "all") query = query.eq("status", opts.status)
  const from = (opts.page - 1) * ADMIN_PAGE_SIZE
  const { data, error, count } = await query.range(from, from + ADMIN_PAGE_SIZE - 1)
  if (error) throw new Error(`Failed to load inbox: ${error.message}`)
  const rows: ContactRequest[] = (data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    restaurantName: c.restaurant_name,
    city: c.city,
    message: c.message,
    status: c.status === "handled" ? "handled" : "new",
    createdAt: c.created_at,
  }))
  return { rows, total: count ?? 0 }
}

/** Message counts per inbox tab. */
export async function countContactRequests() {
  const supabase = await createClient()
  const head = { count: "exact" as const, head: true }
  const [fresh, handled] = await Promise.all([
    supabase.from("contact_requests").select("id", head).eq("status", "new"),
    supabase.from("contact_requests").select("id", head).eq("status", "handled"),
  ])
  if (fresh.error || handled.error) throw new Error("Failed to count inbox messages")
  const n = fresh.count ?? 0
  const h = handled.count ?? 0
  return { new: n, handled: h, all: n + h }
}

export async function listCategoriesForAdmin() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("business_categories")
    .select("id, slug, name, sort_order, is_active, restaurants(count)")
    .order("sort_order")
  if (error) throw new Error(`Failed to load categories: ${error.message}`)
  return (data ?? []).map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    sortOrder: c.sort_order,
    isActive: c.is_active,
    restaurants: (c.restaurants as unknown as { count: number }[])?.[0]?.count ?? 0,
  }))
}

export async function listPlansForAdmin() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("plans")
    .select(
      "id, slug, name, description, price_minor, price_yearly_minor, currency, billing_period, limits, features, is_active, sort_order, restaurant_subscriptions(count)",
    )
    .order("sort_order")
  if (error) throw new Error(`Failed to load plans: ${error.message}`)
  return (data ?? []).map((p) => ({
    ...p,
    subscriptions: (p.restaurant_subscriptions as unknown as { count: number }[])?.[0]?.count ?? 0,
  }))
}

export async function listPlatformAdmins() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("user_roles")
    .select("id, user_id, created_at, profile:profiles!user_roles_user_id_fkey(email, full_name)")
    .eq("role", "super_admin")
    .is("revoked_at", null)
    .order("created_at")
  if (error) throw new Error(`Failed to load admins: ${error.message}`)
  const admins = (data ?? []).map((r) => ({
    userId: r.user_id,
    email: r.profile?.email ?? null,
    name: r.profile?.full_name ?? null,
    since: r.created_at,
  }))

  // Sign-in and authenticator status live in auth.users, readable only with the service
  // role. Callers are already behind the AAL2 admin gate; returns null fields if no key.
  const service = createAdminClient()
  const security = await Promise.all(
    admins.map(async (a) => {
      if (!service) return { lastSignInAt: null, hasAuthenticator: null }
      const { data: u } = await service.auth.admin.getUserById(a.userId)
      return {
        lastSignInAt: u.user?.last_sign_in_at ?? null,
        hasAuthenticator: u.user ? (u.user.factors ?? []).some((f) => f.status === "verified") : null,
      }
    }),
  )
  return admins.map((a, i) => ({ ...a, ...security[i] }))
}
