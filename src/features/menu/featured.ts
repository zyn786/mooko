/** Featured menu (guest profile page). Client-safe; the DB checks the same set and cap. */

export const MAX_FEATURED = 6

export const FEATURED_BADGES = ["signature", "chefs_pick", "popular"] as const
export type FeaturedBadge = (typeof FEATURED_BADGES)[number]

export const FEATURED_BADGE_LABELS: Record<FeaturedBadge, string> = {
  signature: "Signature",
  chefs_pick: "Chef’s pick",
  popular: "Popular",
}

export function parseFeaturedBadge(value: unknown): FeaturedBadge | null {
  return typeof value === "string" && (FEATURED_BADGES as readonly string[]).includes(value)
    ? (value as FeaturedBadge)
    : null
}
