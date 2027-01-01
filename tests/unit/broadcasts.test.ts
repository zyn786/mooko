import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ refresh: vi.fn() }))
type RpcResult = { data: unknown; error: { message: string } | null }
const adminRpc = vi.fn<(name: string, args: unknown) => Promise<RpcResult>>(async () => ({ data: null, error: null }))
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc: adminRpc }) }))
const userRpc = vi.fn<(name: string, args: unknown) => Promise<RpcResult>>(async () => ({ data: null, error: null }))
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc: userRpc }) }))
const getMarketingAudience = vi.fn()
const revokeMarketingConsent = vi.fn(async () => true)
const getCurrentCustomer = vi.fn()
const setRestaurantConsent = vi.fn(async () => ({ ok: true as const }))
vi.mock("@/lib/engines/identity", () => ({ getMarketingAudience, revokeMarketingConsent, getCurrentCustomer, setRestaurantConsent }))
const getRewardWaitingCustomers = vi.fn(async () => new Set<string>())
vi.mock("@/lib/engines/loyalty", () => ({ getRewardWaitingCustomers, isLoyaltyEnabled: () => true }))
const getCustomerRecency = vi.fn<(restaurantId: string, since: Date) => Promise<Map<string, boolean>>>(async () => new Map())
vi.mock("@/lib/engines/analytics", () => ({ getCustomerRecency, isAnalyticsEnabled: () => true }))
const createBroadcast = vi.fn()
const cancelBroadcast = vi.fn()
const unsubscribeFromBroadcast = vi.fn()
vi.mock("@/lib/engines/notification", () => ({
  createBroadcast,
  cancelBroadcast,
  unsubscribeFromBroadcast,
  isBroadcastsEnabled: () => process.env.V2_BROADCASTS === "on",
}))
const rateLimit = vi.fn(async () => true)
vi.mock("@/lib/security/rate-limit", () => ({ rateLimit }))
vi.mock("@/lib/security/request", () => ({ getClientIp: async () => "203.0.113.9", hashIdentifier: (v: string) => `h:${v}` }))
const getSessionUser = vi.fn()
vi.mock("@/features/auth/session", () => ({ getSessionUser }))
const getMyRestaurants = vi.fn()
vi.mock("@/features/restaurants/queries", () => ({ getMyRestaurants }))

const core = await import("@/lib/engines/notification/broadcast-core")
const engine = await import("@/lib/engines/notification/broadcasts")
const actions = await import("@/features/broadcasts/actions")
const { broadcastEmail, unsubscribeLinks } = await import("@/lib/mailer/templates")

const R = "6f1c0d0e-3b7a-4c1e-9a52-2f0f6c1b9a10"
const B = "1c9d5b2f-7e3a-4a8b-8d4f-6b2c3d4e5f60"
const MSG = "0b8c4a1e-6d2f-4f7a-9c3e-5a1b2c3d4e5f"
// 14:00 in Karachi (UTC+5), and 23:30 there.
const DAY = new Date("2026-12-16T09:00:00Z")
const NIGHT = new Date("2026-12-16T18:30:00Z")
const TZ = "Asia/Karachi"

beforeEach(() => {
  vi.clearAllMocks()
  rateLimit.mockResolvedValue(true)
  for (const f of ["EVENTS", "CUSTOMERS", "NOTIFICATIONS", "BROADCASTS"]) vi.stubEnv(`V2_${f}`, "on")
})

const guest = (id: string, over: Partial<import("@/lib/engines/notification/broadcast-core").AudienceGuest> = {}) => ({
  customerId: id,
  push: true,
  email: false,
  birthMonth: null,
  ...over,
})

