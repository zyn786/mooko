"use client"

import { useState, useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button } from "@/components/ui/button"
import type { OrderView } from "@/lib/engines/order"
import { canMove, STATUS_LABEL, type OrderStatus } from "@/lib/engines/order/core"
import { formatMoney } from "@/lib/money"
import { cancelOldOrdersAction } from "../actions"

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Karachi" })

/** Open orders from more than 12 hours ago, kept off the live columns until someone closes them. */
export function OldOrders({
  orders,
  restaurantId,
  branchId,
  busy,
  next,
  onMove,
  onCancel,
  onDone,
}: {
  orders: OrderView[]
  restaurantId: string
  branchId: string | null
  /** The order being moved right now. */
  busy: string | null
  next: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>>
  onMove: (order: OrderView, to: OrderStatus) => void
  onCancel: (order: OrderView) => void
  onDone: () => Promise<void>
}) {
  const [confirming, setConfirming] = useState(false)
  const [pending, startTransition] = useTransition()
  const unserved = orders.filter((o) => canMove(o.status, "cancelled")).length

  function cancelAll() {
    startTransition(async () => {
      const result = await cancelOldOrdersAction({ restaurantId, branchId })
      if (result.ok) toast.success(result.message ?? "Cancelled.")
      else toast.error(result.error)
      await onDone()
    })
  }

  return (
    <>
      <details className="rounded-2xl border bg-white">
        <summary className="flex min-h-12 cursor-pointer items-center px-4 font-semibold">Left open from before ({orders.length})</summary>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
          <p className="min-w-0 flex-1 basis-60 text-sm text-muted-foreground">
            More than 12 hours old. Close them: a table with 3 open orders can&apos;t take a new one.
          </p>
          {unserved ? (
            <Button variant="outline" className="h-11 bg-white" disabled={pending} onClick={() => setConfirming(true)}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              Cancel {unserved} not served
            </Button>
          ) : null}
        </div>
        <ul className="divide-y border-t">
          {orders.map((o) => {
            const step = next[o.status]
            return (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="min-w-0">
                  <span className="font-semibold">#{o.ticket}</span> · {o.table} · {STATUS_LABEL[o.status]}
                  <span className="block text-muted-foreground tabular-nums">
                    {day.format(new Date(o.placedAt))} · {formatMoney(o.totalMinor, o.currency)}
                  </span>
                </span>
                <span className="flex gap-2">
                  {step ? (
                    <Button
                      variant="outline"
                      className="h-11 bg-white"
                      disabled={busy === o.id}
                      aria-label={`${step.label} order ${o.ticket}`}
                      onClick={() => onMove(o, step.to)}
                    >
                      {step.label}
                    </Button>
                  ) : null}
                  {canMove(o.status, "cancelled") ? (
                    <Button
                      variant="outline"
                      className="h-11 bg-white"
                      disabled={busy === o.id}
                      aria-label={`Cancel order ${o.ticket}`}
                      onClick={() => onCancel(o)}
                    >
                      Cancel
                    </Button>
                  ) : null}
                </span>
              </li>
            )
          })}
        </ul>
      </details>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Cancel ${unserved === 1 ? "1 old order" : `${unserved} old orders`}?`}
        description="They were never served. Guests with notifications on are told. This can't be undone."
        confirmLabel="Cancel orders"
        cancelLabel="Keep"
        destructive
        onConfirm={cancelAll}
      />
    </>
  )
}
