import { createHash } from "node:crypto"
import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ClockIcon, LayoutListIcon, Share2Icon, StoreIcon, WifiIcon, type LucideIcon } from "lucide-react"
import { z } from "zod"
import { cn } from "cn"
import { LivePreview, LivePreviewButton } from "@/components/dashboard/live-preview"
import { ForbiddenState, NoRestaurantState, PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { SettingsBack } from "@/components/dashboard/settings-back"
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

const TABS: { key: string; label: string; hint: string; icon: LucideIcon }[] = [
  { key: "details", label: "Details", hint: "Name, photos, contact and publishing", icon: StoreIcon },
  { key: "hours", label: "Hours", hint: "When you're open", icon: ClockIcon },
  { key: "wifi", label: "Wi-Fi", hint: "Guest network and password", icon: WifiIcon },
  { key: "social", label: "Social", hint: "Instagram, Facebook and more", icon: Share2Icon },
  { key: "sections", label: "Page sections", hint: "What guests see on your page", icon: LayoutListIcon },
]
const tabSchema = z.enum(["details", "hours", "wifi", "social", "sections"]).catch("details")

export default function ProfilePage({ searchParams }: PageProps<"/dashboard/profile">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Profile searchParams={searchParams} />
    </Suspense>
  )
}

async function Profile({ searchParams }: Pick<PageProps<"/dashboard/profile">, "searchParams">) {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const tab = tabSchema.parse((await searchParams).tab)
  const [restaurant, categories, extras] = await Promise.all([
    getRestaurant(access.active.restaurant.id),
    getBusinessCategories(),
    getPageExtras(access.active.restaurant.id),
  ])
  if (!restaurant) return <ForbiddenState />

  const editable = restaurant.status === "pending" || restaurant.status === "active"
  const live = restaurant.status === "active" && restaurant.is_published
  const current = TABS.find((t) => t.key === tab)!
  // Changes whenever any tab saves (Wi-Fi and socials live in other tables), so the preview reloads.
  const previewVersion = createHash("sha1")
    .update(JSON.stringify([restaurant.updated_at, extras]))
    .digest("hex")
    .slice(0, 12)

  return (
    <div className="flex gap-8">
      <div className="min-w-0 flex-1">
        <SettingsBack />
        <PageHeader
          title="Restaurant profile"
          description="What guests see when they scan your QR code."
          actions={
            live ? (
              <>
                <LivePreviewButton slug={restaurant.slug} live={live} version={previewVersion} />
                <ViewPublicPage slug={restaurant.slug} />
              </>
            ) : null
          }
        />

        {editable ? (
          <>
            <nav
              aria-label="Profile sections"
              className="rise no-scrollbar sticky top-14 z-20 -mx-4 mb-6 flex gap-1.5 overflow-x-auto bg-background/85 px-4 py-2 backdrop-blur-xl md:top-16 lg:static lg:top-0 lg:mx-0 lg:bg-transparent lg:px-0 lg:backdrop-blur-none [--i:1]"
            >
              {TABS.map(({ key, label, icon: Icon }) => (
                <Link
                  key={key}
                  href={key === "details" ? "/dashboard/profile" : `/dashboard/profile?tab=${key}`}
                  scroll={false}
                  aria-current={tab === key ? "page" : undefined}
                  className={cn(
                    "pressable inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold",
                    tab === key
                      ? "bg-brand-black text-white shadow-sm"
                      : "bg-white text-muted-foreground ring-1 ring-black/[0.06] hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {label}
                </Link>
              ))}
            </nav>

            <p className="sr-only" aria-live="polite">
              {current.label}: {current.hint}
            </p>

            {/* key: replay the entrance when switching tabs */}
            <div key={tab} className="rise max-w-3xl">
              {tab === "details" ? (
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
              ) : null}
              {tab === "hours" ? (
                <HoursForm restaurantId={restaurant.id} initial={parseOpeningHours(restaurant.opening_hours)} />
              ) : null}
              {tab === "wifi" ? <WifiForm restaurantId={restaurant.id} initial={extras.wifi} /> : null}
              {tab === "social" ? <SocialsForm restaurantId={restaurant.id} initial={extras.socials} /> : null}
              {tab === "sections" ? (
                <SectionsForm restaurantId={restaurant.id} initial={parseSections(restaurant.section_visibility)} />
              ) : null}
            </div>
          </>
        ) : (
          <p className="rounded-xl border bg-white p-6 text-muted-foreground">
            This restaurant is {restaurant.status}. Its profile can&apos;t be edited. Contact Mooko support.
          </p>
        )}
      </div>

      <LivePreview slug={restaurant.slug} live={live} version={previewVersion} />
    </div>
  )
}
