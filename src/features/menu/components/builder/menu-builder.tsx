"use client"

import { useCallback, useEffect, useOptimistic, useRef, useState, useTransition, type ReactNode } from "react"
import { EyeIcon, Loader2Icon, PencilIcon, PlusIcon, SmartphoneIcon, UtensilsIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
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
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import type { ActionResult } from "@/lib/action-result"
import { PlanLimitNotice } from "@/features/subscriptions/components/plan-limit-notice"
import type { Usage } from "@/features/subscriptions/limits"
import {
  deleteCategory,
  deleteItem,
  duplicateItem,
  moveItemToCategory,
  reorderMenu,
  restoreItem,
  saveCategory,
  setCategoryVisibility,
  setItemAvailability,
  setItemFlags,
} from "../../actions"
import type { MenuCategory, MenuItem } from "../../queries"
import { CategoryForm } from "./category-form"
import { CategoryChips, CategoryList, type CategoryActions } from "./category-nav"
import { ItemForm } from "./item-form"
import { ItemList, type FilterId } from "./item-list"
import type { ItemActions } from "./item-row"
import { PreviewPanel, type PreviewInfo } from "./preview-panel"
import { LAYOUT, useMedia } from "./use-media"

const STARTERS = ["Breakfast", "Coffee", "Mains", "Desserts", "Drinks"]
const UNDO_MS = 6000

type Panel =
  | { kind: "item"; id?: string; categoryId: string; nonce: number }
  | { kind: "category"; id?: string; nonce: number }

type Op =
  | { type: "item"; id: string; patch: Partial<MenuItem> }
  | { type: "removeItem"; id: string }
  | { type: "moveItem"; id: string; categoryId: string }
  | { type: "reorderItems"; categoryId: string; ids: string[] }
  | { type: "category"; id: string; patch: Partial<MenuCategory> }
  | { type: "reorderCategories"; ids: string[] }

function byIds<T extends { id: string }>(list: T[], ids: string[]) {
  const map = new Map(list.map((x) => [x.id, x]))
  return ids.map((id) => map.get(id)).filter((x): x is T => Boolean(x))
}

function reduce(categories: MenuCategory[], op: Op): MenuCategory[] {
  switch (op.type) {
    case "item":
      return categories.map((c) => ({ ...c, items: c.items.map((i) => (i.id === op.id ? { ...i, ...op.patch } : i)) }))
    case "removeItem":
      return categories.map((c) => ({ ...c, items: c.items.filter((i) => i.id !== op.id) }))
    case "moveItem": {
      const item = categories.flatMap((c) => c.items).find((i) => i.id === op.id)
      if (!item) return categories
      return categories.map((c) => {
        const rest = c.items.filter((i) => i.id !== op.id)
        return c.id === op.categoryId ? { ...c, items: [...rest, { ...item, categoryId: c.id }] } : { ...c, items: rest }
      })
    }
    case "reorderItems":
      return categories.map((c) => (c.id === op.categoryId ? { ...c, items: byIds(c.items, op.ids) } : c))
    case "category":
      return categories.map((c) => (c.id === op.id ? { ...c, ...op.patch } : c))
    case "reorderCategories":
      return byIds(categories, op.ids)
  }
}

function swap(ids: string[], id: string, direction: -1 | 1) {
  const from = ids.indexOf(id)
  const to = from + direction
  if (from < 0 || to < 0 || to >= ids.length) return null
  const next = [...ids]
  ;[next[from], next[to]] = [next[to], next[from]]
  return next
}

/**
 * Owner/manager menu builder. Layout by viewport (see docs/menu-builder-redesign.md):
 * ≥1440 four panes, 1024–1439 categories · items · edit/preview pane, 768–1023 tabs + right slide-over,
 * <768 sticky chips, FAB and full-height bottom sheets.
 */
export function MenuBuilder({
  restaurantId,
  categories: serverCategories,
  currency,
  usage,
  canUpgrade,
  preview,
}: {
  restaurantId: string
  categories: MenuCategory[]
  currency: string
  usage: Usage | undefined
  canUpgrade: boolean
  preview: PreviewInfo
}) {
  const fourPane = useMedia(LAYOUT.fourPane)
  const threePane = useMedia(LAYOUT.threePane)
  const twoPane = useMedia(LAYOUT.twoPane)
  const tablet = useMedia(LAYOUT.tablet)

  const [categories, apply] = useOptimistic(serverCategories, reduce)
  const [, startTransition] = useTransition()
  const [activeId, setActiveId] = useState<string | null>(serverCategories[0]?.id ?? null)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [rightMode, setRightMode] = useState<"edit" | "preview">("preview")
  const [previewOpen, setPreviewOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<FilterId>("all")
  const [focusItemId, setFocusItemId] = useState<string | undefined>()
  const [confirmDelete, setConfirmDelete] = useState<MenuCategory | null>(null)
  const dirty = useRef(false)

  const active = categories.find((c) => c.id === activeId) ?? categories[0] ?? null
  const itemCount = categories.reduce((n, c) => n + c.items.length, 0)
  const canAdd = !usage || usage.limit === null || usage.used < usage.limit
  const options = categories.map((c) => ({ id: c.id, name: c.name }))

  // Leaving the page with unsaved form changes.
  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault()
    }
    window.addEventListener("beforeunload", onUnload)
    return () => window.removeEventListener("beforeunload", onUnload)
  }, [])

  const onDirtyChange = useCallback((value: boolean) => {
    dirty.current = value
  }, [])

  /** Runs `next` unless a form has unsaved changes and the user keeps them. */
  const guard = useCallback((next: () => void) => {
    if (dirty.current && !window.confirm("Discard your unsaved changes?")) return
    dirty.current = false
    next()
  }, [])

  function openPanel(next: Panel | null) {
    guard(() => {
      setPanel(next)
      setRightMode(next ? "edit" : "preview")
    })
  }

  /** Optimistic change + server action; the optimistic state rolls back on its own when the action fails. */
  function mutate(op: Op | null, action: () => Promise<ActionResult<unknown>>, success?: string) {
    startTransition(async () => {
      if (op) apply(op)
      const result = await action()
      if (!result.ok) toast.error(result.error)
      else if (success ?? result.message) toast.success(success ?? result.message)
    })
  }

  // ---------- Items ----------

  const itemActions: ItemActions = {
    open: (item) => {
      setFocusItemId(item.id)
      openPanel({ kind: "item", id: item.id, categoryId: item.categoryId, nonce: Date.now() })
    },
    setAvailable: (item, value) =>
      mutate({ type: "item", id: item.id, patch: { isAvailable: value } }, () =>
        setItemAvailability({ restaurantId, itemId: item.id, isAvailable: value }),
      ),
    setVisible: (item, value) =>
      mutate(
        { type: "item", id: item.id, patch: { isVisible: value } },
        () => setItemFlags({ restaurantId, itemId: item.id, isVisible: value }),
        value ? `${item.name} is on the menu.` : `${item.name} is hidden from guests.`,
      ),
    setFeatured: (item, value) =>
      mutate(
        { type: "item", id: item.id, patch: { isFeatured: value } },
        () => setItemFlags({ restaurantId, itemId: item.id, isFeatured: value }),
        value ? `${item.name} is featured.` : `${item.name} is no longer featured.`,
      ),
    duplicate: (item) =>
      startTransition(async () => {
        const result = await duplicateItem({ restaurantId, id: item.id })
        if (!result.ok) return void toast.error(result.error)
        toast.success(result.message ?? "Copy added.")
        if (result.data) {
          setFocusItemId(result.data.id)
          openPanel({ kind: "item", id: result.data.id, categoryId: item.categoryId, nonce: Date.now() })
        }
      }),
    moveTo: (item, categoryId) =>
      mutate({ type: "moveItem", id: item.id, categoryId }, () =>
        moveItemToCategory({ restaurantId, itemId: item.id, categoryId }),
        `Moved to ${categories.find((c) => c.id === categoryId)?.name ?? "category"}.`,
      ),
    step: (item, direction) => {
      const category = categories.find((c) => c.id === item.categoryId)
      const ids = category && swap(category.items.map((i) => i.id), item.id, direction)
      if (ids) reorderItems(item.categoryId, ids)
    },
    remove: (item) => {
      if (panel?.kind === "item" && panel.id === item.id) {
        dirty.current = false
        setPanel(null)
        setRightMode("preview")
      }
      startTransition(async () => {
        apply({ type: "removeItem", id: item.id })
        const result = await deleteItem({ restaurantId, id: item.id })
        if (!result.ok) return void toast.error(result.error)
        const row = result.data?.row
        toast(result.message ?? "Item deleted.", {
          duration: UNDO_MS,
          action: row
            ? {
                label: "Undo",
                onClick: () =>
                  startTransition(async () => {
                    const restored = await restoreItem({ restaurantId, row })
                    if (restored.ok) toast.success(restored.message ?? "Item restored.")
                    else toast.error(restored.error)
                  }),
              }
            : undefined,
        })
      })
    },
  }

  function reorderItems(categoryId: string, ids: string[]) {
    mutate({ type: "reorderItems", categoryId, ids }, () => reorderMenu({ restaurantId, categoryId, ids }))
  }

  // ---------- Categories ----------

  const categoryActions: CategoryActions = {
    select: (id) => {
      setActiveId(id)
      setQuery("")
      setFilter("all")
    },
    add: () => openPanel({ kind: "category", nonce: Date.now() }),
    edit: (category) => openPanel({ kind: "category", id: category.id, nonce: Date.now() }),
    setVisible: (category, value) =>
      mutate(
        { type: "category", id: category.id, patch: { isVisible: value } },
        () => setCategoryVisibility({ restaurantId, categoryId: category.id, isVisible: value }),
        value ? `${category.name} is on the menu.` : `${category.name} is hidden from guests.`,
      ),
    reorder: (ids) => mutate({ type: "reorderCategories", ids }, () => reorderMenu({ restaurantId, ids })),
    step: (category, direction) => {
      const ids = swap(
        categories.map((c) => c.id),
        category.id,
        direction,
      )
      if (ids) categoryActions.reorder(ids)
    },
    remove: (category) => setConfirmDelete(category),
  }

  function removeCategory(category: MenuCategory) {
    setConfirmDelete(null)
    if (panel && (panel.kind === "category" ? panel.id : panel.categoryId) === category.id) {
      dirty.current = false
      setPanel(null)
      setRightMode("preview")
    }
    mutate(null, () => deleteCategory({ restaurantId, id: category.id }))
  }

  // ---------- Editor ----------

  const editingItem =
    panel?.kind === "item" && panel.id ? categories.flatMap((c) => c.items).find((i) => i.id === panel.id) : undefined
  const editingCategory =
    panel?.kind === "category" && panel.id ? categories.find((c) => c.id === panel.id) : undefined
  // The thing being edited was deleted (here or in another tab): nothing to show.
  const panelGone = Boolean(panel?.id) && !editingItem && !editingCategory
  const panelTitle = !panel
    ? ""
    : panel.kind === "item"
      ? editingItem
        ? "Edit item"
        : "New item"
      : editingCategory
        ? "Edit category"
        : "New category"

  function closePanel() {
    openPanel(null)
  }

  function onItemSaved(id: string, created: boolean) {
    dirty.current = false
    setFocusItemId(id)
    if (created && twoPane && panel?.kind === "item") {
      // Wide screens: straight into the next new item of the same category.
      setPanel({ kind: "item", categoryId: panel.categoryId, nonce: Date.now() })
      return
    }
    setPanel(null)
    setRightMode("preview")
  }

  function onCategorySaved(id: string, created: boolean) {
    dirty.current = false
    setPanel(null)
    setRightMode("preview")
    if (created) {
      setActiveId(id)
      setQuery("")
      setFilter("all")
    }
  }

  const form =
    panel && !panelGone ? (
      panel.kind === "item" ? (
        <ItemForm
          key={`item-${panel.id ?? "new"}-${panel.nonce}`}
          restaurantId={restaurantId}
          categories={options}
          currency={currency}
          item={editingItem}
          defaultCategoryId={panel.categoryId}
          onSaved={onItemSaved}
          onCancel={closePanel}
          onDirtyChange={onDirtyChange}
        />
      ) : (
        <CategoryForm
          key={`category-${panel.id ?? "new"}-${panel.nonce}`}
          restaurantId={restaurantId}
          category={editingCategory}
          onSaved={onCategorySaved}
          onCancel={closePanel}
          onDirtyChange={onDirtyChange}
        />
      )
    ) : null

  function addItem() {
    if (!active) return
    openPanel({ kind: "item", categoryId: active.id, nonce: Date.now() })
  }

  // ---------- Layout ----------

  const header = (
    <BuilderHeader
      itemCount={itemCount}
      categoryCount={categories.length}
      usage={usage}
      previewButton={!twoPane}
      onPreview={() => setPreviewOpen(true)}
    />
  )
  const limitNotice = <PlanLimitNotice kind="menu_items" usage={usage} canUpgrade={canUpgrade} className="mb-4" />
  const deleteDialog = (
    <AlertDialog open={confirmDelete !== null} onOpenChange={(open) => !open && setConfirmDelete(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {confirmDelete?.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            {confirmDelete?.items.length
              ? `Its ${confirmDelete.items.length} ${confirmDelete.items.length === 1 ? "item is" : "items are"} deleted too. This can't be undone.`
              : "This can't be undone."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11">Keep it</AlertDialogCancel>
          <AlertDialogAction
            className="h-11 bg-destructive text-white hover:bg-destructive/90"
            onClick={() => confirmDelete && removeCategory(confirmDelete)}
          >
            Delete category
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )

  if (!active) {
    return (
      <>
        {header}
        {limitNotice}
        <EmptyMenu restaurantId={restaurantId} onAdd={categoryActions.add} onCreated={(id) => setActiveId(id)} />
        {twoPane ? (
          panel ? (
            <aside
              aria-label={panelTitle}
              className="mt-6 flex max-w-md flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.06]"
            >
              <PaneHeader title={panelTitle} onClose={closePanel} />
              {form}
            </aside>
          ) : null
        ) : (
          <EditorSheet open={panel !== null} side={tablet ? "right" : "bottom"} title={panelTitle} onClose={closePanel}>
            {form}
          </EditorSheet>
        )}
      </>
    )
  }

  const list = (
    <ItemList
      restaurantId={restaurantId}
      category={active}
      categories={categories}
      selectedId={panel?.kind === "item" ? (panel.id ?? null) : null}
      query={query}
      onQuery={setQuery}
      filter={filter}
      onFilter={setFilter}
      quickAdd={twoPane}
      canAdd={canAdd}
      onAdd={addItem}
      onReorder={reorderItems}
      onQuickAdded={(id) => setFocusItemId(id)}
      actions={itemActions}
    />
  )

  // ≥ 1024: panes that scroll on their own, filling the viewport height.
  if (twoPane) {
    const editorPane = (
      <aside
        aria-label={panelTitle || "Editor"}
        className="flex min-h-0 flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.06]"
      >
        <PaneHeader title={panelTitle} onClose={closePanel} />
        {form}
      </aside>
    )
    const previewPane = (
      <aside aria-label="Live preview" className="min-h-0 overflow-y-auto overscroll-contain">
        <PreviewPanel info={preview} focusItemId={focusItemId} maxWidth={fourPane ? 300 : 352} reserved={150} />
      </aside>
    )

    return (
      <div className="flex h-[calc(100dvh-5rem)] min-h-[36rem] flex-col">
        {header}
        {limitNotice}
        <div
          className={cn(
            "grid min-h-0 flex-1 gap-3",
            fourPane
              ? panel
                ? "grid-cols-[12.5rem_minmax(16rem,1fr)_22rem_auto]"
                : "grid-cols-[12.5rem_minmax(0,1fr)_auto]"
              : threePane
                ? "grid-cols-[12.5rem_minmax(0,1fr)_22rem]"
                : "grid-cols-[minmax(0,1fr)_22rem]",
          )}
        >
          {threePane ? (
            <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.06] [&>nav]:flex-1">
              <CategoryList categories={categories} activeId={active.id} actions={categoryActions} />
            </div>
          ) : null}
          <div className="flex min-h-0 flex-col gap-2 [&>section]:flex-1">
            {threePane ? null : <CategoryChips categories={categories} activeId={active.id} actions={categoryActions} />}
            {list}
          </div>
          {fourPane ? (
            <>
              {panel ? editorPane : null}
              {previewPane}
            </>
          ) : (
            <div className="flex min-h-0 flex-col gap-2">
              <div role="group" aria-label="Right pane" className="inline-flex gap-1 self-start rounded-xl bg-muted p-1">
                <Segment active={rightMode === "edit"} disabled={!panel} onClick={() => setRightMode("edit")}>
                  <PencilIcon aria-hidden /> Edit
                </Segment>
                <Segment active={rightMode === "preview"} onClick={() => setRightMode("preview")}>
                  <SmartphoneIcon aria-hidden /> Preview
                </Segment>
              </div>
              {/* Kept mounted while previewing, so unsaved form values survive the switch. */}
              {panel ? (
                <div hidden={rightMode !== "edit"} className="flex min-h-0 flex-1 flex-col [&>aside]:flex-1">
                  {editorPane}
                </div>
              ) : null}
              {rightMode === "preview" || !panel ? previewPane : null}
            </div>
          )}
        </div>
        {deleteDialog}
      </div>
    )
  }

  // < 1024: document scroll, sticky header + category chips, editors in sheets.
  return (
    <div className="pb-4">
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 -mx-4 bg-background px-4 pt-2 pb-2">
        {header}
        <CategoryChips categories={categories} activeId={active.id} actions={categoryActions} />
      </div>
      {limitNotice}
      {list}

      {canAdd ? (
        <Button
          onClick={addItem}
          className="fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 h-14 rounded-full px-5 shadow-[0_10px_30px_rgb(17_17_17/0.28)] md:hidden print:hidden"
          aria-label={`Add item to ${active.name}`}
        >
          <PlusIcon aria-hidden /> Item
        </Button>
      ) : null}

      <EditorSheet open={panel !== null} side={tablet ? "right" : "bottom"} title={panelTitle} onClose={closePanel}>
        {form}
      </EditorSheet>

      <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <SheetContent side="bottom" showCloseButton={false} className="h-dvh gap-0 rounded-none">
          <div className="safe-pt flex shrink-0 items-center justify-between gap-2 px-4 pt-3 pb-2">
            <SheetTitle className="font-heading text-lg font-bold">Preview</SheetTitle>
            <SheetDescription className="sr-only">Your menu as guests see it.</SheetDescription>
            <Button variant="ghost" size="icon-lg" aria-label="Close preview" onClick={() => setPreviewOpen(false)}>
              <XIcon aria-hidden />
            </Button>
          </div>
          <div className="safe-pb min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
            {previewOpen ? (
              <PreviewPanel
                info={preview}
                focusItemId={focusItemId}
                maxWidth={typeof window === "undefined" ? 360 : window.innerWidth - 16}
                reserved={200}
              />
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      {deleteDialog}
    </div>
  )
}

function BuilderHeader({
  itemCount,
  categoryCount,
  usage,
  previewButton,
  onPreview,
}: {
  itemCount: number
  categoryCount: number
  usage: Usage | undefined
  previewButton: boolean
  onPreview: () => void
}) {
  const limited = usage && usage.limit !== null
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold sm:text-3xl">Digital menu</h1>
        <p className="text-sm text-muted-foreground tabular-nums">
          {limited ? (
            <>
              <span className={cn(usage.used >= usage.limit! && "font-semibold text-foreground")}>
                {usage.used} / {usage.limit} items
              </span>
              <span className="sr-only"> used on your plan</span>
            </>
          ) : (
            `${itemCount} ${itemCount === 1 ? "item" : "items"}`
          )}
          {categoryCount ? ` · ${categoryCount} ${categoryCount === 1 ? "category" : "categories"}` : ""}
        </p>
      </div>
      {previewButton ? (
        <Button variant="outline" className="h-11 shrink-0 bg-white" onClick={onPreview}>
          <EyeIcon aria-hidden /> Preview
        </Button>
      ) : null}
    </div>
  )
}

function PaneHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-2 px-4 pt-3 pb-2 sm:px-5">
      <h2 className="font-heading text-lg font-bold">{title}</h2>
      <Button variant="ghost" size="icon-lg" aria-label={`Close ${title.toLowerCase()}`} onClick={onClose}>
        <XIcon aria-hidden />
      </Button>
    </div>
  )
}

function Segment({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "relative hit-target inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors disabled:opacity-40 [&_svg]:size-3.5",
        active ? "bg-brand-black text-white shadow-sm" : "text-muted-foreground hover:bg-white hover:text-foreground",
      )}
    >
      {children}
    </button>
  )
}

