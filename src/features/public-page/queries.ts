import "server-only"
import { cacheLife, cacheTag } from "next/cache"
import { notFound, redirect } from "next/navigation"
import { getEntitlement } from "@/lib/subscriptions/entitlement"
import { createAdminClient } from "@/lib/supabase/admin"
import { isReviewLink } from "@/lib/validation"
import { parseOpeningHours, type OpeningHours } from "./hours"
import { parseSections, type SectionVisibility, type SocialPlatform } from "./schemas"
import { restaurantSlugTag, restaurantTag } from "./tags"

export type PublicRestaurant = {
  id: string
  slug: string
  name: string
  description: string | null
  category: string | null
  logoUrl: string | null
  coverUrl: string | null
  phone: string | null
  email: string | null
  website: string | null
  address: string | null
  city: string | null
  timezone: string
  hours: OpeningHours
  googleMapsUrl: string | null
  googleReviewUrl: string | null
  sections: SectionVisibility
  hasWifi: boolean
  /** Guest Wi-Fi network name (public on purpose; the password is only revealed by /api/wifi). */
  wifiName: string | null
  /** Aggregate Mooko guest rating; null below 5 ratings or when the owner hides it. */
  rating: { average: number; total: number } | null
  socials: { platform: SocialPlatform; url: string }[]
  branches: { id: string; name: string; address: string | null; city: string | null; phone: string | null; isDefault: boolean }[]
}

export type PublicRestaurantState = { kind: "missing" } | { kind: "active"; restaurant: PublicRestaurant } | { kind: "expired" }

/**
 * Public profile data with subscription entitlement (spec §2/§9). A short revalidate
 * window means a cron-driven expiry stops being served within ~1 minute; admin-driven
 * transitions (approve/reject/extend) invalidate the tags immediately. Cached and
 * tagged by slug and restaurant id.
 */
export async function getPublicRestaurant(slug: string): Promise<PublicRestaurantState> {
  "use cache"
  cacheLife({ stale: 30, revalidate: 60, expire: 86400 })
  cacheTag(restaurantSlugTag(slug))

  const supabase = createAdminClient()
  if (!supabase) return { kind: "missing" }
  const { data, error } = await supabase
    .from("restaurants")
    .select(
      "id, slug, name, description, logo_url, cover_url, phone, email, website, address, city, timezone, opening_hours, google_maps_url, google_review_url, section_visibility, status, is_published, category:business_categories(name), branches:restaurant_branches(id, name, address, city, phone, is_default), socials:restaurant_social_links(platform, url, sort_order)",
    )
    .eq("slug", slug)
    .maybeSingle()

  if (error) throw new Error(`Failed to load restaurant: ${error.message}`)
  if (!data || data.status !== "active" || !data.is_published) return { kind: "missing" }
  cacheTag(restaurantTag(data.id))

  // Lapsed (past 7-day grace) or suspended → /unavailable. No restaurant content leaks.
  if ((await getEntitlement(data.id)) !== "active") return { kind: "expired" }

  const [wifi, rating] = await Promise.all([
    supabase.rpc("restaurant_wifi_ssid", { p_restaurant: data.id }),
    supabase.rpc("restaurant_public_rating", { p_restaurant: data.id }),
  ])
  if (wifi.error) throw new Error(`Failed to load Wi-Fi state: ${wifi.error.message}`)
  if (rating.error) throw new Error(`Failed to load rating: ${rating.error.message}`)
  const ratingRow = rating.data?.[0]

  return {
    kind: "active",
    restaurant: {
      id: data.id,
      slug: data.slug,
      name: data.name,
      description: data.description,
      category: data.category?.name ?? null,
      logoUrl: data.logo_url,
      coverUrl: data.cover_url,
      phone: data.phone,
      email: data.email,
      website: data.website,
      address: data.address,
      city: data.city,
      timezone: data.timezone,
      hours: parseOpeningHours(data.opening_hours),
      googleMapsUrl: data.google_maps_url,
      // A saved site address without a review page (e.g. "https://g.google.com") shows no Reviews tile.
      googleReviewUrl: data.google_review_url && isReviewLink(data.google_review_url) ? data.google_review_url : null,
      sections: parseSections(data.section_visibility),
      hasWifi: Boolean(wifi.data),
      wifiName: wifi.data || null,
      rating: ratingRow ? { average: Number(ratingRow.average), total: ratingRow.total } : null,
      socials: (data.socials ?? [])
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((s) => ({ platform: s.platform as SocialPlatform, url: s.url })),
      branches: (data.branches ?? [])
        .sort((a, b) => Number(b.is_default) - Number(a.is_default))
        .map((b) => ({ id: b.id, name: b.name, address: b.address, city: b.city, phone: b.phone, isDefault: b.is_default })),
    },
  }
}

/**
 * Page helper: missing slug → 404; lapsed/suspended subscription → friendly
 * "temporarily unavailable" page (server-side); otherwise the restaurant data.
 */
export async function requirePublicRestaurant(slug: string): Promise<PublicRestaurant> {
  const state = await getPublicRestaurant(slug)
  if (state.kind === "missing") notFound()
  if (state.kind === "expired") redirect("/unavailable")
  return state.restaurant
}
