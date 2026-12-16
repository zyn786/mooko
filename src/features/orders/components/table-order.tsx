"use client"

import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2Icon, MinusIcon, PlusIcon, ShoppingBagIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { MenuBrowser } from "@/features/menu/components/public/menu-browser"
import type { MenuCategory, MenuItem } from "@/features/menu/queries"
// The order engine's pure rules (no server code): the cart can't offer what the RPC refuses.
import { addToCart, MAX_QTY, NOTE_MAX, setQty, unitPrice, type CartLine } from "@/lib/engines/order/core"
import { formatMoney } from "@/lib/money"
import { placeOrderAction } from "../actions"
import { useStoredString } from "./browser-store"

function parseCart(raw: string): CartLine[] {
  try {
    const v: unknown = JSON.parse(raw)
    return Array.isArray(v)
      ? v.filter(
          (l): l is CartLine =>
            typeof l === "object" && l !== null && typeof l.menuItemId === "string" && Number.isInteger(l.qty) && l.qty > 0,
        )
      : []
  } catch {
    return []
  }
}

/**
 * The table menu (V2, M8): the normal guest menu with "Add" in each item sheet and a cart bar.
 * The cart lives in this tab only (sessionStorage, per table) — nothing is queued offline; the
 * order is sent when the guest taps "Place order", with a key that makes a double tap harmless.
 */
