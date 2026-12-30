"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CoffeeIcon, Loader2Icon } from "lucide-react"
import { cn } from "cn"
import type { Mood } from "@/components/mascot/engine"
import type { MascotHandle } from "@/components/mascot/mascot"
import { MascotSays } from "@/components/mascot/says"
import { guestToast } from "@/features/public-page/guest-toast"
import { useStoredString } from "@/lib/browser-store"
import type { GuestOrder } from "@/lib/engines/order"
import { GUEST_STATUS, OPEN_STATUSES, parseBag, stringifyBag, type OrderStatus } from "@/lib/engines/order/core"
import { formatMoney } from "@/lib/money"
import { cancelMyOrderAction, myOrderAction } from "../actions"
import { bagKey, sentBagKey } from "../bag-keys"
import { seenEnded, useOrderUpdates } from "../use-order-updates"

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "new", label: "Sent" },
  { status: "preparing", label: "Preparing" },
  { status: "served", label: "On its way" },
  { status: "paid", label: "Paid" },
]

const MOOD: Record<OrderStatus, Exclude<Mood, 0>> = { new: 4, preparing: 4, served: 5, paid: 5, cancelled: 2, voided: 2 }

const BUTTON =
  "pressable inline-flex w-full items-center justify-center gap-2 rounded-full px-6 text-[15px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

/** The guest's order, refreshed every few seconds while it is open. Mooko says how far it is. */
export function OrderStatusView({
  initial,
  stampsHref,
  feedbackHref,
}: {
  initial: GuestOrder
  /** The guest's stamp card here; null when the café runs none. */
  stampsHref: string | null
  feedbackHref: string | null
}) {
  const [order, setOrder] = useState(initial)
  const [pending, startTransition] = useTransition()
  const mascot = useRef<MascotHandle>(null)
  useOrderUpdates(OPEN_STATUSES.includes(order.status) ? order.id : null, setOrder)

  useEffect(() => {
    if (!OPEN_STATUSES.includes(order.status)) seenEnded.add(order.id)
  }, [order.id, order.status])
  useEffect(() => {
    mascot.current?.feel(MOOD[order.status])
    mascot.current?.react(MOOD[order.status])
    if (order.status === "served") navigator.vibrate?.([40, 60, 40])
  }, [order.status])

  const reached = STEPS.findIndex((s) => s.status === order.status)
  const ended = order.status === "cancelled" || order.status === "voided"

  return (
    <section aria-labelledby="order-title" className="@container">
      <h1 id="order-title" className="mb-3 text-[15px] font-semibold tabular-nums">
        Order {order.ticket}
        <span className="font-normal text-muted-foreground">
          {" "}
          · {order.table} · {order.restaurantName}
        </span>
      </h1>
      <MascotSays ref={mascot} sleepAfter={45_000}>
        <p role="status">{GUEST_STATUS[order.status]}</p>
      </MascotSays>

      <div className="relative z-10 rounded-3xl bg-brand-black p-5 text-white">
        {ended ? (
          <p className="text-[15px] leading-[1.375rem]">
            {order.status === "cancelled"
              ? "Nothing will be made. If you didn’t cancel it yourself, the staff can tell you more at the counter."
              : "The staff can tell you more at the counter."}
          </p>
        ) : (
          <ol className="grid grid-cols-4 gap-1.5" aria-label="Progress">
            {STEPS.map((s, i) => (
              <li
                key={s.status}
                aria-current={i === reached ? "step" : undefined}
                className={cn("text-xs leading-4 font-medium", i > reached && "text-[#D4D4CE]")}
              >
                <span className={cn("mb-2 block h-1.5 rounded-full", i <= reached ? "bg-brand-lime" : "bg-white/20")} />
                {s.label}
              </li>
            ))}
          </ol>
        )}
        <ul className="mt-4 space-y-1.5 border-t border-white/15 pt-4 text-[15px] leading-[1.375rem]">
          {order.items.map((item, i) => (
            <li key={i} className="flex justify-between gap-3">
              <span className="min-w-0 break-words">
                {item.qty} × {item.name}
                {[item.variant, item.note].filter(Boolean).map((part, n) => (
                  <span key={n} className="text-[#D4D4CE]">
                    {" "}
                    · {part}
                  </span>
                ))}
              </span>
              <span className="shrink-0 tabular-nums">{formatMoney(item.lineTotalMinor, order.currency)}</span>
            </li>
          ))}
        </ul>
        {order.note ? <p className="mt-3 text-[13px] break-words text-[#D4D4CE]">Note: {order.note}</p> : null}
        <p className="mt-3 flex justify-between gap-3 border-t border-white/15 pt-3 text-[15px] font-semibold">
          {order.status === "cancelled" ? (
            <span>Nothing to pay</span>
          ) : (
            <>
              <span>{order.status === "paid" ? "Paid" : order.status === "voided" ? "Total" : "Pay at the counter"}</span>
              <span className="tabular-nums">{formatMoney(order.totalMinor, order.currency)}</span>
            </>
          )}
        </p>
      </div>

      <div className="mt-3 flex flex-col gap-2">
        {stampsHref && !ended ? (
          <Link href={stampsHref} prefetch={false} className={cn(BUTTON, "min-h-11 bg-brand-lime/40 py-2 text-[13px]")}>
            <CoffeeIcon className="size-4 shrink-0" aria-hidden />
            {order.status === "paid" ? "See your stamp card" : "A paid order earns a stamp"}
          </Link>
        ) : null}
        {feedbackHref && (order.status === "served" || order.status === "paid") ? (
          <Link href={feedbackHref} className={cn(BUTTON, "h-12 bg-brand-lime text-brand-black")}>
            How was it?
          </Link>
        ) : null}
        {order.status === "cancelled" && order.tableActive ? <ChangeOrder order={order} /> : null}
        {order.tableActive ? (
          <Link href={`/o/${order.tagCode}`} className={cn(BUTTON, "h-12 border border-input bg-white")}>
            {ended ? "Back to the menu" : "Add something else"}
          </Link>
        ) : null}
        {order.status === "new" ? (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await cancelMyOrderAction({ orderId: order.id }).catch(() => null)
                const fresh = await myOrderAction({ orderId: order.id }).catch(() => null)
                if (!result) guestToast("No connection. Please try again")
                else if (!result.ok) guestToast(result.error)
                if (fresh?.ok && fresh.data) setOrder(fresh.data)
              })
            }
            className={cn(BUTTON, "h-11 text-[13px] underline underline-offset-4 disabled:opacity-60")}
          >
            {pending ? <Loader2Icon className="size-4 animate-spin" aria-hidden /> : null}
            Cancel order
          </button>
        ) : null}
      </div>
    </section>
  )
}

/** Puts what was sent back into the bag. Only in the tab that sent it, and never over a bag begun since. */
function ChangeOrder({ order }: { order: GuestOrder }) {
  const router = useRouter()
  const [sent] = useStoredString("session", sentBagKey(order.id), "")
  const [bag, store] = useStoredString("local", bagKey(order.tagCode), "")
  if (!sent || bag) return null
  return (
    <button
      type="button"
      onClick={() => {
        const now = Date.now()
        store(stringifyBag(parseBag(sent, now), now))
        router.push(`/o/${order.tagCode}#bag`)
      }}
      className={cn(BUTTON, "h-12 bg-brand-lime text-brand-black")}
    >
      Change my order
    </button>
  )
}
