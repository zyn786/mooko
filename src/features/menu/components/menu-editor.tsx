"use client"

import { useDeferredValue, useMemo, useState, useTransition } from "react"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CopyPlusIcon,
  EllipsisIcon,
  EyeOffIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  StarIcon,
  Trash2Icon,
  UtensilsIcon,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Switch } from "@/components/ui/switch"
import { cldUrl } from "@/lib/cloudinary-url"
import { deleteCategory, deleteItem, duplicateItem, moveCategory, moveItem, setItemAvailability } from "../actions"
import { itemMetaLine, itemPriceLabel } from "../format"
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
      else if (!quiet && result.message) toast.success(result.message)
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
            <Button className="h-11">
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

  const summary = stats
    .filter((s) => s.value > 0 || s.label.startsWith("categor") || s.label.startsWith("item"))
    .map((s) => `${s.value} ${s.label}`)
    .join(" · ")

  return (
    <div className="space-y-5" aria-busy={pending}>
      <p className="rise -mt-3 text-sm text-muted-foreground tabular-nums [--i:1]">
        <span className="sr-only">Menu at a glance: </span>
        {summary}
      </p>

      {/* Pinned toolbar: search + jump to a category. */}
      <div className="rise sticky top-14 z-20 -mx-4 space-y-2 border-b border-black/5 bg-background/90 px-4 py-2 backdrop-blur-xl lg:top-0 lg:border-0 lg:mx-0 lg:px-0 [--i:2]">
        {itemCount > 0 ? (
          <div className="relative">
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
              className="h-11 rounded-xl bg-white pl-9"
            />
          </div>
        ) : null}
        {!searching && menu.categories.length > 1 ? (
          <nav aria-label="Jump to category" className="no-scrollbar -mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
            <ul className="flex w-max gap-1.5">
              {menu.categories.map((c) => (
                <li key={c.id}>
                  <a
                    href={`#category-${c.id}`}
                    className="pressable inline-flex h-9 items-center gap-1.5 rounded-full border bg-white px-3.5 text-sm font-medium whitespace-nowrap hover:border-brand-black/30"
                  >
                    {c.name}
                    <span className="text-xs text-muted-foreground tabular-nums">{c.items.length}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>

      {searching && categories.length === 0 ? (
        <p className="rounded-2xl bg-white p-8 text-center text-sm text-muted-foreground ring-1 ring-black/[0.05]">
          No items match &ldquo;{deferred.trim()}&rdquo;.
        </p>
      ) : null}
      {categories.map((category, ci) => (
        <Card key={category.id} id={`category-${category.id}`} className="scroll-mt-36 lg:scroll-mt-28">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="flex flex-wrap items-center gap-2 text-lg font-bold break-words">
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
            <div className="flex shrink-0 items-center gap-0.5">
              <CategoryDialog
                restaurantId={restaurantId}
                category={category}
                trigger={
                  <Button variant="ghost" size="sm" className="h-9" aria-label={`Edit ${category.name}`}>
                    <PencilIcon aria-hidden /> <span className="max-sm:sr-only">Edit</span>
                  </Button>
                }
              />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    className="size-9"
                    aria-label={`More actions for ${category.name}`}
                    disabled={pending}
                  >
                    <EllipsisIcon aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-48">
                  {searching ? null : (
                    <>
                      <DropdownMenuItem
                        className="min-h-11"
                        disabled={ci === 0}
                        onSelect={() => run(() => moveCategory({ restaurantId, id: category.id, direction: "up" }), true)}
                      >
                        <ArrowUpIcon aria-hidden /> Move up
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="min-h-11"
                        disabled={ci === menu.categories.length - 1}
                        onSelect={() => run(() => moveCategory({ restaurantId, id: category.id, direction: "down" }), true)}
                      >
                        <ArrowDownIcon aria-hidden /> Move down
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  <DropdownMenuItem
                    variant="destructive"
                    className="min-h-11"
                    onSelect={() => {
                      const extra = category.items.length ? ` and its ${category.items.length} items` : ""
                      if (window.confirm(`Delete “${category.name}”${extra}? This can't be undone.`)) {
                        run(() => deleteCategory({ restaurantId, id: category.id }))
                      }
                    }}
                  >
                    <Trash2Icon aria-hidden /> Delete category
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {category.items.length ? (
              <ul className="divide-y overflow-hidden rounded-2xl border bg-white">
                {category.items.map((item, ii) => {
                  const meta = itemMetaLine(item)
                  return (
                    <li key={item.id} className={cn("flex gap-3 p-3 sm:gap-4", !item.isVisible && "bg-muted/30")}>
                      <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted sm:size-20">
                        {item.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary thumbnail
                          <img
                            src={cldUrl(item.imageUrl, { width: 160, height: 160 })}
                            alt=""
                            className={cn("size-full object-cover", !item.isAvailable && "opacity-60 grayscale")}
                          />
                        ) : (
                          <UtensilsIcon className="size-5 text-muted-foreground/60" aria-hidden />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <p
                            className={cn(
                              "font-heading leading-snug font-semibold break-words",
                              !item.isAvailable && "text-muted-foreground",
                            )}
                          >
                            {item.name}
                          </p>
                          <span
                            className={cn(
                              "shrink-0 font-heading font-semibold whitespace-nowrap tabular-nums",
                              !item.isAvailable && "text-muted-foreground line-through",
                            )}
                          >
                            {itemPriceLabel(item)}
                          </span>
                        </div>
                        {item.description ? (
                          <p className="mt-0.5 line-clamp-1 text-sm break-words text-muted-foreground">{item.description}</p>
                        ) : null}
                        {meta || item.variants.length || item.isFeatured || !item.isAvailable || !item.isVisible ? (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                            {item.isFeatured ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-brand-lime px-2 py-0.5 font-semibold text-brand-black">
                                <StarIcon className="size-3" aria-hidden /> Featured
                              </span>
                            ) : null}
                            {!item.isAvailable ? (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">Sold out</span>
                            ) : null}
                            {!item.isVisible ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-brand-black px-2 py-0.5 font-semibold text-white">
                                <EyeOffIcon className="size-3" aria-hidden /> Hidden
                              </span>
                            ) : null}
                            {item.variants.length ? (
                              <span className="rounded-full border px-2 py-0.5 font-medium">{item.variants.length} sizes</span>
                            ) : null}
                            {meta ? <span className="text-muted-foreground">{meta}</span> : null}
                          </div>
                        ) : null}
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <label className="flex min-h-9 items-center gap-2 text-xs font-medium text-muted-foreground">
                            <Switch
                              checked={item.isAvailable}
                              disabled={pending}
                              onCheckedChange={(v) =>
                                run(() => setItemAvailability({ restaurantId, itemId: item.id, isAvailable: v }))
                              }
                              aria-label={`${item.name} available`}
                            />
                            {item.isAvailable ? "Available" : "Sold out"}
                          </label>
                          <div className="flex items-center gap-0.5">
                            <ItemDialog
                              restaurantId={restaurantId}
                              categories={categoryOptions}
                              defaultCategoryId={category.id}
                              item={item}
                              currency={currency}
                              trigger={
                                <Button variant="ghost" size="sm" className="h-9" aria-label={`Edit ${item.name}`}>
                                  <PencilIcon aria-hidden /> <span className="max-sm:sr-only">Edit</span>
                                </Button>
                              }
                            />
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon-lg"
                                  className="size-9"
                                  aria-label={`More actions for ${item.name}`}
                                  disabled={pending}
                                >
                                  <EllipsisIcon aria-hidden />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="min-w-44">
                                {searching ? null : (
                                  <>
                                    <DropdownMenuItem
                                      className="min-h-11"
                                      disabled={ii === 0}
                                      onSelect={() => run(() => moveItem({ restaurantId, id: item.id, direction: "up" }), true)}
                                    >
                                      <ArrowUpIcon aria-hidden /> Move up
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      className="min-h-11"
                                      disabled={ii === category.items.length - 1}
                                      onSelect={() => run(() => moveItem({ restaurantId, id: item.id, direction: "down" }), true)}
                                    >
                                      <ArrowDownIcon aria-hidden /> Move down
                                    </DropdownMenuItem>
                                  </>
                                )}
                                <DropdownMenuItem
                                  className="min-h-11"
                                  onSelect={() => run(() => duplicateItem({ restaurantId, id: item.id }))}
                                >
                                  <CopyPlusIcon aria-hidden /> Duplicate
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  className="min-h-11"
                                  onSelect={() => {
                                    if (window.confirm(`Delete “${item.name}”?`))
                                      run(() => deleteItem({ restaurantId, id: item.id }))
                                  }}
                                >
                                  <Trash2Icon aria-hidden /> Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      </div>
                    </li>
                  )
                })}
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
                  className={cn("h-11 w-full", category.items.length && "border-dashed bg-white hover:border-brand-black/30")}
                  aria-label={`Add item to ${category.name}`}
                >
                  <PlusIcon aria-hidden /> {category.items.length ? "Add item" : "Add first item"}
                </Button>
              }
            />
          </CardContent>
        </Card>
      ))}

      {/* Phones: one big Add item button above the tab bar; the category can be changed in the form. */}
      <div aria-hidden className="h-14 lg:hidden" />
      <div className="fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-20 lg:hidden">
        <ItemDialog
          restaurantId={restaurantId}
          categories={categoryOptions}
          defaultCategoryId={menu.categories[0].id}
          currency={currency}
          trigger={
            <Button className="h-12 rounded-full px-5 shadow-[0_8px_24px_rgb(17_17_17/0.25)]" aria-label="New item">
              <PlusIcon aria-hidden /> Add item
            </Button>
          }
        />
      </div>
    </div>
  )
}
