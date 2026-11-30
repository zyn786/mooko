import "server-only"
import { updateTag } from "next/cache"
import { restaurantSlugTag, restaurantTag } from "./tags"

/**
 * Expire cached public data for a restaurant immediately (read-your-own-writes).
 * Call from Server Actions after any change that affects the public page.
 * Pass every slug the page may be cached under (old + new after a rename).
 */
export function invalidatePublicRestaurant(restaurantId: string, slugs: (string | null | undefined)[] = []) {
  updateTag(restaurantTag(restaurantId))
  for (const slug of new Set(slugs.filter(Boolean) as string[])) updateTag(restaurantSlugTag(slug))
}
