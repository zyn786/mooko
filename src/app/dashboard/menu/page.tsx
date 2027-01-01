import type { Metadata } from "next"
import { createHash } from "node:crypto"
import { Suspense } from "react"
import { ExternalLinkIcon } from "lucide-react"
import { LivePreview } from "@/components/dashboard/live-preview"
import { ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { AvailabilityBoard } from "@/features/menu/components/availability-board"
import { MenuEditor } from "@/features/menu/components/menu-editor"
import { MenuScanDialog } from "@/features/menu-import/components/menu-scan-dialog"
import { isMenuImportConfigured } from "@/lib/menu-import"
import { getMenuForDashboard } from "@/features/menu/queries"
import { parseSections } from "@/features/public-page/schemas"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getRestaurant } from "@/features/restaurants/queries"
import { PlanLimitNotice } from "@/features/subscriptions/components/plan-limit-notice"
import { getPlanUsage } from "@/features/subscriptions/queries"
import { MenuEditorSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Menu" }

export default function MenuPage() {
  return (
    <Suspense fallback={<MenuEditorSkeleton />}>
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
  const menuSectionOn = parseSections(restaurant.section_visibility).menu
  // Reload the preview whenever the menu changes (a save re-renders this page).
  const version = createHash("sha1").update(JSON.stringify(menu)).digest("hex").slice(0, 12)

  const empty = menu.categories.length === 0
  // Scan a printed menu (shown only when the AI key is configured).
  const scan = isMenuImportConfigured() ? (
    <MenuScanDialog
      restaurantId={restaurantId}
      currency={restaurant.currency}
      existing={menu.categories.map((c) => ({ name: c.name, items: c.items.map((i) => i.name) }))}
      primary={empty}
    />
  ) : null

  return (
    <div className="flex gap-8">
      <div className="min-w-0 flex-1">
        {/* The editor renders the page header: its "Add item" adds to the category on screen. */}
        <MenuEditor
          restaurantId={restaurantId}
          menu={menu}
          currency={restaurant.currency}
          headerActions={
            <>
              {empty ? null : scan}
              {/* The guest menu only exists once the page is public and the menu section is on. */}
              {live && menuSectionOn && menu.categories.length ? (
              // Phones: icon only (the label stays for screen readers); 44px tap area.
              <Button
                asChild
                variant="outline"
                className="relative hit-target h-12 bg-white max-sm:size-10 max-sm:rounded-xl max-sm:px-0 lg:h-11"
              >
                <a href={`/b/${restaurant.slug}/menu`} target="_blank" rel="noopener" title="View as guest">
                  <ExternalLinkIcon aria-hidden /> <span className="max-sm:sr-only">View as guest</span>
                </a>
              </Button>
              ) : null}
            </>
          }
          startAction={empty ? scan : null}
          notice={
            <PlanLimitNotice
              kind="menu_items"
              usage={usage?.menu_items}
              canUpgrade={access.active.role === "owner"}
              className="mb-6"
            />
          }
        />
      </div>
      {/* Menu section switched off: guests get no menu page, so show the profile page instead. */}
      <LivePreview
        slug={restaurant.slug}
        live={live}
        version={version}
        status={restaurant.status}
        published={restaurant.is_published}
        page={menuSectionOn ? "/menu" : ""}
      />
    </div>
  )
}
