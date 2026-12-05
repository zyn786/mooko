"use client"

import {
  ArrowDownIcon,
  ArrowUpIcon,
  CopyPlusIcon,
  EllipsisIcon,
  EyeIcon,
  EyeOffIcon,
  FolderInputIcon,
  PencilIcon,
  StarIcon,
  StarOffIcon,
  Trash2Icon,
  UtensilsIcon,
} from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Switch } from "@/components/ui/switch"
import { cldUrl } from "@/lib/cloudinary-url"
import { itemMetaLine, itemPriceLabel } from "../../format"
import type { MenuItem } from "../../queries"
import { DragHandle, useSortableRow } from "./sortable"

export type ItemActions = {
  open: (item: MenuItem) => void
  setAvailable: (item: MenuItem, value: boolean) => void
  setVisible: (item: MenuItem, value: boolean) => void
  setFeatured: (item: MenuItem, value: boolean) => void
  duplicate: (item: MenuItem) => void
  moveTo: (item: MenuItem, categoryId: string) => void
  step: (item: MenuItem, direction: -1 | 1) => void
  remove: (item: MenuItem) => void
}

/** One item in the builder list: drag handle, photo, name/price/badges (opens the editor), availability, ⋯. */
export function ItemRow({
  item,
  index,
  count,
  categories,
  categoryLabel,
  selected,
  sortable,
  canDuplicate,
  actions,
}: {
  item: MenuItem
  index: number
  count: number
  categories: { id: string; name: string }[]
  /** Shown while searching across categories. */
  categoryLabel?: string
  selected: boolean
  /** Reordering is off while searching or filtering. */
  sortable: boolean
  canDuplicate: boolean
  actions: ItemActions
}) {
  const { attach, style, dragging, handle } = useSortableRow(item.id, !sortable)
  const meta = itemMetaLine(item)
  const others = categories.filter((c) => c.id !== item.categoryId)

  return (
    <li
      ref={attach}
      style={style}
      data-item-id={item.id}
      className={cn(
        "relative flex items-center gap-2 bg-white py-2 pr-2 pl-1 sm:gap-3 sm:pr-3",
        !sortable && "pl-3",
        selected && "bg-brand-lime/15 shadow-[inset_3px_0_0_var(--color-brand-black)]",
        dragging && "z-10 rounded-xl shadow-lg ring-1 ring-black/10",
      )}
    >
      {sortable ? <DragHandle label={`Reorder ${item.name}`} handle={handle} /> : null}

      <button
        type="button"
        onClick={() => actions.open(item)}
        aria-label={`Edit ${item.name}`}
        aria-current={selected ? "true" : undefined}
        className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted">
          {item.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- Cloudinary thumbnail
            <img
              src={cldUrl(item.imageUrl, { width: 96, height: 96 })}
              alt=""
              loading="lazy"
              className={cn("size-full object-cover", !item.isAvailable && "opacity-60 grayscale")}
            />
          ) : (
            <UtensilsIcon className="size-4 text-muted-foreground/60" aria-hidden />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span
              dir="auto"
              className={cn("min-w-0 truncate font-medium", !item.isAvailable && "text-muted-foreground")}
            >
              {item.name}
            </span>
            <span
              className={cn(
                "hidden shrink-0 text-sm font-semibold whitespace-nowrap tabular-nums sm:inline",
                !item.isAvailable && "text-muted-foreground line-through",
              )}
            >
              {itemPriceLabel(item)}
            </span>
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
            <span className={cn("font-semibold text-foreground tabular-nums sm:hidden", !item.isAvailable && "line-through")}>
              {itemPriceLabel(item)}
            </span>
            {categoryLabel ? <span dir="auto">{categoryLabel}</span> : null}
            {!item.isAvailable ? (
              <span className="rounded-full bg-amber-100 px-1.5 font-semibold text-amber-900">Sold out</span>
            ) : null}
            {!item.isVisible ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-black px-1.5 font-semibold text-white">
                <EyeOffIcon className="size-3" aria-hidden /> Hidden
              </span>
            ) : null}
            {item.isFeatured ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-lime px-1.5 font-semibold text-brand-black">
                <StarIcon className="size-3" aria-hidden /> Featured
              </span>
            ) : null}
            {item.variants.length ? <span>{item.variants.length} sizes</span> : null}
            {meta ? <span className="hidden truncate md:inline">{meta}</span> : null}
          </span>
        </span>
      </button>

      <Switch
        checked={item.isAvailable}
        onCheckedChange={(v) => actions.setAvailable(item, v)}
        aria-label={`${item.name} available`}
        title={item.isAvailable ? "Available" : "Sold out"}
      />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-lg" className="size-9 shrink-0" aria-label={`More actions for ${item.name}`}>
            <EllipsisIcon aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52">
          <DropdownMenuItem className="min-h-11" onSelect={() => actions.open(item)}>
            <PencilIcon aria-hidden /> Edit
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-11" disabled={!canDuplicate} onSelect={() => actions.duplicate(item)}>
            <CopyPlusIcon aria-hidden /> Duplicate
          </DropdownMenuItem>
          {others.length ? (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="min-h-11">
                <FolderInputIcon aria-hidden /> Move to category
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="max-h-72 overflow-y-auto">
                {others.map((c) => (
                  <DropdownMenuItem key={c.id} className="min-h-11" onSelect={() => actions.moveTo(item, c.id)}>
                    <span dir="auto">{c.name}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          ) : null}
          <DropdownMenuItem className="min-h-11" onSelect={() => actions.setVisible(item, !item.isVisible)}>
            {item.isVisible ? <EyeOffIcon aria-hidden /> : <EyeIcon aria-hidden />}
            {item.isVisible ? "Hide from menu" : "Show on menu"}
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-11" onSelect={() => actions.setFeatured(item, !item.isFeatured)}>
            {item.isFeatured ? <StarOffIcon aria-hidden /> : <StarIcon aria-hidden />}
            {item.isFeatured ? "Unfeature" : "Feature"}
          </DropdownMenuItem>
          {sortable ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="min-h-11" disabled={index === 0} onSelect={() => actions.step(item, -1)}>
                <ArrowUpIcon aria-hidden /> Move up
              </DropdownMenuItem>
              <DropdownMenuItem className="min-h-11" disabled={index === count - 1} onSelect={() => actions.step(item, 1)}>
                <ArrowDownIcon aria-hidden /> Move down
              </DropdownMenuItem>
            </>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" className="min-h-11" onSelect={() => actions.remove(item)}>
            <Trash2Icon aria-hidden /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}
