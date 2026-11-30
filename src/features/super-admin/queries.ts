import "server-only"
import { createClient } from "@/lib/supabase/server"
import type { Database } from "@/types/database"

export type AdminRestaurantRow = {
  id: string
  name: string
  slug: string
  status: Database["public"]["Enums"]["restaurant_status"]
  isPublished: boolean
  category: string | null
  createdAt: string
  owners: { email: string | null; status: Database["public"]["Enums"]["member_status"] }[]
}

/** RLS limits this to super admins with an AAL2 session. */
export async function listRestaurantsForAdmin(): Promise<AdminRestaurantRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("restaurants")
    .select(
      "id, name, slug, status, is_published, created_at, category:business_categories(name), members:restaurant_members(role, status, profile:profiles!restaurant_members_user_id_fkey(email))",
    )
    .order("created_at", { ascending: false })
    .limit(200)
  if (error) throw new Error(`Failed to load restaurants: ${error.message}`)

  return (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    status: r.status,
    isPublished: r.is_published,
    category: r.category?.name ?? null,
    createdAt: r.created_at,
    owners: (r.members ?? [])
      .filter((m) => m.role === "owner" && m.status !== "deactivated")
      .map((m) => ({ email: m.profile?.email ?? null, status: m.status })),
  }))
}
