import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ChevronRightIcon, ScanLineIcon } from "lucide-react"
import { ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { TeamListSkeleton } from "@/components/dashboard/page-skeletons"
import type { TabItem } from "@/components/ui/tabs"
import { getBranches } from "@/features/branches/queries"
import { BroadcastsPanel } from "@/features/broadcasts/components/broadcasts-panel"
import { LoyaltyResults } from "@/features/loyalty/components/loyalty-results"
import { LoyaltyTabs } from "@/features/loyalty/components/loyalty-tabs"
import { PerkForm } from "@/features/loyalty/components/perk-form"
import { StampCardForm } from "@/features/loyalty/components/stamp-card-form"
import { getCachedOffer } from "@/features/loyalty/queries"
import { GuestMessages, type GuestMessage } from "@/features/notifications/components/guest-messages"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { isAnalyticsEnabled } from "@/lib/engines/analytics"
import { getPrograms, isLoyaltyEnabled } from "@/lib/engines/loyalty"
import { getGuestRules, isBroadcastsEnabled, isNotificationsEnabled, renderTemplate } from "@/lib/engines/notification"

export const metadata: Metadata = { title: "Loyalty" }

export default function LoyaltyPage() {
  if (!isLoyaltyEnabled()) notFound()
  return (
    <>
      <PageHeader
        title="Loyalty"
        description="A stamp card guests keep on their phone, treats, the messages guests get, and how it's going."
      />
      <Suspense fallback={<TeamListSkeleton />}>
        <Content />
      </Suspense>
    </>
  )
}

async function Content() {
  const access = await getRestaurantAccess(["owner", "manager"])
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />
  const restaurantId = access.active.restaurant.id
  const [programs, branches, messages] = await Promise.all([
    getPrograms(restaurantId),
    getBranches(restaurantId),
    isNotificationsEnabled() ? guestMessages(restaurantId, access.active.restaurant.name) : null,
  ])
  const card = programs.find((p) => p.kind === "stamp_card")
  const birthday = programs.find((p) => p.kind === "perk_birthday")
  const profile = programs.find((p) => p.kind === "perk_profile")

  const broadcasts = isBroadcastsEnabled()
  const results = isAnalyticsEnabled()
  const items: TabItem[] = [
    { value: "card", label: "Card" },
    { value: "treats", label: "Treats" },
    ...(messages?.length || broadcasts ? [{ value: "messages", label: "Messages" }] : []),
    ...(results ? [{ value: "results", label: "Results" }] : []),
  ]

  const cardPanel = (
    <div className="max-w-5xl space-y-8">
      {card ? (
        <Link
          href="/dashboard/loyalty/scan"
          className="pressable flex min-h-14 max-w-2xl items-center gap-3 rounded-2xl border bg-white px-4 py-3 hover:bg-muted/50"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-lime text-brand-black">
            <ScanLineIcon className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Scan a guest&apos;s card</span>
            <span className="block text-sm text-muted-foreground">Add a stamp or hand over a reward</span>
          </span>
          <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </Link>
      ) : null}

      <section aria-labelledby="loyalty-card" className="space-y-4">
        <h2 id="loyalty-card" className="font-heading text-lg font-semibold tracking-tight">
          Stamp card
        </h2>
        <StampCardForm
          restaurantId={restaurantId}
          exists={!!card}
          branches={branches.map((b) => ({ id: b.id, name: b.name }))}
          initial={{
            template: card?.template ?? "visit",
            stampsRequired: card?.stampsRequired ?? 8,
            rewardLabel: card?.rewardLabel ?? "",
            itemLabel: card?.itemLabel ?? "",
            cooldownHours: card?.cooldownHours ?? 4,
            dailyCap: card?.dailyCap ?? 1,
            stampExpiryDays: card ? card.stampExpiryDays : null,
            rewardValidDays: card?.rewardValidDays ?? 30,
            branchIds: card?.branchIds ?? [],
            status: card?.status ?? "active",
          }}
        />
      </section>
    </div>
  )

  const treatsPanel = (
    <section aria-labelledby="loyalty-perks" className="max-w-2xl space-y-4">
      <div className="space-y-1">
        <h2 id="loyalty-perks" className="font-heading text-lg font-semibold tracking-tight">
          Extra treats
        </h2>
        <p className="text-sm text-muted-foreground">
          For guests who joined your stamp card. Staff hand them over by scanning the guest&apos;s card.
        </p>
      </div>
        <PerkForm
          restaurantId={restaurantId}
          kind="perk_birthday"
          rewardLabel={birthday?.rewardLabel ?? ""}
          rewardValidDays={birthday?.rewardValidDays ?? 30}
          status={birthday?.status ?? null}
        />
        <PerkForm
          restaurantId={restaurantId}
          kind="perk_profile"
          rewardLabel={profile?.rewardLabel ?? ""}
          rewardValidDays={profile?.rewardValidDays ?? 30}
          status={profile?.status ?? null}
        />
    </section>
  )

  // Broadcasts (from their own page, Step 13) first: sending is the action here. Then the automatic
  // guest messages (from Settings, Step 8).
  const messagesPanel = (
    <div className="max-w-3xl space-y-10">
      {broadcasts ? <BroadcastsPanel restaurant={access.active.restaurant} wide={false} /> : null}
      {messages?.length ? <GuestMessages restaurantId={restaurantId} messages={messages} /> : null}
    </div>
  )

  return (
    <LoyaltyTabs
      items={items}
      panels={{
        card: cardPanel,
        treats: treatsPanel,
        messages: messagesPanel,
        results: results ? (
          <LoyaltyResults restaurantId={restaurantId} timezone={access.active.restaurant.timezone || "Asia/Karachi"} />
        ) : null,
      }}
    />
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
