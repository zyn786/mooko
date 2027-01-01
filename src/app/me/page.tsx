import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"
import { Logo } from "@/components/brand/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { CreateProfileCard } from "@/features/customers/components/create-profile-card"
import { DeleteProfileButton } from "@/features/customers/components/delete-profile-button"
import { GuestProfile } from "@/features/customers/components/guest-profile"
import { ProfileForm } from "@/features/customers/components/profile-form"
import { SetupSteps } from "@/features/customers/components/setup-steps"
import { WhatsAppVerify } from "@/features/customers/components/whatsapp-verify"
import { profileTips, setupSteps } from "@/features/customers/profile-view"
import { stampedAt, toCardSnapshot } from "@/features/loyalty/card-snapshot"
import type { HistoryEntry, ProfileCard } from "@/features/loyalty/components/wallet-list"
import { getPublicRestaurant } from "@/features/public-page/queries"
import { formatWhatsapp, getCurrentCustomer, isCustomersEnabled, isWhatsAppConfigured } from "@/lib/engines/identity"
import { getActivity, getCardView, getWallet, isLoyaltyEnabled, type Activity } from "@/lib/engines/loyalty"

export const metadata: Metadata = { title: "My profile", robots: { index: false, follow: false } }

/**
 * V2 customer profile (M4). Opt-in only: a guest without the cookie sees what a profile is and
 * creates one with a tap. With loyalty on (M5) it also holds the guest's cards, one per restaurant.
 */
export default function MePage() {
  if (!isCustomersEnabled()) notFound()
  return (
    // relative: screen-reader-only text needs a positioned ancestor, or it widens the page.
    <div className="relative min-h-dvh overflow-x-clip bg-background">
      <Suspense fallback={<ProfileSkeleton />}>
        <Profile />
      </Suspense>
    </div>
  )
}

const DEFAULT_ZONE = "Asia/Karachi"

async function Profile() {
  // Per request only (customer cookie): never part of a prerender.
  await connection()
  const customer = await getCurrentCustomer()
  if (!customer) {
    return (
      <main className="safe-px mx-auto max-w-xl pt-4 pb-10">
        <Logo className="text-[22px]" />
        <div className="pt-6">
          <CreateProfileCard />
        </div>
      </main>
    )
  }

  const whatsappReady = isWhatsAppConfigured()
  const toVerify = whatsappReady && !customer.verifiedAt
  const { cards, activity } = isLoyaltyEnabled() ? await loadCards(customer.id) : { cards: null, activity: [] }

  return (
    <GuestProfile
      name={customer.name}
      cards={cards}
      activity={activity}
      tips={profileTips(cards ?? [], { toVerify, hasBirthday: customer.birthMonth !== null })}
      toVerify={toVerify}
      account={
        <div className="grid gap-5">
          <SetupSteps steps={setupSteps(customer, whatsappReady)} />
          {whatsappReady || customer.verifiedAt ? (
            <section id="me-whatsapp" aria-labelledby="whatsapp-title" className="grid gap-3 rounded-2xl border bg-white p-4">
              <h2 id="whatsapp-title" className="font-heading font-semibold tracking-tight">
                WhatsApp number
              </h2>
              <WhatsAppVerify
                verified={customer.verifiedAt !== null}
                whatsapp={customer.whatsapp ? formatWhatsapp(customer.whatsapp) : null}
              />
            </section>
          ) : null}
          <section aria-labelledby="details-title" className="grid gap-3.5 rounded-2xl border bg-white p-4">
            <h2 id="details-title" className="font-heading font-semibold tracking-tight">
              Your details
            </h2>
            <ProfileForm
              name={customer.name}
              email={customer.email}
              birthMonth={customer.birthMonth}
              birthDay={customer.birthDay}
            />
          </section>
          <div className="text-center">
            <p className="text-[0.8125rem] text-muted-foreground">Restaurants never see your profile.</p>
            <DeleteProfileButton />
          </div>
        </div>
      }
    />
  )
}

/** The wallet with each card's live numbers, and the latest of the guest's history. */
async function loadCards(customerId: string): Promise<{ cards: ProfileCard[]; activity: HistoryEntry[] }> {
  const [wallet, ledger] = await Promise.all([getWallet(customerId), getActivity(customerId)])
  const now = new Date()
  const loaded = await Promise.all(
    wallet.map(async (w) => {
      const [view, state] = await Promise.all([getCardView(customerId, w.restaurantId), getPublicRestaurant(w.slug)])
      const snapshot = toCardSnapshot(view)
      if (!snapshot) return null
      const r = state.kind === "active" ? state.restaurant : null
      const entry = (a: Activity): HistoryEntry => ({
        id: a.id,
        text: a.kind === "stamp" ? `Stamp ${a.number}` : a.label,
        when: stampedAt(a.at, now, r?.timezone ?? DEFAULT_ZONE),
        used: a.kind === "reward",
      })
      const card: ProfileCard = {
        slug: w.slug,
        name: w.name,
        place: r ? ((r.sections.contact ? r.address : null) ?? r.city) : null,
        logoUrl: w.logoUrl,
        offer: r ? (view?.offer ?? null) : null,
        birthdayPerk: (r && view?.offer?.perks.find((p) => p.kind === "perk_birthday")?.rewardLabel) ?? null,
        snapshot,
        open: !!r,
        history: ledger.filter((a) => a.restaurantId === w.restaurantId).slice(0, 3).map(entry),
      }
      return { id: w.restaurantId, card, entry }
    }),
  )
  const shown = loaded.filter((l) => l !== null)
  const activity = ledger
    .flatMap((a) => {
      const at = shown.find((l) => l.id === a.restaurantId)
      if (!at) return []
      const e = at.entry(a)
      return [{ ...e, text: `${at.card.name} · ${e.text}` }]
    })
    .slice(0, 5)
  return { cards: shown.map((l) => l.card), activity }
}

function ProfileSkeleton() {
  return (
    <div className="safe-px mx-auto max-w-xl pt-3 lg:max-w-5xl" aria-busy="true" aria-label="Loading your profile">
      <div className="flex items-center gap-3">
        <Skeleton className="size-11 rounded-full" />
        <Skeleton className="h-6 w-28" />
      </div>
      <div className="grid gap-5 pt-4 lg:grid-cols-2 lg:items-start lg:gap-8">
        <Skeleton className="h-60 rounded-3xl" />
        <div className="grid gap-5">
          <Skeleton className="h-13 rounded-full" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      </div>
    </div>
  )
}
