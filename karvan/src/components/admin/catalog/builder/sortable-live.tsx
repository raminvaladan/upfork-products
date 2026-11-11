"use client"

import { closestCenter, DndContext, KeyboardCode, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core"
import { rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { useEffect, useRef } from "react"

import { jumpCoordinates, useDropGuard } from "@/components/admin/ops-dnd"
import { cn } from "@/lib/utils"

import { Handle, type SortableItem, type SortableProps } from "./sortable"

/**
 * The gallery's and the itinerary's drag (P7c), loaded when a pointer or focus comes near the list. The keyboard goes by geometry
 * (`sortableKeyboardCoordinates`: the arrow that way on screen), so a gallery in Persian moves to its visual neighbour with no RTL branch
 * (LESSONS P3.19); Space lifts and drops, Escape puts it back, and what happens is spoken in the reader's language.
 */
export function SortableLive<T extends SortableItem>({ items, onMove, renderItem, handleLabel, layout, className, label, words, restore }: SortableProps<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    // A day card can be open and tall: sortable's own getter then found nothing below it and stayed "over day 1" (LESSONS P7c.4). P7b's
    // jump to the nearest target that way on screen, by the targets' centres, moves it; the gallery's equal tiles keep sortable's.
    useSensor(KeyboardSensor, { coordinateGetter: layout === "list" ? jumpCoordinates : sortableKeyboardCoordinates, keyboardCodes: { start: [KeyboardCode.Space], cancel: [KeyboardCode.Esc], end: [KeyboardCode.Space, KeyboardCode.Enter] } }),
  )
  const guard = useDropGuard()
  const list = useRef<HTMLUListElement>(null)
  const ids = items.map((item) => item.id)
  const at = (id: unknown) => ids.indexOf(String(id)) + 1
  useEffect(() => {
    if (!restore) return
    list.current?.querySelector<HTMLElement>(`[data-sort-id="${globalThis.CSS.escape(restore.id)}"] [data-focus="${globalThis.CSS.escape(restore.focus)}"]`)?.focus()
  }, [restore])
  const onEnd = (event: DragEndEvent) => {
    guard.mark()
    const from = ids.indexOf(String(event.active.id))
    const to = event.over ? ids.indexOf(String(event.over.id)) : -1
    if (from >= 0 && to >= 0 && from !== to) onMove(from, to)
  }
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onEnd}
      accessibility={{
        screenReaderInstructions: { draggable: words.instructions },
        announcements: {
          onDragStart: ({ active }) => words.picked(at(active.id)),
          onDragOver: ({ over }) => (over ? words.over(at(over.id)) : undefined),
          onDragEnd: ({ over }) => (over ? words.dropped(at(over.id)) : words.cancelled),
          onDragCancel: () => words.cancelled,
        },
      }}
    >
      <SortableContext items={ids} strategy={layout === "grid" ? rectSortingStrategy : verticalListSortingStrategy}>
        <ul ref={list} className={cn(layout === "grid" ? "tb-sort-grid" : "tb-sort-list", className)} aria-label={label} data-sortable="live" onClickCapture={(event) => guard.fresh() && event.stopPropagation()}>
          {items.map((item, index) => (
            <Row key={item.id} item={item} index={index} renderItem={renderItem} handleLabel={handleLabel} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  )
}

function Row<T extends SortableItem>({ item, index, renderItem, handleLabel }: { item: T; index: number; renderItem: SortableProps<T>["renderItem"]; handleLabel: SortableProps<T>["handleLabel"] }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })
  return (
    <li
      ref={setNodeRef}
      className={cn("tb-sort-item", isDragging && "is-dragging")}
      data-sort-id={item.id}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      {renderItem(item, index, <Handle label={handleLabel(item, index)} live ref={setActivatorNodeRef} attributes={attributes as unknown as Record<string, unknown>} listeners={listeners as unknown as Record<string, unknown>} />, { dragging: isDragging })}
    </li>
  )
}
