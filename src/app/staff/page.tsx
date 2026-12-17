import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense, type ReactNode } from "react"
import { MonitorSmartphoneIcon } from "lucide-react"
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
import { CounterTabs, type CounterTab } from "./counter-tabs"

// "Counter" before and after sign-in (the H1 says which); not per session, because reading the
// session also touches its idle timer.
export const metadata: Metadata = { title: "Counter", robots: { index: false, follow: false } }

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

    const tabs: CounterTab[] = []
    if (orders?.ok && orders.data) {
      tabs.push({
        id: "orders",
        label: "Orders",
        panel: (
          <section aria-labelledby="counter-orders" className="space-y-4">
            <SectionTitle id="counter-orders">Table orders</SectionTitle>
            {pushKey && deviceId ? <CounterAlerts publicKey={pushKey} enabled={alertsOn} /> : null}
            <OrderBoard restaurantId={session.restaurantId} branchId={null} initial={orders.data} />
          </section>
        ),
      })
    }
    if (isLoyaltyEnabled()) {
      tabs.push({
        id: "loyalty",
        label: "Loyalty",
        panel: (
          <section aria-labelledby="counter-loyalty" className="mx-auto max-w-md space-y-4">
            <SectionTitle id="counter-loyalty">Scan a guest&apos;s card</SectionTitle>
            <p className="text-muted-foreground">Add a stamp or hand over a reward.</p>
            <CounterLoyalty />
          </section>
        ),
      })
    }
    tabs.push({
      id: "menu",
      label: "Menu",
      panel: (
        <section aria-labelledby="counter-menu" className="mx-auto max-w-3xl space-y-4">
          <SectionTitle id="counter-menu">Menu availability</SectionTitle>
          <AvailabilityBoard counter categories={menu} />
        </section>
      ),
    })

    return (
      <>
        <header className="border-b bg-white">
          <div className="safe-px mx-auto flex max-w-6xl items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-lime font-heading text-base font-bold text-brand-black"
                aria-hidden
              >
                {initials(session.name)}
              </span>
              <div className="min-w-0">
                <h1 className="truncate font-semibold">{session.name}</h1>
                <p className="truncate text-sm text-muted-foreground">
                  {session.restaurantName} · {session.branchName}
                </p>
              </div>
            </div>
            <EndShiftButton />
          </div>
        </header>
        <main>
          {tabs.length > 1 ? <CounterTabs tabs={tabs} /> : <div className="safe-px mx-auto max-w-6xl py-6">{tabs[0].panel}</div>}
        </main>
      </>
    )
  }

  const device = await getCounterDevice()
  const ended = ENDED[session.reason]

  return (
    <>
      <header className="safe-px mx-auto flex max-w-5xl items-center justify-between gap-3 py-4">
        <Logo className="text-[22px]" />
        {device ? (
          <p className="min-w-0 truncate text-right text-sm text-muted-foreground">
            {device.restaurantName} · {device.branchName}
          </p>
        ) : null}
      </header>
      <main className="safe-px mx-auto max-w-5xl space-y-4 pt-6 pb-10 sm:pt-12">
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
              Staff sign in here only on a counter device. An owner or manager registers it once: on this device, open Settings →
              Team &amp; devices in the dashboard.
            </p>
            <Link
              href="/dashboard/staff#devices"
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

/** Panel heading; the staff member's name in the header is the page's h1. */
function SectionTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="font-heading text-2xl font-bold tracking-tight">
      {children}
    </h2>
  )
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")).toUpperCase()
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
