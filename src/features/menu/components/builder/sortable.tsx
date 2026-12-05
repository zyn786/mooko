"use client"

import type { ReactNode } from "react"
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  arrayMove,
  sortableKeyboardCoordinates,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVerticalIcon } from "lucide-react"
import { cn } from "cn"

/**
 * Vertical drag-to-reorder. Only the handle starts a drag, so touch scrolling on the list still works.
 * Keyboard: focus a handle, Space to lift, arrows to move, Space to drop, Esc to cancel.
 */
export function SortableList({
  ids,
  names,
  onReorder,
  children,
}: {
  ids: string[]
  /** id → name, for screen-reader announcements. */
  names: Record<string, string>
  onReorder: (ids: string[]) => void
  children: ReactNode
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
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
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: "To reorder, press Space, use the arrow keys to move, then press Space again. Press Escape to cancel.",
        },
      }}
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
    handle: { attach: s.setActivatorNodeRef, props: { ...s.attributes, ...s.listeners } },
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
  return (
    <button
      type="button"
      ref={attach}
      {...props}
      aria-label={label}
      className={cn(
        "relative hit-target grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground active:cursor-grabbing",
        className,
      )}
    >
      <GripVerticalIcon className="size-4" aria-hidden />
    </button>
  )
}
