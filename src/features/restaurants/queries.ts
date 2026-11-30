import "server-only"
import { createClient } from "@/lib/supabase/server"
import type { Database } from "@/types/database"

export type MemberRole = Database["public"]["Enums"]["member_role"]

export type MyRestaurant = {
  memberId: string
  role: MemberRole
  restaurant: {
    id: string
    name: string
    slug: string
    status: Database["public"]["Enums"]["restaurant_status"]
    isPublished: boolean
  }
}

/** Restaurants the signed-in user actively belongs to (RLS-scoped). */
export async function getMyRestaurants(userId: string): Promise<MyRestaurant[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("restaurant_members")
    .select("id, role, restaurants!inner(id, name, slug, status, is_published)")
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
