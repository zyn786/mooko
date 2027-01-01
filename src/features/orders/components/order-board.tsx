"use client"

import { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react"
import { BellRingIcon, ClockIcon, Loader2Icon, Volume2Icon, VolumeXIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { SEGMENTED_TRACK, segmentClass } from "@/components/ui/segmented"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { LiveBoard, OrderView } from "@/lib/engines/order"
import { isOldOrder, POLL_MS, STATUS_LABEL, waitLabel, waitedSeconds, type OrderStatus } from "@/lib/engines/order/core"
import { formatMoney } from "@/lib/money"
import { advanceOrderAction, liveOrdersAction, voidOrderAction } from "../actions"
import { useStoredString } from "@/lib/browser-store"
import { ORDERS_CHANGED } from "../orders-changed"
import { OldOrders } from "./old-orders"

const COLUMNS: { status: OrderStatus; title: string }[] = [
  { status: "new", title: "New" },
  { status: "preparing", title: "Preparing" },
  { status: "served", title: "Served" },
]

const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  new: { to: "preparing", label: "Accept" },
  preparing: { to: "served", label: "Served" },
  served: { to: "paid", label: "Paid" },
}

const SOUND_KEY = "mooko:orders:sound"

/** A short two-tone chime, generated (no audio file). Needs one tap first (browser autoplay rules). */
function chime(ctx: AudioContext) {
  const now = ctx.currentTime
  for (const [i, freq] of [880, 1320].entries()) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, now + i * 0.18)
    gain.gain.exponentialRampToValueAtTime(0.3, now + i * 0.18 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.18 + 0.3)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now + i * 0.18)
    osc.stop(now + i * 0.18 + 0.32)
  }
}

/**
 * Live orders for one branch (V2, M8): New / Preparing / Served, checked every 5 seconds, a
 * chime on a new order, New orders waiting over 2 minutes highlighted. Orders left open for over
 * 12 hours sit apart, below the columns. Owners and managers can void today's paid orders.
 */
