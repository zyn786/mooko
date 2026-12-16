import "server-only"
import { cacheLife, cacheTag } from "next/cache"
import { restaurantTag } from "@/features/public-page/tags"
import { getPublicOffer, type PublicOffer } from "@/lib/engines/loyalty"

/**
 * The restaurant's loyalty offer for its public page, cached with the page's data and expired by
 * the same tag when the owner saves a program (`invalidatePublicRestaurant`).
 */
export async function getCachedOffer(restaurantId: string): Promise<PublicOffer | null> {
  "use cache"
  cacheLife({ stale: 30, revalidate: 300, expire: 86400 })
  cacheTag(restaurantTag(restaurantId))
  return getPublicOffer(restaurantId)
}
