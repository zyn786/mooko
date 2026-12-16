"use client"

import { useDeferredValue, useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { SearchIcon, UtensilsIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { EmptyState } from "@/components/dashboard/page-states"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { setCounterAvailabilityAction } from "@/features/identity/actions"
import { itemPriceLabel } from "../format"
import { setItemAvailability } from "../actions"
import type { MenuItem } from "../queries"

type BoardCategory = {
  id: string
  name: string
  items: Pick<MenuItem, "id" | "name" | "isAvailable" | "priceMinor" | "currency">[]
}

const fold = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()

/**
 * Staff view of the menu: mark items available / sold out. Nothing else is editable
 * (enforced server-side by set_menu_item_availability). `counter`: the V2 counter screen (/staff),
 * where a PIN session is checked instead of a dashboard membership.
 */
export function AvailabilityBoard(
  props: { categories: BoardCategory[] } & ({ restaurantId: string; counter?: false } | { counter: true }),
) {
  const { categories } = props
  const router = useRouter()
  const [query, setQuery] = useState("")
  const deferred = useDeferredValue(query)
  // Optimistic overrides by item id; cleared when the server confirms or rejects.
  const [overrides, setOverrides] = useState<Record<string, boolean>>({})
  const [, startTransition] = useTransition()

  const visible = useMemo(() => {
    const q = fold(deferred.trim())
    return categories
      .map((c) => ({ ...c, items: q ? c.items.filter((i) => fold(`${i.name} ${c.name}`).includes(q)) : c.items }))
      .filter((c) => c.items.length > 0)
  }, [categories, deferred])

  const soldOut = categories.flatMap((c) => c.items).filter((i) => !(overrides[i.id] ?? i.isAvailable)).length

  function toggle(itemId: string, next: boolean) {
    setOverrides((o) => ({ ...o, [itemId]: next }))
    startTransition(async () => {
      const result = props.counter
        ? await setCounterAvailabilityAction({ itemId, isAvailable: next })
        : await setItemAvailability({ restaurantId: props.restaurantId, itemId, isAvailable: next })
      if (result.ok) toast.success(result.message ?? "Saved.")
      else {
        toast.error(result.error)
        // A counter shift that ended (idle, revoked device) falls back to the PIN screen.
        if (props.counter) router.refresh()
        setOverrides((o) => Object.fromEntries(Object.entries(o).filter(([id]) => id !== itemId)))
      }
    })
  }

  if (!categories.some((c) => c.items.length)) {
    return (
      <EmptyState
        icon={<UtensilsIcon className="size-5" aria-hidden />}
        title="No menu items yet"
        body="Your manager hasn't added menu items yet."
      />
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find an item"
            aria-label="Find an item"
            className="h-11 rounded-xl bg-white pl-9"
          />
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {soldOut === 0 ? "Everything is available." : `${soldOut} ${soldOut === 1 ? "item" : "items"} sold out.`}
        </p>
      </div>

      {visible.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">No items match &ldquo;{deferred.trim()}&rdquo;.</p>
      ) : (
        visible.map((category) => (
          <section key={category.id} aria-label={category.name} className="space-y-2">
            <h2 className="px-1 text-sm font-semibold text-muted-foreground">{category.name}</h2>
            <ul className="divide-y overflow-hidden rounded-2xl bg-white border">
              {category.items.map((item) => {
                const available = overrides[item.id] ?? item.isAvailable
                const id = `avail-${item.id}`
                return (
                  <li key={item.id} className="flex min-h-16 items-center justify-between gap-4 px-4 py-2">
                    <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
                      <span className={cn("block font-medium break-words", !available && "text-muted-foreground line-through")}>
                        {item.name}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {itemPriceLabel(item)}
                        {available ? "" : " · Sold out"}
                      </span>
                    </label>
                    <Switch
                      id={id}
                      checked={available}
                      onCheckedChange={(v) => toggle(item.id, v)}
                      aria-label={`${item.name} available`}
                    />
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}
