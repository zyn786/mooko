import "server-only"
import { cacheLife, cacheTag } from "next/cache"
import { restaurantTag } from "@/features/public-page/tags"
import { takesTableOrders } from "@/lib/engines/order"

/** Whether the plain menu says "Scan the code on your table". A new first table shows within five minutes. */
export async function getCachedTakesOrders(restaurantId: string): Promise<boolean> {
  "use cache"
  cacheLife({ stale: 30, revalidate: 300, expire: 86400 })
  cacheTag(restaurantTag(restaurantId))
  return takesTableOrders(restaurantId)
}
