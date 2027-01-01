import "server-only"
import { requireUser, type SessionUser } from "@/features/auth/session"
import { getMyRestaurants, type MyRestaurant } from "./queries"

/*
 * The owner/manager check every dashboard action starts with, in one place. Each action still
 * returns its own "no permission" message, and RLS and the RPCs check again in the database.
 */

const isManager = (m: MyRestaurant) => m.role === "owner" || m.role === "manager"

/** The signed-in user and their membership when they are an active owner or manager of this restaurant; else null. */
export async function requireManagerOf(
  restaurantId: string,
  /** Where sign-in returns to when the session has ended. */
  next?: string,
): Promise<{ user: SessionUser; membership: MyRestaurant } | null> {
  const user = await requireUser(next)
  const membership = (await getMyRestaurants(user.id)).find((m) => m.restaurant.id === restaurantId)
  return membership && isManager(membership) ? { user, membership } : null
}

/** An owner or manager of any restaurant. Only for actions whose RPC checks the specific restaurant. */
export async function requireAnyManager(): Promise<SessionUser | null> {
  const user = await requireUser()
  return (await getMyRestaurants(user.id)).some(isManager) ? user : null
}
