// Pure: adds up per-restaurant daily analytics into platform totals, a daily series and
// breakdowns. The loader (platform-analytics.ts) fetches one span covering the previous period
// and the current one per restaurant; this splits it, so comparisons cost no extra queries.

import { eachDay } from "@/features/analytics/range"

export type EngagementRow = { day: string; type: string | null; events: number | string; visitors: number | string }
export type FeedbackRow = { day: string; rating: number; responses: number | string }
export type PlatformRestaurant = { id: string; name: string; slug: string; city: string | null; category: string | null }
export type RestaurantDaily = { engagement: EngagementRow[]; feedback: FeedbackRow[] }

export type PlatformDay = { day: string; visitors: number; scans: number; pageViews: number; menuViews: number; feedback: number }
export type PlatformTotals = Omit<PlatformDay, "day"> & { ratingAverage: number | null }
export type RestaurantActivity = PlatformRestaurant & PlatformTotals
export type Breakdown = { label: string; restaurants: number; visitors: number; scans: number }

export type PlatformAnalytics = {
  series: PlatformDay[]
  totals: PlatformTotals
  previous: PlatformTotals
  /** Every restaurant with its totals for the current period, most visitors first. */
  restaurants: RestaurantActivity[]
  /** Restaurants with at least one visitor, scan or feedback in the current period. */
  activeRestaurants: number
  byCity: Breakdown[]
  byCategory: Breakdown[]
}

type Acc = Omit<PlatformDay, "day"> & { ratingSum: number }
const zero = (): Acc => ({ visitors: 0, scans: 0, pageViews: 0, menuViews: 0, feedback: 0, ratingSum: 0 })

function addEngagement(acc: Omit<PlatformDay, "day">, row: EngagementRow) {
  if (row.type === null) acc.visitors += Number(row.visitors)
  else if (row.type === "scan") acc.scans += Number(row.events)
  else if (row.type === "profile_view") acc.pageViews += Number(row.events)
  else if (row.type === "menu_view") acc.menuViews += Number(row.events)
}

const finish = ({ ratingSum, ...rest }: Acc): PlatformTotals => ({
  ...rest,
  ratingAverage: rest.feedback ? ratingSum / rest.feedback : null,
})

/** "lahore " and "Lahore" are one city, labelled with a capitalised spelling when there is one. Blank → `empty`. */
function groupBy(rows: RestaurantActivity[], key: (r: RestaurantActivity) => string | null, empty: string): Breakdown[] {
  const groups = new Map<string, Breakdown>()
  for (const r of rows) {
    const raw = key(r)?.trim()
    const id = raw ? raw.toLowerCase() : ""
    const g = groups.get(id) ?? { label: raw || empty, restaurants: 0, visitors: 0, scans: 0 }
    // Prefer a capitalised spelling ("Lahore") over an all-lowercase one ("lahore") as the label.
    if (raw && g.label === g.label.toLowerCase() && raw !== raw.toLowerCase()) g.label = raw
    g.restaurants += 1
    g.visitors += r.visitors
    g.scans += r.scans
    groups.set(id, g)
  }
  return [...groups.values()].sort((a, b) => b.visitors - a.visitors || b.restaurants - a.restaurants || a.label.localeCompare(b.label))
}

/**
 * `from`..`to` is the current period; days from `prevFrom` up to the day before `from` are the
 * previous one. Rows outside both are ignored.
 */
export function aggregatePlatform(input: {
  restaurants: PlatformRestaurant[]
  daily: Map<string, RestaurantDaily>
  from: string
  to: string
  prevFrom: string
}): PlatformAnalytics {
  const { from, to, prevFrom } = input
  const byDay = new Map(eachDay(from, to).map((day) => [day, { day, ...zero() }]))
  const total = zero()
  const previous = zero()
  const restaurants: RestaurantActivity[] = []

  for (const r of input.restaurants) {
    const own = zero()
    const d = input.daily.get(r.id)
    for (const row of d?.engagement ?? []) {
      if (row.day >= from && row.day <= to) {
        addEngagement(own, row)
        addEngagement(byDay.get(row.day)!, row)
      } else if (row.day >= prevFrom && row.day < from) addEngagement(previous, row)
    }
    for (const row of d?.feedback ?? []) {
      const n = Number(row.responses)
      if (row.day >= from && row.day <= to) {
        own.feedback += n
        own.ratingSum += row.rating * n
        byDay.get(row.day)!.feedback += n
      } else if (row.day >= prevFrom && row.day < from) {
        previous.feedback += n
        previous.ratingSum += row.rating * n
      }
    }
    for (const k of Object.keys(total) as (keyof Acc)[]) total[k] += own[k]
    restaurants.push({ ...r, ...finish(own) })
  }

  restaurants.sort((a, b) => b.visitors - a.visitors || b.scans - a.scans || a.name.localeCompare(b.name))
  return {
    series: [...byDay.values()].map((d) => ({
      day: d.day,
      visitors: d.visitors,
      scans: d.scans,
      pageViews: d.pageViews,
      menuViews: d.menuViews,
      feedback: d.feedback,
    })),
    totals: finish(total),
    previous: finish(previous),
    restaurants,
    activeRestaurants: restaurants.filter((r) => r.visitors + r.scans + r.feedback > 0).length,
    byCity: groupBy(restaurants, (r) => r.city, "No city"),
    byCategory: groupBy(restaurants, (r) => r.category, "No category"),
  }
}
