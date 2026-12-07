import "server-only"
import { createClient } from "@/lib/supabase/server"
import type { Database, Tables } from "@/types/database"

export type MemberRole = Database["public"]["Enums"]["member_role"]
export type RestaurantStatus = Database["public"]["Enums"]["restaurant_status"]

export type MyRestaurant = {
  memberId: string
  role: MemberRole
  restaurant: {
    id: string
    name: string
    slug: string
    status: RestaurantStatus
    isPublished: boolean
    logoUrl: string | null
    /** IANA zone; carried here so analytics queries can start without waiting for the full row. */
    timezone: string
  }
}

/** Restaurants the signed-in user actively belongs to (RLS-scoped). */
export async function getMyRestaurants(userId: string): Promise<MyRestaurant[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("restaurant_members")
    .select("id, role, restaurants!inner(id, name, slug, status, is_published, logo_url, timezone)")
    .eq("user_id", userId)
    .eq("status", "active")
    .order("created_at", { ascending: true })

  if (error) throw new Error(`Failed to load restaurants: ${error.message}`)

  return (data ?? []).map((row) => ({
    memberId: row.id,
    role: row.role,
    restaurant: {
      id: row.restaurants.id,
      name: row.restaurants.name,
      slug: row.restaurants.slug,
      status: row.restaurants.status,
      isPublished: row.restaurants.is_published,
      logoUrl: row.restaurants.logo_url,
      timezone: row.restaurants.timezone,
    },
  }))
}

export async function isPlatformAdmin(userId: string): Promise<boolean> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "super_admin")
    .is("revoked_at", null)
    .maybeSingle()
  if (error) throw new Error(`Failed to load roles: ${error.message}`)
  return Boolean(data)
}

export type RestaurantRow = Tables<"restaurants">

export async function getRestaurant(restaurantId: string): Promise<RestaurantRow | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.from("restaurants").select("*").eq("id", restaurantId).maybeSingle()
  if (error) throw new Error(`Failed to load restaurant: ${error.message}`)
  return data
}

export type CategoryOption = { id: string; name: string }

export async function getBusinessCategories(): Promise<CategoryOption[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.from("business_categories").select("id, name").eq("is_active", true).order("sort_order")
  if (error) throw new Error(`Failed to load categories: ${error.message}`)
  return data ?? []
}
