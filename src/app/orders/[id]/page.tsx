import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"
import { z } from "zod"
import { Logo } from "@/components/brand/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { EmailOffers } from "@/features/broadcasts/components/email-offers"
import { getCachedOffer } from "@/features/loyalty/queries"
import { PushOptIn } from "@/features/notifications/components/push-opt-in"
import { OrderStatusView } from "@/features/orders/components/order-status"
import { getPublicRestaurant } from "@/features/public-page/queries"
import { customerHasConsent, getCurrentCustomer } from "@/lib/engines/identity"
import { isLoyaltyEnabled } from "@/lib/engines/loyalty"
import { customerHasPushDevice, getPushPublicKey, isBroadcastsEnabled } from "@/lib/engines/notification"
import { getMyOrder, isOrdersEnabled } from "@/lib/engines/order"

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } }

/** V2 table orders (M8): the guest's live order status. Only the browser that placed it can open it. */
export default function OrderPage({ params }: PageProps<"/orders/[id]">) {
  if (!isOrdersEnabled()) notFound()
  return (
    <main className="safe-px mx-auto min-h-dvh max-w-md py-6">
      <header className="mb-6 flex items-center justify-between">
        <Logo className="text-[22px]" />
      </header>
      <Suspense fallback={<Skeleton className="h-72 w-full rounded-2xl" />}>
        <OrderContent params={params} />
      </Suspense>
    </main>
  )
}

async function OrderContent({ params }: Pick<PageProps<"/orders/[id]">, "params">) {
  await connection()
  const { id } = await params
  const order = z.uuid().safeParse(id).success ? await getMyOrder(id) : null
  if (!order) {
    return (
      <div className="space-y-3 rounded-2xl border bg-white p-6 text-center">
        <h1 className="font-heading text-xl font-bold tracking-tight">Order not found</h1>
        <p className="text-sm text-muted-foreground">
          Orders open only on the phone that placed them. If you ordered here, ask the staff.
        </p>
      </div>
    )
  }
  const [restaurant, offer] = await Promise.all([
    getPublicRestaurant(order.slug),
    isLoyaltyEnabled() ? getCachedOffer(order.restaurantId) : null,
  ])
  const feedback = restaurant.kind === "active" && restaurant.restaurant.sections.feedback
  // Ask for notifications after the first order, never on page load (spec: web push channel).
  const pushKey = getPushPublicKey()
  const broadcasts = isBroadcastsEnabled()
  const customer = pushKey || broadcasts ? await getCurrentCustomer() : null
  const [hasDevice, offers] =
    customer && pushKey
      ? await Promise.all([customerHasPushDevice(customer.id), customerHasConsent(customer.id, "push", order.restaurantId)])
      : [false, false]
  // V2 (M9): offers by email, off until the guest turns them on.
  const emailOffers = customer && broadcasts ? await customerHasConsent(customer.id, "email_marketing", order.restaurantId) : null

  return (
    <div className="space-y-6">
      <OrderStatusView
        initial={order}
        stampsHref={offer ? `/me/card/${order.slug}` : null}
        feedbackHref={feedback ? `/feedback/${order.slug}` : null}
      />
      {pushKey && customer ? (
        <PushOptIn
          restaurantId={order.restaurantId}
          restaurantName={order.restaurantName}
          publicKey={pushKey}
          hasDevice={hasDevice}
          offers={offers}
        />
      ) : null}
      {customer && emailOffers !== null ? (
        <EmailOffers
          restaurantId={order.restaurantId}
          restaurantName={order.restaurantName}
          hasEmail={!!customer.email}
          on={emailOffers}
        />
      ) : null}
    </div>
  )
}
