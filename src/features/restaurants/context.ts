import "server-only"
import { cache } from "react"
import { cookies } from "next/headers"
import { requireUser, type SessionUser } from "@/features/auth/session"
import { getMyRestaurants, isPlatformAdmin, type MemberRole, type MyRestaurant } from "./queries"

export const ACTIVE_RESTAURANT_COOKIE = "mooko_restaurant"

export type DashboardContext = {
  user: SessionUser
  isAdmin: boolean
  restaurants: MyRestaurant[]
  /** Active restaurant, re-validated against the user's memberships on every request. */
  active: MyRestaurant | null
}

export const getDashboardContext = cache(async (): Promise<DashboardContext> => {
  const user = await requireUser("/dashboard")
  const [restaurants, isAdmin] = await Promise.all([
    getMyRestaurants(user.id),
    isPlatformAdmin(user.id),
  ])
  const preferred = (await cookies()).get(ACTIVE_RESTAURANT_COOKIE)?.value
  const active =
    restaurants.find((r) => r.restaurant.id === preferred) ?? restaurants[0] ?? null
  return { user, isAdmin, restaurants, active }
})

/** Dashboard roles. `staff` is a V2 (terminal) role and has no dashboard access in V1. */
export const DASHBOARD_ROLES: MemberRole[] = ["owner", "manager"]

export type RestaurantAccess =
  | { kind: "ok"; ctx: DashboardContext; active: MyRestaurant }
  | { kind: "no-restaurant"; ctx: DashboardContext }
  | { kind: "forbidden"; ctx: DashboardContext }

export async function getRestaurantAccess(
  roles: MemberRole[] = DASHBOARD_ROLES,
): Promise<RestaurantAccess> {
  const ctx = await getDashboardContext()
  if (!ctx.active) return { kind: "no-restaurant", ctx }
  if (!roles.includes(ctx.active.role)) return { kind: "forbidden", ctx }
  return { kind: "ok", ctx, active: ctx.active }
}
