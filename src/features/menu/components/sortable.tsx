"use client"

import { useId, type ReactNode } from "react"
import {
  closestCenter,
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core"
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVerticalIcon } from "lucide-react"
import { cn } from "cn"

/**
 * Vertical drag-to-reorder for mouse and touch. Only the handle starts a drag, so touch scrolling on
 * the list still works. No keyboard dragging: dnd-kit's keyboard mode skips or reverses moves when
 * rows differ a lot in height (menu cards do). Keyboard and screen-reader users reorder with the
 * row's "Move up" / "Move down" menu items instead, so the handle is left out of the tab order.
 */
export function SortableList({
  ids,
  names,
  onReorder,
  children,
}: {
  ids: string[]
  /** id to name, for screen-reader announcements. */
  names: Record<string, string>
  onReorder: (ids: string[]) => void
  children: ReactNode
}) {
  // Stable id: dnd-kit's own counter differs between server and client (hydration mismatch).
  const id = useId()
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))
  const position = (id: string | number) => ids.indexOf(String(id)) + 1
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${names[active.id] ?? "item"}. Position ${position(active.id)} of ${ids.length}.`,
    onDragOver: ({ active, over }) =>
      over ? `${names[active.id] ?? "Item"} is now at position ${position(over.id)} of ${ids.length}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over ? `${names[active.id] ?? "Item"} dropped at position ${position(over.id)} of ${ids.length}.` : undefined,
    onDragCancel: ({ active }) => `Moving ${names[active.id] ?? "item"} cancelled.`,
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    onReorder(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))))
  }

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{ announcements }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  )
}

/**
 * Hook for one sortable row: a node callback + transform for the row, a callback and props for its handle.
 * (Callbacks aren't named `ref` so the React Compiler doesn't treat the returned object as a ref.)
 */
export function useSortableRow(id: string, disabled: boolean) {
  const s = useSortable({ id, disabled })
  return {
    attach: s.setNodeRef,
    style: { transform: CSS.Translate.toString(s.transform), transition: s.transition },
    dragging: s.isDragging,
    /** While another row is dragged over this one: the edge where it would land. */
    dropEdge:
      s.isOver && !s.isDragging && s.activeIndex !== -1
        ? s.activeIndex < s.overIndex
          ? ("after" as const)
          : ("before" as const)
        : null,
    // Pointer listeners only: dnd-kit's attributes would make the handle a focusable button.
    handle: { attach: s.setActivatorNodeRef, props: { ...s.listeners } },
  }
}

export function DragHandle({
  label,
  handle,
  className,
}: {
  label: string
  handle: ReturnType<typeof useSortableRow>["handle"]
  className?: string
}) {
  const { attach, props } = handle
  // Mouse/touch only (see SortableList): hidden from assistive tech, not in the tab order.
  return (
    <span
      ref={attach}
      {...props}
      aria-hidden
      title={label}
      className={cn(
        "relative hit-target grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground active:cursor-grabbing",
        className,
      )}
    >
      <GripVerticalIcon className="size-4" />
    </span>
  )
}
