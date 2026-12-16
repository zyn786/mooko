/**
 * Broadcasts (V2, M9; docs/v2/M9-broadcasts-plan.md): pure rules shared by the engine, the
 * owner's composer and the tests. No I/O.
 */

export const BROADCAST_SEGMENTS = ["all", "visited_30d", "lapsed_30d", "reward_waiting", "birthday_month"] as const
export type BroadcastSegment = (typeof BROADCAST_SEGMENTS)[number]

export const BROADCAST_CHANNELS = ["push", "email"] as const
export type BroadcastChannel = (typeof BROADCAST_CHANNELS)[number]

export const TITLE_MAX = 60
export const BODY_MAX = 200
/** A broadcast can be set up to this many days ahead. */
export const SCHEDULE_MAX_DAYS = 14
/** "Visited recently" means within this many days. */
export const RECENT_DAYS = 30

export const SEGMENT_TEXT: Record<BroadcastSegment, { label: string; hint: string }> = {
  all: { label: "Everyone who said yes", hint: "All guests who asked you for offers" },
  visited_30d: { label: "Visited in the last 30 days", hint: "Came in, collected a stamp or ordered recently" },
  lapsed_30d: { label: "Not visited in 30 days", hint: "Guests you haven't seen for a month or more" },
  reward_waiting: { label: "Reward waiting", hint: "Have a reward they haven't used yet" },
  birthday_month: { label: "Birthday this month", hint: "Guests whose birthday falls in this month" },
}

export const CHANNEL_LABEL: Record<BroadcastChannel, string> = { push: "Notification", email: "Email" }

/** A guest who gave this restaurant marketing consent: reachable channels and birth month. */
export type AudienceGuest = {
  customerId: string
  /** Push consent and at least one browser that takes push. */
  push: boolean
  /** Email consent and an email address. */
  email: boolean
  birthMonth: number | null
}

export type SegmentFacts = {
  /** Guests Analytics has seen here: true when seen in the last 30 days. Null: not available. */
  recency: Map<string, boolean> | null
  /** Guests with an unused reward here. Null: loyalty is off. */
  rewards: Set<string> | null
  /** This month (1–12) in the restaurant's time zone. */
  month: number
}

/** Segments the owner can pick, given which engines feed them. */
export function availableSegments(facts: Pick<SegmentFacts, "recency" | "rewards">): BroadcastSegment[] {
  return BROADCAST_SEGMENTS.filter((s) => {
    if (s === "visited_30d" || s === "lapsed_30d") return facts.recency !== null
    if (s === "reward_waiting") return facts.rewards !== null
    return true
  })
}

export function inSegment(segment: BroadcastSegment, guest: AudienceGuest, facts: SegmentFacts): boolean {
  switch (segment) {
    case "all":
      return true
    case "visited_30d":
      return facts.recency?.get(guest.customerId) === true
    case "lapsed_30d":
      // Seen before, but not in the last 30 days. Never seen: not "lapsed".
      return facts.recency?.get(guest.customerId) === false
    case "reward_waiting":
      return facts.rewards?.has(guest.customerId) === true
    case "birthday_month":
      return guest.birthMonth === facts.month
  }
}

export type Recipient = { customerId: string; channel: BroadcastChannel }

/** One message per guest in the segment and chosen channel they can be reached on. */
export function recipientsFor(
  segment: BroadcastSegment,
  channels: readonly BroadcastChannel[],
  guests: readonly AudienceGuest[],
  facts: SegmentFacts,
): Recipient[] {
  const out: Recipient[] = []
  for (const g of guests) {
    if (!inSegment(segment, g, facts)) continue
    for (const channel of channels) if (g[channel]) out.push({ customerId: g.customerId, channel })
  }
  return out
}

export type SegmentCount = { guests: number; push: number; email: number }

/** Reach per segment: guests reachable on at least one channel, and per channel. */
export function segmentCounts(
  segments: readonly BroadcastSegment[],
  guests: readonly AudienceGuest[],
  facts: SegmentFacts,
): Record<string, SegmentCount> {
  const counts: Record<string, SegmentCount> = {}
  for (const s of segments) {
    const c = { guests: 0, push: 0, email: 0 }
    for (const g of guests) {
      if (!(g.push || g.email) || !inSegment(s, g, facts)) continue
      c.guests++
      if (g.push) c.push++
      if (g.email) c.email++
    }
    counts[s] = c
  }
  return counts
}

/** The month (1–12) at `now` in a time zone. */
export function localMonth(now: Date, timeZone: string): number {
  return Number(new Intl.DateTimeFormat("en-GB", { month: "numeric", timeZone }).format(now))
}

/**
 * The UTC instant of a wall-clock time ("2026-12-20T18:30") in a time zone. Two passes handle
 * the offset at that moment (Pakistan has no daylight saving, other zones may).
 */
export function zonedTimeToUtc(local: string, timeZone: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local)
  if (!m) return null
  const [, y, mo, d, h, mi] = m.map(Number) as [number, number, number, number, number, number]
  const wall = Date.UTC(y, mo - 1, d, h, mi)
  const offsetAt = (t: number) => {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-GB", {
        timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
        .formatToParts(new Date(t))
        .map((p) => [p.type, p.value]),
    )
    const asUtc = Date.UTC(+parts.year!, +parts.month! - 1, +parts.day!, +parts.hour!, +parts.minute!)
    return asUtc - t
  }
  let t = wall - offsetAt(wall)
  t = wall - offsetAt(t)
  const out = new Date(t)
  // Validate the calendar date itself (no 31 February).
  return Number.isNaN(out.getTime()) || new Date(Date.UTC(y, mo - 1, d)).getUTCDate() !== d ? null : out
}

/** A date as a datetime-local value ("2026-12-20T18:30") in a time zone. */
export function localInputValue(at: Date, timeZone: string): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
      .formatToParts(at)
      .map((p) => [p.type, p.value]),
  )
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}

/** Why a send time can't be used, or null when it's fine (now ≤ at ≤ now + 14 days). */
export function scheduleProblem(at: Date, now: Date): string | null {
  if (at.getTime() < now.getTime() - 60_000) return "Pick a time in the future."
  if (at.getTime() > now.getTime() + SCHEDULE_MAX_DAYS * 24 * 60 * 60 * 1000) {
    return `Pick a time within the next ${SCHEDULE_MAX_DAYS} days.`
  }
  return null
}
