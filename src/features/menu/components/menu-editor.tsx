"use client"

import {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react"
import dynamic from "next/dynamic"
import { arrayMove } from "@dnd-kit/sortable"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  CircleCheckIcon,
  CircleSlashIcon,
  CopyPlusIcon,
  EllipsisIcon,
  EyeIcon,
  EyeOffIcon,
  FolderInputIcon,
  GripVerticalIcon,
  ImageIcon,
  PencilIcon,
  PlusIcon,
  StarIcon,
  Trash2Icon,
  UtensilsIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { PageHeader } from "@/components/dashboard/page-states"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { tabPanelProps, useTabParam, useTabsId, type TabItem } from "@/components/ui/tabs"
import { thumb } from "@/lib/cloudinary-url"
import {
  deleteCategory,
  deleteItem,
  duplicateItem,
  moveCategory,
  moveItem,
  moveItemsToCategory,
  reorderCategories,
  reorderItems,
  setCategoryAvailability,
  setCategoryVisibility,
  setItemAvailability,
} from "../actions"
import { itemPriceLabel } from "../format"
import type { Menu, MenuCategory, MenuItem } from "../queries"
import { CategoryDialog } from "./category-dialog"
import { MenuSearch, MenuTabsBar } from "./menu-toolbar"
import { PricePill } from "./price-pill"
import { DragHandle, SortableList, useSortableRow } from "./sortable"
import { TagPills } from "./tag-pills"

// The item form (photo upload, validation) only loads when a dialog first opens.
const ItemDialog = dynamic(() => import("./item-dialog").then((m) => m.ItemDialog), { ssr: false })

type DeleteTarget = { kind: "item" | "category"; id: string; name: string; itemCount: number }
type Order = { kind: "categories"; ids: string[] } | { kind: "items"; categoryId: string; ids: string[] }
/** Optimistic changes: a new order, or a bulk edit from select mode. */
type Change =
  | Order
  | { kind: "availability"; ids: string[]; value: boolean }
  | { kind: "move"; ids: string[]; to: string }
type Result = { ok: boolean; error?: string; message?: string }
/** Phones only: one category at a time is in reorder or select mode. */
type Mode = { kind: "reorder" | "select"; categoryId: string }
type RowMode = "normal" | "reorder" | "select"

/** Primary "Add item": lime with a hard offset edge; lifts on hover, presses flat on click. */
const ADD_ITEM =
  "h-12 rounded-xl border-2 border-brand-black bg-brand-lime px-5 max-[359px]:px-3 font-semibold text-brand-black shadow-[4px_4px_0_#111] transition-[translate,box-shadow] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-brand-lime active:translate-x-1 active:translate-y-1 active:shadow-none motion-reduce:transition-none motion-reduce:hover:translate-0 lg:h-11"

/** Small pill buttons in a category header (phones only): 32px, 44px tap area. */
const PILL =
  "relative hit-target inline-flex h-8 shrink-0 items-center rounded-full border bg-white px-3 text-[13px] font-semibold text-brand-black transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none lg:hidden"

/**
 * Item rows. Phones: photo · (name + ⋯ / description / price … availability switch).
 * From lg one grid row per item: handle · photo · name + description · labels (featured, sold out,
 * hidden, tags) · price · switch · ⋯ (same template as the header). Labels get their own column so
 * every row is two lines tall; the fixed columns on the right line up across rows and categories.
 * Below 2xl the live preview leaves less room: narrower columns, and the star on the photo stands in
 * for the "Featured" label, so the dish name keeps its width.
 */
const ROW_GRID =
  "grid grid-cols-[64px_minmax(0,1fr)] lg:grid-cols-[1.5rem_56px_minmax(0,1fr)_auto_7rem_56px_40px] lg:gap-x-2 2xl:grid-cols-[1.5rem_56px_minmax(0,1fr)_auto_10rem_84px_40px] 2xl:gap-x-3"

/** Light lime, opaque (a dragged or selected row covers the rows under it). */
const LIME_TINT = "bg-[color-mix(in_srgb,var(--color-brand-lime)_22%,white)]"

/** Reorder `list` to follow `ids` (rows missing from `ids` are dropped; the server re-renders anyway). */
function byIds<T extends { id: string }>(list: T[], ids: string[]): T[] {
  const map = new Map(list.map((x) => [x.id, x]))
  return ids.flatMap((id) => map.get(id) ?? [])
}

function applyChange(cats: MenuCategory[], change: Change): MenuCategory[] {
  switch (change.kind) {
    case "categories":
      return byIds(cats, change.ids)
    case "items":
      return cats.map((c) => (c.id === change.categoryId ? { ...c, items: byIds(c.items, change.ids) } : c))
    case "availability": {
      const ids = new Set(change.ids)
      return cats.map((c) => ({
        ...c,
        items: c.items.map((i) => (ids.has(i.id) ? { ...i, isAvailable: change.value } : i)),
      }))
    }
    case "move": {
      const ids = new Set(change.ids)
      const moving = cats.flatMap((c) => c.items.filter((i) => ids.has(i.id))).map((i) => ({ ...i, categoryId: change.to }))
      return cats.map((c) => {
        const rest = c.items.filter((i) => !ids.has(i.id))
        return { ...c, items: c.id === change.to ? [...rest, ...moving] : rest }
      })
    }
  }
}

/** Runs `fn` over `list` a few at a time; returns how many failed. */
async function inChunks<T>(list: T[], fn: (x: T) => Promise<Result>): Promise<number> {
  let failed = 0
  for (let i = 0; i < list.length; i += 5) {
    const results = await Promise.all(list.slice(i, i + 5).map(fn))
    failed += results.filter((r) => !r.ok).length
  }
  return failed
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const fold = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()

export function MenuEditor({
  restaurantId,
  menu,
  currency,
  headerActions,
  startAction,
  notice,
}: {
  restaurantId: string
  menu: Menu
  currency: string
  /** Server-rendered actions for the page header (e.g. "View as guest"). */
  headerActions?: ReactNode
  /** A faster way to start, shown first while the menu is empty (Scan menu). */
  startAction?: ReactNode
  /** Shown under the header (plan limit notice). */
  notice?: ReactNode
}) {
  const [pending, startTransition] = useTransition()
  const [query, setQuery] = useState("")
  /**
   * One category at a time (`?tab=<id>`), or every category (`all`), or the sold-out items of every
   * category (`sold-out`). Opens on the first category. "Add item" adds to the open category.
   */
  const tabValues = useMemo(() => ["all", "sold-out", ...menu.categories.map((c) => c.id)], [menu.categories])
  const [tab, setTab] = useTabParam("tab", tabValues, menu.categories[0]?.id ?? "all")
  const tabsId = useTabsId()
  /** Category ids when the Add category sheet opened: the first new id after that gets opened. */
  const jumpToNew = useRef<ReadonlySet<string> | null>(null)
  /** "Mark category sold out" waiting for its confirmation. */
  const [bulkConfirm, setBulkConfirm] = useState<MenuCategory | null>(null)
  /** Open item form: an item being edited (optionally starting on its photo), or a new item for a category. */
  const [form, setForm] = useState<
    { kind: "edit"; id: string; focus?: "photo" } | { kind: "new"; categoryId: string } | null
  >(null)
  const [categoryForm, setCategoryForm] = useState<{ category?: MenuCategory } | null>(null)
  const [deleting, setDeleting] = useState<DeleteTarget | null>(null)
  const [mode, setMode] = useState<Mode | null>(null)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [moveOpen, setMoveOpen] = useState(false)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  /** Screen-reader message for keyboard reordering (aria-live region below). */
  const [announcement, setAnnouncement] = useState("")
  /** Focus goes back here when the item form closes (the row title or its ⋯ button). */
  const opener = useRef<HTMLElement | null>(null)
  // Reorders and bulk edits show at once; the server's version replaces them when saved.
  const [view, apply] = useOptimistic(menu.categories, applyChange)

  // A category was just added: open its tab.
  useEffect(() => {
    const before = jumpToNew.current
    const added = before && menu.categories.find((c) => !before.has(c.id))
    if (!added) return
    jumpToNew.current = null
    setTab(added.id)
  }, [menu.categories, setTab])

  function openNewCategory() {
    jumpToNew.current = new Set(menu.categories.map((c) => c.id))
    setCategoryForm({})
  }
  const deferred = useDeferredValue(query)
  const q = fold(deferred.trim())
  const searching = q.length > 0
  // Searching looks through every category (categories match by name too). Otherwise the open tab
  // decides: one category, all of them, or only the sold-out items of each.
  const categories = useMemo(() => {
    if (searching)
      return view
        .map((c) =>
          fold(c.name).includes(q)
            ? c
            : { ...c, items: c.items.filter((i) => fold(`${i.name} ${i.description ?? ""}`).includes(q)) },
        )
        .filter((c) => c.items.length > 0 || fold(c.name).includes(q))
    if (tab === "all") return view
    if (tab === "sold-out")
      return view.map((c) => ({ ...c, items: c.items.filter((i) => !i.isAvailable) })).filter((c) => c.items.length > 0)
    return view.filter((c) => c.id === tab)
  }, [view, q, searching, tab])
  /** Lists that show only part of a category can't be reordered. */
  const partial = searching || tab === "sold-out"
  // Modes are a phone layout and need the full (unfiltered) list.
  const activeMode = partial ? null : mode

  // Reorder and select modes are phone-only: leave them when the window grows to desktop.
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)")
    const leave = () => desktop.matches && setMode(null)
    desktop.addEventListener("change", leave)
    return () => desktop.removeEventListener("change", leave)
  }, [])

  const run = useCallback((action: () => Promise<Result>, quiet = false) => {
    startTransition(async () => {
      const result = await action()
      if (!result.ok) toast.error(result.error ?? "Something went wrong.")
      else if (!quiet && result.message) toast.success(result.message)
    })
  }, [])

  const reorder = useCallback(
    (order: Order) => {
      startTransition(async () => {
        apply(order)
        const result =
          order.kind === "categories"
            ? await reorderCategories({ restaurantId, ids: order.ids })
            : await reorderItems({ restaurantId, parentId: order.categoryId, ids: order.ids })
        if (!result.ok) toast.error(result.error)
      })
    },
    [restaurantId, apply],
  )

  // Stable callbacks, so a memoised row only re-renders when its own props change.
  const onEdit = useCallback((id: string, from: HTMLElement | null, focus?: "photo") => {
    opener.current = from
    setForm({ kind: "edit", id, focus })
  }, [])
  const onAdd = useCallback((categoryId: string, from: HTMLElement | null) => {
    opener.current = from
    setForm({ kind: "new", categoryId })
  }, [])
  const onMove = useCallback(
    (id: string, direction: "up" | "down") => run(() => moveItem({ restaurantId, id, direction }), true),
    [restaurantId, run],
  )
  const onDuplicate = useCallback(
    (id: string) => {
      startTransition(async () => {
        const result = await duplicateItem({ restaurantId, id })
        if (!result.ok) return void toast.error(result.error)
        if (result.message) toast.success(result.message)
        if (result.data) setForm({ kind: "edit", id: result.data.id })
      })
    },
    [restaurantId],
  )
  const onToggleSelect = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])
  const startMode = useCallback((kind: Mode["kind"], categoryId: string) => {
    setSelected(new Set())
    setMode({ kind, categoryId })
  }, [])
  const exitMode = useCallback(() => {
    setMode(null)
    setSelected(new Set())
  }, [])

  function confirmDelete() {
    if (!deleting) return
    const { kind, id } = deleting
    setDeleting(null)
    run(() => (kind === "item" ? deleteItem({ restaurantId, id }) : deleteCategory({ restaurantId, id })))
  }

  function closeForm() {
    setForm(null)
    // After the dialog's own focus handling: back to the row the owner came from.
    requestAnimationFrame(() => opener.current?.focus())
  }

  // ---- Bulk actions (select mode) ----
  const allItems = menu.categories.flatMap((c) => c.items)
  const selectedItems = allItems.filter((i) => selected.has(i.id))

  function setAvailability(items: MenuItem[], value: boolean, undoable: boolean) {
    if (items.length === 0) return
    startTransition(async () => {
      apply({ kind: "availability", ids: items.map((i) => i.id), value })
      const failed = await inChunks(items, (i) => setItemAvailability({ restaurantId, itemId: i.id, isAvailable: value }))
      if (failed) return void toast.error(`${plural(failed, "item", "items")} couldn't be updated. Try again.`)
      if (!undoable) return
      toast.success(`${plural(items.length, "item", "items")} marked ${value ? "available" : "sold out"}.`, {
        action: { label: "Undo", onClick: () => setAvailability(items, !value, false) },
        duration: 8000,
      })
    })
  }

  /**
   * A whole category sold out (after its confirmation) or back on, in one server call. The switches
   * flip at once; the toast's action undoes exactly the items that changed (`only`).
   */
  const setCategoryItems = useCallback(
    (categoryId: string, value: boolean) => {
      const category = menu.categories.find((c) => c.id === categoryId)
      if (!category) return
      const send = (to: boolean, only?: string[]) => {
        const ids = only ?? category.items.filter((i) => i.isAvailable !== to).map((i) => i.id)
        if (ids.length === 0) return
        startTransition(async () => {
          apply({ kind: "availability", ids, value: to })
          const result = await setCategoryAvailability({ restaurantId, categoryId, value: to, ...(only ? { itemIds: only } : {}) })
          if (!result.ok) return void toast.error(result.error)
          const changed = result.data?.itemIds ?? []
          if (only || changed.length === 0) return
          toast.success(
            `${plural(changed.length, "item", "items")} in ${category.name} marked ${to ? "available" : "sold out"}.`,
            {
              action: { label: to ? "Mark sold out" : "Mark available", onClick: () => send(!to, changed) },
              duration: 8000,
            },
          )
        })
      }
      send(value)
    },
    [menu.categories, restaurantId, apply],
  )
  const onCategoryAvailability = useCallback(
    (category: MenuCategory, value: boolean) => {
      // Sold out asks first (guests see every item of the category as sold out); back on doesn't.
      if (value) setCategoryItems(category.id, true)
      else setBulkConfirm(menu.categories.find((c) => c.id === category.id) ?? category)
    },
    [menu.categories, setCategoryItems],
  )

  /**
   * Move items to another category, at its end. Undo moves each back and restores the order of
   * the categories they came from (snapshots taken now).
   */
  function moveItems(items: MenuItem[], to: string, undo?: { orders: Order[] }) {
    if (items.length === 0) return
    const snapshot = menu.categories
    startTransition(async () => {
      if (undo) {
        // Back to their own categories, then each category's old order.
        const groups = new Map<string, MenuItem[]>()
        for (const i of items) groups.set(i.categoryId, [...(groups.get(i.categoryId) ?? []), i])
        for (const [from, group] of groups) apply({ kind: "move", ids: group.map((i) => i.id), to: from })
        for (const order of undo.orders) apply(order)
        let failed = false
        for (const [from, group] of groups) {
          const result = await moveItemsToCategory({ restaurantId, parentId: from, ids: group.map((i) => i.id) })
          if (!result.ok) failed = true
        }
        for (const order of undo.orders) {
          if (order.kind === "items") await reorderItems({ restaurantId, parentId: order.categoryId, ids: order.ids })
        }
        if (failed) toast.error("Couldn't move everything back. Check the menu and try again.")
        return
      }
      apply({ kind: "move", ids: items.map((i) => i.id), to })
      const result = await moveItemsToCategory({ restaurantId, parentId: to, ids: items.map((i) => i.id) })
      if (!result.ok) return void toast.error(result.error ?? "Couldn't move the items. Try again.")
      const from = new Set(items.map((i) => i.categoryId))
      const orders: Order[] = snapshot
        .filter((c) => from.has(c.id) || c.id === to)
        .map((c) => ({ kind: "items", categoryId: c.id, ids: c.items.map((i) => i.id) }))
      const name = snapshot.find((c) => c.id === to)?.name ?? "the category"
      toast.success(`${plural(items.length, "item", "items")} moved to ${name}.`, {
        action: { label: "Undo", onClick: () => moveItems(items, to, { orders }) },
        duration: 8000,
      })
    })
  }

  function deleteSelected() {
    const items = selectedItems
    setBulkDeleteOpen(false)
    exitMode()
    startTransition(async () => {
      const failed = await inChunks(items, (i) => deleteItem({ restaurantId, id: i.id }))
      if (failed) toast.error(`${plural(failed, "item", "items")} couldn't be deleted. Try again.`)
      else toast.success(`${plural(items.length, "item", "items")} deleted.`)
    })
  }

  const categoryOptions = useMemo(() => menu.categories.map((c) => ({ id: c.id, name: c.name })), [menu.categories])
  const editing = form?.kind === "edit" ? allItems.find((i) => i.id === form.id) : undefined
  const addTarget = menu.categories.find((c) => c.id === tab)?.id ?? menu.categories[0]?.id
  const bulkCount = bulkConfirm ? bulkConfirm.items.filter((i) => i.isAvailable).length : 0
  const selectCategory = activeMode?.kind === "select" ? view.find((c) => c.id === activeMode.categoryId) : undefined

  const dialogs = (
    <>
      {editing ? (
        <ItemDialog
          key={editing.id}
          restaurantId={restaurantId}
          categories={categoryOptions}
          defaultCategoryId={editing.categoryId}
          item={editing}
          currency={currency}
          focus={form?.kind === "edit" ? form.focus : undefined}
          onDuplicate={() => onDuplicate(editing.id)}
          onDelete={() => {
            const id = editing.id
            closeForm()
            run(() => deleteItem({ restaurantId, id }))
          }}
          open
          onOpenChange={(open) => !open && closeForm()}
        />
      ) : null}
      {form?.kind === "new" ? (
        <ItemDialog
          key={`new-${form.categoryId}`}
          restaurantId={restaurantId}
          categories={categoryOptions}
          defaultCategoryId={form.categoryId}
          currency={currency}
          open
          onOpenChange={(open) => !open && closeForm()}
        />
      ) : null}
      {categoryForm ? (
        <CategoryDialog
          key={categoryForm.category?.id ?? "new"}
          restaurantId={restaurantId}
          category={categoryForm.category}
          categories={categoryOptions}
          open
          onOpenChange={(open) => !open && setCategoryForm(null)}
        />
      ) : null}
      <AlertDialog open={bulkConfirm !== null} onOpenChange={(open) => !open && setBulkConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading">Mark {bulkConfirm?.name} sold out?</AlertDialogTitle>
            <AlertDialogDescription>
              Guests see {plural(bulkCount, "item", "items")} in {bulkConfirm?.name} as sold out until you mark them
              available. You can undo this right after.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-12 lg:h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="h-12 lg:h-11"
              onClick={() => {
                const id = bulkConfirm?.id
                setBulkConfirm(null)
                if (id) setCategoryItems(id, false)
              }}
            >
              Mark {plural(bulkCount, "item", "items")} sold out
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading">Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.kind === "category" && deleting.itemCount
                ? `Its ${deleting.itemCount} ${deleting.itemCount === 1 ? "item is" : "items are"} deleted too. `
                : ""}
              This can&apos;t be undone. To take it off the menu for now, turn off Show on menu instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-12 lg:h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction className="h-12 bg-destructive text-white hover:bg-destructive/90 lg:h-11" onClick={confirmDelete}>
              Delete {deleting?.kind === "category" ? "category" : "item"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )

  const header = (actions?: ReactNode) => (
    <>
      <PageHeader
        title="Menu"
        description="Categories and items guests see when they open your menu."
        compact
        actions={headerActions || actions ? <>{headerActions}{actions}</> : undefined}
      />
      {notice}
    </>
  )

  // Whole menu empty: keep the big illustrated start state.
  if (menu.categories.length === 0) {
    return (
      <>
        {header()}
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-white px-6 py-12 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-muted">
            <UtensilsIcon className="size-5" aria-hidden />
          </span>
          <p className="font-heading font-semibold">Start your menu</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {startAction
              ? "Scan your printed menu and we fill in the dishes and prices, or add a category by hand."
              : <>Add a category like &ldquo;Coffee&rdquo; or &ldquo;Breakfast&rdquo;, then add items to it.</>}
          </p>
          <div className="flex w-full flex-col justify-center gap-2 sm:w-auto sm:flex-row">
            {startAction}
            <Button variant={startAction ? "outline" : "default"} className={cn("h-12 lg:h-11", startAction && "bg-white")} onClick={openNewCategory}>
              <PlusIcon aria-hidden /> Add category
            </Button>
          </div>
        </div>
        {dialogs}
      </>
    )
  }

  const itemCount = allItems.length
  const soldOut = allItems.filter((i) => !i.isAvailable).length
  const hidden = allItems.filter((i) => !i.isVisible).length + menu.categories.filter((c) => !c.isVisible).length
  const summary = [
    `${menu.categories.length} ${menu.categories.length === 1 ? "category" : "categories"}`,
    plural(itemCount, "item", "items"),
    soldOut ? `${soldOut} sold out` : null,
    hidden ? `${hidden} hidden` : null,
  ]
    .filter(Boolean)
    .join(" · ")

  // Tabs: every category, then each category on its own. "Sold out" filters across the menu.
  const soldOutNow = view.reduce((n, c) => n + c.items.filter((i) => !i.isAvailable).length, 0)
  const tabs: TabItem[] = [
    { value: "all", label: "All", count: view.reduce((n, c) => n + c.items.length, 0) },
    { value: "sold-out", label: "Sold out", count: soldOutNow, filter: true },
    ...view.map((c) => ({ value: c.id, label: c.name, count: c.items.length })),
  ]

  // The first 4 rows (in menu order) load their photos eagerly; the rest lazily.
  let rowIndex = 0
  const eagerIds = new Set<string>()
  for (const c of categories) for (const i of c.items) if (rowIndex++ < 4) eagerIds.add(i.id)

  const count = selectedItems.length

  return (
    <>
      {header(
        // Same place at every width: the page header (phones: beside Scan menu, never over the list).
        <Button
          className={cn(ADD_ITEM, "relative hit-target max-sm:h-10 max-sm:px-3.5")}
          onClick={(e) => addTarget && onAdd(addTarget, e.currentTarget)}
        >
          <PlusIcon aria-hidden /> Add item
        </Button>,
      )}
      <div className="space-y-4" aria-busy={pending}>
        <p className="rise -mt-3 text-sm text-muted-foreground tabular-nums [--i:1]">
          <span className="sr-only">Menu at a glance: </span>
          {summary}
        </p>

        <MenuSearch query={query} onQuery={setQuery} itemCount={itemCount} />
        {searching ? null : (
          <MenuTabsBar tabs={tabs} value={tab} onChange={setTab} idBase={tabsId} onAddCategory={openNewCategory} />
        )}

        <div {...(searching ? {} : tabPanelProps(tabsId, tab))} className="space-y-3">
          {searching && categories.length === 0 ? (
            <p className="rounded-2xl border bg-white p-8 text-center text-sm text-muted-foreground">
              No items match &ldquo;{deferred.trim()}&rdquo;.
            </p>
          ) : null}
          {searching ? (
            <p className="text-sm text-muted-foreground">Results from every category.</p>
          ) : null}
          {!searching && tab === "sold-out" && categories.length === 0 ? (
            <div className="rounded-2xl border bg-white p-8 text-center">
              <p className="font-heading font-semibold">Nothing is sold out</p>
              <p className="mt-1 text-sm text-muted-foreground">
                When something runs out, turn off its switch and it shows here.
              </p>
            </div>
          ) : null}
          <SortableList
            ids={categories.map((c) => c.id)}
            names={Object.fromEntries(categories.map((c) => [c.id, c.name]))}
            onReorder={(ids) => reorder({ kind: "categories", ids })}
          >
            <div className="space-y-3">
              {categories.map((category) => (
                <CategoryBlock
                  key={category.id}
                  category={category}
                  restaurantId={restaurantId}
                  isFirst={view.findIndex((c) => c.id === category.id) === 0}
                  isLast={view.findIndex((c) => c.id === category.id) === view.length - 1}
                  canDrag={tab === "all" && !partial && !activeMode && categories.length > 1}
                  sortable={!partial}
                  eagerIds={eagerIds}
                  pending={pending}
                  mode={activeMode?.categoryId === category.id ? activeMode.kind : null}
                  selected={selected}
                  run={run}
                  onReorder={reorder}
                  onEdit={onEdit}
                  onAdd={onAdd}
                  onMove={onMove}
                  onDuplicate={onDuplicate}
                  onDelete={setDeleting}
                  onEditCategory={(c) => setCategoryForm({ category: c })}
                  onCategoryAvailability={onCategoryAvailability}
                  onStartMode={startMode}
                  onExitMode={exitMode}
                  onToggleSelect={onToggleSelect}
                  onSelectAll={(ids) => setSelected(new Set(ids))}
                  onAnnounce={setAnnouncement}
                />
              ))}
            </div>
          </SortableList>
        </div>

        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>

        {/* Select mode: bulk actions pinned to the bottom (over the tab bar). */}
        {activeMode?.kind === "select" ? (
          <div
            role="toolbar"
            aria-label={`Actions for ${plural(count, "selected item", "selected items")}`}
            className="fixed inset-x-0 bottom-0 z-50 border-t bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
          >
            <div className="grid grid-cols-3 gap-2 p-3">
              <Button
                className="h-12 rounded-xl border border-brand-black bg-brand-lime font-semibold text-brand-black hover:bg-brand-lime/80"
                disabled={count === 0 || pending}
                onClick={() => {
                  const items = selectedItems.filter((i) => i.isAvailable)
                  exitMode()
                  if (items.length === 0) toast.info("Those items are already sold out.")
                  else setAvailability(items, false, true)
                }}
              >
                <CircleSlashIcon aria-hidden /> Sold out
              </Button>
              <Button
                variant="outline"
                className="h-12 rounded-xl bg-white font-semibold"
                disabled={count === 0 || pending || menu.categories.length < 2}
                onClick={() => setMoveOpen(true)}
              >
                <FolderInputIcon aria-hidden /> Move to
              </Button>
              <Button
                variant="outline"
                className="h-12 rounded-xl bg-white font-semibold text-destructive hover:text-destructive"
                disabled={count === 0 || pending}
                onClick={() => setBulkDeleteOpen(true)}
              >
                <Trash2Icon aria-hidden /> Delete
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      <Sheet open={moveOpen} onOpenChange={setMoveOpen}>
        <SheetContent side="bottom" className="safe-pb max-h-[80dvh] gap-0 overflow-y-auto rounded-t-3xl p-0">
          <SheetHeader className="px-5 pt-5 pb-2">
            <SheetTitle className="font-heading">Move {plural(count, "item", "items")} to</SheetTitle>
            <SheetDescription>They go to the end of the category you pick.</SheetDescription>
          </SheetHeader>
          <ul className="px-3 pb-4">
            {view
              .filter((c) => c.id !== selectCategory?.id)
              .map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 text-start font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                    onClick={() => {
                      const items = selectedItems.filter((i) => i.categoryId !== c.id)
                      setMoveOpen(false)
                      exitMode()
                      moveItems(items, c.id)
                    }}
                  >
                    <span className="min-w-0 truncate">{c.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {plural(c.items.length, "item", "items")}
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        </SheetContent>
      </Sheet>

      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading">Delete {plural(count, "item", "items")}?</AlertDialogTitle>
            <AlertDialogDescription>
              {count === 1 ? "It's" : `All ${count} are`} removed from your menu. This can&apos;t be undone. To take
              items off the menu for now, mark them sold out instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-12 lg:h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction className="h-12 bg-destructive text-white hover:bg-destructive/90 lg:h-11" onClick={deleteSelected}>
              Delete {plural(count, "item", "items")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {dialogs}
    </>
  )
}

type RowCallbacks = {
  onEdit: (id: string, from: HTMLElement | null, focus?: "photo") => void
  onMove: (id: string, direction: "up" | "down") => void
  onDuplicate: (id: string) => void
  onDelete: (target: DeleteTarget) => void
  onToggleSelect: (id: string) => void
}

function CategoryBlock({
  category,
  restaurantId,
  isFirst,
  isLast,
  canDrag,
  sortable,
  eagerIds,
  pending,
  mode,
  selected,
  run,
  onReorder,
  onAdd,
  onEditCategory,
  onCategoryAvailability,
  onStartMode,
  onExitMode,
  onSelectAll,
  onAnnounce,
  ...rowCallbacks
}: RowCallbacks & {
  category: MenuCategory
  restaurantId: string
  isFirst: boolean
  isLast: boolean
  canDrag: boolean
  /** False while searching or filtering: the list is partial, so its order can't be changed. */
  sortable: boolean
  eagerIds: Set<string>
  pending: boolean
  /** This category's mode (phones), if any. */
  mode: Mode["kind"] | null
  selected: ReadonlySet<string>
  run: (action: () => Promise<Result>, quiet?: boolean) => void
  onReorder: (order: Order) => void
  onAdd: (categoryId: string, from: HTMLElement | null) => void
  onEditCategory: (category: MenuCategory) => void
  /** Whole category sold out (asks first) or available. */
  onCategoryAvailability: (category: MenuCategory, value: boolean) => void
  onStartMode: (kind: Mode["kind"], categoryId: string) => void
  onExitMode: () => void
  onSelectAll: (ids: string[]) => void
  onAnnounce: (message: string) => void
}) {
  const { attach, style, dragging, handle } = useSortableRow(category.id, !canDrag)
  const soldOut = category.items.filter((i) => !i.isAvailable).length
  const available = category.items.length - soldOut
  const empty = category.items.length === 0
  const ids = category.items.map((i) => i.id)
  const selectedHere = ids.filter((id) => selected.has(id)).length

  // Reorder mode, keyboard: ↑/↓ on a row's handle moves it one place.
  const onKeyMove = useCallback(
    (id: string, direction: -1 | 1) => {
      const order = category.items.map((i) => i.id)
      const from = order.indexOf(id)
      const to = from + direction
      if (from === -1 || to < 0 || to >= order.length) return
      onReorder({ kind: "items", categoryId: category.id, ids: arrayMove(order, from, to) })
      const name = category.items[from]?.name ?? "Item"
      onAnnounce(`${name} moved to position ${to + 1} of ${order.length}.`)
      // React moves the row's DOM node, which can drop focus: put it back on the handle.
      requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-reorder-handle="${id}"]`)?.focus())
    },
    [category.id, category.items, onReorder, onAnnounce],
  )

  const countLabel = plural(category.items.length, "item", "items")
  const menuTrigger = useRef<HTMLButtonElement>(null)

  // Phones: the name truncates and a small count pill replaces the "8 items" line.
  const title = (
    // basis-full under 400px: in the wrapping header the name takes its own line.
    <div className="min-w-0 flex-1 max-[399px]:basis-full">
      <h2
        className={cn(
          "flex min-w-0 items-center gap-x-2 font-heading font-bold lg:flex-wrap lg:break-words",
          empty ? "text-base max-lg:text-lg" : "text-lg",
        )}
      >
        <span className="min-w-0 truncate lg:overflow-visible lg:whitespace-normal">{category.name}</span>
        <span className="inline-grid h-5 min-w-[22px] shrink-0 place-items-center rounded-full bg-brand-black px-1.5 text-xs font-bold text-brand-lime tabular-nums lg:hidden">
          <span aria-hidden>{category.items.length}</span>
          <span className="sr-only">{countLabel}</span>
        </span>
        {!category.isVisible ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold text-muted-foreground">
            <EyeOffIcon className="size-3" aria-hidden /> Hidden
          </span>
        ) : null}
      </h2>
      <p className="text-sm text-muted-foreground max-lg:hidden">
        {empty ? "No items yet" : `${category.items.length} ${category.items.length === 1 ? "item" : "items"}`}
        {soldOut ? ` · ${soldOut} sold out` : ""}
      </p>
    </div>
  )

  // Only on an empty category. A full one adds from ⋯ (and, on phones, the row under its items).
  const addButton = (
    <Button
      variant="outline"
      size="sm"
      className="relative hit-target h-9 bg-white max-lg:h-8 max-lg:rounded-full max-lg:px-3 max-lg:text-[13px] max-lg:font-semibold"
      aria-label={`Add item to ${category.name}`}
      onClick={(e) => onAdd(category.id, e.currentTarget)}
    >
      <PlusIcon aria-hidden /> Add item
    </Button>
  )

  const menuButton = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={menuTrigger}
          variant="ghost"
          size="icon-lg"
          className="relative hit-target -me-0.5 size-10 lg:-me-1 lg:size-9"
          aria-label={`More actions for ${category.name}`}
          disabled={pending}
        >
          <EllipsisIcon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuItem className="min-h-11" onSelect={() => onAdd(category.id, menuTrigger.current)}>
          <PlusIcon aria-hidden /> Add item
        </DropdownMenuItem>
        <DropdownMenuItem className="min-h-11" onSelect={() => onEditCategory(category)}>
          <PencilIcon aria-hidden /> Edit category
        </DropdownMenuItem>
        {available ? (
          <DropdownMenuItem className="min-h-11" onSelect={() => onCategoryAvailability(category, false)}>
            <CircleSlashIcon aria-hidden /> Mark category sold out
          </DropdownMenuItem>
        ) : null}
        {soldOut ? (
          <DropdownMenuItem className="min-h-11" onSelect={() => onCategoryAvailability(category, true)}>
            <CircleCheckIcon aria-hidden /> Mark all available
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem
          className="min-h-11"
          onSelect={() =>
            run(() => setCategoryVisibility({ restaurantId, categoryId: category.id, value: !category.isVisible }))
          }
        >
          {category.isVisible ? (
            <>
              <EyeOffIcon aria-hidden /> Hide from guests
            </>
          ) : (
            <>
              <EyeIcon aria-hidden /> Show to guests
            </>
          )}
        </DropdownMenuItem>
        {sortable ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="min-h-11"
              disabled={isFirst}
              onSelect={() => run(() => moveCategory({ restaurantId, id: category.id, direction: "up" }), true)}
            >
              <ArrowUpIcon aria-hidden /> Move up
            </DropdownMenuItem>
            <DropdownMenuItem
              className="min-h-11"
              disabled={isLast}
              onSelect={() => run(() => moveCategory({ restaurantId, id: category.id, direction: "down" }), true)}
            >
              <ArrowDownIcon aria-hidden /> Move down
            </DropdownMenuItem>
          </>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          className="min-h-11"
          onSelect={() =>
            rowCallbacks.onDelete({ kind: "category", id: category.id, name: category.name, itemCount: category.items.length })
          }
        >
          <Trash2Icon aria-hidden /> Delete category
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  const dragHandle = canDrag ? (
    <DragHandle
      handle={handle}
      label={`Reorder ${category.name}`}
      className="-ms-1 transition-opacity max-lg:hidden lg:opacity-0 lg:group-hover/category:opacity-100 motion-reduce:transition-none"
    />
  ) : null

  // Empty category: one line (name, "+ Add item", ⋯) instead of a whole card.
  if (empty) {
    return (
      <section
        ref={attach}
        style={style}
        id={`category-${category.id}`}
        aria-label={category.name}
        className={cn(
          "group/category flex min-h-14 scroll-mt-[var(--category-offset,0px)] items-center gap-3 rounded-xl border border-dashed bg-white/60 ps-3 pe-2 py-1",
          dragging && "relative z-10 border-solid bg-white ring-2 ring-brand-black",
        )}
      >
        {dragHandle}
        {title}
        {addButton}
        {menuButton}
      </section>
    )
  }

  const allSelected = selectedHere === ids.length
  const headerRow =
    mode === "select" ? (
      // Select mode: count, select all, close.
      <div className="flex min-h-[52px] items-center gap-1.5 ps-5 pe-2 pt-2 pb-1">
        <p className="min-w-0 flex-1 truncate font-heading text-lg font-bold tabular-nums" aria-live="polite">
          {selectedHere} selected
        </p>
        <button type="button" className={PILL} onClick={() => onSelectAll(allSelected ? [] : ids)}>
          {allSelected ? "Clear" : "Select all"}
        </button>
        <Button
          variant="ghost"
          size="icon-lg"
          className="relative hit-target -me-0.5 size-10"
          aria-label="Stop selecting"
          onClick={onExitMode}
        >
          <XIcon aria-hidden />
        </Button>
      </div>
    ) : mode === "reorder" ? (
      // Reorder mode: the name and a lime Done instead of Select, Reorder and ⋯.
      <div className="flex min-h-[52px] items-center gap-1.5 ps-5 pe-2 pt-2 pb-1">
        {title}
        <button
          type="button"
          onClick={onExitMode}
          className={cn(PILL, "gap-1 border-brand-black bg-brand-lime px-4 font-bold hover:bg-brand-lime/80")}
        >
          <CheckIcon className="size-3.5" aria-hidden /> Done
        </button>
      </div>
    ) : (
      // Phones: [name + count] [Select] [Reorder] [⋯] on one row. Desktop: handle · name · ⋯.
      // Under 400px the name gets its own line (the pills cut it to "B…" at 320); the pills follow.
      <div className="flex min-h-[52px] items-center gap-1.5 ps-5 pe-2 pt-2 pb-1 max-[399px]:flex-wrap lg:min-h-0 lg:gap-3 lg:ps-4">
        {dragHandle}
        {title}
        {sortable ? (
          <>
            <button type="button" className={PILL} onClick={() => onStartMode("select", category.id)}>
              Select
            </button>
            {category.items.length > 1 ? (
              <button type="button" className={PILL} onClick={() => onStartMode("reorder", category.id)}>
                Reorder
              </button>
            ) : null}
          </>
        ) : null}
        {menuButton}
      </div>
    )

  const rowMode: RowMode = mode ?? "normal"

  return (
    <section
      ref={attach}
      style={style}
      id={`category-${category.id}`}
      aria-label={category.name}
      className={cn(
        "group/category scroll-mt-[var(--category-offset,0px)] rounded-2xl border bg-white",
        dragging && "relative z-10 ring-2 ring-brand-black",
        mode && "border-brand-black",
      )}
    >
      {headerRow}
      {category.description && !mode ? (
        <p className="line-clamp-2 px-4 pb-1 text-sm text-muted-foreground">{category.description}</p>
      ) : null}

      {mode === "reorder" ? (
        <p className="ps-5 pe-4 pb-2 text-sm text-muted-foreground">Drag a row by its handle, or focus a handle and use ↑ ↓.</p>
      ) : null}

      <SortableList
        ids={ids}
        names={Object.fromEntries(category.items.map((i) => [i.id, i.name]))}
        onReorder={(next) => onReorder({ kind: "items", categoryId: category.id, ids: next })}
      >
        <ul className="divide-y border-t">
          {category.items.map((item, ii) => (
            <ItemRow
              key={item.id}
              item={item}
              restaurantId={restaurantId}
              isFirst={ii === 0}
              isLast={ii === category.items.length - 1}
              canDrag={sortable && category.items.length > 1 && rowMode !== "select"}
              sortable={sortable}
              eager={eagerIds.has(item.id)}
              mode={rowMode}
              position={ii + 1}
              count={category.items.length}
              selected={selected.has(item.id)}
              onKeyMove={onKeyMove}
              {...rowCallbacks}
            />
          ))}
        </ul>
      </SortableList>

      {/* Phones: add to this category at the end of its list. */}
      {mode ? null : (
        <div className="border-t p-3 lg:hidden">
          <button
            type="button"
            onClick={(e) => onAdd(category.id, e.currentTarget)}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-muted-foreground/50 px-4 text-sm font-semibold text-brand-black transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <PlusIcon className="size-4 shrink-0" aria-hidden />
            <span className="min-w-0 truncate">Add item to {category.name}</span>
          </button>
        </div>
      )}
    </section>
  )
}

/** Small square photo (or a quiet placeholder) for compact rows. */
function MiniThumb({ item, size }: { item: MenuItem; size: 48 }) {
  return (
    <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted">
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary sizes and picks the format
        <img
          src={thumb(item.imageUrl, size * 2)}
          width={size}
          height={size}
          alt=""
          loading="lazy"
          decoding="async"
          className={cn("size-full object-cover", !item.isAvailable && "opacity-60 grayscale")}
        />
      ) : (
        <ImageIcon className="size-4 text-muted-foreground" aria-hidden />
      )}
    </span>
  )
}

const ItemRow = memo(function ItemRow({
  item,
  restaurantId,
  isFirst,
  isLast,
  canDrag,
  sortable,
  eager,
  mode,
  position,
  count,
  selected,
  onEdit,
  onMove,
  onDuplicate,
  onDelete,
  onToggleSelect,
  onKeyMove,
}: RowCallbacks & {
  item: MenuItem
  restaurantId: string
  isFirst: boolean
  isLast: boolean
  canDrag: boolean
  sortable: boolean
  eager: boolean
  mode: RowMode
  /** 1-based place in its category, and the category's size (reorder mode). */
  position: number
  count: number
  selected: boolean
  onKeyMove: (id: string, direction: -1 | 1) => void
}) {
  const { attach, style, dragging, dropEdge, handle } = useSortableRow(item.id, !canDrag)
  // The switch flips at once; the server's value takes over when the save finishes (or fails).
  const [available, setAvailable] = useOptimistic(item.isAvailable)
  const [, startToggle] = useTransition()
  const menuButton = useRef<HTMLButtonElement>(null)

  function toggle(next: boolean, isUndo = false) {
    startToggle(async () => {
      setAvailable(next)
      const result = await setItemAvailability({ restaurantId, itemId: item.id, isAvailable: next })
      if (!result.ok) return void toast.error(result.error ?? "Couldn't update. Try again.")
      if (isUndo) return
      toast.success(next ? `${item.name} is available again.` : `${item.name} marked sold out.`, {
        action: { label: "Undo", onClick: () => toggle(!next, true) },
        // Long enough to reach Undo (the default 4s isn't).
        duration: 8000,
      })
    })
  }

  // ---- Reorder mode (phones): compact 72px rows with a real handle ----
  if (mode === "reorder") {
    const { attach: attachHandle, props: handleProps } = handle
    return (
      <li
        ref={attach}
        style={style}
        className={cn(
          "relative flex h-[72px] items-center gap-3 bg-white ps-1 pe-4",
          dragging && cn("z-20 rounded-xl border-2 border-brand-black shadow-[3px_3px_0_#111]", LIME_TINT),
        )}
      >
        {dropEdge ? (
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-x-2 z-30 h-1 rounded-full border border-brand-black bg-brand-lime",
              dropEdge === "before" ? "-top-0.5" : "-bottom-0.5",
            )}
          />
        ) : null}
        <button
          ref={attachHandle}
          {...handleProps}
          type="button"
          data-reorder-handle={item.id}
          aria-label={`Move ${item.name}. Position ${position} of ${count}. Use the up and down arrow keys.`}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault()
              onKeyMove(item.id, e.key === "ArrowUp" ? -1 : 1)
            }
          }}
          className="grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:cursor-grabbing"
        >
          <GripVerticalIcon className="size-5" aria-hidden />
        </button>
        <MiniThumb item={item} size={48} />
        <span className="min-w-0 flex-1 truncate font-heading font-semibold">{item.name}</span>
        <span className="shrink-0 text-sm font-semibold tabular-nums">{itemPriceLabel(item)}</span>
        <span aria-hidden className="w-6 shrink-0 text-end text-xs font-semibold text-muted-foreground tabular-nums">
          {position}
        </span>
      </li>
    )
  }

  // ---- Select mode (phones): the whole row is the checkbox ----
  if (mode === "select") {
    return (
      <li className={cn("relative flex min-h-[72px] items-center gap-3 p-3 transition-colors", selected ? LIME_TINT : "bg-white")}>
        {/* Not positioned itself, so its ::after covers the row: tapping anywhere toggles. */}
        <button
          type="button"
          role="checkbox"
          aria-checked={selected}
          aria-label={`Select ${item.name}`}
          onClick={() => onToggleSelect(item.id)}
          className="grid size-11 shrink-0 place-items-center -m-2.5 outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
        >
          <span
            className={cn(
              "grid size-6 place-items-center rounded-md border-2 border-brand-black transition-colors motion-reduce:transition-none",
              selected ? "bg-brand-black text-brand-lime" : "bg-white",
            )}
          >
            {selected ? <CheckIcon className="size-4" strokeWidth={3} aria-hidden /> : null}
          </span>
        </button>
        <MiniThumb item={item} size={48} />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 font-heading leading-snug font-semibold">{item.name}</span>
          <span className="mt-0.5 flex items-center gap-2 text-sm tabular-nums">
            <span className="font-semibold">{itemPriceLabel(item)}</span>
            {!item.isAvailable ? <span className="text-xs font-bold">Sold out</span> : null}
          </span>
        </span>
      </li>
    )
  }

  // ---- Normal row ----
  const chips =
    item.isFeatured || !available || !item.isVisible || item.tags.length ? (
      <span className="contents lg:col-start-4 lg:row-span-2 lg:row-start-1 lg:flex lg:max-w-60 lg:flex-wrap lg:items-center lg:justify-end lg:gap-1.5">
        {/* Below 2xl a star on the photo replaces "Featured"; phones say "Sold out" by the switch. */}
        {item.isFeatured ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-brand-black bg-brand-lime px-2 py-0.5 text-xs font-semibold text-brand-black max-2xl:hidden">
            <StarIcon className="size-3" aria-hidden /> Featured
          </span>
        ) : null}
        {!available ? (
          <span className="rounded-full bg-brand-black px-2 py-0.5 text-xs font-semibold text-white max-lg:hidden">Sold out</span>
        ) : null}
        {!item.isVisible ? (
          <span className="inline-flex items-center gap-1 rounded-full border bg-white px-2 py-0.5 text-xs font-semibold text-muted-foreground">
            <EyeOffIcon className="size-3" aria-hidden /> Hidden
          </span>
        ) : null}
        <TagPills tags={item.tags} className="contents" />
      </span>
    ) : null

  return (
    <li
      ref={attach}
      style={style}
      data-sold-out={!available || undefined}
      className={cn(
        ROW_GRID,
        "group/row relative items-start gap-y-1 max-lg:gap-x-3 p-3 transition-colors hover:bg-muted/40 lg:items-center lg:gap-y-0.5 lg:pe-2",
        // Placeholder = content box of a mean row (100px phones / 85px desktop, minus p-3 and the 1px
        // divider), so off-screen rows rendering mid-scroll don't move a category the chip bar jumps to.
        "[contain-intrinsic-size:auto_75px] [content-visibility:auto] lg:[contain-intrinsic-size:auto_60px]",
        !item.isVisible && "bg-muted/30",
        "data-[sold-out]:bg-muted/50",
        dragging && "z-20 rounded-2xl bg-white ring-2 ring-brand-black [content-visibility:visible]",
      )}
    >
      {canDrag ? (
        // Desktop: revealed on hover. Phones reorder in Reorder mode instead.
        <DragHandle
          handle={handle}
          label={`Reorder ${item.name}`}
          className="z-10 col-start-1 row-span-2 self-center transition-opacity max-lg:hidden lg:opacity-0 lg:group-hover/row:opacity-100 motion-reduce:transition-none"
        />
      ) : null}

      <div className="relative col-start-1 row-span-3 row-start-1 lg:col-start-2 lg:row-span-2 lg:self-center">
        {item.imageUrl ? (
          <div className="size-16 overflow-hidden rounded-xl bg-muted lg:size-14">
            {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary sizes and picks the format */}
            <img
              src={thumb(item.imageUrl, 128)}
              srcSet={`${thumb(item.imageUrl, 128)} 128w, ${thumb(item.imageUrl, 192)} 192w, ${thumb(item.imageUrl, 256)} 256w`}
              sizes="(min-width: 1024px) 56px, 64px"
              width={64}
              height={64}
              alt=""
              loading={eager ? "eager" : "lazy"}
              decoding="async"
              className="size-full object-cover group-data-[sold-out]/row:opacity-60 group-data-[sold-out]/row:grayscale"
            />
          </div>
        ) : (
          // No photo: a dashed tile that opens the editor on the photo field.
          <button
            type="button"
            onClick={(e) => onEdit(item.id, e.currentTarget, "photo")}
            aria-label={`Add a photo of ${item.name}`}
            className="relative z-10 grid size-16 place-items-center rounded-xl border border-dashed border-input bg-white text-muted-foreground transition-colors hover:border-brand-black/40 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:size-14 lg:border-0 lg:bg-muted"
          >
            <ImageIcon className="size-5 lg:hidden" aria-hidden />
            <UtensilsIcon className="hidden size-5 text-muted-foreground/60 lg:block" aria-hidden />
          </button>
        )}
        {item.isFeatured ? (
          <span
            role="img"
            aria-label="Featured"
            className="pointer-events-none absolute -start-1.5 -top-1.5 z-10 grid size-6 place-items-center rounded-full border-[1.5px] border-brand-black bg-brand-lime text-brand-black 2xl:hidden"
          >
            <StarIcon className="size-3 fill-current" aria-hidden />
          </span>
        ) : null}
      </div>

      {/* The title opens the editor; its ::after covers the row, so the whole row is clickable.
          Controls above it (switch, ⋯, handle, photo tile) sit on z-10. */}
      <button
        type="button"
        onClick={(e) => onEdit(item.id, e.currentTarget)}
        aria-label={`Edit ${item.name}`}
        className="col-start-2 row-start-1 min-w-0 rounded-sm pe-8 text-start font-heading leading-snug font-semibold outline-none after:absolute after:inset-0 after:rounded-[inherit] after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset group-data-[sold-out]/row:text-muted-foreground max-lg:text-base max-lg:leading-[22px] lg:col-start-3 lg:self-end lg:pe-0"
      >
        <span className="line-clamp-2">{item.name}</span>
      </button>

      {item.description ? (
        <p
          title={item.description}
          className="col-start-2 row-start-2 line-clamp-1 text-sm text-muted-foreground max-lg:text-[14px] max-lg:leading-5 lg:col-start-3 lg:self-start"
        >
          {item.description}
        </p>
      ) : (
        <p className="col-start-2 row-start-2 text-[14px] leading-5 text-muted-foreground italic lg:hidden">Add a description</p>
      )}

      {/* Phones: price on the left, availability on the right. From lg they become their own grid cells. */}
      <div className="col-start-2 row-start-3 flex min-w-0 items-center justify-between gap-2 lg:contents">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 lg:contents">
          <PricePill
            item={{ ...item, isAvailable: available }}
            saving
            savingClassName="border border-brand-black px-1.5 text-xs leading-4 font-bold lg:hidden"
            // Phones: plain bold text instead of the black pill.
            pillClassName={cn(
              "max-lg:bg-transparent max-lg:px-0 max-lg:py-0 max-lg:text-[15px]",
              available && "max-lg:text-brand-black",
            )}
            className="lg:col-start-5 lg:row-span-2 lg:row-start-1 lg:justify-self-start 2xl:flex-nowrap"
          />
          {chips}
        </div>
        {/* 44px tall tap area without adding height (negative margin). Text and switch share the label. */}
        <label className="relative z-10 -my-2.5 flex min-h-11 shrink-0 items-center gap-2 text-xs lg:col-start-6 lg:row-span-2 lg:row-start-1 lg:my-0 lg:min-h-9">
          {/* Both labels share one grid cell, so the switch doesn't jump sideways when toggled. */}
          {/* Under 360px the row is 178px: price + word + switch don't fit, so the word is visual-only
              from 360 (the switch keeps its name; a sold-out row is greyed). */}
          <span className="inline-grid justify-items-end max-[359px]:sr-only lg:sr-only">
            <span
              className={cn("col-start-1 row-start-1 font-medium text-muted-foreground", !available && "invisible")}
              aria-hidden={!available || undefined}
            >
              Available
            </span>
            <span className={cn("col-start-1 row-start-1 font-bold text-foreground", available && "invisible")} aria-hidden={available || undefined}>
              Sold out
            </span>
          </span>
          <Switch size="compact" checked={available} onCheckedChange={(v) => toggle(v)} aria-label={`${item.name} available`} />
        </label>
      </div>

      <div className="z-10 max-lg:absolute max-lg:end-1 max-lg:top-1 lg:relative lg:col-start-7 lg:row-span-2 lg:row-start-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              ref={menuButton}
              variant="ghost"
              size="icon-lg"
              className="size-11 lg:size-9"
              aria-label={`More actions for ${item.name}`}
            >
              <EllipsisIcon aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44">
            <DropdownMenuItem className="min-h-11" onSelect={() => onEdit(item.id, menuButton.current)}>
              <PencilIcon aria-hidden /> Edit
            </DropdownMenuItem>
            <DropdownMenuItem className="min-h-11" onSelect={() => onDuplicate(item.id)}>
              <CopyPlusIcon aria-hidden /> Duplicate
            </DropdownMenuItem>
            {sortable ? (
              <>
                <DropdownMenuItem className="min-h-11" disabled={isFirst} onSelect={() => onMove(item.id, "up")}>
                  <ArrowUpIcon aria-hidden /> Move up
                </DropdownMenuItem>
                <DropdownMenuItem className="min-h-11" disabled={isLast} onSelect={() => onMove(item.id, "down")}>
                  <ArrowDownIcon aria-hidden /> Move down
                </DropdownMenuItem>
              </>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              className="min-h-11"
              onSelect={() => onDelete({ kind: "item", id: item.id, name: item.name, itemCount: 0 })}
            >
              <Trash2Icon aria-hidden /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  )
})