export function TableOrder({
  tag,
  tableLabel,
  restaurantName,
  restaurantSlug,
  currency,
  categories,
}: {
  tag: string
  tableLabel: string
  restaurantName: string
  restaurantSlug: string
  currency: string
  categories: MenuCategory[]
}) {
  const items = useMemo(() => new Map(categories.flatMap((c) => c.items).map((i) => [i.id, i])), [categories])
  // The cart survives a reload of this tab; lines whose item left the menu or sold out drop out.
  const [raw, store] = useStoredString("session", `mooko:cart:${tag}`, "[]")
  const cart = useMemo(() => parseCart(raw), [raw])
  const setCart = (update: (c: CartLine[]) => CartLine[]) => store(JSON.stringify(update(cart)))
  const [note, setNote] = useState("")
  const [open, setOpen] = useState(false)
  // One key per cart content: a double tap resends the same order, a changed cart is a new one.
  const [sent, setSent] = useState<{ raw: string; key: string } | null>(null)
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  const lines = cart.flatMap((l, index) => {
    const item = items.get(l.menuItemId)
    const price = item?.isAvailable ? unitPrice(item, l.variant) : null
    return item && price !== null ? [{ line: l, item, price, index }] : []
  })
  const count = lines.reduce((n, l) => n + l.line.qty, 0)
  const total = lines.reduce((n, l) => n + l.price * l.line.qty, 0)

  function place() {
    const key = sent?.raw === raw ? sent.key : crypto.randomUUID()
    setSent({ raw, key })
    startTransition(async () => {
      const result = await placeOrderAction({
        tag,
        clientKey: key,
        note: note.trim() || null,
        items: lines.map(({ line }) => line),
      })
      if (!result.ok || !result.data) {
        toast.error(result.ok ? "Something went wrong. Please try again." : result.error)
        return
      }
      router.push(`/orders/${result.data.orderId}`)
      store(null)
    })
  }

  return (
    <div className={cn(count > 0 && "pb-24")}>
      <p className="mx-4 mt-3 flex min-h-11 items-center justify-center rounded-xl bg-brand-lime px-4 text-center text-sm font-semibold text-brand-black">
        Ordering for {tableLabel} · pay at the counter
      </p>
      <MenuBrowser
        categories={categories}
        restaurantName={restaurantName}
        restaurantSlug={restaurantSlug}
        itemAction={(item, close) => (
          <AddToOrder
            item={item}
            onAdd={(line) => {
              setCart((c) => addToCart(c, line))
              toast.success(`Added ${item.name}.`)
              close()
            }}
          />
        )}
      />

      {count > 0 ? (
        <div className="safe-px fixed inset-x-0 bottom-0 z-40 border-t bg-white pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <Button className="mx-auto flex h-12 w-full max-w-xl justify-between rounded-xl px-5" onClick={() => setOpen(true)}>
            <span className="flex items-center gap-2">
              <ShoppingBagIcon aria-hidden /> View order · {count} {count === 1 ? "item" : "items"}
            </span>
            <span className="tabular-nums">{formatMoney(total, currency)}</span>
          </Button>
        </div>
      ) : null}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="mx-auto flex max-h-[92dvh] max-w-xl flex-col overflow-hidden rounded-t-3xl">
          <div className="px-5 pt-5 sm:px-6">
            <SheetTitle className="font-heading text-xl font-bold">Your order</SheetTitle>
            <SheetDescription>
              {tableLabel} · {restaurantName}. Staff confirm it, and you pay at the counter.
            </SheetDescription>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3 sm:px-6">
            {lines.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Your order is empty.</p>
            ) : (
              <ul className="divide-y">
                {lines.map(({ line, item, price, index }) => (
                  <li key={`${line.menuItemId}:${line.variant}:${line.note}`} className="flex items-start gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium break-words">
                        {item.name}
                        {line.variant ? <span className="text-muted-foreground"> · {line.variant}</span> : null}
                      </p>
                      {line.note ? <p className="text-sm break-words text-muted-foreground">“{line.note}”</p> : null}
                      <p className="text-sm tabular-nums text-muted-foreground">{formatMoney(price * line.qty, currency)}</p>
                    </div>
                    <Stepper
                      value={line.qty}
                      label={item.name}
                      onChange={(qty) => setCart((c) => setQty(c, index, qty))}
                    />
                  </li>
                ))}
              </ul>
            )}
            <label className="mt-3 block text-sm font-medium" htmlFor="order-note">
              Note for the staff <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <textarea
              id="order-note"
              value={note}
              maxLength={NOTE_MAX}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              className="mt-1.5 w-full rounded-xl border bg-white px-3 py-2 text-base outline-none focus:border-brand-black focus:ring-2 focus:ring-ring/30"
              placeholder="E.g. bring the chai first"
            />
          </div>
          <div className="shrink-0 border-t bg-white px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6">
            <Button className="h-12 w-full justify-between rounded-xl px-5" disabled={pending || lines.length === 0} onClick={place}>
              <span className="flex items-center gap-2">
                {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
                Place order
              </span>
              <span className="tabular-nums">{formatMoney(total, currency)}</span>
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function AddToOrder({ item, onAdd }: { item: MenuItem; onAdd: (line: CartLine) => void }) {
  const [variant, setVariant] = useState<string | null>(item.variants[0]?.label ?? null)
  const [qty, setQtyState] = useState(1)
  const [note, setNote] = useState("")
  const price = unitPrice(item, variant)

  if (!item.isAvailable) {
    return <p className="py-2 text-center text-sm font-medium text-muted-foreground">Sold out right now.</p>
  }
  return (
    <div className="space-y-3">
      {item.variants.length ? (
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Choose an option</legend>
          {item.variants.map((v) => (
            <label
              key={v.label}
              className={cn(
                "pressable inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/50",
                variant === v.label ? "border-brand-black bg-brand-black text-white" : "bg-white",
              )}
            >
              <input
                type="radio"
                name={`variant-${item.id}`}
                className="sr-only"
                checked={variant === v.label}
                onChange={() => setVariant(v.label)}
              />
              {v.label} · {formatMoney(v.priceMinor, item.currency)}
            </label>
          ))}
        </fieldset>
      ) : null}
      <input
        aria-label="Note for this item (optional)"
        value={note}
        maxLength={NOTE_MAX}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note (optional), e.g. no onions"
        className="h-12 w-full rounded-xl border bg-white px-3 text-base outline-none focus:border-brand-black focus:ring-2 focus:ring-ring/30"
      />
      <div className="flex items-center gap-3">
        <Stepper value={qty} label={item.name} min={1} onChange={setQtyState} />
        <Button
          className="h-12 flex-1 justify-between rounded-xl px-4"
          disabled={price === null}
          onClick={() => onAdd({ menuItemId: item.id, variant, qty, note: note.trim() || null })}
        >
          <span>Add</span>
          <span className="tabular-nums">{price === null ? "" : formatMoney(price * qty, item.currency)}</span>
        </Button>
      </div>
    </div>
  )
}

function Stepper({
  value,
  label,
  onChange,
  min = 0,
}: {
  value: number
  label: string
  onChange: (n: number) => void
  min?: number
}) {
  return (
    <div className="flex shrink-0 items-center rounded-xl border bg-white" role="group" aria-label={`Quantity of ${label}`}>
      <button
        type="button"
        className="pressable grid size-11 place-items-center rounded-l-xl disabled:opacity-40"
        aria-label={value <= 1 && min === 0 ? `Remove ${label}` : `One less ${label}`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        {value <= 1 && min === 0 ? <Trash2Icon className="size-4" aria-hidden /> : <MinusIcon className="size-4" aria-hidden />}
      </button>
      <span className="w-7 text-center font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="pressable grid size-11 place-items-center rounded-r-xl disabled:opacity-40"
        aria-label={`One more ${label}`}
        disabled={value >= MAX_QTY}
        onClick={() => onChange(value + 1)}
      >
        <PlusIcon className="size-4" aria-hidden />
      </button>
    </div>
  )
}
