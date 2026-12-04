import Image from "next/image"
import Link from "next/link"
import { LogOutIcon, ShieldCheckIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { SignOutButton } from "@/components/pwa/sign-out-button"
import { getDashboardContext } from "@/features/restaurants/context"
import { createClient } from "@/lib/supabase/server"
import { AccountMenu } from "./account-menu"
import { MobileNav } from "./mobile-nav"
import { navForRole } from "./nav-config"
import { NavLinks } from "./nav-links"
import { RestaurantSwitcher } from "./restaurant-switcher"
import { MoreTabButton, TabBar } from "./tab-bar"

/**
 * Navigation by breakpoint (Phase 3):
 * - below 768px: compact top bar + bottom tab bar ("More" opens the full menu);
 * - 768–1023px: icon-only sidebar (72px) + top bar (switcher, account menu);
 * - 1024px and up: full 240px sidebar + the same top bar.
 * Reads the session → render inside <Suspense>.
 */
export async function DashboardChrome() {
  const { user, isAdmin, restaurants, active } = await getDashboardContext()
  const groups = navForRole(active?.role ?? null)
  const badges = active ? await getNavBadges(active.restaurant.id) : {}
  const options = restaurants.map((r) => ({
    id: r.restaurant.id,
    name: r.restaurant.name,
    role: r.role,
    logoUrl: r.restaurant.logoUrl,
  }))

  const switcher = active ? <RestaurantSwitcher options={options} activeId={active.restaurant.id} /> : null
  const footer = (
    <div className="space-y-1">
      {isAdmin ? (
        <Button asChild variant="ghost" className="min-h-11 w-full justify-start">
          <Link href="/super-admin">
            <ShieldCheckIcon aria-hidden />
            Super Admin
          </Link>
        </Button>
      ) : null}
      <p className="truncate px-3 py-1 text-xs text-muted-foreground" title={user.email ?? undefined}>
        {user.email}
      </p>
      <SignOutButton className="min-h-11 w-full justify-start">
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

  return (
    <>
      {/* Phones: compact top bar. */}
      <header className="safe-pt sticky top-0 z-30 border-b border-black/5 bg-background/80 backdrop-blur-xl backdrop-saturate-150 md:hidden print:hidden">
        <div className="safe-px flex h-14 items-center justify-between gap-2">
          <Link href="/dashboard" aria-label="Dashboard home" className="pressable relative hit-target">
            <Logo />
          </Link>
          {active ? (
            <span className="max-w-[55%] truncate text-sm font-semibold text-muted-foreground">{active.restaurant.name}</span>
          ) : (
            <MobileNav groups={groups} badges={badges} header={navHeader} footer={footer} />
          )}
        </div>
      </header>
      {active ? (
        <TabBar
          groups={groups}
          badges={badges}
          more={<MobileNav groups={groups} badges={badges} header={navHeader} footer={footer} trigger={<MoreTabButton />} />}
        />
      ) : null}

      {/* Tablet: icon rail. Desktop: full sidebar. */}
      <aside className="sticky top-0 hidden h-dvh w-[4.5rem] shrink-0 flex-col border-r border-black/5 bg-white/70 backdrop-blur-xl md:flex lg:w-60 print:hidden">
        <div className="flex h-16 items-center px-3 lg:px-4">
          <Link href="/dashboard" aria-label="Dashboard home" className="pressable relative hit-target mx-auto lg:mx-0">
            <Image src="/icons/icon-192.png" alt="" width={36} height={36} className="size-9 rounded-xl lg:hidden" />
            <Logo className="hidden lg:block" />
          </Link>
        </div>
        {/* Only scrolls on very short windows; no second visible scrollbar next to the page one. */}
        <div className="no-scrollbar flex-1 overflow-y-auto overscroll-contain px-3 py-4">
          <NavLinks groups={groups} badges={badges} collapsible />
        </div>
      </aside>
    </>
  )
}

/** Tablet and desktop top bar: restaurant switcher and account menu. */
export async function DashboardTopBar() {
  const { user, isAdmin, restaurants, active } = await getDashboardContext()
  const options = restaurants.map((r) => ({
    id: r.restaurant.id,
    name: r.restaurant.name,
    role: r.role,
    logoUrl: r.restaurant.logoUrl,
  }))
  return (
    <header className="sticky top-0 z-30 hidden h-16 border-b border-black/5 bg-background/80 backdrop-blur-xl backdrop-saturate-150 md:block print:hidden">
      <div className="safe-px mx-auto flex h-full max-w-7xl items-center justify-between gap-4">
        <div className="w-64 max-w-[60%]">
          {active ? <RestaurantSwitcher options={options} activeId={active.restaurant.id} /> : null}
        </div>
        <AccountMenu email={user.email ?? ""} isAdmin={isAdmin} canSettings={active ? active.role !== "staff" : false} />
      </div>
    </header>
  )
}

/** Unread counts for the sidebar (RLS-scoped). */
async function getNavBadges(restaurantId: string) {
  const supabase = await createClient()
  const { count } = await supabase
    .from("feedback")
    .select("id", { count: "exact", head: true })
    .eq("restaurant_id", restaurantId)
    .eq("status", "new")
  return { feedback: count ?? 0 }
}

export function DashboardChromeSkeleton() {
  return (
    <>
      <div className="h-14 border-b bg-white md:hidden" />
      <div className="hidden h-dvh w-[4.5rem] shrink-0 space-y-4 border-r bg-sidebar p-3 md:block lg:w-60 lg:p-4">
        <Skeleton className="h-9 w-9 lg:w-24" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    </>
  )
}

export function DashboardTopBarSkeleton() {
  return <div className="hidden h-16 border-b md:block" />
}