describe("segments (core)", () => {
  const facts = {
    recency: new Map([
      ["a", true],
      ["b", false],
    ]),
    rewards: new Set(["c"]),
    month: 12,
  }

  it("puts guests in the right segment; never-seen guests are not 'lapsed'", () => {
    expect(core.inSegment("visited_30d", guest("a"), facts)).toBe(true)
    expect(core.inSegment("lapsed_30d", guest("b"), facts)).toBe(true)
    expect(core.inSegment("lapsed_30d", guest("x"), facts)).toBe(false)
    expect(core.inSegment("reward_waiting", guest("c"), facts)).toBe(true)
    expect(core.inSegment("birthday_month", guest("d", { birthMonth: 12 }), facts)).toBe(true)
    expect(core.inSegment("birthday_month", guest("d", { birthMonth: 11 }), facts)).toBe(false)
    expect(core.inSegment("all", guest("z"), facts)).toBe(true)
  })

  it("hides segments whose engine is off", () => {
    expect(core.availableSegments({ recency: null, rewards: null })).toEqual(["all", "birthday_month"])
    expect(core.availableSegments({ recency: new Map(), rewards: new Set() })).toEqual([...core.BROADCAST_SEGMENTS])
  })

  it("sends one message per guest and reachable chosen channel", () => {
    const guests = [guest("a", { email: true }), guest("b", { push: false, email: true }), guest("c", { push: false })]
    expect(core.recipientsFor("all", ["email", "push"], guests, facts)).toEqual([
      { customerId: "a", channel: "email" },
      { customerId: "a", channel: "push" },
      { customerId: "b", channel: "email" },
    ])
    expect(core.recipientsFor("visited_30d", ["push"], guests, facts)).toEqual([{ customerId: "a", channel: "push" }])
  })

  it("counts reach per segment, a guest on both channels once", () => {
    const guests = [guest("a", { email: true }), guest("b", { push: false, email: true }), guest("c", { push: false })]
    expect(core.segmentCounts(["all", "lapsed_30d"], guests, facts)).toEqual({
      all: { guests: 2, push: 1, email: 2 },
      lapsed_30d: { guests: 1, push: 0, email: 1 },
    })
  })

  it("converts wall-clock times in the restaurant's zone and checks the 14-day window", () => {
    expect(core.zonedTimeToUtc("2026-12-20T18:30", TZ)?.toISOString()).toBe("2026-12-20T13:30:00.000Z")
    expect(core.zonedTimeToUtc("2026-02-31T10:00", TZ)).toBeNull()
    expect(core.zonedTimeToUtc("tomorrow", TZ)).toBeNull()
    expect(core.localInputValue(NIGHT, TZ)).toBe("2026-12-16T23:30")
    expect(core.localMonth(new Date("2026-11-30T20:00:00Z"), TZ)).toBe(12)
    expect(core.scheduleProblem(new Date(DAY.getTime() - 5 * 60_000), DAY)).toMatch(/future/)
    expect(core.scheduleProblem(new Date(DAY.getTime() + 15 * 86_400_000), DAY)).toMatch(/14 days/)
    expect(core.scheduleProblem(new Date(DAY.getTime() + 86_400_000), DAY)).toBeNull()
  })
})

describe("broadcast email", () => {
  it("escapes the owner's text and carries the one-tap unsubscribe link", () => {
    const links = unsubscribeLinks(MSG)
    expect(links.oneClickPath).toBe(`/api/unsubscribe/${MSG}`)
    const email = broadcastEmail({
      restaurantName: "Cafe <b>",
      title: "Weekend",
      body: "2 for 1 <script>",
      path: "/b/cafe",
      unsubscribeUrl: links.page,
    })
    expect(email.subject).toBe("Cafe <b>: Weekend")
    expect(email.html).not.toContain("<script>")
    expect(email.html).toContain(`/u/${MSG}`)
    expect(email.text).toContain(`Stop offers from Cafe <b>: `)
    expect(email.text).toContain("/b/cafe")
  })
})

