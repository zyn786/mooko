import type { Metadata } from "next"
import { Suspense } from "react"
import { ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { SettingsBack } from "@/components/dashboard/settings-back"
import { optionalServerEnv } from "@/config/server-env"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getRestaurant } from "@/features/restaurants/queries"
import { RestaurantSettingsForm } from "@/features/settings/components/restaurant-settings-form"
import { parseNotificationPrefs } from "@/features/settings/schemas"
import { createClient } from "@/lib/supabase/server"
import { NotificationsSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Notifications & region" }

export default function NotificationsPage() {
  return (
    <>
      <SettingsBack />
      <PageHeader title="Notifications & region" description="Time zone, and when we email you about feedback." />
      <Suspense fallback={<NotificationsSkeleton />}>
        <Content />
      </Suspense>
    </>
  )
}

async function Content() {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const supabase = await createClient()
  const [restaurant, { data: settings }] = await Promise.all([
    getRestaurant(access.active.restaurant.id),
    supabase
      .from("restaurant_settings")
      .select("notification_prefs")
      .eq("restaurant_id", access.active.restaurant.id)
      .maybeSingle(),
  ])
  if (!restaurant) return <ForbiddenState />

  const zones = Intl.supportedValuesOf("timeZone")
  return (
    <RestaurantSettingsForm
      restaurantId={restaurant.id}
      timezone={restaurant.timezone}
      currency={restaurant.currency}
      country={restaurant.country}
      notifications={parseNotificationPrefs(settings?.notification_prefs)}
      emailConfigured={Boolean(optionalServerEnv("RESEND_API_KEY"))}
      zones={zones.includes(restaurant.timezone) ? zones : [restaurant.timezone, ...zones]}
    />
  )
}
