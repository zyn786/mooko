import type { Metadata } from "next"
import { Suspense } from "react"
import {
  ForbiddenState,
  NoRestaurantState,
  PageHeader,
  PageSkeleton,
} from "@/components/dashboard/page-states"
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

  const [restaurant, categories] = await Promise.all([
    getRestaurant(access.active.restaurant.id),
    getBusinessCategories(),
  ])
  if (!restaurant) return <ForbiddenState />

  const editable = restaurant.status === "pending" || restaurant.status === "active"

  return (
    <>
      <PageHeader title="Restaurant profile" description="This is what guests see when they scan your QR code." />
      {editable ? (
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
      ) : (
        <p className="rounded-xl border bg-white p-6 text-muted-foreground">
          This restaurant is {restaurant.status}. Its profile can&apos;t be edited. Contact Mooko support.
        </p>
      )}
    </>
  )
}
