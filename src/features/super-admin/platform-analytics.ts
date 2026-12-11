import "server-only"
import { createClient } from "@/lib/supabase/server"
import { previousRange, resolveRange, type Preset } from "@/features/analytics/range"
import { aggregatePlatform, type PlatformRestaurant, type RestaurantDaily } from "./platform-analytics-core"

/** Restaurants per round of RPC calls: keeps the number of requests in flight small. */
const BATCH = 8

/**
 * Guest activity across every non-archived restaurant, for the overview. Reuses the owners'
 * analytics RPCs (SECURITY INVOKER: RLS lets super admins read every restaurant), one call per
 * restaurant covering the previous and current period together. Feedback is numbers only.
 *
 * Fine for hundreds of restaurants; past that, a platform-wide RPC should replace the fan-out.
 */
export async function getPlatformAnalytics(preset: Preset) {
  const supabase = await createClient()
  const range = resolveRange({ range: String(preset) }, "Asia/Karachi")
  const prev = previousRange(range)

  const { data, error } = await supabase
    .from("restaurants")
    .select("id, name, slug, city, category:business_categories(name)")
    .neq("status", "archived")
  if (error) throw new Error(`Failed to load restaurants: ${error.message}`)
  const restaurants: PlatformRestaurant[] = (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    city: r.city,
    category: r.category?.name ?? null,
  }))

  const daily = new Map<string, RestaurantDaily>()
  for (let i = 0; i < restaurants.length; i += BATCH) {
    await Promise.all(
      restaurants.slice(i, i + BATCH).map(async (r) => {
        const args = { p_restaurant: r.id, p_from: prev.from, p_to: range.to }
        const [engagement, feedback] = await Promise.all([
          supabase.rpc("restaurant_engagement_daily", args),
          supabase.rpc("restaurant_feedback_daily", args),
        ])
        if (engagement.error) throw new Error(`Failed to load platform analytics: ${engagement.error.message}`)
        if (feedback.error) throw new Error(`Failed to load platform feedback: ${feedback.error.message}`)
        daily.set(r.id, { engagement: engagement.data ?? [], feedback: feedback.data ?? [] })
      }),
    )
  }

  return {
    range,
    previousLabel: prev.label,
    ...aggregatePlatform({ restaurants, daily, from: range.from, to: range.to, prevFrom: prev.from }),
  }
}
