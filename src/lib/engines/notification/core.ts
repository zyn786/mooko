/**
 * Notification engine: pure rules (no I/O), shared by the pipeline and the tests.
 */

/** Engagement messages per guest per restaurant over 7 days (spec default). */
export const ENGAGEMENT_WEEKLY_CAP = 2
/** Engagement messages wait for daytime: none from 22:00 to 08:00 local time. */
export const QUIET_START_HOUR = 22
export const QUIET_END_HOUR = 8
/** A push that can't be delivered within a day is no longer useful. */
export const PUSH_TTL_SECONDS = 24 * 60 * 60

export type RuleClass = "transactional" | "engagement"

export type Rule = {
  ruleKey: string
  templateKey: string
  channel: "push" | "email"
  recipient: "customer" | "owners" | "actor" | "devices"
  class: RuleClass
  conditions: Record<string, unknown>
  enabled: boolean
}

/** Facts about an event that rule conditions can test. */
export type Facts = { stampsLeft?: number; kind?: string }

/**
 * Supported conditions: `stamps_left` (exactly), `stamps_left_min` (at least), `kinds` (one of).
 * An unknown condition never matches, so a rule written for a newer engine stays silent.
 */
export function conditionsMatch(conditions: Record<string, unknown>, facts: Facts): boolean {
  for (const [key, value] of Object.entries(conditions)) {
    switch (key) {
      case "stamps_left":
        if (facts.stampsLeft === undefined || facts.stampsLeft !== value) return false
        break
      case "stamps_left_min":
        if (facts.stampsLeft === undefined || typeof value !== "number" || facts.stampsLeft < value) return false
        break
      case "kinds":
        if (!Array.isArray(value) || facts.kind === undefined || !value.includes(facts.kind)) return false
        break
      default:
        return false
    }
  }
  return true
}

/** `{{name}}` placeholders; anything unknown renders empty. Output is plain text (push shows text only). */
export function renderTemplate(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (_m, name: string) => String(vars[name] ?? "")).replace(/\s+/g, " ").trim()
}

function localParts(now: Date, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
      .formatToParts(now)
      .filter((p) => p.type !== "literal")
      .map((p) => [p.type, Number(p.value)]),
  ) as Record<"year" | "month" | "day" | "hour" | "minute" | "second", number>
  return parts
}

export function isQuietHour(now: Date, timeZone: string): boolean {
  const { hour } = localParts(now, timeZone)
  return hour >= QUIET_START_HOUR || hour < QUIET_END_HOUR
}

/** The next 08:00 in the restaurant's time zone (for engagement messages held over night). */
export function quietHoursEnd(now: Date, timeZone: string): Date {
  const p = localParts(now, timeZone)
  // Offset of the zone at `now` (local wall clock as if UTC, minus the real instant).
  const offsetMs = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(now.getTime() / 1000) * 1000
  const day = p.hour >= QUIET_START_HOUR ? p.day + 1 : p.day
  return new Date(Date.UTC(p.year, p.month - 1, day, QUIET_END_HOUR, 0, 0) - offsetMs)
}

export type PushPayload = {
  title: string
  body: string
  url: string
  tag: string
  /** Broadcasts: same-site path the "Stop offers" action posts to (one-tap unsubscribe). */
  unsubscribe?: string
}