describe("starting due broadcasts (engine)", () => {
  const claimed = (over: Record<string, unknown> = {}) => ({
    id: B,
    restaurant_id: R,
    segment: "visited_30d",
    channels: ["email", "push"],
    restaurant_name: "Cafe",
    restaurant_active: true,
    time_zone: TZ,
    ...over,
  })

  function route(claim: unknown[]) {
    adminRpc.mockImplementation(async (name) => {
      if (name === "broadcast_claim_due") return { data: claim, error: null }
      if (name === "push_customers_with_device") return { data: ["a"], error: null }
      if (name === "broadcast_enqueue") return { data: { result: "enqueued", audience: 2, capped: 1 }, error: null }
      return { data: null, error: null }
    })
  }

  it("queues the segment's guests on their channels, now by day", async () => {
    route([claimed()])
    getMarketingAudience.mockResolvedValue([
      { customerId: "a", push: true, email: true, birthMonth: null },
      { customerId: "b", push: true, email: false, birthMonth: null },
      { customerId: "c", push: false, email: true, birthMonth: null },
    ])
    getCustomerRecency.mockResolvedValue(new Map([["a", true], ["b", true], ["c", false]]))
    const run = await engine.startDueBroadcasts(DAY)
    expect(run).toEqual({ started: 1, queued: 2, capped: 1, failed: 0 })
    const call = adminRpc.mock.calls.find(([n]) => n === "broadcast_enqueue")![1] as Record<string, unknown>
    // b has push consent but no browser: not a recipient.
    expect(call.p_recipients).toEqual([
      { customer_id: "a", channel: "email" },
      { customer_id: "a", channel: "push" },
    ])
    // By day: due now by the database's clock.
    expect(call.p_not_before).toBeNull()
    expect(getCustomerRecency.mock.calls[0]![1]).toEqual(new Date(DAY.getTime() - 30 * 86_400_000))
  })

  it("holds messages until 08:00 at night", async () => {
    route([claimed({ segment: "all" })])
    getMarketingAudience.mockResolvedValue([{ customerId: "a", push: true, email: false, birthMonth: null }])
    await engine.startDueBroadcasts(NIGHT)
    const call = adminRpc.mock.calls.find(([n]) => n === "broadcast_enqueue")![1] as Record<string, unknown>
    expect(call.p_not_before).toBe("2026-12-17T03:00:00.000Z")
  })

  it("fails a broadcast of a restaurant that's no longer active", async () => {
    route([claimed({ restaurant_active: false })])
    expect(await engine.startDueBroadcasts(DAY)).toEqual({ started: 0, queued: 0, capped: 0, failed: 1 })
    expect(adminRpc).toHaveBeenCalledWith("broadcast_fail", { p_broadcast: B, p_reason: "restaurant_not_active" })
    expect(adminRpc.mock.calls.some(([n]) => n === "broadcast_enqueue")).toBe(false)
  })

  it("does nothing while V2_BROADCASTS is off", async () => {
    vi.stubEnv("V2_BROADCASTS", "off")
    expect(await engine.startDueBroadcasts(DAY)).toEqual({ started: 0, queued: 0, capped: 0, failed: 0 })
    expect(adminRpc).not.toHaveBeenCalled()
  })
})

describe("unsubscribe (engine)", () => {
  it("revokes the channel's consent for that restaurant", async () => {
    adminRpc.mockResolvedValue({
      data: { customer_id: "c1", restaurant_id: R, channel: "email", restaurant_name: "Cafe", restaurant_slug: "cafe" },
      error: null,
    })
    expect(await engine.unsubscribeFromBroadcast(MSG)).toEqual({ restaurantName: "Cafe", restaurantSlug: "cafe", channel: "email" })
    expect(revokeMarketingConsent).toHaveBeenCalledWith("c1", R, "email_marketing")
  })

  it("ignores unknown links", async () => {
    adminRpc.mockResolvedValue({ data: null, error: null })
    expect(await engine.unsubscribeFromBroadcast(MSG)).toBeNull()
    expect(revokeMarketingConsent).not.toHaveBeenCalled()
  })
})

