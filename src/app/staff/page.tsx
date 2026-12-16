import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense, type ReactNode } from "react"
import { MonitorSmartphoneIcon } from "lucide-react"
import { cn } from "cn"
import { Logo } from "@/components/brand/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { EndShiftButton } from "@/features/identity/components/end-shift-button"
import { StaffSignIn } from "@/features/identity/components/staff-sign-in"
import { CounterLoyalty } from "@/features/loyalty/components/counter-loyalty"
import { AvailabilityBoard } from "@/features/menu/components/availability-board"
import { CounterAlerts } from "@/features/orders/components/counter-alerts"
import { OrderBoard } from "@/features/orders/components/order-board"
import {
  getCounterDevice,
  getCounterDeviceId,
  getCounterMenu,
  getStaffSession,
  isIdentityEnabled,
  type StaffSession,
} from "@/lib/engines/identity"
import { isLoyaltyEnabled } from "@/lib/engines/loyalty"
import { counterHasPushDevice, getPushPublicKey } from "@/lib/engines/notification"
import { getLiveOrders, isOrdersEnabled } from "@/lib/engines/order"

export const metadata: Metadata = { title: "Counter sign-in", robots: { index: false, follow: false } }

/**
 * V2 counter (M3): on a registered device, staff tap their name and enter a PIN. Signed in, they
 * can mark menu items sold out and end their shift, (M5, V2_LOYALTY) scan guests' loyalty cards,
 * and (M8, V2_ORDERS) run the live table-order board for the device's branch.
 */
export default function StaffPage() {
  if (!isIdentityEnabled()) notFound()
  return (
    <div className="min-h-dvh bg-background">
      <Suspense fallback={<CounterSkeleton />}>
        <Counter />
      </Suspense>
    </div>
  )
}

const ENDED: Partial<Record<Exclude<StaffSession, { ok: true }>["reason"], string>> = {
  idle: "You were signed out after 30 minutes without activity.",
  shift_limit: "Shifts end after 12 hours. Sign in again to keep going.",
  pin_reset: "Your PIN was changed. Sign in with the new one.",
  replaced: "You signed in on another device.",
  member_removed: "That account was removed by a manager.",
}

async function Counter() {
  // Per request only (device cookie, session, request ids): never part of a prerender.
  await connection()
  const session = await getStaffSession()

  if (session.ok) {
    const menu = await getCounterMenu()
    const orders = isOrdersEnabled() ? await getLiveOrders(session.restaurantId, null) : null
    const pushKey = orders?.ok ? getPushPublicKey() : null
    const deviceId = pushKey ? await getCounterDeviceId() : null
    const alertsOn = deviceId ? await counterHasPushDevice(deviceId) : false
    return (
      <>
        <header className="border-b bg-white">
          <div className="safe-px mx-auto flex max-w-3xl items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="truncate font-semibold">{session.name}</p>
              <p className="truncate text-sm text-muted-foreground">
                {session.restaurantName} · {session.branchName}
              </p>
            </div>
            <EndShiftButton />
          </div>
        </header>
        <main className={cn("safe-px mx-auto space-y-8 py-6", orders?.ok ? "max-w-6xl" : "max-w-3xl")}>
          {orders?.ok && orders.data ? (
            <section aria-labelledby="counter-orders" className="space-y-4">
              <SectionTitle id="counter-orders" first>
                Orders
              </SectionTitle>
              {pushKey && deviceId ? <CounterAlerts publicKey={pushKey} enabled={alertsOn} /> : null}
              <OrderBoard restaurantId={session.restaurantId} branchId={null} initial={orders.data} />
            </section>
          ) : null}
          {isLoyaltyEnabled() ? (
            <section aria-labelledby="counter-loyalty" className="max-w-md space-y-4">
              <SectionTitle id="counter-loyalty" first={!orders?.ok}>
                Loyalty card
              </SectionTitle>
              <CounterLoyalty />
            </section>
          ) : null}
          <section aria-labelledby="counter-menu" className="space-y-4">
            <SectionTitle id="counter-menu" first={!orders?.ok && !isLoyaltyEnabled()}>
              Menu availability
            </SectionTitle>
            <AvailabilityBoard counter categories={menu} />
          </section>
        </main>
      </>
    )
  }

  const device = await getCounterDevice()
  const ended = ENDED[session.reason]

  return (
    <>
      <header className="safe-px mx-auto flex max-w-3xl items-center justify-between gap-3 py-4">
        <Logo className="text-[22px]" />
        {device ? (
          <p className="min-w-0 truncate text-right text-sm text-muted-foreground">
            {device.restaurantName} · {device.branchName}
          </p>
        ) : null}
      </header>
      <main className="safe-px mx-auto max-w-3xl space-y-4 pt-4 pb-10">
        {device ? (
          <>
            {ended ? (
              <p role="status" className="rounded-2xl border bg-white p-4 text-sm">
                {ended}
              </p>
            ) : null}
            <StaffSignIn staff={device.staff} />
          </>
        ) : (
          <div className="mx-auto max-w-md space-y-4 rounded-2xl border bg-white p-6 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-xl bg-brand-lime text-brand-black">
              <MonitorSmartphoneIcon className="size-6" aria-hidden />
            </span>
            <h1 className="font-heading text-xl font-bold tracking-tight">This device isn&apos;t registered</h1>
            <p className="text-sm text-muted-foreground">
              Staff sign in here only on a counter device. An owner or manager registers it once: on this device, open
              Settings → Devices in the dashboard.
            </p>
            <Link
              href="/dashboard/settings/devices"
              className="pressable inline-flex min-h-12 items-center justify-center rounded-xl bg-brand-black px-5 font-semibold text-white"
            >
              Owner or manager sign-in
            </Link>
          </div>
        )}
      </main>
    </>
  )
}

/** The first section on the page carries the h1. */
function SectionTitle({ id, first, children }: { id: string; first: boolean; children: ReactNode }) {
  const H = first ? "h1" : "h2"
  return (
    <H id={id} className="font-heading text-2xl font-bold tracking-tight">
      {children}
    </H>
  )
}

function CounterSkeleton() {
  return (
    <div className="safe-px mx-auto max-w-3xl space-y-4 py-6" aria-hidden>
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
    </div>
  )
}
