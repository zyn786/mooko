import "server-only"
import { escapeLike } from "@/lib/like"
import { createClient } from "@/lib/supabase/server"
import { type FeedbackHighlight, HIGHLIGHT_LABEL } from "./constants"
import type { FeedbackFilter, FeedbackStatus } from "./schemas"

export const FEEDBACK_PAGE_SIZE = 20

export type FeedbackEntry = {
  id: string
  overall: number
  food: number | null
  service: number | null
  atmosphere: number | null
  highlights: FeedbackHighlight[]
  message: string | null
  contactName: string | null
  contactEmail: string | null
  contactPhone: string | null
  /** Short-lived signed URL; owners/managers only. */
  photoUrl: string | null
  status: FeedbackStatus
  createdAt: string
  reviewedAt: string | null
}

const BASE_COLUMNS =
  "id, overall_rating, food_rating, service_rating, atmosphere_rating, highlights, message, status, created_at, reviewed_at"
const CONTACT_COLUMNS = "contact_name, contact_email, contact_phone, photo_path"
const PHOTO_URL_TTL_SECONDS = 60 * 60

type Row = {
  id: string
  overall_rating: number
  food_rating: number | null
  service_rating: number | null
  atmosphere_rating: number | null
  highlights: string[] | null
  message: string | null
  status: string
  created_at: string
  reviewed_at: string | null
  contact_name?: string | null
  contact_email?: string | null
  contact_phone?: string | null
  photo_path?: string | null
}

type FeedbackQueryFilter = Pick<FeedbackFilter, "status" | "rating" | "sort" | "q">

/** The inbox's filters and sort as one query (RLS still decides which rows come back). */
function filteredFeedback(
  supabase: Awaited<ReturnType<typeof createClient>>,
  restaurantId: string,
  filter: FeedbackQueryFilter,
  columns: string,
  { count = false, createdUntil }: { count?: boolean; createdUntil?: string } = {},
) {
  let query = supabase
    .from("feedback")
    .select(columns, count ? { count: "exact" } : undefined)
    .eq("restaurant_id", restaurantId)

  if (createdUntil) query = query.lte("created_at", createdUntil)
  if (filter.q) query = query.ilike("message", `%${escapeLike(filter.q)}%`)

  if (filter.status !== "all") query = query.eq("status", filter.status)
  if (filter.rating === "low") query = query.lte("overall_rating", 2)
  if (filter.rating === "mid") query = query.eq("overall_rating", 3)
  if (filter.rating === "high") query = query.gte("overall_rating", 4)

  if (filter.sort === "lowest") query = query.order("overall_rating").order("created_at", { ascending: false })
  else query = query.order("created_at", { ascending: filter.sort === "oldest" })
  // Tie-breaker so pages (and export batches) never repeat or skip a row.
  return query.order("id")
}

export async function getFeedbackPage(
  restaurantId: string,
  filter: FeedbackFilter,
  { includeContact = true, pageSize = FEEDBACK_PAGE_SIZE }: { includeContact?: boolean; pageSize?: number } = {},
) {
  const supabase = await createClient()
  // Staff views never load guest contact details (not even into the server response).
  const columns = includeContact ? `${BASE_COLUMNS}, ${CONTACT_COLUMNS}` : BASE_COLUMNS
  const from = (filter.page - 1) * pageSize
  const { data, error, count } = await filteredFeedback(supabase, restaurantId, filter, columns, { count: true }).range(
    from,
    from + pageSize - 1,
  )
  if (error) throw new Error(`Failed to load feedback: ${error.message}`)

  const rows = (data ?? []) as unknown as Row[]

  // Photos live in a private bucket: sign the page's photos in one call (storage RLS limits
  // this to the restaurant's owners/managers).
  const paths = rows.map((f) => f.photo_path).filter((p): p is string => Boolean(p))
  const signed = new Map<string, string>()
  if (paths.length) {
    const { data: urls, error: signError } = await supabase.storage
      .from("feedback-photos")
      .createSignedUrls(paths, PHOTO_URL_TTL_SECONDS)
    if (signError) console.error("[feedback] photo signing failed", signError.message)
    for (const u of urls ?? []) if (u.path && u.signedUrl) signed.set(u.path, u.signedUrl)
  }

  const entries: FeedbackEntry[] = rows.map((f) => ({
    id: f.id,
    overall: f.overall_rating,
    food: f.food_rating,
    service: f.service_rating,
    atmosphere: f.atmosphere_rating,
    highlights: (f.highlights ?? []).filter((h): h is FeedbackHighlight => h in HIGHLIGHT_LABEL),
    message: f.message,
    contactName: f.contact_name ?? null,
    contactEmail: f.contact_email ?? null,
    contactPhone: f.contact_phone ?? null,
    photoUrl: f.photo_path ? (signed.get(f.photo_path) ?? null) : null,
    status: f.status as FeedbackStatus,
    createdAt: f.created_at,
    reviewedAt: f.reviewed_at,
  }))
  return { entries, total: count ?? 0 }
}

