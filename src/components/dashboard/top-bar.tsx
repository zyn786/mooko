import Link from "next/link"
import { cn } from "cn"
import { getDashboardContext } from "@/features/restaurants/context"
import { getRestaurant } from "@/features/restaurants/queries"
import { getBillingData } from "@/features/subscriptions/queries"
import { getEntitlement } from "@/lib/subscriptions/entitlement"
import { createClient } from "@/lib/supabase/server"
import { getUnreadFeedbackCount } from "./nav-badges"
import { AccountMenu, FeedbackBell } from "./top-bar-menus"
import { nextNote, pageNote, type TopBarNote } from "./top-bar-status"

/**
 * Desktop top bar (≥1024px), pinned to the top while the page scrolls: on the left the page's
 * status and the one thing to do next (payment review, trial days left, next setup step); on the
 * right the new-feedback bell and account menu. Phones keep the compact header and the bottom tab
 * bar. Reads the session → render in <Suspense>.
 */
export async function DashboardTopBar() {
  const { user, active } = await getDashboardContext()
  const supabase = await createClient()
  const restaurantId = active?.restaurant.id
  const canManage = active ? active.role === "owner" || active.role === "manager" : false
  const [profile, unread, latest, restaurant, entitlement, billing] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    restaurantId ? getUnreadFeedbackCount(restaurantId) : Promise.resolve(0),
    restaurantId
      ? supabase
          .from("feedback")
          .select("id, overall_rating, message, created_at")
          .eq("restaurant_id", restaurantId)
          .eq("status", "new")
          .order("created_at", { ascending: false })
          .limit(5)
      : Promise.resolve({ data: [] }),
    restaurantId ? getRestaurant(restaurantId) : Promise.resolve(null),
    restaurantId ? getEntitlement(restaurantId) : Promise.resolve(null),
    // Billing is the owner's (same as the billing page).
    restaurantId && active?.role === "owner" ? getBillingData(restaurantId).catch(() => null) : Promise.resolve(null),
  ])

  const notes = restaurant
    ? [pageNote(restaurant, entitlement === "active", canManage), nextNote(restaurant, billing, canManage)].filter(
        (n): n is TopBarNote => n !== null,
      )
    : []

  return (
    <div className="sticky top-0 z-30 hidden h-16 items-center gap-2 border-b bg-background px-8 lg:flex print:hidden">
      <ul aria-label="Status" className="flex min-w-0 flex-1 items-center gap-2">
        {notes.map((note) => (
          <li key={note.label} className="min-w-0">
            <Note note={note} />
          </li>
        ))}
      </ul>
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

const DOT: Record<TopBarNote["tone"], string> = {
  live: "bg-success",
  warn: "bg-warning",
  danger: "bg-destructive",
  info: "bg-brand-black",
  neutral: "bg-muted-foreground",
}

function Note({ note }: { note: TopBarNote }) {
  const body = (
    <>
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", DOT[note.tone])} />
      <span className="truncate">{note.label}</span>
    </>
  )
  const base = "inline-flex h-9 max-w-full items-center gap-2 rounded-full border bg-white px-3.5 text-sm font-medium"
  if (!note.href) return <span className={base}>{body}</span>
  const linkClass = cn(
    base,
    "pressable relative hit-target transition-colors hover:border-brand-black/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  )
  return note.external ? (
    <a href={note.href} target="_blank" rel="noopener" className={linkClass} title="Open your guest page in a new tab">
      {body}
    </a>
  ) : (
    <Link href={note.href} className={linkClass}>
      {body}
    </Link>
  )
}

export function DashboardTopBarSkeleton() {
  return <div className="hidden h-16 border-b lg:block" />
}
