"use client"

import { useDeferredValue, useMemo, useState, useTransition } from "react"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CopyPlusIcon,
  EyeOffIcon,
  ImageIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  StarIcon,
  Trash2Icon,
  UtensilsIcon,
} from "lucide-react"
import { toast } from "sonner"
import { notifyPreviewSaved } from "@/components/dashboard/preview-events"
import { cn } from "cn"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"
import { deleteCategory, deleteItem, duplicateItem, moveCategory, moveItem, setItemAvailability } from "../actions"
import type { Menu } from "../queries"
import { CategoryDialog } from "./category-dialog"
import { ItemDialog } from "./item-dialog"

export function MenuEditor({ restaurantId, menu, currency }: { restaurantId: string; menu: Menu; currency: string }) {
  const [pending, startTransition] = useTransition()
  const [query, setQuery] = useState("")
  const deferred = useDeferredValue(query)
  const categoryOptions = menu.categories.map((c) => ({ id: c.id, name: c.name }))
  const fold = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
  const q = fold(deferred.trim())
  const searching = q.length > 0
  // While searching, show only matching items (categories match by name too) and hide reordering.
  const categories = useMemo(
    () =>
      !searching
        ? menu.categories
        : menu.categories
            .map((c) =>
              fold(c.name).includes(q)
                ? c
                : { ...c, items: c.items.filter((i) => fold(`${i.name} ${i.description ?? ""}`).includes(q)) },
            )
            .filter((c) => c.items.length > 0 || fold(c.name).includes(q)),
    [menu.categories, q, searching],
  )

  function run(action: () => Promise<{ ok: boolean; error?: string; message?: string }>, quiet = false) {
    startTransition(async () => {
      const result = await action()
      if (!result.ok) toast.error(result.error ?? "Something went wrong.")
      else {
        if (!quiet && result.message) toast.success(result.message)
        notifyPreviewSaved()
      }
    })
  }

  if (menu.categories.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-white px-6 py-12 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-muted">
          <UtensilsIcon className="size-5" aria-hidden />
        </span>
        <p className="font-heading font-semibold">Start your menu</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Add a category like &ldquo;Coffee&rdquo; or &ldquo;Breakfast&rdquo;, then add items to it.
        </p>
        <CategoryDialog
          restaurantId={restaurantId}
          trigger={
            <Button className="min-h-11">
              <PlusIcon aria-hidden /> Add category
            </Button>
          }
        />
      </div>
    )
  }

  const allItems = menu.categories.flatMap((c) => c.items)
  const itemCount = allItems.length
  const soldOut = allItems.filter((i) => !i.isAvailable).length
  const hidden = allItems.filter((i) => !i.isVisible).length + menu.categories.filter((c) => !c.isVisible).length
  const stats = [
    { label: menu.categories.length === 1 ? "category" : "categories", value: menu.categories.length },
    { label: itemCount === 1 ? "item" : "items", value: itemCount },
    { label: "sold out", value: soldOut, tone: soldOut ? "warn" : undefined },
    { label: "hidden", value: hidden },
  ]

  return (
    <div className="space-y-6" aria-busy={pending}>
      <ul aria-label="Menu at a glance" className="rise flex flex-wrap gap-2 [--i:1]">
        {stats.map((s) => (
          <li
            key={s.label}
            className={cn(
              "inline-flex items-baseline gap-1.5 rounded-full px-4 py-1.5 text-sm ring-1",
              s.tone === "warn" ? "bg-amber-50 text-amber-950 ring-amber-200" : "bg-white ring-black/[0.06]",
            )}
          >
            <span className="font-heading font-bold tabular-nums">{s.value}</span>
            <span className={s.tone === "warn" ? "text-amber-900/80" : "text-muted-foreground"}>{s.label}</span>
          </li>
        ))}
      </ul>
      {itemCount > 0 ? (
        <div className="relative max-w-md">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${itemCount} items`}
            aria-label="Search menu items"
            className="h-11 rounded-xl bg-white pl-8"
          />
        </div>
      ) : null}
      {searching && categories.length === 0 ? (
        <p className="rounded-2xl bg-white p-8 text-center text-sm text-muted-foreground ring-1 ring-black/[0.05]">
          No items match &ldquo;{deferred.trim()}&rdquo;.
        </p>
      ) : null}
      {categories.map((category, ci) => (
        <Card key={category.id}>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-h2 flex flex-wrap items-center gap-2 font-bold break-words">
                {category.name}
                {!category.isVisible ? (
                  <Badge variant="outline">
                    <EyeOffIcon aria-hidden /> Hidden
                  </Badge>
                ) : null}
              </h2>
              <p className="text-sm text-muted-foreground">
                {category.items.length} {category.items.length === 1 ? "item" : "items"}
                {category.items.some((i) => !i.isAvailable)
                  ? ` · ${category.items.filter((i) => !i.isAvailable).length} sold out`
                  : ""}
              </p>
              {category.description ? (
                <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{category.description}</p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {searching ? null : (
                <>
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    aria-label={`Move ${category.name} up`}
                    disabled={pending || ci === 0}
                    onClick={() => run(() => moveCategory({ restaurantId, id: category.id, direction: "up" }), true)}
                  >
                    <ArrowUpIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    aria-label={`Move ${category.name} down`}
                    disabled={pending || ci === menu.categories.length - 1}
                    onClick={() => run(() => moveCategory({ restaurantId, id: category.id, direction: "down" }), true)}
                  >
                    <ArrowDownIcon />
                  </Button>
                </>
              )}
              <CategoryDialog
                restaurantId={restaurantId}
                category={category}
                trigger={
                  <Button variant="ghost" size="icon-lg" aria-label={`Edit ${category.name}`}>
                    <PencilIcon />
                  </Button>
                }
              />
              <Button
                variant="ghost"
                size="icon-lg"
                className="text-destructive"
                aria-label={`Delete ${category.name}`}
                disabled={pending}
                onClick={() => {
                  const extra = category.items.length ? ` and its ${category.items.length} items` : ""
                  if (window.confirm(`Delete “${category.name}”${extra}? This can't be undone.`)) {
                    run(() => deleteCategory({ restaurantId, id: category.id }))
                  }
                }}
              >
                <Trash2Icon />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {category.items.length ? (
              <ul className="divide-y rounded-xl border">
                {category.items.map((item, ii) => (
                  <li key={item.id} className="flex flex-wrap items-center gap-3 p-3">
                    <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted">
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary thumbnail
                        <img src={cldUrl(item.imageUrl, { width: 112, height: 112 })} alt="" className="size-full object-cover" />
                      ) : (
                        <ImageIcon className="size-5 text-muted-foreground" aria-hidden />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 basis-40">
                      <p className={cn("truncate font-medium", !item.isAvailable && "text-muted-foreground")}>{item.name}</p>
                      {item.description ? <p className="truncate text-sm text-muted-foreground">{item.description}</p> : null}
                      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm">
                        <span className="font-semibold tabular-nums">{formatMoney(item.priceMinor, item.currency)}</span>
                        {item.isFeatured ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-brand-lime px-2 py-px text-xs font-semibold text-brand-black">
                            <StarIcon className="size-3" aria-hidden /> Featured
                          </span>
                        ) : null}
                        {!item.isAvailable ? (
                          <span className="rounded-full bg-amber-100 px-2 py-px text-xs font-semibold text-amber-900">
                            Sold out
                          </span>
                        ) : null}
                        {!item.isVisible ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-px text-xs font-semibold text-muted-foreground">
                            <EyeOffIcon className="size-3" aria-hidden /> Hidden
                          </span>
                        ) : null}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 max-sm:w-full max-sm:justify-end max-sm:border-t max-sm:pt-2">
                      <label className="mr-2 flex items-center gap-2 text-xs text-muted-foreground">
                        <Switch
                          checked={item.isAvailable}
                          disabled={pending}
                          onCheckedChange={(v) =>
                            run(() => setItemAvailability({ restaurantId, itemId: item.id, isAvailable: v }))
                          }
                          aria-label={`${item.name} available`}
                        />
                        <span className="hidden sm:inline">{item.isAvailable ? "Available" : "Unavailable"}</span>
                      </label>
                      {searching ? null : (
                        <>
                          <Button
                            variant="ghost"
                            size="icon-lg"
                            aria-label={`Move ${item.name} up`}
                            disabled={pending || ii === 0}
                            onClick={() => run(() => moveItem({ restaurantId, id: item.id, direction: "up" }), true)}
                          >
                            <ArrowUpIcon />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-lg"
                            aria-label={`Move ${item.name} down`}
                            disabled={pending || ii === category.items.length - 1}
                            onClick={() => run(() => moveItem({ restaurantId, id: item.id, direction: "down" }), true)}
                          >
                            <ArrowDownIcon />
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="icon-lg"
                        aria-label={`Duplicate ${item.name}`}
                        disabled={pending}
                        onClick={() => run(() => duplicateItem({ restaurantId, id: item.id }))}
                      >
                        <CopyPlusIcon />
                      </Button>
                      <ItemDialog
                        restaurantId={restaurantId}
                        categories={categoryOptions}
                        defaultCategoryId={category.id}
                        item={item}
                        currency={currency}
                        trigger={
                          <Button variant="ghost" size="icon-lg" aria-label={`Edit ${item.name}`}>
                            <PencilIcon />
                          </Button>
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon-lg"
                        className="text-destructive"
                        aria-label={`Delete ${item.name}`}
                        disabled={pending}
                        onClick={() => {
                          if (window.confirm(`Delete “${item.name}”?`)) run(() => deleteItem({ restaurantId, id: item.id }))
                        }}
                      >
                        <Trash2Icon />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-background/60 px-4 py-8 text-center">
                <span aria-hidden className="grid size-11 place-items-center rounded-full bg-brand-lime text-brand-black">
                  <UtensilsIcon className="size-5" />
                </span>
                <p className="font-medium">No items in {category.name} yet</p>
                <p className="max-w-xs text-sm text-muted-foreground">
                  Add a name and price. A photo and description are optional.
                </p>
              </div>
            )}
            <ItemDialog
              restaurantId={restaurantId}
              categories={categoryOptions}
              defaultCategoryId={category.id}
              currency={currency}
              trigger={
                <Button
                  variant={category.items.length ? "outline" : "default"}
                  className={cn("min-h-11", category.items.length ? "bg-white" : "w-full sm:w-auto")}
                  aria-label={`Add item to ${category.name}`}
                >
                  <PlusIcon aria-hidden /> {category.items.length ? "Add item" : "Add first item"}
                </Button>
              }
            />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
