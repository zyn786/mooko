"use client"

import { useEffect, useState, useTransition } from "react"
import { CheckIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { GUEST_STATUS, OPEN_STATUSES, POLL_MS, type OrderStatus } from "@/lib/engines/order/core"
import type { GuestOrder } from "@/lib/engines/order"
import { formatMoney } from "@/lib/money"
import { cancelMyOrderAction, myOrderAction } from "../actions"

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "new", label: "Sent" },
  { status: "preparing", label: "Preparing" },
  { status: "served", label: "Served" },
  { status: "paid", label: "Paid" },
]

/** The guest's order, refreshed every few seconds while it is open. */
export function OrderStatusView({ initial }: { initial: GuestOrder }) {
  const [order, setOrder] = useState(initial)
  const [pending, startTransition] = useTransition()
  const open = OPEN_STATUSES.includes(order.status)

  useEffect(() => {
    if (!open) return
    let stop = false
    const tick = async () => {
      if (document.visibilityState !== "visible") return
      const result = await myOrderAction({ orderId: order.id })
      if (!stop && result.ok && result.data) setOrder(result.data)
    }
    const timer = window.setInterval(tick, POLL_MS)
    document.addEventListener("visibilitychange", tick)
    return () => {
      stop = true
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [open, order.id])

  const reached = STEPS.findIndex((s) => s.status === order.status)
  const ended = order.status === "cancelled" || order.status === "voided"

  return (
    <section aria-labelledby="order-title" className="space-y-5 rounded-2xl border bg-white p-5">
      <div>
        <p className="text-sm text-muted-foreground">
          {order.restaurantName} · {order.table}
        </p>
        <h1 id="order-title" className="font-heading text-2xl font-bold tracking-tight">
          Order #{order.ticket}
        </h1>
        <p role="status" aria-live="polite" className={cn("mt-2 font-medium", ended && "text-destructive")}>
          {GUEST_STATUS[order.status]}
        </p>
      </div>

      {!ended ? (
        <ol className="grid grid-cols-4 gap-1.5" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s.status} className="space-y-1.5" aria-current={i === reached ? "step" : undefined}>
              <span className={cn("block h-1.5 rounded-full", i <= reached ? "bg-brand-black" : "bg-muted")} />
              {/* Phones: only the current step is labelled (four labels don't fit at 320px); the bars and the
                  status sentence above carry the rest. Screen readers get every label. */}
              <span
                className={cn(
                  "flex items-center gap-1 text-xs whitespace-nowrap",
                  i <= reached ? "font-semibold" : "text-muted-foreground",
                  i !== reached && "max-sm:sr-only",
                )}
              >
                {i < reached ? <CheckIcon className="size-3" aria-hidden /> : null}
                {s.label}
              </span>
            </li>
          ))}
        </ol>
      ) : null}

      <ul className="divide-y border-y">
        {order.items.map((item, i) => (
          <li key={i} className="flex items-start justify-between gap-3 py-2.5 text-sm">
            <span className="min-w-0 break-words">
              <span className="font-semibold tabular-nums">{item.qty}×</span> {item.name}
              {item.variant ? <span className="text-muted-foreground"> · {item.variant}</span> : null}
              {item.note ? <span className="block text-muted-foreground">“{item.note}”</span> : null}
            </span>
            <span className="shrink-0 tabular-nums">{formatMoney(item.lineTotalMinor, order.currency)}</span>
          </li>
        ))}
      </ul>
      {order.note ? <p className="text-sm break-words text-muted-foreground">Note: “{order.note}”</p> : null}
      <p className="flex justify-between font-semibold">
        <span>Total</span>
        <span className="tabular-nums">{formatMoney(order.totalMinor, order.currency)}</span>
      </p>

      {order.status === "new" ? (
        <Button
          variant="outline"
          className="h-11 w-full rounded-xl bg-white"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await cancelMyOrderAction({ orderId: order.id })
              if (!result.ok) {
                toast.error(result.error)
                return
              }
              toast.success(result.message ?? "Order cancelled.")
              const fresh = await myOrderAction({ orderId: order.id })
              if (fresh.ok && fresh.data) setOrder(fresh.data)
            })
          }
        >
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          Cancel order
        </Button>
      ) : null}
    </section>
  )
}
