import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { after, connection } from "next/server"
import { Suspense } from "react"
import { ChevronRightIcon, MessageCircleIcon, ReceiptTextIcon } from "lucide-react"
import { Marked, MascotSays } from "@/components/mascot/says"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EmailOffers } from "@/features/broadcasts/components/email-offers"
import { cardSays, expiryText, howToEarn, stampedAt, toCardSnapshot } from "@/features/loyalty/card-snapshot"
import { CardHead, CardHeader, CardLayout, RewardRow } from "@/features/loyalty/components/card-parts"
import { JoinCardButton } from "@/features/loyalty/components/join-card-button"
import { StampGrid } from "@/features/loyalty/components/stamp-grid"
import { StampCard } from "@/features/loyalty/components/stamp-card"
import { getCachedOffer } from "@/features/loyalty/queries"
import { PushOptIn } from "@/features/notifications/components/push-opt-in"
import { getCachedTakesOrders } from "@/features/orders/queries"
import { getPublicRestaurant } from "@/features/public-page/queries"
import { isAnalyticsEnabled } from "@/lib/engines/analytics"
import { customerHasConsent, getCurrentCustomer, isWhatsAppConfigured, recordVisit } from "@/lib/engines/identity"
import { getCardView, getStamps, isLoyaltyEnabled, offerHeadline, type PublicOffer } from "@/lib/engines/loyalty"
import { customerHasPushDevice, getPushPublicKey, isBroadcastsEnabled } from "@/lib/engines/notification"
import { getMyVisit, isOrdersEnabled } from "@/lib/engines/order"

export const metadata: Metadata = { title: "Stamp card", robots: { index: false, follow: false } }

/** A guest's stamp card at one restaurant (V2, M5): join, progress, the counter code, rewards. */
export default function CardPage({ params }: PageProps<"/me/card/[slug]">) {
  if (!isLoyaltyEnabled()) notFound()
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-background">
      <div className="flex-1">
        <Suspense fallback={<CardSkeleton />}>
          <Card params={params} />
        </Suspense>
      </div>
      <footer className="safe-pb text-center text-xs font-medium text-muted-foreground">
        <Link href="/" className="mb-3 inline-flex min-h-11 items-center px-3 hover:text-foreground">
          Powered by Mooko
        </Link>
      </footer>
    </div>
  )
}

async function Card({ params }: Pick<PageProps<"/me/card/[slug]">, "params">) {
  // Per request only (customer cookie): never part of a prerender.
  await connection()
  const { slug } = await params
  const state = await getPublicRestaurant(slug.toLowerCase())
  if (state.kind !== "active") notFound()
  const r = state.restaurant
  const customer = await getCurrentCustomer()
  const view = customer ? await getCardView(customer.id, r.id) : null
  // V2 (M7): opening your card counts as a visit (once a day). Started here because it reads the
  // guest's cookie, which after() callbacks can't do in a page; after() lets it finish without delaying the response.
  if (customer && isAnalyticsEnabled()) after(recordVisit(r.id, "card"))
  const offer = view ? view.offer : await getCachedOffer(r.id)
  const place = (r.sections.contact ? r.address : null) ?? r.city
  const takesOrders = isOrdersEnabled() && (await getCachedTakesOrders(r.id))
  const how = offer ? howToEarn(offer, takesOrders) : null

  if (!view?.card) {
    return (
      <>
        <CardHeader slug={r.slug} name={r.name} place={place} />
        {offer ? (
          <JoinCard name={r.name} logoUrl={r.logoUrl} slug={r.slug} offer={offer} how={how} hasProfile={!!customer} />
        ) : (
          <main className="safe-px mx-auto max-w-5xl pt-4 pb-10">
            <section className="max-w-xl space-y-2 rounded-2xl border bg-white p-6">
              <h2 className="font-heading text-2xl font-bold tracking-tight">No stamp card right now</h2>
              <p className="text-sm text-muted-foreground">{r.name} isn&apos;t running a stamp card at the moment.</p>
              {/* A next step besides going back to the café (UX audit): the guest's other cards. */}
              <Button asChild variant="outline" className="mt-2 h-11">
                <Link href="/me">See your other cards</Link>
              </Button>
            </section>
          </main>
        )}
      </>
    )
  }

  const card = view.card
  const canVerify = isWhatsAppConfigured()
  const started = card.stamps > 0 || card.completedCount > 0
  // Unverified stamps live only in this browser, so ask early instead of at the counter with a reward due
  // (a waiting reward has its own ask).
  const askToSave = !view.verified && !view.rewards.length && started && canVerify
  const birthday = offer?.perks.find((p) => p.kind === "perk_birthday")
  const welcome = view.verified ? undefined : offer?.perks.find((p) => p.kind === "perk_profile")
  // Ask for notifications once there is something to be told about (after the first stamp).
  const pushKey = customer && (started || view.rewards.length) ? getPushPublicKey() : null
  const [stamps, visit, hasDevice, offers, emailOffers] = await Promise.all([
    getStamps(card.id),
    takesOrders ? getMyVisit(r.id) : null,
    pushKey && customer ? customerHasPushDevice(customer.id) : false,
    pushKey && customer ? customerHasConsent(customer.id, "push", r.id) : false,
    // V2 (M9): offers by email, off until the guest turns them on.
    customer && isBroadcastsEnabled() ? customerHasConsent(customer.id, "email_marketing", r.id) : null,
  ])
  const now = new Date()

  return (
    <StampCard
      restaurant={{ slug: r.slug, name: r.name, place, logoUrl: r.logoUrl }}
      offer={offer}
      card={toCardSnapshot(view)!}
      rewards={view.rewards.map((w) => ({ id: w.id, label: w.label, expiry: expiryText(w.redeemBy, now, r.timezone) }))}
      stamps={stamps.map((s) => ({ number: s.number, from: s.from, when: stampedAt(s.at, now, r.timezone) }))}
      how={how}
      canVerify={canVerify}
      notice={
        visit?.open ? (
          <Link href={`/orders/${visit.open.id}`} className="pressable flex min-h-14 items-center gap-3 rounded-2xl border bg-white px-4 py-2">
            <ReceiptTextIcon className="size-5 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block font-heading font-semibold tracking-tight">Order #{visit.open.ticket}</span>
              <span className="block text-[0.8125rem] text-muted-foreground">Its stamp comes once it&apos;s paid.</span>
            </span>
            <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        ) : null
      }
      extraRewards={
        <>
          {welcome && canVerify ? <RewardRow title={welcome.rewardLabel} note="When you confirm your WhatsApp number" /> : null}
          {birthday ? (
            <RewardRow
              title={birthday.rewardLabel}
              note={
                customer?.birthMonth ? (
                  "In your birthday month"
                ) : (
                  <>
                    In your birthday month.{" "}
                    <Link href="/me?tab=account#me-birthday" className="font-medium text-foreground underline underline-offset-4">
                      Add your birthday
                    </Link>
                  </>
                )
              }
            />
          ) : null}
        </>
      }
    >
      {askToSave ? (
        <section aria-labelledby="save-card" className="space-y-3 rounded-2xl border bg-white p-5">
          <h2 id="save-card" className="font-heading text-lg font-semibold tracking-tight">
            Save your card
          </h2>
          <p className="text-sm text-muted-foreground">
            Your stamps are only in this browser. Confirm your WhatsApp number to keep them on any phone.
          </p>
          <Button asChild className="h-12 w-full rounded-full">
            <Link href="/me?tab=account#me-whatsapp">
              <MessageCircleIcon aria-hidden />
              Save with WhatsApp
            </Link>
          </Button>
        </section>
      ) : null}
      {pushKey ? (
        <PushOptIn restaurantId={r.id} restaurantName={r.name} publicKey={pushKey} hasDevice={hasDevice} offers={offers} />
      ) : null}
      {customer && emailOffers !== null ? (
        <EmailOffers restaurantId={r.id} restaurantName={r.name} hasEmail={!!customer.email} on={emailOffers} />
      ) : null}
    </StampCard>
  )
}