describe("broadcast actions", () => {
  const owner = { id: "u1" }
  const input = { restaurantId: R, segment: "all", channels: ["push"], title: "Hi", body: "Offer", when: "now" }

  beforeEach(() => {
    getSessionUser.mockResolvedValue(owner)
    getMyRestaurants.mockResolvedValue([{ role: "owner", restaurant: { id: R, timezone: TZ } }])
    createBroadcast.mockResolvedValue({ ok: true, data: { id: B } })
  })

  it("lets owners send now", async () => {
    expect(await actions.createBroadcastAction(input)).toMatchObject({ ok: true })
    expect(createBroadcast).toHaveBeenCalledWith({
      restaurantId: R,
      segment: "all",
      channels: ["push"],
      title: "Hi",
      body: "Offer",
      scheduledAt: null,
    })
  })

  it("says when a broadcast sent at night will go out", async () => {
    vi.useFakeTimers({ now: NIGHT })
    try {
      expect(await actions.createBroadcastAction(input)).toEqual({
        ok: true,
        message: "Broadcast saved. It goes out at 08:00, after quiet hours.",
      })
    } finally {
      vi.useRealTimers()
    }
  })

  it("refuses managers, flags off and invalid input", async () => {
    getMyRestaurants.mockResolvedValue([{ role: "manager", restaurant: { id: R, timezone: TZ } }])
    expect(await actions.createBroadcastAction(input)).toEqual({ ok: false, error: "Only owners can send broadcasts." })
    vi.stubEnv("V2_BROADCASTS", "off")
    expect(await actions.createBroadcastAction(input)).toMatchObject({ ok: false, error: "Broadcasts aren't available." })
    vi.stubEnv("V2_BROADCASTS", "on")
    expect(await actions.createBroadcastAction({ ...input, channels: [] })).toMatchObject({ ok: false })
    expect(await actions.createBroadcastAction({ ...input, when: "later" })).toMatchObject({
      ok: false,
      fieldErrors: { sendAt: "Pick a date and time." },
    })
    expect(createBroadcast).not.toHaveBeenCalled()
  })

  it("schedules in the restaurant's time zone and rejects times outside 14 days", async () => {
    vi.useFakeTimers({ now: DAY })
    try {
      await actions.createBroadcastAction({ ...input, when: "later", sendAt: "2026-12-20T18:30" })
      expect(createBroadcast.mock.calls[0]![0].scheduledAt.toISOString()).toBe("2026-12-20T13:30:00.000Z")
      expect(await actions.createBroadcastAction({ ...input, when: "later", sendAt: "2027-01-20T18:30" })).toMatchObject({
        ok: false,
        error: "Pick a time within the next 14 days.",
      })
    } finally {
      vi.useRealTimers()
    }
  })

  it("guests: email offers and the unsubscribe page", async () => {
    getCurrentCustomer.mockResolvedValue({ id: "c1" })
    expect(await actions.setEmailOffersAction({ restaurantId: R, granted: true })).toMatchObject({ ok: true })
    expect(setRestaurantConsent).toHaveBeenCalledWith(R, "email_marketing", true)
    unsubscribeFromBroadcast.mockResolvedValue({ restaurantName: "Cafe", restaurantSlug: "cafe", channel: "email" })
    expect(await actions.unsubscribeAction({ token: MSG })).toEqual({ ok: true })
    unsubscribeFromBroadcast.mockResolvedValue(null)
    expect(await actions.unsubscribeAction({ token: MSG })).toMatchObject({ ok: false })
    expect(await actions.unsubscribeAction({ token: "nope" })).toMatchObject({ ok: false })
  })
})

describe("navigation", () => {
  it("shows Broadcasts to owners and managers only while the flag is on", async () => {
    const { navForRole } = await import("@/components/dashboard/nav-config")
    const hrefs = (role: "owner" | "manager" | "staff", broadcasts: boolean) =>
      navForRole(role, { broadcasts }).flatMap((g) => g.items.map((i) => i.href))
    expect(hrefs("owner", true)).toContain("/dashboard/broadcasts")
    expect(hrefs("manager", true)).toContain("/dashboard/broadcasts")
    expect(hrefs("staff", true)).not.toContain("/dashboard/broadcasts")
    expect(hrefs("owner", false)).not.toContain("/dashboard/broadcasts")
  })

  it("folds Broadcasts into Loyalty while loyalty is on (UX audit Step 13)", async () => {
    const { navForRole } = await import("@/components/dashboard/nav-config")
    const all = navForRole("owner", { loyalty: true, orders: true, broadcasts: true }).flatMap((g) => g.items.map((i) => i.href))
    expect(all).not.toContain("/dashboard/broadcasts")
    expect(all).toContain("/dashboard/loyalty")
    expect(all).toHaveLength(9)
  })
})