/** Tablet: right slide-over. Phone: full-height bottom sheet. Cancel / Save live in the form's sticky bar. */
function EditorSheet({
  open,
  side,
  title,
  onClose,
  children,
}: {
  open: boolean
  side: "right" | "bottom"
  title: string
  onClose: () => void
  children: ReactNode
}) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side={side}
        showCloseButton={false}
        className={cn("gap-0", side === "bottom" ? "h-dvh rounded-none" : "w-full sm:max-w-md")}
      >
        <div className="safe-pt flex shrink-0 items-center justify-between gap-2 px-4 pt-3 pb-2 sm:px-5">
          <SheetTitle className="font-heading text-lg font-bold">{title}</SheetTitle>
          <SheetDescription className="sr-only">Changes are saved when you press Save.</SheetDescription>
          <Button variant="ghost" size="icon-lg" aria-label="Close" onClick={onClose}>
            <XIcon aria-hidden />
          </Button>
        </div>
        {children}
      </SheetContent>
    </Sheet>
  )
}

/** No categories yet: one-tap starters, or a named category of your own. */
function EmptyMenu({
  restaurantId,
  onAdd,
  onCreated,
}: {
  restaurantId: string
  onAdd: () => void
  onCreated: (id: string) => void
}) {
  const [pending, setPending] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  function addStarter(name: string) {
    if (pending) return
    setPending(name)
    startTransition(async () => {
      const result = await saveCategory({ restaurantId, requestId: crypto.randomUUID(), name, description: "", isVisible: true })
      setPending(null)
      if (!result.ok) return void toast.error(result.error)
      toast.success(`Added ${name}.`)
      if (result.data) onCreated(result.data.id)
    })
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl bg-white px-6 py-12 text-center ring-1 ring-black/[0.06]">
      <span className="grid size-12 place-items-center rounded-full bg-muted">
        <UtensilsIcon className="size-5" aria-hidden />
      </span>
      <div className="space-y-1">
        <p className="font-heading text-lg font-semibold">Start your menu</p>
        <p className="max-w-sm text-sm text-muted-foreground">Pick a category to start with, or name your own.</p>
      </div>
      <div className="flex max-w-md flex-wrap justify-center gap-2">
        {STARTERS.map((name) => (
          <button
            key={name}
            type="button"
            disabled={pending !== null}
            onClick={() => addStarter(name)}
            className="pressable inline-flex h-11 items-center gap-1.5 rounded-full border bg-white px-4 text-sm font-medium hover:border-brand-black/30 disabled:opacity-60"
          >
            {pending === name ? <Loader2Icon className="size-4 animate-spin" aria-hidden /> : <PlusIcon className="size-4" aria-hidden />}
            {name}
          </button>
        ))}
      </div>
      <Button className="h-11" onClick={onAdd}>
        <PlusIcon aria-hidden /> Add category
      </Button>
    </div>
  )
}