/** Before joining: the empty card first, so guests see what they are signing up for. */
function JoinCard({
  name,
  logoUrl,
  slug,
  offer,
  how,
  hasProfile,
}: {
  name: string
  logoUrl: string | null
  slug: string
  offer: PublicOffer
  how: string | null
  hasProfile: boolean
}) {
  const birthday = offer.perks.find((p) => p.kind === "perk_birthday")
  const welcome = isWhatsAppConfigured() ? offer.perks.find((p) => p.kind === "perk_profile") : undefined
  return (
    <CardLayout
      card={
        <div className="@container">
          <MascotSays sleepAfter={45_000}>
            <h2>
              <Marked text={cardSays(offer, null, false)} mark={offer.rewardLabel} />
            </h2>
          </MascotSays>
          <section aria-label="Get your stamp card" className="relative z-10 grid gap-5 rounded-3xl bg-brand-black p-5 text-white">
            <CardHead name={name} logoUrl={logoUrl} line="Stamp card" />
            <StampGrid filled={0} total={offer.stampsRequired} />
            <JoinCardButton slug={slug} />
            <p className="text-center text-[0.8125rem] text-white/70">
              {hasProfile
                ? "The card is saved to your Mooko profile on this browser."
                : "Free. It creates a Mooko profile on this browser (one cookie, no ads, no tracking). Delete it at any time."}{" "}
              <Link href="/privacy#customer-profiles" className="font-medium text-white underline underline-offset-4">
                How we use your data
              </Link>
            </p>
          </section>
        </div>
      }
      rewards={
        <>
          <RewardRow title={offer.rewardLabel} note={offerHeadline(offer).split(/[:,]/)[0]} badge={`${offer.stampsRequired} stamps`} />
          {welcome ? <RewardRow title={welcome.rewardLabel} note="When you confirm your WhatsApp number" /> : null}
          {birthday ? <RewardRow title={birthday.rewardLabel} note="In your birthday month" /> : null}
        </>
      }
      how={how}
    />
  )
}

function CardSkeleton() {
  return (
    <div className="safe-px mx-auto max-w-5xl pt-3" aria-busy="true" aria-label="Loading your card">
      <div className="flex items-center gap-3 pb-1">
        <Skeleton className="size-11 rounded-full" />
        <div className="space-y-1.5">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <div className="grid gap-8 pt-4 lg:grid-cols-2">
        <div>
          <Skeleton className="mb-4 h-16 w-3/5 rounded-2xl" />
          <Skeleton className="h-80 rounded-3xl" />
        </div>
        <Skeleton className="h-52 rounded-2xl" />
      </div>
    </div>
  )
}
