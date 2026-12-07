import { getDashboardContext } from "@/features/restaurants/context"
import { createClient } from "@/lib/supabase/server"
import { getUnreadFeedbackCount } from "./nav-badges"
import { AccountMenu, FeedbackBell } from "./top-bar-menus"

/**
 * Desktop top bar (≥1024px): new-feedback bell and account menu. Phones keep the compact header
 * and the bottom tab bar. Reads the session → render in <Suspense>.
 */
export async function DashboardTopBar() {
  const { user, active } = await getDashboardContext()
  const supabase = await createClient()
  const [profile, unread, latest] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    active ? getUnreadFeedbackCount(active.restaurant.id) : Promise.resolve(0),
    active
      ? supabase
          .from("feedback")
          .select("id, overall_rating, message, created_at")
          .eq("restaurant_id", active.restaurant.id)
          .eq("status", "new")
          .order("created_at", { ascending: false })
          .limit(5)
      : Promise.resolve({ data: [] }),
  ])

  return (
    <div className="hidden h-16 items-center justify-end gap-2 border-b bg-background px-8 lg:flex print:hidden">
      {active ? (
        <FeedbackBell
          unread={unread}
          timeZone={active.restaurant.timezone}
          items={(latest.data ?? []).map((f) => ({
            id: f.id,
            rating: f.overall_rating,
            message: f.message,
            createdAt: f.created_at,
          }))}
        />
      ) : null}
      <AccountMenu name={profile.data?.full_name ?? null} email={user.email} />
    </div>
  )
}

export function DashboardTopBarSkeleton() {
  return <div className="hidden h-16 border-b lg:block" />
}
