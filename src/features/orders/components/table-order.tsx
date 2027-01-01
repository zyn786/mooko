"use client"

import { useEffect, useMemo, useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { MenuBrowser } from "@/features/menu/components/public/menu-browser"
import { flyDish } from "@/features/menu/components/public/fly-dish"
import type { MenuCategory, MenuItem } from "@/features/menu/queries"
import { guestToast } from "@/features/public-page/guest-toast"
import { useStoredString } from "@/lib/browser-store"
import type { Visit } from "@/lib/engines/order"
// The order engine's pure rules (no server code): the bag can't offer what the RPC refuses.
import {
  addToCart,
  defaultVariant,
  OPEN_STATUSES,
  parseBag,
  replaceLine,
  setQty,
  STATUS_LABEL,
  stringifyBag,
  unitPrice,
  type CartLine,
  type OrderStatus,
} from "@/lib/engines/order/core"
import { formatMoney } from "@/lib/money"
import { placeOrderAction } from "../actions"
import { bagKey, sentBagKey } from "../bag-keys"
import { seenEnded, useOrderUpdates } from "../use-order-updates"
import { BagSheet, type BagLine } from "./bag-sheet"
import { DishForm } from "./dish-form"

const BUTTON =
  "pressable pointer-events-auto flex h-12 min-w-0 flex-1 items-center justify-between gap-2 rounded-full bg-brand-lime px-5 text-[15px] font-semibold whitespace-nowrap text-brand-black shadow-lg max-[359px]:px-3.5 max-[359px]:text-[13px] md:ml-auto md:max-w-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

/**
 * The table menu (V2, M8): the guest menu with + on every dish and a bag. The bag stays in this
 * browser for three hours, per table. Nothing is queued offline: the order goes when the guest taps
 * "Send order", with a key that makes a double tap or a retry harmless.
 */
export function TableOrder({
  tag,
  tableLabel,
  place,
  restaurantName,
  restaurantSlug,
  currency,
  categories,
  visit,
  earnsStamp,
  ai,
}: {
  tag: string
  tableLabel: string
  place: string | null
  restaurantName: string
  restaurantSlug: string
  currency: string
  categories: MenuCategory[]
  visit: Visit
  /** The café runs a stamp card. */
  earnsStamp: boolean
  /** "Help me choose" takes the guest's own words. */
  ai: boolean
}) {
  const router = useRouter()
  const items = useMemo(() => new Map(categories.flatMap((c) => c.items).map((i) => [i.id, i])), [categories])
  const [raw, store] = useStoredString("local", bagKey(tag), "")
  const [openedAt] = useState(() => Date.now())
  const bag = useMemo(() => parseBag(raw, openedAt), [raw, openedAt])
  const save = (lines: CartLine[]) => store(lines.length ? stringifyBag(lines, Date.now()) : null)

  const [dish, setDish] = useState<MenuItem | null>(null)
  const [editing, setEditing] = useState<BagLine | null>(null)
  const [bagOpen, setBagOpen] = useState(false)
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)
  // One key per order content: a retry sends the same order again, a changed one is a new order.
  const [sent, setSent] = useState<{ content: string; key: string } | null>(null)
  const [pending, startTransition] = useTransition()

  // Dishes that left the menu drop out; one that sold out is named, so the guest knows why.
  const lines = bag.flatMap((line, index): BagLine[] => {
    const item = items.get(line.menuItemId)
    const price = item?.isAvailable ? unitPrice(item, line.variant) : null
    return item && price !== null ? [{ line, item, price, index }] : []
  })
  const gone = [...new Set(bag.map((l) => items.get(l.menuItemId)).filter((i) => i && !i.isAvailable).map((i) => i!.name))]
  const soldOut = gone.length ? `${gone.join(" and ")} just sold out, so I took it off your order.` : null
  const count = lines.reduce((n, l) => n + l.line.qty, 0)
  const total = lines.reduce((n, l) => n + l.price * l.line.qty, 0)
  const counts = new Map<string, number>()
  for (const { line } of lines) counts.set(line.menuItemId, (counts.get(line.menuItemId) ?? 0) + line.qty)

  // The order being made: shown on the bottom button until there is something new in the bag. The
  // number is unknown between sending and the first update.
  const [order, setOrder] = useState<{ id: string; ticket: number | null; status: OrderStatus } | null>(visit.open)
  useOrderUpdates(order?.id ?? null, (next) => {
    const same = next.status === order?.status
    if (same && next.ticket === order.ticket) return
    setOrder(OPEN_STATUSES.includes(next.status) ? { id: next.id, ticket: next.ticket, status: next.status } : null)
    if (same || seenEnded.has(next.id)) return
    // A refusal must not go unseen.
    if (next.status === "cancelled") router.push(`/orders/${next.id}`)
    else guestToast(`Order ${next.ticket}: ${STATUS_LABEL[next.status].toLowerCase()}`)
  })

  // "Change my order" on a cancelled order comes back here with the bag open.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (window.location.hash !== "#bag") return
      window.history.replaceState(window.history.state, "", window.location.pathname)
      setBagOpen(true)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  /** False, with a message, when the bag can't take it. */
  function put(next: CartLine[]) {
    if (stringifyBag(next, 0) === stringifyBag(bag, 0)) {
      guestToast("That’s the most one order can take")
      return false
    }
    save(next)
    setError(null)
    return true
  }
  function add(dishes: MenuItem[]) {
    const next = dishes.reduce(
      (cart, d) => addToCart(cart, { menuItemId: d.id, variant: defaultVariant(d), qty: 1, note: null }),
      bag,
    )
    if (!put(next)) return false
    const first = dishes[0]!
    if (!count && dishes.length === 1 && first.variants.length > 1) {
      guestToast(`${defaultVariant(first)} added. Tap the dish for other sizes`)
    }
    return true
  }
  function openDish(item: MenuItem | null) {
    setEditing(null)
    setDish(item)
  }

  function send() {
    const clean = { note: note.trim() || null, items: lines.map((l) => l.line) }
    const content = JSON.stringify(clean)
    const key = sent?.content === content ? sent.key : crypto.randomUUID()
    setSent({ content, key })
    setError(null)
    startTransition(async () => {
      const result = await placeOrderAction({ tag, clientKey: key, ...clean }).catch(() => null)
      if (!result) {
        setError("No connection. Your order is still here, so try again.")
        return
      }
      if (!result.ok || !result.data) {
        setError(result.ok ? "That didn’t send. Please try again." : result.error)
        // Something may have sold out: load the menu as it is now.
        router.refresh()
        return
      }
      try {
        // For "Change my order", should the staff not take it.
        sessionStorage.setItem(sentBagKey(result.data.orderId), stringifyBag(clean.items, Date.now()))
      } catch {
        // Private mode: that button just isn't offered.
      }
      store(null)
      // Next keeps this page while the guest is on the order page: leave it ready to come back to.
      setOrder({ id: result.data.orderId, ticket: null, status: "new" })
      setBagOpen(false)
      setNote("")
      router.push(`/orders/${result.data.orderId}`)
    })
  }

  return (
    <>
      <MenuBrowser
        categories={categories}
        restaurantName={restaurantName}
        restaurantSlug={restaurantSlug}
        place={place}
        ai={ai}
        notice={
          <section aria-label="Your table" className="flex items-baseline justify-between gap-3 rounded-2xl border bg-white px-4 py-3">
            <p className="min-w-0 font-heading font-semibold break-words">Ordering for {tableLabel}</p>
            <Link
              href={`/b/${restaurantSlug}/menu`}
              className="-my-3 shrink-0 py-3 text-[13px] text-muted-foreground underline underline-offset-4"
            >
              Not your table?
            </Link>
          </section>
        }
        ordering={{
          counts,
          add,
          openBag: () => setBagOpen(true),
          dish,
          onDish: openDish,
          past: visit.past,
          form: (item, more) => (
            <DishForm
              key={editing ? `edit-${editing.index}` : "add"}
              item={item}
              line={editing?.line ?? null}
              onSubmit={(line) => {
                if (editing) {
                  save(replaceLine(bag, editing.index, line))
                  setBagOpen(true)
                } else {
                  if (!put(addToCart(bag, line))) return
                  flyDish(document.querySelector(`[data-dish="${item.id}"] img`), item.imageUrl)
                }
                openDish(null)
              }}
            >
              {editing ? null : more}
            </DishForm>
          ),
          button: count ? (
            <button type="button" data-order-button aria-haspopup="dialog" onClick={() => setBagOpen(true)} className={BUTTON}>
              <span className="tabular-nums">View order · {count}</span>
              <span className="tabular-nums">{formatMoney(total, currency)}</span>
            </button>
          ) : order ? (
            <Link href={`/orders/${order.id}`} data-order-button className={BUTTON}>
              <span className="truncate tabular-nums">Order {order.ticket}</span>
              <span className="flex items-center gap-2">
                <span aria-hidden className="size-2 rounded-full bg-brand-black" />
                {STATUS_LABEL[order.status]}
              </span>
            </Link>
          ) : null,
        }}
      />

      <BagSheet
        open={bagOpen}
        onOpenChange={(open) => {
          setBagOpen(open)
          // Seen now: forget the dishes that sold out, and the last error.
          if (open) return
          setError(null)
          if (soldOut) save(lines.map((l) => l.line))
        }}
        tableLabel={tableLabel}
        lines={lines}
        currency={currency}
        total={total}
        earnsStamp={earnsStamp}
        note={note}
        onNote={setNote}
        onQty={(index, qty) => save(setQty(bag, index, qty))}
        onEdit={(line) => {
          setBagOpen(false)
          setEditing(line)
          setDish(line.item)
        }}
        message={soldOut ?? error}
        pending={pending}
        onSend={send}
      />
    </>
  )
}
