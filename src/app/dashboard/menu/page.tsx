import type { Metadata } from "next"
import Link from "next/link"
import { createHash } from "node:crypto"
import { Suspense } from "react"
import { ExternalLinkIcon, PlusIcon } from "lucide-react"
import { LivePreview } from "@/components/dashboard/live-preview"
import { ForbiddenState, NoRestaurantState, PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { AvailabilityBoard } from "@/features/menu/components/availability-board"
import { CategoryDialog } from "@/features/menu/components/category-dialog"
import { MenuEditor } from "@/features/menu/components/menu-editor"
import { getMenuForDashboard } from "@/features/menu/queries"
import { parseSections } from "@/features/public-page/schemas"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getRestaurant } from "@/features/restaurants/queries"
import { PlanLimitNotice } from "@/features/subscriptions/components/plan-limit-notice"
import { getPlanUsage } from "@/features/subscriptions/queries"

export const metadata: Metadata = { title: "Digital menu" }

export default function MenuPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MenuContent />
    </Suspense>
  )
}

async function MenuContent() {
  const access = await getRestaurantAccess(["owner", "manager", "staff"])
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const restaurantId = access.active.restaurant.id
  if (access.active.role === "staff") {
    const menu = await getMenuForDashboard(restaurantId)
    return (
      <>
        <PageHeader
          title="Menu availability"
          description="Mark items sold out when they run out, and back on when they return."
        />
        <AvailabilityBoard restaurantId={restaurantId} categories={menu.categories} />
      </>
    )
  }
  const [menu, restaurant, usage] = await Promise.all([
    getMenuForDashboard(restaurantId),
    getRestaurant(restaurantId),
    getPlanUsage(restaurantId),
  ])
  if (!restaurant) return <ForbiddenState />
  const live = restaurant.status === "active" && restaurant.is_published
  // Reload the preview whenever the menu changes (a save re-renders this page).
  const version = createHash("sha1").update(JSON.stringify(menu)).digest("hex").slice(0, 12)

  return (
    <div className="flex gap-8">
      <div className="min-w-0 flex-1">
        <PageHeader
          title="Digital menu"
          description="Categories and items guests see when they open your menu."
          actions={
            <>
              {live && menu.categories.length ? (
                <Button asChild variant="outline" className="h-11 bg-white">
                  <Link href={`/b/${restaurant.slug}/menu`} target="_blank" rel="noopener">
                    Preview <ExternalLinkIcon aria-hidden />
                  </Link>
                </Button>
              ) : null}
              {menu.categories.length ? (
                <CategoryDialog
                  restaurantId={restaurantId}
                  trigger={
                    <Button className="h-11">
                      <PlusIcon aria-hidden /> Add category
                    </Button>
                  }
                />
              ) : null}
            </>
          }
        />
        <PlanLimitNotice
          kind="menu_items"
          usage={usage?.menu_items}
          canUpgrade={access.active.role === "owner"}
          className="mb-6"
        />
        <MenuEditor restaurantId={restaurantId} menu={menu} currency={restaurant.currency} />
      </div>
      {/* Menu section switched off: guests get no menu page, so show the profile page instead. */}
      <LivePreview
        slug={restaurant.slug}
        live={live}
        version={version}
        page={parseSections(restaurant.section_visibility).menu ? "/menu" : ""}
      />
    </div>
  )
}
