import "server-only"
import { cache } from "react"
import { createClient } from "@/lib/supabase/server"

/** New (unread) feedback for the nav badge and the top-bar bell; one query per request (RLS-scoped). */
export const getUnreadFeedbackCount = cache(async (restaurantId: string): Promise<number> => {
  const supabase = await createClient()
  const { count } = await supabase
    .from("feedback")
    .select("id", { count: "exact", head: true })
    .eq("restaurant_id", restaurantId)
    .eq("status", "new")
  return count ?? 0
})
