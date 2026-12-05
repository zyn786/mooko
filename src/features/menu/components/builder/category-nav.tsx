"use client"

import { ArrowDownIcon, ArrowUpIcon, EllipsisIcon, EyeIcon, EyeOffIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { MenuCategory } from "../../queries"
import { DragHandle, SortableList, useSortableRow } from "./sortable"

export type CategoryActions = {
  select: (id: string) => void
  add: () => void
  edit: (category: MenuCategory) => void
  setVisible: (category: MenuCategory, value: boolean) => void
  reorder: (ids: string[]) => void
  step: (category: MenuCategory, direction: -1 | 1) => void
  remove: (category: MenuCategory) => void
}

function CategoryMenu({
  category,
  index,
  count,
  actions,
  vertical,
}: {
  category: MenuCategory
  index: number
  count: number
  actions: CategoryActions
  vertical: boolean
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" className="size-9 shrink-0" aria-label={`More actions for ${category.name}`}>
          <EllipsisIcon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuItem className="min-h-11" onSelect={() => actions.edit(category)}>
          <PencilIcon aria-hidden /> Edit category
        </DropdownMenuItem>
        <DropdownMenuItem className="min-h-11" onSelect={() => actions.setVisible(category, !category.isVisible)}>
          {category.isVisible ? <EyeOffIcon aria-hidden /> : <EyeIcon aria-hidden />}
          {category.isVisible ? "Hide from menu" : "Show on menu"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="min-h-11" disabled={index === 0} onSelect={() => actions.step(category, -1)}>
          <ArrowUpIcon aria-hidden /> {vertical ? "Move up" : "Move left"}
        </DropdownMenuItem>
        <DropdownMenuItem className="min-h-11" disabled={index === count - 1} onSelect={() => actions.step(category, 1)}>
          <ArrowDownIcon aria-hidden /> {vertical ? "Move down" : "Move right"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" className="min-h-11" onSelect={() => actions.remove(category)}>
          <Trash2Icon aria-hidden /> Delete category
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Desktop pane: sortable category list with counts, eye toggle and ⋯. */
export function CategoryList({
  categories,
  activeId,
  actions,
}: {
  categories: MenuCategory[]
  activeId: string | null
  actions: CategoryActions
}) {
  const ids = categories.map((c) => c.id)
  const names = Object.fromEntries(categories.map((c) => [c.id, c.name]))
  return (
    <nav aria-label="Categories" className="flex min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-2">
        <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Categories</h2>
        <Button variant="ghost" size="icon-lg" className="size-9" aria-label="Add category" onClick={actions.add}>
          <PlusIcon aria-hidden />
        </Button>
      </div>
      <SortableList ids={ids} names={names} onReorder={actions.reorder}>
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-1.5 pb-3">
          {categories.map((c, i) => (
            <CategoryListRow
              key={c.id}
              category={c}
              index={i}
              count={categories.length}
              active={c.id === activeId}
              actions={actions}
            />
          ))}
        </ul>
      </SortableList>
    </nav>
  )
}

function CategoryListRow({
  category,
  index,
  count,
  active,
  actions,
}: {
  category: MenuCategory
  index: number
  count: number
  active: boolean
  actions: CategoryActions
}) {
  const { attach, style, dragging, handle } = useSortableRow(category.id, false)
  return (
    <li
      ref={attach}
      style={style}
      className={cn(
        "group flex items-center gap-0.5 rounded-xl",
        active ? "bg-brand-black text-white" : "hover:bg-muted",
        dragging && "z-10 bg-white shadow-lg ring-1 ring-black/10",
      )}
    >
      <DragHandle
        label={`Reorder ${category.name}`}
        handle={handle}
        className={active ? "text-white/60 hover:bg-white/10 hover:text-white" : undefined}
      />
      <button
        type="button"
        onClick={() => actions.select(category.id)}
        aria-current={active ? "true" : undefined}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left text-sm font-medium"
      >
        <span dir="auto" className={cn("min-w-0 flex-1 truncate", !category.isVisible && "opacity-60")}>
          {category.name}
        </span>
        <span className={cn("text-xs tabular-nums", active ? "text-white/70" : "text-muted-foreground")}>
          {category.items.length}
        </span>
      </button>
      <button
        type="button"
        onClick={() => actions.setVisible(category, !category.isVisible)}
        aria-label={category.isVisible ? `Hide ${category.name} from menu` : `Show ${category.name} on menu`}
        aria-pressed={!category.isVisible}
        title={category.isVisible ? "Shown on menu" : "Hidden from menu"}
        className={cn(
          "relative hit-target grid size-8 shrink-0 place-items-center rounded-lg",
          active ? "text-white/70 hover:bg-white/10 hover:text-white" : "text-muted-foreground hover:bg-white",
        )}
      >
        {category.isVisible ? <EyeIcon className="size-4" aria-hidden /> : <EyeOffIcon className="size-4" aria-hidden />}
      </button>
      <div className={active ? "[&_button]:text-white [&_button:hover]:bg-white/10" : undefined}>
        <CategoryMenu category={category} index={index} count={count} actions={actions} vertical />
      </div>
    </li>
  )
}

/** Tablet / phone: horizontally scrolling category chips, ⋯ for the active category, + to add. */
export function CategoryChips({
  categories,
  activeId,
  actions,
}: {
  categories: MenuCategory[]
  activeId: string | null
  actions: CategoryActions
}) {
  const activeIndex = categories.findIndex((c) => c.id === activeId)
  const active = categories[activeIndex]
  return (
    <div className="flex items-center gap-1">
      <nav aria-label="Categories" className="no-scrollbar -ml-1 min-w-0 flex-1 overflow-x-auto py-1 pl-1">
        <ul className="flex w-max gap-1.5 pr-1">
          {categories.map((c) => {
            const on = c.id === activeId
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => actions.select(c.id)}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "pressable inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap",
                    on ? "border-brand-black bg-brand-black text-white" : "bg-white hover:border-brand-black/30",
                    !c.isVisible && !on && "border-dashed text-muted-foreground",
                  )}
                >
                  {!c.isVisible ? <EyeOffIcon className="size-3.5" aria-label="Hidden" /> : null}
                  <span dir="auto">{c.name}</span>
                  <span className={cn("text-xs tabular-nums", on ? "text-white/70" : "text-muted-foreground")}>
                    {c.items.length}
                  </span>
                </button>
              </li>
            )
          })}
          <li>
            <button
              type="button"
              onClick={actions.add}
              aria-label="Add category"
              className="pressable grid size-10 place-items-center rounded-full border border-dashed bg-white"
            >
              <PlusIcon className="size-4" aria-hidden />
            </button>
          </li>
        </ul>
      </nav>
      {active ? (
        <CategoryMenu category={active} index={activeIndex} count={categories.length} actions={actions} vertical={false} />
      ) : null}
    </div>
  )
}
