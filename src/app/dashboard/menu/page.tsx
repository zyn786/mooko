import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ExternalLinkIcon, PlusIcon } from "lucide-react"
import {
  ForbiddenState,
  NoRestaurantState,
  PageHeader,
  PageSkeleton,
} from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { CategoryDialog } from "@/features/menu/components/category-dialog"
import { MenuEditor } from "@/features/menu/components/menu-editor"
import { getMenuForDashboard } from "@/features/menu/queries"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getRestaurant } from "@/features/restaurants/queries"

export const metadata: Metadata = { title: "Digital menu" }

export default function MenuPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MenuContent />
    </Suspense>
  )
}

async function MenuContent() {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const restaurantId = access.active.restaurant.id
  const [menu, restaurant] = await Promise.all([getMenuForDashboard(restaurantId), getRestaurant(restaurantId)])
  if (!restaurant) return <ForbiddenState />
  const live = restaurant.status === "active" && restaurant.is_published

  return (
    <>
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
      <MenuEditor restaurantId={restaurantId} menu={menu} currency={restaurant.currency} />
    </>
  )
}