export function OrderBoard({
  restaurantId,
  branchId,
  initial,
  actions,
}: {
  restaurantId: string
  /** null on the counter: the PIN session's device decides the branch. */
  branchId: string | null
  initial: LiveBoard
  /** Page buttons shown in the board's toolbar, next to the sound switch (one row). */
  actions?: ReactNode
}) {
  const [board, setBoard] = useState(initial)
  const [now, setNow] = useState(() => new Date(initial.now))
  const [soundPref, storeSound] = useStoredString("local", SOUND_KEY, "on")
  const sound = soundPref === "on"
  // Sound is wanted by default, but browsers stay silent until the page has been tapped once.
  const [audible, setAudible] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [cancelFor, setCancelFor] = useState<OrderView | null>(null)
  const [voidFor, setVoidFor] = useState<OrderView | null>(null)
  const [phoneCol, setPhoneCol] = useState<OrderStatus>("new")
  const audio = useRef<AudioContext | null>(null)
  const soundButton = useRef<HTMLButtonElement>(null)
  const seen = useRef(new Set(initial.open.map((o) => o.id)))
  // Server clock minus this device's clock, so "waiting" times match the server.
  const offset = useRef<number | null>(null)

  const load = useCallback(async () => {
    const result = await liveOrdersAction({ restaurantId, branchId })
    if (!result.ok || !result.data) return
    const fresh = result.data
    offset.current = new Date(fresh.now).getTime() - Date.now()
    const arrived = fresh.open.filter((o) => o.status === "new" && !seen.current.has(o.id))
    for (const o of fresh.open) seen.current.add(o.id)
    if (arrived.length && audio.current && audio.current.state === "running") chime(audio.current)
    if (arrived.length) window.dispatchEvent(new Event(ORDERS_CHANGED))
    setBoard(fresh)
  }, [restaurantId, branchId])

  useEffect(() => {
    offset.current ??= new Date(initial.now).getTime() - Date.now()
    const poll = window.setInterval(() => void load(), POLL_MS)
    const clock = window.setInterval(() => setNow(new Date(Date.now() + (offset.current ?? 0))), 1000)
    return () => {
      window.clearInterval(poll)
      window.clearInterval(clock)
    }
  }, [load, initial.now])

  const startSound = useCallback(async (play: boolean) => {
    if (!audio.current) {
      const made = new AudioContext()
      made.onstatechange = () => setAudible(made.state === "running")
      audio.current = made
    }
    const ctx = audio.current
    await ctx.resume().catch(() => {})
    if (play && ctx.state === "running") chime(ctx)
  }, [])

  function toggleSound() {
    if (sound && audible) {
      storeSound("off")
      void audio.current?.suspend()
    } else {
      storeSound("on")
      void startSound(true)
    }
  }

  // Arriving from another dashboard page counts as the tap; after a fresh load the first tap anywhere does.
  useEffect(() => {
    if (!sound || audible) return
    if (navigator.userActivation?.hasBeenActive) void startSound(false)
    // The button handles its own tap, otherwise this would switch sound on and the click off again.
    const unlock = (e: PointerEvent) => {
      if (!soundButton.current?.contains(e.target as Node)) void startSound(false)
    }
    window.addEventListener("pointerup", unlock)
    return () => window.removeEventListener("pointerup", unlock)
  }, [sound, audible, startSound])

  useEffect(
    () => () => {
      if (audio.current) audio.current.onstatechange = null
      void audio.current?.close()
      audio.current = null
    },
    [],
  )

  async function move(order: OrderView, to: OrderStatus, reason: string | null = null) {
    setBusy(order.id)
    const result = await advanceOrderAction({ orderId: order.id, to, reason })
    if (result.ok) toast.success(result.message ?? "Saved.")
    else toast.error(result.error)
    await load()
    window.dispatchEvent(new Event(ORDERS_CHANGED))
    setBusy(null)
  }

  const lateAfter = board.lateAfterSeconds
  const live = board.open.filter((o) => !isOldOrder(o.placedAt, now))
  const old = board.open.filter((o) => isOldOrder(o.placedAt, now))
  const lateCount = live.filter((o) => o.status === "new" && waitedSeconds(o.placedAt, now) >= lateAfter).length

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <dl className="flex flex-wrap gap-2 text-sm">
          <div className="flex min-h-11 items-center gap-1.5 rounded-full border bg-white px-4">
            <dt className="text-muted-foreground">Today</dt>
            <dd className="font-semibold tabular-nums">
              {board.today.placed} {board.today.placed === 1 ? "order" : "orders"}
            </dd>
          </div>
          <div className="flex min-h-11 items-center gap-1.5 rounded-full border bg-white px-4">
            <dt className="text-muted-foreground">Paid</dt>
            <dd className="font-semibold tabular-nums">
              {board.today.paid} ·{" "}
              {formatMoney(board.today.paidMinor, board.open[0]?.currency ?? board.closed[0]?.currency ?? "PKR")}
            </dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-2">
          {actions}
          <Button variant="outline" className="h-11 bg-white" onClick={toggleSound} ref={soundButton} aria-pressed={sound && audible}>
            {sound && audible ? <Volume2Icon aria-hidden /> : <VolumeXIcon aria-hidden />}
            {!sound ? "Sound off" : audible ? "Sound on" : "Tap for sound"}
          </Button>
        </div>
      </div>

      {lateCount ? (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-xl bg-brand-lime px-4 py-3 text-sm font-semibold text-brand-black"
        >
          <BellRingIcon className="size-4 shrink-0" aria-hidden />
          {lateCount === 1 ? "1 new order is waiting" : `${lateCount} new orders are waiting`} over {Math.round(lateAfter / 60)}{" "}
          minutes.
        </p>
      ) : null}

      {/* Phones show one column at a time (UX audit Step 14); from md all three sit side by side. */}
      <div role="group" aria-label="Show orders" className={cn(SEGMENTED_TRACK, "md:hidden")}>
        {COLUMNS.map((col) => {
          const count = live.filter((o) => o.status === col.status).length
          return (
            <button
              key={col.status}
              type="button"
              aria-pressed={phoneCol === col.status}
              onClick={() => setPhoneCol(col.status)}
              className={segmentClass(phoneCol === col.status)}
            >
              {col.title}
              <span className="tabular-nums text-muted-foreground">{count}</span>
            </button>
          )
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const orders = live.filter((o) => o.status === col.status)
          return (
            <section
              key={col.status}
              aria-labelledby={`col-${col.status}`}
              className={cn("space-y-3 rounded-2xl bg-muted p-3", phoneCol !== col.status && "max-md:hidden")}
            >
              {/* Phones: the switcher above already names the column and its count. */}
              <h2 id={`col-${col.status}`} className="flex items-center justify-between px-1 font-semibold max-md:sr-only">
                {col.title}
                <span className="rounded-full bg-white px-2 text-sm tabular-nums">{orders.length}</span>
              </h2>
              {orders.length === 0 ? <p className="px-1 pb-1 text-sm text-muted-foreground">Nothing here.</p> : null}
              {orders.map((o) => {
                const waited = waitedSeconds(o.placedAt, now)
                const late = o.status === "new" && waited >= lateAfter
                const next = NEXT[o.status]
                return (
                  <article
                    key={o.id}
                    aria-label={`Order ${o.ticket}, ${o.table}`}
                    className={cn(
                      "space-y-3 rounded-2xl border bg-white p-4",
                      late && "border-brand-black ring-2 ring-brand-lime",
                    )}
                  >
                    <header className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-heading text-lg font-bold">#{o.ticket}</p>
                        <p className="truncate text-sm font-medium">{o.table}</p>
                      </div>
                      <span
                        className={cn(
                          "flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-sm tabular-nums",
                          late ? "bg-brand-lime font-semibold text-brand-black" : "text-muted-foreground",
                        )}
                        title="Time since the order was placed"
                      >
                        <ClockIcon className="size-3.5" aria-hidden />
                        {waitLabel(waited)}
                      </span>
                    </header>
                    <ul className="space-y-1 text-sm">
                      {o.items.map((item, i) => (
                        <li key={i} className="break-words">
                          <span className="font-semibold tabular-nums">{item.qty}×</span> {item.name}
                          {item.variant ? <span className="text-muted-foreground"> · {item.variant}</span> : null}
                          {item.note ? <span className="block pl-5 text-muted-foreground">“{item.note}”</span> : null}
                        </li>
                      ))}
                    </ul>
                    {o.note ? <p className="rounded-lg bg-muted px-3 py-2 text-sm break-words">“{o.note}”</p> : null}
                    <p className="flex justify-between text-sm font-semibold">
                      <span>Total</span>
                      <span className="tabular-nums">{formatMoney(o.totalMinor, o.currency)}</span>
                    </p>
                    <div className="flex gap-2">
                      {next ? (
                        <Button className="h-11 flex-1" disabled={busy === o.id} onClick={() => void move(o, next.to)}>
                          {busy === o.id ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
                          {next.label}
                        </Button>
                      ) : null}
                      {o.status !== "served" ? (
                        <Button
                          variant="outline"
                          className="h-11 bg-white"
                          disabled={busy === o.id}
                          onClick={() => setCancelFor(o)}
                        >
                          Cancel
                        </Button>
                      ) : null}
                    </div>
                  </article>
                )
              })}
            </section>
          )
        })}
      </div>

      {old.length ? (
        <OldOrders
          orders={old}
          restaurantId={restaurantId}
          branchId={branchId}
          busy={busy}
          next={NEXT}
          onMove={(o, to) => void move(o, to)}
          onCancel={setCancelFor}
          onDone={load}
        />
      ) : null}

      {board.closed.length ? (
        <details className="rounded-2xl border bg-white">
          <summary className="flex min-h-12 cursor-pointer items-center px-4 font-semibold">
            Closed today ({board.closed.length})
          </summary>
          <ul className="divide-y border-t">
            {board.closed.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span className="min-w-0">
                  <span className="font-semibold">#{o.ticket}</span> · {o.table} · {STATUS_LABEL[o.status]}
                  {o.closeReason ? <span className="block break-words text-muted-foreground">{o.closeReason}</span> : null}
                </span>
                <span className="flex items-center gap-3">
                  <span className="tabular-nums">{formatMoney(o.totalMinor, o.currency)}</span>
                  {board.canVoid && o.status === "paid" ? (
                    <Button variant="outline" className="h-11 bg-white" onClick={() => setVoidFor(o)}>
                      Void
                    </Button>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <ReasonDialog
        order={cancelFor}
        title="Cancel this order?"
        description="The guest sees that it was cancelled. A reason is optional."
        confirm="Cancel order"
        optional
        onClose={() => setCancelFor(null)}
        onConfirm={async (o, reason) => {
          await move(o, "cancelled", reason || null)
          setCancelFor(null)
        }}
      />
      <ReasonDialog
        order={voidFor}
        title="Void this paid order?"
        description="Use this when a payment was entered by mistake. The order's loyalty stamp is taken back. Give a reason."
        confirm="Void order"
        onClose={() => setVoidFor(null)}
        onConfirm={async (o, reason) => {
          const result = await voidOrderAction({ orderId: o.id, reason })
          if (result.ok) toast.success(result.message ?? "Voided.")
          else toast.error(result.error)
          if (result.ok) setVoidFor(null)
          await load()
        }}
      />
    </div>
  )
}

function ReasonDialog({
  order,
  title,
  description,
  confirm,
  optional = false,
  onClose,
  onConfirm,
}: {
  order: OrderView | null
  title: string
  description: string
  confirm: string
  optional?: boolean
  onClose: () => void
  onConfirm: (order: OrderView, reason: string) => Promise<void>
}) {
  const [reason, setReason] = useState("")
  const [pending, startTransition] = useTransition()
  const valid = optional ? reason.trim().length <= 140 : reason.trim().length >= 3 && reason.trim().length <= 140
  return (
    <Dialog
      open={order !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
          setReason("")
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {title} {order ? `#${order.ticket}` : ""}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <label htmlFor="order-reason" className="text-sm font-medium">
          Reason {optional ? <span className="font-normal text-muted-foreground">(optional)</span> : null}
        </label>
        <input
          id="order-reason"
          value={reason}
          maxLength={140}
          onChange={(e) => setReason(e.target.value)}
          className="h-12 w-full rounded-xl border bg-white px-3 text-base outline-none focus:border-brand-black focus:ring-2 focus:ring-ring/30"
        />
        <DialogFooter>
          <Button
            className="h-11"
            disabled={!valid || pending || !order}
            onClick={() =>
              startTransition(() => (order ? onConfirm(order, reason.trim()).then(() => setReason("")) : Promise.resolve()))
            }
          >
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            {confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
