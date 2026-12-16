import "server-only"
import { createClient } from "@/lib/supabase/server"
import type { Database } from "@/types/database"

export type TeamMember = {
  id: string
  userId: string | null
  name: string | null
  email: string | null
  role: Database["public"]["Enums"]["member_role"]
  status: Database["public"]["Enums"]["member_status"]
  activatedAt: string | null
  inviteExpiresAt: string | null
  /** Staff only: assigned branch ids (empty = all branches). */
  branchIds: string[]
}

export async function getTeam(restaurantId: string): Promise<TeamMember[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("restaurant_members")
    .select(
      "id, user_id, invited_email, role, status, activated_at, invite_expires_at, profile:profiles!restaurant_members_user_id_fkey(full_name, email), branches:member_branches(branch_id)",
    )
    .eq("restaurant_id", restaurantId)
    // Counter staff (V2, name + PIN, no email) are listed separately on the Team page.
    .neq("role", "pin_staff")
    .order("created_at", { ascending: true })
  if (error) throw new Error(`Failed to load team: ${error.message}`)

  const roleOrder = { owner: 0, manager: 1, staff: 2, pin_staff: 3 } as const
  return (data ?? [])
    .map((m) => ({
      id: m.id,
      userId: m.user_id,
      name: m.profile?.full_name ?? null,
      email: m.profile?.email ?? m.invited_email,
      role: m.role,
      status: m.status,
      activatedAt: m.activated_at,
      inviteExpiresAt: m.invite_expires_at,
      branchIds: (m.branches ?? []).map((b) => b.branch_id),
    }))
    .sort((a, b) => roleOrder[a.role] - roleOrder[b.role])
}