/** Most rows one export returns, in the chosen sort; the page says so when there are more. */
export const FEEDBACK_EXPORT_MAX_ROWS = 10_000
/** Rows asked for per request (PostgREST's default max_rows is 1,000). */
const EXPORT_BATCH = 1000

export type FeedbackExportRow = Omit<FeedbackEntry, "id" | "photoUrl"> & { hasPhoto: boolean }

/**
 * Every message matching the inbox filters (all pages), with guest contact details, for the
 * CSV download. Owners/managers only: the route checks the role, RLS hides other restaurants.
 * Rows sent after the export started are left out, so batches stay consistent.
 */
export async function getFeedbackForExport(
  restaurantId: string,
  filter: FeedbackQueryFilter,
): Promise<FeedbackExportRow[]> {
  const supabase = await createClient()
  const createdUntil = new Date().toISOString()
  const rows: FeedbackExportRow[] = []
  while (rows.length < FEEDBACK_EXPORT_MAX_ROWS) {
    const from = rows.length
    const to = Math.min(from + EXPORT_BATCH, FEEDBACK_EXPORT_MAX_ROWS) - 1
    const { data, error } = await filteredFeedback(
      supabase,
      restaurantId,
      filter,
      `${BASE_COLUMNS}, ${CONTACT_COLUMNS}`,
      { createdUntil },
    ).range(from, to)
    if (error) throw new Error(`Failed to export feedback: ${error.message}`)
    const batch = (data ?? []) as unknown as Row[]
    for (const f of batch) {
      rows.push({
        overall: f.overall_rating,
        food: f.food_rating,
        service: f.service_rating,
        atmosphere: f.atmosphere_rating,
        highlights: (f.highlights ?? []).filter((h): h is FeedbackHighlight => h in HIGHLIGHT_LABEL),
        message: f.message,
        contactName: f.contact_name ?? null,
        contactEmail: f.contact_email ?? null,
        contactPhone: f.contact_phone ?? null,
        hasPhoto: Boolean(f.photo_path),
        status: f.status as FeedbackStatus,
        createdAt: f.created_at,
        reviewedAt: f.reviewed_at,
      })
    }
    // Stop on an empty batch, not a short one: the project's max_rows may be below EXPORT_BATCH.
    if (batch.length === 0) break
  }
  return rows
}

/** Headline numbers for the inbox: unread count and 30-day average. */
export async function getFeedbackSummary(restaurantId: string) {
  const supabase = await createClient()
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const [unread, recent] = await Promise.all([
    supabase.from("feedback").select("id", { count: "exact", head: true }).eq("restaurant_id", restaurantId).eq("status", "new"),
    supabase.from("feedback").select("overall_rating").eq("restaurant_id", restaurantId).gte("created_at", since).limit(5000),
  ])
  if (unread.error) throw new Error(`Failed to load feedback summary: ${unread.error.message}`)
  if (recent.error) throw new Error(`Failed to load feedback summary: ${recent.error.message}`)
  const ratings = (recent.data ?? []).map((r) => r.overall_rating)
  /** Index 0 = one star … index 4 = five stars, last 30 days. */
  const distribution = [0, 0, 0, 0, 0]
  for (const r of ratings) if (r >= 1 && r <= 5) distribution[r - 1]!++
  return {
    unread: unread.count ?? 0,
    last30Count: ratings.length,
    last30Average: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
    distribution,
  }
}
