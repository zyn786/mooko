import "server-only"
import { createClient } from "@/lib/supabase/server"

export type Branch = {
  id: string
  name: string
  address: string | null
  city: string | null
  phone: string | null
  isDefault: boolean
  isActive: boolean
}

/**
 * Active staff assigned to each branch (owners and managers see every branch, so they aren't
 * counted). Branches with nobody assigned are absent from the map.
 */
export async function getBranchStaffCounts(restaurantId: string): Promise<Map<string, number>> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("member_branches")
    .select("branch_id, restaurant_members!inner(status, role)")
    .eq("restaurant_id", restaurantId)
    .eq("restaurant_members.status", "active")
    .eq("restaurant_members.role", "staff")
  if (error) throw new Error(`Failed to load branch staff: ${error.message}`)
  const counts = new Map<string, number>()
  for (const row of data ?? []) counts.set(row.branch_id, (counts.get(row.branch_id) ?? 0) + 1)
  return counts
}

export async function getBranches(restaurantId: string): Promise<Branch[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("restaurant_branches")
    .select("id, name, address, city, phone, is_default, is_active")
    .eq("restaurant_id", restaurantId)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true })
  if (error) throw new Error(`Failed to load branches: ${error.message}`)
  return (data ?? []).map((b) => ({
    id: b.id,
    name: b.name,
    address: b.address,
    city: b.city,
    phone: b.phone,
    isDefault: b.is_default,
    isActive: b.is_active,
  }))
}
