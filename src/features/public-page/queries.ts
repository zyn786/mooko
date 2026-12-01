import "server-only"
import { cacheLife, cacheTag } from "next/cache"
import { createPublicClient } from "@/lib/supabase/public"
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
  /** Aggregate Mooko guest rating; null below 5 ratings or when the owner hides it. */
  rating: { average: number; total: number } | null
  socials: { platform: SocialPlatform; url: string }[]
  branches: { id: string; name: string; address: string | null; city: string | null; phone: string | null; isDefault: boolean }[]
}

/**
 * Public profile data, as `anon` (RLS: approved + published only). Cached and tagged
 * by slug and restaurant id; owner/admin mutations expire the tags immediately.
 */
export async function getPublicRestaurant(slug: string): Promise<PublicRestaurant | null> {
  "use cache"
  cacheLife("hours")
  cacheTag(restaurantSlugTag(slug))

  const supabase = createPublicClient()
  const { data, error } = await supabase
    .from("restaurants")
    .select(
      "id, slug, name, description, logo_url, cover_url, phone, email, website, address, city, timezone, opening_hours, google_maps_url, google_review_url, section_visibility, category:business_categories(name), branches:restaurant_branches(id, name, address, city, phone, is_default), socials:restaurant_social_links(platform, url, sort_order)",
    )
    .eq("slug", slug)
    .maybeSingle()

  if (error) throw new Error(`Failed to load restaurant: ${error.message}`)
  if (!data) return null
  cacheTag(restaurantTag(data.id))

  const [wifi, rating] = await Promise.all([
    supabase.rpc("restaurant_has_wifi", { p_restaurant: data.id }),
    supabase.rpc("restaurant_public_rating", { p_restaurant: data.id }),
  ])
  if (wifi.error) throw new Error(`Failed to load Wi-Fi state: ${wifi.error.message}`)
  if (rating.error) throw new Error(`Failed to load rating: ${rating.error.message}`)
  const ratingRow = rating.data?.[0]

  return {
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
    googleReviewUrl: data.google_review_url,
    sections: parseSections(data.section_visibility),
    hasWifi: wifi.data === true,
    rating: ratingRow ? { average: Number(ratingRow.average), total: ratingRow.total } : null,
    socials: (data.socials ?? [])
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((s) => ({ platform: s.platform as SocialPlatform, url: s.url })),
    branches: (data.branches ?? [])
      .sort((a, b) => Number(b.is_default) - Number(a.is_default))
      .map((b) => ({ id: b.id, name: b.name, address: b.address, city: b.city, phone: b.phone, isDefault: b.is_default })),
  }
}
