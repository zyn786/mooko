import type { Metadata } from "next"
import { createHash } from "node:crypto"
import { Suspense } from "react"
import { ForbiddenState, NoRestaurantState, PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { appUrl } from "@/config/env"
import { AvailabilityBoard } from "@/features/menu/components/availability-board"
import { MenuBuilder } from "@/features/menu/components/builder/menu-builder"
import { getMenuForDashboard } from "@/features/menu/queries"
import { parseSections } from "@/features/public-page/schemas"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getRestaurant } from "@/features/restaurants/queries"
import { getPlanUsage } from "@/features/subscriptions/queries"
import { qrSvgDataUrl } from "@/lib/qr"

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
  const url = `${appUrl}/b/${restaurant.slug}`

  return (
    <MenuBuilder
      restaurantId={restaurantId}
      categories={menu.categories}
      currency={restaurant.currency}
      usage={usage?.menu_items}
      canUpgrade={access.active.role === "owner"}
      preview={{
        slug: restaurant.slug,
        live,
        // Menu section switched off: guests get no menu page, so the phone shows the profile page.
        menuPage: parseSections(restaurant.section_visibility).menu,
        version,
        url,
        qr: live ? await qrSvgDataUrl(url) : null,
      }}
    />
  )
}