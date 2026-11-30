import type { Metadata } from "next"
import { Suspense } from "react"
import {
  ForbiddenState,
  NoRestaurantState,
  PageHeader,
  PageSkeleton,
} from "@/components/dashboard/page-states"
import { ViewPublicPage } from "@/components/dashboard/view-public-page"
import { HoursForm } from "@/features/public-page/components/hours-form"
import { SectionsForm } from "@/features/public-page/components/sections-form"
import { SocialsForm } from "@/features/public-page/components/socials-form"
import { WifiForm } from "@/features/public-page/components/wifi-form"
import { getPageExtras } from "@/features/public-page/dashboard-queries"
import { parseOpeningHours } from "@/features/public-page/hours"
import { parseSections } from "@/features/public-page/schemas"
import { ProfileForm } from "@/features/restaurants/components/profile-form"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getBusinessCategories, getRestaurant } from "@/features/restaurants/queries"

export const metadata: Metadata = { title: "Restaurant profile" }

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Profile />
    </Suspense>
  )
}

async function Profile() {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const [restaurant, categories, extras] = await Promise.all([
    getRestaurant(access.active.restaurant.id),
    getBusinessCategories(),
    getPageExtras(access.active.restaurant.id),
  ])
  if (!restaurant) return <ForbiddenState />

  const editable = restaurant.status === "pending" || restaurant.status === "active"
  const live = restaurant.status === "active" && restaurant.is_published

  return (
    <>
      <PageHeader
        title="Restaurant profile"
        description="This is what guests see when they scan your QR code."
        actions={live ? <ViewPublicPage slug={restaurant.slug} /> : null}
      />
      {editable ? (
        <div className="space-y-6">
        <ProfileForm
          canPublishNow={restaurant.status === "active"}
          categories={categories}
          defaults={{
            restaurantId: restaurant.id,
            name: restaurant.name,
            slug: restaurant.slug,
            description: restaurant.description ?? "",
            categoryId: restaurant.category_id ?? "",
            phone: restaurant.phone ?? "",
            email: restaurant.email ?? "",
            website: restaurant.website ?? "",
            address: restaurant.address ?? "",
            city: restaurant.city ?? "",
            googleMapsUrl: restaurant.google_maps_url ?? "",
            googleReviewUrl: restaurant.google_review_url ?? "",
            logoUrl: restaurant.logo_url ?? "",
            coverUrl: restaurant.cover_url ?? "",
            isPublished: restaurant.is_published,
          }}
        />
        <HoursForm restaurantId={restaurant.id} initial={parseOpeningHours(restaurant.opening_hours)} />
        <WifiForm restaurantId={restaurant.id} initial={extras.wifi} />
        <SocialsForm restaurantId={restaurant.id} initial={extras.socials} />
        <SectionsForm restaurantId={restaurant.id} initial={parseSections(restaurant.section_visibility)} />
        </div>
      ) : (
        <p className="rounded-xl border bg-white p-6 text-muted-foreground">
          This restaurant is {restaurant.status}. Its profile can&apos;t be edited. Contact Mooko support.
        </p>
      )}
    </>
  )
}
