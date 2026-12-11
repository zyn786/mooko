import { createHash } from "node:crypto"
import type { Metadata } from "next"
import { Suspense } from "react"
import { z } from "zod"
import { LivePreview } from "@/components/dashboard/live-preview"
import { ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { SettingsBack } from "@/components/dashboard/settings-back"
import { HoursForm } from "@/features/public-page/components/hours-form"
import { SectionsForm } from "@/features/public-page/components/sections-form"
import { SocialsForm } from "@/features/public-page/components/socials-form"
import { WifiForm } from "@/features/public-page/components/wifi-form"
import { getPageExtras } from "@/features/public-page/dashboard-queries"
import { DAYS, parseOpeningHours } from "@/features/public-page/hours"
import { parseSections, SECTION_KEYS } from "@/features/public-page/schemas"
import { ProfileForm } from "@/features/restaurants/components/profile-form"
import { ProfileSections } from "@/features/restaurants/components/profile-sections"
import { PublishCard } from "@/features/restaurants/components/publish-card"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getBusinessCategories, getRestaurant } from "@/features/restaurants/queries"
import { PROFILE_SECTIONS } from "@/features/restaurants/schemas"
import { ProfileEditorSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Restaurant profile" }

const tabSchema = z.enum(PROFILE_SECTIONS)

export default function ProfilePage({ searchParams }: PageProps<"/dashboard/profile">) {
  return (
    <Suspense fallback={<ProfileEditorSkeleton />}>
      <Profile searchParams={searchParams} />
    </Suspense>
  )
}

async function Profile({ searchParams }: Pick<PageProps<"/dashboard/profile">, "searchParams">) {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  // ?tab= opens that section (phones: that row; wide screens: that tab).
  const picked = tabSchema.safeParse((await searchParams).tab)
  const [restaurant, categories, extras] = await Promise.all([
    getRestaurant(access.active.restaurant.id),
    getBusinessCategories(),
    getPageExtras(access.active.restaurant.id),
  ])
  if (!restaurant) return <ForbiddenState />

  const editable = restaurant.status === "pending" || restaurant.status === "active"
  const live = restaurant.status === "active" && restaurant.is_published

  const hours = parseOpeningHours(restaurant.opening_hours)
  const openDays = DAYS.filter((d) => hours[d]?.length).length
  const sections = parseSections(restaurant.section_visibility)
  const shown = SECTION_KEYS.filter((k) => sections[k]).length
  const socials = Object.values(extras.socials).filter(Boolean).length
  const missing = [restaurant.logo_url, restaurant.cover_url, restaurant.phone, restaurant.address, restaurant.description]
    .filter((v) => !v).length

  return (
    <div className="flex gap-8">
      <div className="min-w-0 flex-1">
        <SettingsBack />
        <PageHeader title="Restaurant profile" description="What guests see when they scan your QR code." />

        {editable ? (
          <>
            <PublishCard
              restaurantId={restaurant.id}
              slug={restaurant.slug}
              published={restaurant.is_published}
              canPublishNow={restaurant.status === "active"}
            />
            <ProfileSections
              initial={picked.success ? picked.data : "details"}
              opened={picked.success}
              status={{
                details: missing ? `${missing} ${missing === 1 ? "field" : "fields"} to fill in` : "All filled in",
                hours: openDays === 0 ? "Not set" : openDays === 7 ? "Open every day" : `Open ${openDays} days a week`,
                wifi: extras.wifi ? `${extras.wifi.ssid}${extras.wifi.isVisible ? "" : " · hidden"}` : "Not set",
                social: socials ? `${socials} ${socials === 1 ? "link" : "links"}` : "None yet",
                sections: `${shown} of ${SECTION_KEYS.length} shown`,
              }}
              panels={{
                details: (
                  <ProfileForm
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
                    }}
                  />
                ),
                hours: <HoursForm restaurantId={restaurant.id} initial={hours} />,
                wifi: <WifiForm restaurantId={restaurant.id} initial={extras.wifi} />,
                social: <SocialsForm restaurantId={restaurant.id} initial={extras.socials} />,
                sections: <SectionsForm restaurantId={restaurant.id} initial={sections} />,
              }}
            />
          </>
        ) : (
          <p className="rounded-xl border bg-white p-6 text-muted-foreground">
            This restaurant is {restaurant.status}. Its profile can&apos;t be edited. Contact Mooko support.
          </p>
        )}
      </div>

      <LivePreview
        slug={restaurant.slug}
        live={live}
        // Changes whenever any tab saves (Wi-Fi and socials live in other tables), so the preview reloads.
        version={createHash("sha1")
          .update(JSON.stringify([restaurant.updated_at, extras]))
          .digest("hex")
          .slice(0, 12)}
      />
    </div>
  )
}
