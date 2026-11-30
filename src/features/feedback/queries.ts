import "server-only"
import { createClient } from "@/lib/supabase/server"
import type { FeedbackFilter, FeedbackStatus } from "./schemas"

export const FEEDBACK_PAGE_SIZE = 20

export type FeedbackEntry = {
  id: string
  overall: number
  food: number | null
  service: number | null
  atmosphere: number | null
  message: string | null
  contactName: string | null
  contactEmail: string | null
  contactPhone: string | null
  status: FeedbackStatus
  createdAt: string
  reviewedAt: string | null
}

export async function getFeedbackPage(restaurantId: string, filter: FeedbackFilter) {
  const supabase = await createClient()
  let query = supabase
    .from("feedback")
    .select(
      "id, overall_rating, food_rating, service_rating, atmosphere_rating, message, contact_name, contact_email, contact_phone, status, created_at, reviewed_at",
      { count: "exact" },
    )
    .eq("restaurant_id", restaurantId)

  if (filter.status !== "all") query = query.eq("status", filter.status)
  if (filter.rating === "low") query = query.lte("overall_rating", 2)
  if (filter.rating === "mid") query = query.eq("overall_rating", 3)
  if (filter.rating === "high") query = query.gte("overall_rating", 4)

  if (filter.sort === "lowest") query = query.order("overall_rating").order("created_at", { ascending: false })
  else query = query.order("created_at", { ascending: filter.sort === "oldest" })

  const from = (filter.page - 1) * FEEDBACK_PAGE_SIZE
  const { data, error, count } = await query.range(from, from + FEEDBACK_PAGE_SIZE - 1)
  if (error) throw new Error(`Failed to load feedback: ${error.message}`)

  const entries: FeedbackEntry[] = (data ?? []).map((f) => ({
    id: f.id,
    overall: f.overall_rating,
    food: f.food_rating,
    service: f.service_rating,
    atmosphere: f.atmosphere_rating,
    message: f.message,
    contactName: f.contact_name,
    contactEmail: f.contact_email,
    contactPhone: f.contact_phone,
    status: f.status as FeedbackStatus,
    createdAt: f.created_at,
    reviewedAt: f.reviewed_at,
  }))
  return { entries, total: count ?? 0 }
}

/** Headline numbers for the inbox: unread count and 30-day average. */
export async function getFeedbackSummary(restaurantId: string) {
  const supabase = await createClient()
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const [unread, recent] = await Promise.all([
    supabase
      .from("feedback")
      .select("id", { count: "exact", head: true })
      .eq("restaurant_id", restaurantId)
      .eq("status", "new"),
    supabase.from("feedback").select("overall_rating").eq("restaurant_id", restaurantId).gte("created_at", since).limit(5000),
  ])
  if (unread.error) throw new Error(`Failed to load feedback summary: ${unread.error.message}`)
  if (recent.error) throw new Error(`Failed to load feedback summary: ${recent.error.message}`)
  const ratings = (recent.data ?? []).map((r) => r.overall_rating)
  return {
    unread: unread.count ?? 0,
    last30Count: ratings.length,
    last30Average: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
  }
}
