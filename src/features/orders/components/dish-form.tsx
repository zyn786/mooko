"use client"

import { useState, type ReactNode } from "react"
import { Input } from "@/components/ui/input"
import type { MenuItem } from "@/features/menu/queries"
import { defaultVariant, NOTE_MAX, unitPrice, type CartLine } from "@/lib/engines/order/core"
import { formatMoney } from "@/lib/money"
import { Stepper } from "./stepper"

/** In the dish sheet: size, note for the kitchen, `children`, then quantity and Add, which stay in view. */
export function DishForm({
  item,
  line,
  onSubmit,
  children,
}: {
  item: MenuItem
  /** The bag line being changed; null when adding. */
  line: CartLine | null
  onSubmit: (line: CartLine) => void
  children: ReactNode
}) {
  const [variant, setVariant] = useState(line ? line.variant : defaultVariant(item))
  const [qty, setQty] = useState(line?.qty ?? 1)
  const [note, setNote] = useState(line?.note ?? "")
  const price = unitPrice(item, variant)

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (price !== null) onSubmit({ menuItemId: item.id, variant, qty, note: note.trim() || null })
      }}
    >
      {item.variants.length ? (
        <fieldset className="mt-1">
          <legend className="mb-2 text-[15px] font-semibold">Size</legend>
          <div className="flex flex-wrap gap-2">
            {item.variants.map((v) => (
              <label
                key={v.label}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-input px-4 text-[13px] font-medium transition-colors has-checked:border-brand-black has-checked:bg-brand-black has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
              >
                <input
                  type="radio"
                  name="variant"
                  className="sr-only"
                  checked={variant === v.label}
                  onChange={() => setVariant(v.label)}
                />
                {v.label}
                <span className="tabular-nums opacity-70">{formatMoney(v.priceMinor, item.currency)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      <label className="mt-1 flex flex-col gap-2 text-[15px] font-semibold">
        Note for the kitchen (optional)
        <Input
          value={note}
          maxLength={NOTE_MAX}
          autoComplete="off"
          onChange={(e) => setNote(e.target.value)}
          placeholder="Less ice, extra hot"
          className="h-12 bg-white text-base font-normal"
        />
      </label>
      <p className="text-[13px] text-muted-foreground">Allergies? Ask the staff before you order.</p>

      {children}

      <div className="sticky bottom-0 z-10 -mx-5 mt-1 flex items-center gap-3 border-t bg-white px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Stepper value={qty} label={item.name} min={1} onChange={setQty} />
        <button
          type="submit"
          disabled={price === null}
          className="pressable h-12 min-w-0 flex-1 rounded-full bg-brand-lime px-4 text-[15px] font-semibold text-brand-black tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {line ? "Update" : "Add"}
          {price === null ? null : ` · ${formatMoney(price * qty, item.currency)}`}
        </button>
      </div>
    </form>
  )
}
