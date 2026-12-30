import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { after, connection } from "next/server"
import { Suspense } from "react"
import { ChevronLeftIcon, GiftIcon, MessageCircleIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EmailOffers } from "@/features/broadcasts/components/email-offers"
import { CardLiveUpdates } from "@/features/loyalty/components/card-live-updates"
import { JoinCardButton } from "@/features/loyalty/components/join-card-button"
import { LiveCode } from "@/features/loyalty/components/live-code"
import { StampDots } from "@/features/loyalty/components/stamp-dots"
import { getCachedOffer } from "@/features/loyalty/queries"
import { PushOptIn } from "@/features/notifications/components/push-opt-in"
import { getPublicRestaurant } from "@/features/public-page/queries"
import { isAnalyticsEnabled } from "@/lib/engines/analytics"
import { customerHasConsent, getCurrentCustomer, isWhatsAppConfigured, recordVisit } from "@/lib/engines/identity"
import { getCardView, isLoyaltyEnabled, offerHeadline, type PublicOffer } from "@/lib/engines/loyalty"
import { customerHasPushDevice, getPushPublicKey, isBroadcastsEnabled } from "@/lib/engines/notification"

export const metadata: Metadata = { title: "Loyalty card", robots: { index: false, follow: false } }

/** A guest's stamp card at one restaurant (V2, M5): join, progress, the counter QR, rewards. */
export default function CardPage({ params }: PageProps<"/me/card/[slug]">) {
  if (!isLoyaltyEnabled()) notFound()
  return (
    <div className="min-h-dvh bg-background">
      <header className="safe-px mx-auto flex max-w-xl items-center justify-between gap-3 py-4 md:max-w-4xl">
        <Logo className="text-[22px]" />
        <Link href="/me" className="pressable inline-flex min-h-11 items-center text-sm font-medium text-muted-foreground">
          My profile
        </Link>
      </header>
      <main className="safe-px mx-auto max-w-xl space-y-4 pt-2 pb-10 md:max-w-4xl">
        <Suspense fallback={<CardSkeleton />}>
          <Card params={params} />
        </Suspense>
      </main>
    </div>
  )
}

