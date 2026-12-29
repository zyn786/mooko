import { createHash } from "node:crypto"
import type { Metadata } from "next"
import { Suspense } from "react"
import { PlusIcon } from "lucide-react"
import { LivePreview } from "@/components/dashboard/live-preview"
import { ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { SettingsBack } from "@/components/dashboard/settings-back"
import { Button } from "@/components/ui/button"
import { BranchDialog } from "@/features/branches/components/branch-dialog"
import { BranchList } from "@/features/branches/components/branch-list"
import { getBranchStaffCounts, getBranches } from "@/features/branches/queries"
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
import { profileTab } from "@/features/restaurants/schemas"
import { TimeZoneForm } from "@/features/settings/components/time-zone-form"
import { PlanLimitNotice } from "@/features/subscriptions/components/plan-limit-notice"
import { getPlanUsage } from "@/features/subscriptions/queries"
import { ProfileEditorSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Restaurant profile" }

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
  const picked = profileTab((await searchParams).tab)
  const restaurantId = access.active.restaurant.id
  const [restaurant, categories, extras, branches, staff, usage] = await Promise.all([
    getRestaurant(restaurantId),
    getBusinessCategories(),
    getPageExtras(restaurantId),
    getBranches(restaurantId),
    getBranchStaffCounts(restaurantId),
    getPlanUsage(restaurantId),
  ])
  if (!restaurant) return <ForbiddenState />
  const zones = Intl.supportedValuesOf("timeZone")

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
      {/* Bottom room so the sticky save bar never covers the last field (phones: plus the tab bar). */}
      <div className="min-w-0 flex-1 pb-24 lg:pb-10">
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
              initial={picked ?? "details"}
              opened={picked !== null}
              status={{
                details: missing ? `${missing} ${missing === 1 ? "field" : "fields"} to fill in` : "All filled in",
                socials: socials ? `${socials} ${socials === 1 ? "link" : "links"}` : "No links yet",
                hours: openDays === 0 ? "Not set" : openDays === 7 ? "Open every day" : `Open ${openDays} days a week`,
                wifi: extras.wifi ? `${extras.wifi.ssid}${extras.wifi.isVisible ? "" : " · hidden"}` : "Not set",
                locations: branches.length === 1 ? "1 branch" : `${branches.length} branches`,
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
                socials: <SocialsForm restaurantId={restaurant.id} initial={extras.socials} />,
                hours: (
                  <div className="space-y-6">
                    <HoursForm restaurantId={restaurant.id} initial={hours} />
                    <TimeZoneForm
                      restaurantId={restaurant.id}
                      timezone={restaurant.timezone}
                      zones={zones.includes(restaurant.timezone) ? zones : [restaurant.timezone, ...zones]}
                    />
                  </div>
                ),
                wifi: <WifiForm restaurantId={restaurant.id} initial={extras.wifi} />,
                locations: (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="min-w-0 flex-1 text-sm text-muted-foreground">Each branch of your restaurant.</p>
                      <BranchDialog
                        restaurantId={restaurant.id}
                        trigger={
                          <Button className="h-11">
                            <PlusIcon aria-hidden />
                            Add branch
                          </Button>
                        }
                      />
                    </div>
                    <PlanLimitNotice
                      kind="branches"
                      usage={usage?.branches}
                      canUpgrade={access.active.role === "owner"}
                    />
                    <BranchList
                      restaurantId={restaurant.id}
                      branches={branches.map((b) => ({ ...b, staffCount: staff.get(b.id) ?? 0 }))}
                    />
                  </div>
                ),
                sections: (
                  <SectionsForm restaurantId={restaurant.id} initial={sections} />
                ),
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
        status={restaurant.status}
        published={restaurant.is_published}
      />
    </div>
  )
}
