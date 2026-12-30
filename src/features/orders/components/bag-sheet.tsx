"use client"

import { useRef } from "react"
import { CoffeeIcon, Loader2Icon, XIcon } from "lucide-react"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Thumb } from "@/features/menu/components/public/mini-card"
import type { MenuItem } from "@/features/menu/queries"
import { NOTE_MAX, type CartLine } from "@/lib/engines/order/core"
import { formatMoney } from "@/lib/money"
import { Stepper } from "./stepper"

/** `index` is the line's place in the stored bag. */
export type BagLine = { line: CartLine; item: MenuItem; price: number; index: number }

/** "Your order": the lines, a note for the staff and Send order. */
export function BagSheet({
  open,
  onOpenChange,
  tableLabel,
  lines,
  currency,
  total,
  earnsStamp,
  note,
  onNote,
  onQty,
  onEdit,
  message,
  pending,
  onSend,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  tableLabel: string
  lines: BagLine[]
  currency: string
  total: number
  earnsStamp: boolean
  note: string
  onNote: (note: string) => void
  onQty: (index: number, qty: number) => void
  onEdit: (line: BagLine) => void
  /** What went wrong, or what just sold out. */
  message: string | null
  pending: boolean
  onSend: () => void
}) {
  const title = useRef<HTMLHeadingElement>(null)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          title.current?.focus()
        }}
        className="mx-auto flex max-h-[90dvh] max-w-md flex-col gap-0 overflow-hidden rounded-t-3xl bg-white md:top-1/2 md:bottom-auto md:-translate-y-1/2 md:rounded-3xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-5 pb-3">
          <div className="min-w-0">
            <SheetTitle ref={title} tabIndex={-1} className="font-heading text-[1.375rem] leading-7 font-bold tracking-tight outline-none">
              Your order
            </SheetTitle>
            <SheetDescription className="text-[13px] break-words">{tableLabel} · Pay at the counter</SheetDescription>
          </div>
          <SheetClose aria-label="Close" className="pressable grid size-11 shrink-0 place-items-center rounded-full bg-muted">
            <XIcon className="size-5" aria-hidden />
          </SheetClose>
        </div>

        {lines.length ? (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
              <ul className="divide-y">
                {lines.map((l) => (
                  <li key={`${l.line.menuItemId}:${l.line.variant}:${l.line.note}`} className="flex items-center gap-3 py-3">
                    <Thumb item={l.item} className="size-14" />
                    <button
                      type="button"
                      aria-label={`Edit ${l.item.name}`}
                      onClick={() => onEdit(l)}
                      className="min-w-0 flex-1 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <span className="line-clamp-2 font-heading leading-[1.375rem] font-semibold break-words">{l.item.name}</span>
                      <span className="block truncate text-[13px] text-muted-foreground">
                        {[l.line.variant, l.line.note].filter(Boolean).map((part) => `${part} · `)}
                        <span className="underline underline-offset-2">Edit</span>
                      </span>
                      <span className="block text-[13px] font-medium tabular-nums">{formatMoney(l.price * l.line.qty, currency)}</span>
                    </button>
                    <Stepper value={l.line.qty} label={l.item.name} min={0} onChange={(qty) => onQty(l.index, qty)} />
                  </li>
                ))}
              </ul>
              {earnsStamp ? (
                <p className="mt-1 mb-4 flex items-center gap-3 rounded-xl bg-brand-lime/40 px-4 py-3 text-[15px]">
                  <CoffeeIcon className="size-5 shrink-0" aria-hidden />
                  A paid order earns a stamp on your card.
                </p>
              ) : null}
              <label className="flex flex-col gap-2 text-[15px] font-semibold">
                Note for staff (optional)
                <textarea
                  value={note}
                  maxLength={NOTE_MAX}
                  rows={2}
                  onChange={(e) => onNote(e.target.value)}
                  placeholder="Bring the drinks first"
                  className="w-full resize-none rounded-xl border border-input bg-white px-4 py-3 text-base font-normal outline-none placeholder:text-muted-foreground focus:border-brand-black focus:ring-2 focus:ring-ring/30"
                />
              </label>
            </div>
            <div className="flex shrink-0 flex-col gap-2 border-t bg-white px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <p role="alert" className="text-center text-[13px] text-destructive empty:hidden">
                {message}
              </p>
              <button
                type="button"
                disabled={pending}
                aria-busy={pending}
                onClick={onSend}
                className="pressable flex h-12 w-full items-center justify-between gap-3 rounded-full bg-brand-lime px-6 text-[15px] font-semibold text-brand-black disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="flex items-center gap-2">
                  {pending ? <Loader2Icon className="size-4 animate-spin" aria-hidden /> : null}
                  {pending ? "Sending…" : "Send order"}
                </span>
                <span className="tabular-nums">{formatMoney(total, currency)}</span>
              </button>
            </div>
          </>
        ) : (
          <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <p role="status" className="py-6 text-center text-[15px] text-muted-foreground">
              {message ?? "Nothing here yet. Tap + on a dish to add it."}
            </p>
            <SheetClose className="pressable h-12 w-full rounded-full bg-brand-lime text-[15px] font-semibold text-brand-black">Back to the menu</SheetClose>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
