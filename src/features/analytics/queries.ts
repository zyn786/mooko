import "server-only"
import { createClient } from "@/lib/supabase/server"
import { EVENT_METRICS, type EventMetric } from "./metrics"
import { eachDay, type DateRange } from "./range"

export type DayRow = {
  day: string
  visitors: number
  scans: number
  feedback: number
} & Record<EventMetric, number>

export type Analytics = {
  range: DateRange
  series: DayRow[]
  totals: Omit<DayRow, "day"> & { ratingAverage: number | null }
  ratingDistribution: Record<1 | 2 | 3 | 4 | 5, number>
  topAccessPoints: { id: string; label: string; kind: string; scans: number }[]
}

const empty = (day: string): DayRow => ({
  day,
  visitors: 0,
  scans: 0,
  feedback: 0,
  profile_view: 0,
  menu_view: 0,
  wifi_reveal: 0,
  review_click: 0,
  directions_click: 0,
  contact_click: 0,
  social_click: 0,
})

/**
 * All analytics for one restaurant and range. Aggregation runs in Postgres
 * (SECURITY INVOKER RPCs → RLS limits results to the caller's restaurants).
 */
export async function getAnalytics(restaurantId: string, range: DateRange): Promise<Analytics> {
  const supabase = await createClient()
  const args = { p_restaurant: restaurantId, p_from: range.from, p_to: range.to }
  const [engagement, feedback, scansBy] = await Promise.all([
    supabase.rpc("restaurant_engagement_daily", args),
    supabase.rpc("restaurant_feedback_daily", args),
    supabase.rpc("restaurant_scans_by_access_point", args),
  ])
  if (engagement.error) throw new Error(`Failed to load analytics: ${engagement.error.message}`)
  if (feedback.error) throw new Error(`Failed to load feedback analytics: ${feedback.error.message}`)
  if (scansBy.error) throw new Error(`Failed to load scan analytics: ${scansBy.error.message}`)

  const byDay = new Map(eachDay(range.from, range.to).map((d) => [d, empty(d)]))
  for (const row of engagement.data ?? []) {
    const target = byDay.get(row.day)
    if (!target) continue
    if (row.type === null) target.visitors = Number(row.visitors)
    else if (row.type === "scan") target.scans = Number(row.events)
    else if ((EVENT_METRICS as string[]).includes(row.type)) target[row.type as EventMetric] = Number(row.events)
  }

  const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as Analytics["ratingDistribution"]
  let ratingSum = 0
  for (const row of feedback.data ?? []) {
    const n = Number(row.responses)
    const target = byDay.get(row.day)
    if (target) target.feedback += n
    ratingDistribution[row.rating as 1 | 2 | 3 | 4 | 5] += n
    ratingSum += row.rating * n
  }

  const series = [...byDay.values()]
  const numericKeys = ["visitors", "scans", "feedback", ...EVENT_METRICS] as const
  const sums = Object.fromEntries(numericKeys.map((k) => [k, series.reduce((s, d) => s + d[k], 0)])) as Omit<DayRow, "day">
  const totals = { ...sums, ratingAverage: sums.feedback ? ratingSum / sums.feedback : null }

  let topAccessPoints: Analytics["topAccessPoints"] = []
  const ids = (scansBy.data ?? []).map((r) => r.access_point_id)
  if (ids.length) {
    const { data: aps } = await supabase.from("access_points").select("id, label, kind").in("id", ids)
    const labels = new Map((aps ?? []).map((a) => [a.id, a]))
    topAccessPoints = (scansBy.data ?? []).map((r) => ({
      id: r.access_point_id,
      label: labels.get(r.access_point_id)?.label ?? "Deleted code",
      kind: labels.get(r.access_point_id)?.kind ?? "qr",
      scans: Number(r.scans),
    }))
  }

  return { range, series, totals, ratingDistribution, topAccessPoints }
}