function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-PK", { day: "numeric", month: "long", timeZone: "Asia/Karachi" })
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

  const back = (
    <Link
      href={`/b/${r.slug}`}
      className="pressable -ml-2 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-medium text-muted-foreground"
    >
      <ChevronLeftIcon className="size-4" aria-hidden />
      {r.name}
    </Link>
  )

  if (!view?.card) {
    if (!offer) {
      return (
        <div className="max-w-xl space-y-4">
          {back}
          <section className="space-y-2 rounded-2xl border bg-white p-6">
            <h1 className="font-heading text-2xl font-bold tracking-tight">No loyalty card right now</h1>
            <p className="text-sm text-muted-foreground">{r.name} isn&apos;t running a stamp card at the moment.</p>
            {/* A next step besides going back to the café (UX audit): the guest's other cards. */}
            <Button asChild variant="outline" className="mt-2 h-11">
              <Link href="/me">See your other cards</Link>
            </Button>
          </section>
        </div>
      )
    }
    return (
      <div className="max-w-xl space-y-4">
        {back}
        <JoinCard name={r.name} slug={r.slug} offer={offer} hasProfile={!!customer} />
      </div>
    )
  }

  const card = view.card
  const required = offer?.stampsRequired ?? card.stamps
  const paused = !offer
  // Unverified stamps live only in this browser, so ask early instead of at the counter with a reward due
  // (the rewards section has its own ask).
  const askToSave =
    !view.verified && !view.rewards.length && (card.stamps > 0 || card.completedCount > 0) && isWhatsAppConfigured()
  const welcome = offer?.perks.find((p) => p.kind === "perk_profile")
  // Ask for notifications once there is something to be told about (after the first stamp).
  const pushKey = customer && (card.stamps > 0 || card.completedCount > 0 || view.rewards.length) ? getPushPublicKey() : null
  const [hasDevice, offers] =
    pushKey && customer
      ? await Promise.all([customerHasPushDevice(customer.id), customerHasConsent(customer.id, "push", r.id)])
      : [false, false]
  // V2 (M9): offers by email, off until the guest turns them on.
  const emailOffers = customer && isBroadcastsEnabled() ? await customerHasConsent(customer.id, "email_marketing", r.id) : null

  // Phones: one column. From 768px: the card and rewards left, the counter code and settings right.
  return (
    <>
      {back}
      <CardLiveUpdates
        slug={r.slug}
        stamps={card.stamps}
        completedCount={card.completedCount}
        rewards={view.rewards.length}
        verified={view.verified}
      />
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-start md:gap-6">
        <div className="space-y-4">
          <section className="space-y-4 rounded-3xl bg-brand-black p-5 text-white sm:p-6">
            <div>
              <p className="text-xs font-semibold text-white/70">{r.name}</p>
              <h1 className="font-heading text-xl font-bold tracking-tight break-words">
                {offer ? offerHeadline(offer) : "Loyalty card"}
              </h1>
            </div>
            {offer ? (
              <div className="rounded-2xl bg-white p-4 text-brand-black">
                <StampDots stamps={card.stamps} total={required} />
                <p className="mt-3 text-sm">
                  <span className="font-semibold">{card.stamps}</span> of {required} stamps
                  {card.completedCount > 0 ? (
                    <span className="text-muted-foreground">
                      {" "}
                      · {card.completedCount} card{card.completedCount === 1 ? "" : "s"} filled
                    </span>
                  ) : null}
                </p>
              </div>
            ) : null}
            {paused ? (
              <p className="text-sm text-white/80">{r.name} has paused its stamp card. You keep your stamps and rewards.</p>
            ) : null}
          </section>

          {askToSave ? (
            <section aria-labelledby="save-card" className="space-y-3 rounded-2xl border bg-white p-5">
              <h2 id="save-card" className="font-heading text-lg font-semibold tracking-tight">
                Save your card
              </h2>
              <p className="text-sm text-muted-foreground">
                Your stamps are only in this browser. Confirm your WhatsApp number to keep them on any phone.
                {welcome ? ` You also get: ${welcome.rewardLabel}.` : null}
              </p>
              <Button asChild className="h-12 w-full">
                <Link href="/me">
                  <MessageCircleIcon aria-hidden />
                  Save with WhatsApp
                </Link>
              </Button>
            </section>
          ) : null}

          {view.rewards.length ? (
            <section aria-labelledby="rewards" className="space-y-3 rounded-2xl border bg-white p-5">
              <h2 id="rewards" className="font-heading text-lg font-semibold tracking-tight">
                Your rewards
              </h2>
              <ul className="space-y-2">
                {view.rewards.map((w) => (
                  <li key={w.id} className="flex items-center gap-3 rounded-xl bg-muted p-3">
                    <GiftIcon className="size-5 shrink-0" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium break-words">{w.label}</span>
                      <span className="block text-xs text-muted-foreground">Use by {dateLabel(w.redeemBy)}</span>
                    </span>
                  </li>
                ))}
              </ul>
              {!view.verified ? (
                <p className="flex gap-2 text-sm">
                  <MessageCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    To use a reward, first{" "}
                    <Link href="/me" className="font-medium underline underline-offset-4">
                      confirm your WhatsApp number
                    </Link>
                    .
                  </span>
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">Show the code below at the counter to use a reward.</p>
              )}
            </section>
          ) : null}
        </div>

        <div className="space-y-4">
          <section aria-labelledby="show-code" className="space-y-3 rounded-2xl border bg-white p-5">
            <h2 id="show-code" className="font-heading text-lg font-semibold tracking-tight">
              At the counter
            </h2>
            <p className="text-sm text-muted-foreground">
              Show this to staff after you order. They add your stamp. The code changes every few minutes.
            </p>
            <LiveCode slug={r.slug} />
          </section>

          {pushKey ? (
            <PushOptIn restaurantId={r.id} restaurantName={r.name} publicKey={pushKey} hasDevice={hasDevice} offers={offers} />
          ) : null}
          {customer && emailOffers !== null ? (
            <EmailOffers restaurantId={r.id} restaurantName={r.name} hasEmail={!!customer.email} on={emailOffers} />
          ) : null}
        </div>
      </div>
    </>
  )
}

function JoinCard({ name, slug, offer, hasProfile }: { name: string; slug: string; offer: PublicOffer; hasProfile: boolean }) {
  const birthday = offer.perks.find((p) => p.kind === "perk_birthday")
  const welcome = offer.perks.find((p) => p.kind === "perk_profile")
  return (
    <section className="space-y-4 rounded-2xl border bg-white p-6">
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">{name} loyalty card</p>
        <h1 className="font-heading text-2xl font-bold tracking-tight break-words">{offerHeadline(offer)}</h1>
      </div>
      <StampDots stamps={0} total={offer.stampsRequired} />
      {birthday || welcome ? (
        <ul className="space-y-1 text-sm">
          {welcome ? <li>Plus {welcome.rewardLabel} when you confirm your WhatsApp number.</li> : null}
          {birthday ? <li>Plus {birthday.rewardLabel} in your birthday month.</li> : null}
        </ul>
      ) : null}
      <p className="text-sm text-muted-foreground">
        {hasProfile
          ? "The card is saved to your Mooko profile on this browser."
          : "Free. Getting the card creates a Mooko profile on this browser (one cookie, no ads, no tracking). You can delete it at any time."}{" "}
        <Link href="/privacy#customer-profiles" className="font-medium text-foreground underline underline-offset-4">
          How we use your data
        </Link>
      </p>
      <JoinCardButton slug={slug} />
    </section>
  )
}

function CardSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2" aria-hidden>
      <Skeleton className="h-48 rounded-3xl" />
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  )
}
