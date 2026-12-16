import type { Metadata } from "next"
import { Suspense } from "react"
import { ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { SettingsBack } from "@/components/dashboard/settings-back"
import { optionalServerEnv } from "@/config/server-env"
import { getCachedOffer } from "@/features/loyalty/queries"
import { GuestMessages, type GuestMessage } from "@/features/notifications/components/guest-messages"
import { WeeklyDigestSwitch } from "@/features/notifications/components/weekly-digest-switch"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getRestaurant } from "@/features/restaurants/queries"
import { RestaurantSettingsForm } from "@/features/settings/components/restaurant-settings-form"
import { parseNotificationPrefs } from "@/features/settings/schemas"
import { isAnalyticsEnabled } from "@/lib/engines/analytics"
import { getGuestRules, getMyNotificationPrefs, isNotificationsEnabled, renderTemplate } from "@/lib/engines/notification"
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
  const notify = isNotificationsEnabled()
  const [guest, prefs] = await Promise.all([
    notify ? guestMessages(restaurant.id, restaurant.name) : null,
    // Owners only (the RPC returns null for managers).
    notify && isAnalyticsEnabled() && access.active.role === "owner" ? getMyNotificationPrefs(restaurant.id) : null,
  ])
  const emailConfigured = Boolean(optionalServerEnv("RESEND_API_KEY"))
  return (
    <div className="space-y-6">
      {prefs ? <WeeklyDigestSwitch restaurantId={restaurant.id} enabled={prefs.weeklyDigest} emailConfigured={emailConfigured} /> : null}
      {guest?.length ? <GuestMessages restaurantId={restaurant.id} messages={guest} /> : null}
      <RestaurantSettingsForm
      restaurantId={restaurant.id}
      timezone={restaurant.timezone}
      currency={restaurant.currency}
      country={restaurant.country}
      notifications={parseNotificationPrefs(settings?.notification_prefs)}
      emailConfigured={emailConfigured}
      zones={zones.includes(restaurant.timezone) ? zones : [restaurant.timezone, ...zones]}
      />
    </div>
  )
}

const LABELS: Record<string, { name: string; when: string }> = {
  stamp_earned: { name: "Stamp added", when: "Each time staff add a stamp." },
  stamp_one_left: { name: "One stamp to go", when: "Instead of \"Stamp added\" when one more stamp fills the card." },
  reward_ready: { name: "Reward ready", when: "When a full card or the welcome perk gives a reward." },
  birthday_treat: { name: "Birthday treat", when: "When the birthday perk gives a reward." },
}

/** The rules with what a guest would see, filled from this restaurant's card where it has one. */
async function guestMessages(restaurantId: string, name: string): Promise<GuestMessage[]> {
  const [rules, offer] = await Promise.all([getGuestRules(restaurantId), getCachedOffer(restaurantId)])
  const required = offer?.stampsRequired ?? 8
  const birthday = offer?.perks.find((p) => p.kind === "perk_birthday")?.rewardLabel
  return rules
    .filter((r) => LABELS[r.ruleKey])
    .map((r) => {
      const reward = r.ruleKey === "birthday_treat" ? (birthday ?? "your birthday treat") : (offer?.rewardLabel ?? "your reward")
      const vars = { restaurant: name, stamps: required - 2, required, left: 2, reward }
      return {
        ruleKey: r.ruleKey,
        name: LABELS[r.ruleKey].name,
        when: LABELS[r.ruleKey].when,
        engagement: r.class === "engagement",
        enabled: r.enabled,
        preview: { title: renderTemplate(r.title, vars), body: renderTemplate(r.body, vars) },
      }
    })
}
