import Link from "next/link"
import { LogOutIcon, ShieldCheckIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { SignOutButton } from "@/components/pwa/sign-out-button"
import { getDashboardContext } from "@/features/restaurants/context"
import { isLoyaltyEnabled } from "@/lib/engines/loyalty"
import { isBroadcastsEnabled } from "@/lib/engines/notification"
import { isOrdersEnabled, newOrderCounts } from "@/lib/engines/order"
import { LiveOrders } from "./live-orders"
import { MobileNav } from "./mobile-nav"
import { getUnreadFeedbackCount } from "./nav-badges"
import { navForRole } from "./nav-config"
import { NavLinks } from "./nav-links"
import { RestaurantSwitcher } from "./restaurant-switcher"
import { MoreTabButton, TabBar } from "./tab-bar"

/** Sidebar (desktop) + top bar with drawer (mobile). Reads the session → render in <Suspense>. */
export async function DashboardChrome() {
  const { user, isAdmin, restaurants, active } = await getDashboardContext()
  const groups = navForRole(active?.role ?? null, {
    loyalty: isLoyaltyEnabled(),
    orders: isOrdersEnabled(),
    broadcasts: isBroadcastsEnabled(),
  })
  const showsOrders = groups.some((g) => g.items.some((i) => i.badge === "orders"))
  const [feedback, newOrders] = active
    ? await Promise.all([
        getUnreadFeedbackCount(active.restaurant.id),
        // The badge is a hint: if it can't be read, the pages still open.
        showsOrders ? newOrderCounts(active.restaurant.id).catch(() => ({})) : null,
      ])
    : [0, null]
  const badges = { feedback }
  const options = restaurants.map((r) => ({
    id: r.restaurant.id,
    name: r.restaurant.name,
    role: r.role,
    logoUrl: r.restaurant.logoUrl,
  }))

  const switcher = active ? <RestaurantSwitcher options={options} activeId={active.restaurant.id} /> : null
  const adminLink = isAdmin ? (
    <Button asChild variant="ghost" className="h-11 w-full justify-start">
      <Link href="/super-admin">
        <ShieldCheckIcon aria-hidden />
        Super Admin
      </Link>
    </Button>
  ) : null
  // Phones/tablets: account + sign-out live in the menu sheet. Desktop: in the top-bar account menu.
  const footer = (
    <div className="space-y-1">
      {adminLink}
      <p className="truncate px-3 py-1 text-xs text-muted-foreground" title={user.email ?? undefined}>
        {user.email}
      </p>
      <SignOutButton className="h-11 w-full justify-start">
        <LogOutIcon aria-hidden />
        Sign out
      </SignOutButton>
    </div>
  )

  const navHeader = (
    <div className="space-y-3">
      <Logo />
      {switcher}
    </div>
  )

  const chrome = (
    <>
      {/* Phones/tablets: iOS-style bar with the restaurant (switcher) on the left and a static
          Mooko logo on the right. */}
      <header className="safe-pt sticky top-0 z-30 border-b border-border print:hidden bg-background lg:hidden">
        <div className="safe-px flex h-13 items-center justify-between gap-2">
          {active ? (
            <>
              <RestaurantSwitcher options={options} activeId={active.restaurant.id} variant="bar" />
              <Link href="/dashboard" aria-label="Dashboard home" className="pressable relative hit-target shrink-0">
                <Logo still className="text-lg" />
              </Link>
            </>
          ) : (
            <>
              <Link href="/dashboard" aria-label="Dashboard home" className="pressable relative hit-target">
                <Logo still />
              </Link>
              <MobileNav groups={groups} badges={badges} header={navHeader} footer={footer} />
            </>
          )}
        </div>
      </header>
      {active ? (
        <TabBar
          groups={groups}
          badges={badges}
          more={
            <MobileNav
              variant="sheet"
              groups={groups}
              badges={badges}
              header={switcher}
              footer={footer}
              trigger={<MoreTabButton />}
            />
          }
        />
      ) : null}

      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col print:hidden border-r border-border bg-white lg:flex">
        <div className="space-y-4 p-4">
          <Link href="/dashboard" aria-label="Dashboard home" className="relative hit-target inline-flex px-1">
            <Logo />
          </Link>
          {switcher}
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <NavLinks groups={groups} badges={badges} />
        </div>
        {adminLink ? <div className="border-t p-3">{adminLink}</div> : null}
      </aside>
    </>
  )
  if (!active || !newOrders) return chrome
  const waiting = Object.values<number>(newOrders).reduce((sum, n) => sum + n, 0)
  return (
    <LiveOrders key={active.restaurant.id} restaurantId={active.restaurant.id} initial={waiting}>
      {chrome}
    </LiveOrders>
  )
}

export function DashboardChromeSkeleton() {
  return (
    <>
      <div className="h-13 border-b bg-white lg:hidden" />
      <div className="hidden h-dvh w-64 shrink-0 space-y-4 border-r bg-sidebar p-4 lg:block">
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    </>
  )
}
