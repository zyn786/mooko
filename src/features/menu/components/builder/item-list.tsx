"use client"

import { useRef, useState, useTransition } from "react"
import { CornerDownLeftIcon, Loader2Icon, PlusIcon, SearchIcon, SearchXIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useRequestId } from "@/lib/use-request-id"
import { saveItem } from "../../actions"
import type { MenuCategory, MenuItem } from "../../queries"
import { ItemRow, type ItemActions } from "./item-row"
import { SortableList } from "./sortable"

export const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "sold-out", label: "Sold out", test: (i: MenuItem) => !i.isAvailable },
  { id: "hidden", label: "Hidden", test: (i: MenuItem) => !i.isVisible },
  { id: "no-photo", label: "No photo", test: (i: MenuItem) => !i.imageUrl },
] as const
export type FilterId = (typeof FILTERS)[number]["id"]

const fold = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

/**
 * Items of the active category (sortable), or, while searching or filtering, matching items from every
 * category. Quick-add row (wide screens) adds an item with just a name and price.
 */
export function ItemList({
  restaurantId,
  category,
  categories,
  selectedId,
  query,
  onQuery,
  filter,
  onFilter,
  quickAdd,
  canAdd,
  onAdd,
  onReorder,
  onQuickAdded,
  actions,
}: {
  restaurantId: string
  category: MenuCategory
  categories: MenuCategory[]
  selectedId: string | null
  query: string
  onQuery: (q: string) => void
  filter: FilterId
  onFilter: (f: FilterId) => void
  quickAdd: boolean
  canAdd: boolean
  onAdd: () => void
  onReorder: (categoryId: string, ids: string[]) => void
  onQuickAdded: (id: string) => void
  actions: ItemActions
}) {
  const q = fold(query.trim())
  const narrowing = q.length > 0 || filter !== "all"
  const test = FILTERS.find((f) => f.id === filter)!.test
  const options = categories.map((c) => ({ id: c.id, name: c.name }))

  const rows: { item: MenuItem; label?: string }[] = narrowing
    ? categories.flatMap((c) =>
        c.items
          .filter((i) => test(i) && (!q || fold(`${i.name} ${i.description ?? ""} ${c.name}`).includes(q)))
          .map((item) => ({ item, label: c.name })),
      )
    : category.items.map((item) => ({ item }))

  return (
    <section aria-label={narrowing ? "Matching items" : `Items in ${category.name}`} className="flex min-h-0 flex-col">
      <div className="space-y-2 pb-2">
        <div className="relative">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && onQuery("")}
            placeholder="Search all items"
            aria-label="Search menu items"
            className="h-11 rounded-xl bg-white pl-9"
          />
        </div>
        <div role="group" aria-label="Filter items" className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {FILTERS.map((f) => {
            const on = filter === f.id
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={on}
                onClick={() => onFilter(f.id)}
                className={cn(
                  "relative hit-target inline-flex h-8 shrink-0 items-center rounded-full px-3 text-xs font-semibold whitespace-nowrap ring-1",
                  on ? "bg-brand-black text-white ring-brand-black" : "bg-white ring-black/10 hover:ring-black/25",
                )}
              >
                {f.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.06]">
        <div className="flex h-full flex-col">
          {narrowing ? (
            <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
              <p className="text-sm text-muted-foreground" role="status">
                {rows.length} {rows.length === 1 ? "match" : "matches"} in all categories
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="h-9"
                onClick={() => {
                  onQuery("")
                  onFilter("all")
                }}
              >
                <XIcon aria-hidden /> Clear
              </Button>
            </div>
          ) : (
            <header className="flex items-start justify-between gap-3 border-b px-4 py-3">
              <div className="min-w-0">
                <h2 dir="auto" className="font-heading text-lg leading-tight font-bold break-words">
                  {category.name}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {category.items.length} {category.items.length === 1 ? "item" : "items"}
                  {category.isVisible ? "" : " · hidden from guests"}
                </p>
                {category.description ? (
                  <p dir="auto" className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                    {category.description}
                  </p>
                ) : null}
              </div>
              <Button
                size="sm"
                variant={quickAdd ? "outline" : "default"}
                className={cn("h-9 shrink-0 max-md:hidden", quickAdd && "bg-white")}
                disabled={!canAdd}
                onClick={onAdd}
                aria-label={`Add item to ${category.name}`}
              >
                <PlusIcon aria-hidden /> Item
              </Button>
            </header>
          )}

          {quickAdd && !narrowing ? (
            <QuickAdd restaurantId={restaurantId} categoryId={category.id} disabled={!canAdd} onAdded={onQuickAdded} />
          ) : null}

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {rows.length ? (
              <SortableList
                ids={rows.map((r) => r.item.id)}
                names={Object.fromEntries(rows.map((r) => [r.item.id, r.item.name]))}
                onReorder={(ids) => onReorder(category.id, ids)}
              >
                <ul className="divide-y">
                  {rows.map(({ item, label }, i) => (
                    <ItemRow
                      key={item.id}
                      item={item}
                      index={i}
                      count={rows.length}
                      categories={options}
                      categoryLabel={label}
                      selected={item.id === selectedId}
                      sortable={!narrowing}
                      canDuplicate={canAdd}
                      actions={actions}
                    />
                  ))}
                </ul>
              </SortableList>
            ) : narrowing ? (
              <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                <SearchXIcon className="size-5 text-muted-foreground" aria-hidden />
                <p className="text-sm text-muted-foreground">No items match.</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 px-6 py-8 text-center">
                <p className="text-sm text-muted-foreground">
                  No items in <span dir="auto">{category.name}</span> yet.
                  {quickAdd ? " Type a name and price above, then press Enter." : ""}
                </p>
                {quickAdd ? null : (
                  <Button className="h-11" disabled={!canAdd} onClick={onAdd}>
                    <PlusIcon aria-hidden /> Add first item
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

/** Name + price, Enter adds and keeps focus in Name for the next one. */
function QuickAdd({
  restaurantId,
  categoryId,
  disabled,
  onAdded,
}: {
  restaurantId: string
  categoryId: string
  disabled: boolean
  onAdded: (id: string) => void
}) {
  const [name, setName] = useState("")
  const [price, setPrice] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()
  const request = useRequestId()
  const nameRef = useRef<HTMLInputElement>(null)

  function submit() {
    if (pending || disabled) return
    startTransition(async () => {
      const result = await saveItem({
        restaurantId,
        requestId: request.current(),
        categoryId,
        name,
        price,
        isAvailable: true,
        isVisible: true,
      })
      if (result.ok) {
        request.next()
        setName("")
        setPrice("")
        setErrors({})
        toast.success(`Added ${name.trim()}.`)
        if (result.data) onAdded(result.data.id)
      } else {
        setErrors(result.fieldErrors ?? {})
        if (!result.fieldErrors) toast.error(result.error)
      }
      nameRef.current?.focus()
    })
  }

  const error = errors.name ?? errors.price
  return (
    <form
      action={submit}
      aria-label="Quick add item"
      className="border-b bg-muted/30 px-3 py-2.5"
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
          e.preventDefault()
          submit()
        }
      }}
    >
      <div className="flex items-center gap-2">
        <Input
          ref={nameRef}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New item name"
          aria-label="New item name"
          maxLength={80}
          dir="auto"
          autoComplete="off"
          disabled={disabled}
          className="h-10 min-w-0 flex-1 bg-white"
          aria-invalid={errors.name ? true : undefined}
        />
        <Input
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="Price"
          aria-label="New item price"
          inputMode="decimal"
          disabled={disabled}
          className="h-10 w-24 bg-white tabular-nums"
          aria-invalid={errors.price ? true : undefined}
        />
        <Button type="submit" size="icon-lg" className="size-10" disabled={disabled || pending} aria-label="Add item">
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : <CornerDownLeftIcon aria-hidden />}
        </Button>
      </div>
      {error ? (
        <p className="mt-1.5 text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  )
}
