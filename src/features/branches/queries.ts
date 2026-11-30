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
