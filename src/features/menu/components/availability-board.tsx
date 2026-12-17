"use client"

import { useDeferredValue, useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { SearchIcon, UtensilsIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { EmptyState } from "@/components/dashboard/page-states"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Tabs, tabPanelProps, useTabsId, type TabItem } from "@/components/ui/tabs"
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
  const isAvailable = (i: { id: string; isAvailable: boolean }) => overrides[i.id] ?? i.isAvailable

  /** One category at a time, every category ("all"), or what is sold out right now ("sold-out"). */
  const firstWithItems = categories.find((c) => c.items.length > 0)?.id ?? "all"
  const [picked, setTab] = useState(firstWithItems)
  const tab = picked === "all" || picked === "sold-out" || categories.some((c) => c.id === picked) ? picked : firstWithItems
  const tabsId = useTabsId()
  const q = fold(deferred.trim())
  const searching = q.length > 0

  // Searching looks through every category; otherwise the open tab decides. An item that is
  // switched back on stays in "Sold out" until the tab changes, so a mis-tap can be undone in place.
  const [soldOutShown, setSoldOutShown] = useState<ReadonlySet<string>>(new Set())
  const visible = useMemo(() => {
    if (searching)
      return categories
        .map((c) => ({ ...c, items: c.items.filter((i) => fold(`${i.name} ${c.name}`).includes(q)) }))
        .filter((c) => c.items.length > 0)
    if (tab === "all") return categories.filter((c) => c.items.length > 0)
    if (tab === "sold-out")
      return categories
        .map((c) => ({ ...c, items: c.items.filter((i) => soldOutShown.has(i.id)) }))
        .filter((c) => c.items.length > 0)
    return categories.filter((c) => c.id === tab)
  }, [categories, q, searching, tab, soldOutShown])

  const soldOut = categories.flatMap((c) => c.items).filter((i) => !isAvailable(i)).length
  const tabs: TabItem[] = [
    { value: "all", label: "All", count: categories.reduce((n, c) => n + c.items.length, 0) },
    { value: "sold-out", label: "Sold out", count: soldOut, filter: true },
    ...categories.filter((c) => c.items.length > 0).map((c) => ({ value: c.id, label: c.name, count: c.items.length })),
  ]

  function changeTab(next: string) {
    if (next === "sold-out")
      setSoldOutShown(new Set(categories.flatMap((c) => c.items).filter((i) => !isAvailable(i)).map((i) => i.id)))
    setTab(next)
  }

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

      {searching ? null : <Tabs label="Menu categories" items={tabs} value={tab} onChange={changeTab} idBase={tabsId} />}

      <div {...(searching ? {} : tabPanelProps(tabsId, tab))} className="space-y-5">
        {visible.length === 0 ? (
          searching ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No items match &ldquo;{deferred.trim()}&rdquo;.</p>
          ) : (
            <div className="rounded-2xl border bg-white p-8 text-center">
              <p className="font-heading font-semibold">Nothing is sold out</p>
              <p className="mt-1 text-sm text-muted-foreground">When something runs out, turn off its switch and it shows here.</p>
            </div>
          )
        ) : (
          visible.map((category) => (
          <section key={category.id} aria-label={category.name} className="space-y-2">
            {searching || tab === "all" || tab === "sold-out" ? (
              <h2 className="px-1 text-sm font-semibold text-muted-foreground">{category.name}</h2>
            ) : null}
            <ul className="divide-y overflow-hidden rounded-2xl bg-white border">
              {category.items.map((item) => {
                const available = isAvailable(item)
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
    </div>
  )
}
