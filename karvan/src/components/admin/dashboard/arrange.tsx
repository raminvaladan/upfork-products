"use client"

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core"
import { rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useRef, type ReactNode } from "react"

import type { WidgetId, WIDGETS } from "./registry"

function Sortable({ id, span, render }: { id: WidgetId; span: number; render: (id: WidgetId, handle: ReactNode) => ReactNode }) {
  const t = useTranslations("admin.dashboard.widget")
  const tn = useTranslations("admin.dashboard.names")
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })
  const handle = (
    <button type="button" ref={setActivatorNodeRef} className="widget-tool widget-handle" aria-label={t("drag", { name: tn(id) })} {...attributes} {...listeners} data-widget-handle={id}>
      <GripVertical aria-hidden="true" className="size-4" />
    </button>
  )
  return (
    <div ref={setNodeRef} className={`arrange-item span-${span}`} data-arrange={id} data-dragging={isDragging || undefined} style={{ transform: CSS.Translate.toString(transform), transition }}>
      {render(id, handle)}
    </div>
  )
}

/**
 * Drag to rearrange (§10.3), loaded when "Edit layout" is pressed. A pointer drags by the handle; the keyboard lifts a card with Space on its
 * handle and moves it with the arrows (dnd-kit's own), and the Move up and Move down buttons do it in one press each (§14). A click right
 * after a mouse drop would land on the card it dropped, so clicks are ignored for 400 ms after a drag (UpFork L-GNKE).
 */
export function Arrange({ order, onOrder, render, spans }: { order: WidgetId[]; onOrder: (order: WidgetId[]) => void; render: (id: WidgetId, handle?: ReactNode) => ReactNode; spans: typeof WIDGETS }) {
  const t = useTranslations("admin.dashboard")
  const tn = useTranslations("admin.dashboard.names")
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const grid = useRef<HTMLDivElement>(null)
  const quietUntil = useRef(0)
  useEffect(() => {
    const element = grid.current
    if (!element) return
    const swallow = (event: MouseEvent) => {
      if (performance.now() < quietUntil.current) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    element.addEventListener("click", swallow, true)
    return () => element.removeEventListener("click", swallow, true)
  }, [])
  const onDragEnd = (event: DragEndEvent) => {
    quietUntil.current = performance.now() + 400
    const { active, over } = event
    if (!over || active.id === over.id) return
    const from = order.indexOf(active.id as WidgetId)
    const to = order.indexOf(over.id as WidgetId)
    const next = [...order]
    next.splice(from, 1)
    next.splice(to, 0, active.id as WidgetId)
    onOrder(next)
  }
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        screenReaderInstructions: { draggable: t("dragInstructions") },
        announcements: {
          onDragStart: ({ active }) => t("dragStart", { name: tn(String(active.id) as WidgetId) }),
          onDragOver: ({ active, over }) => (over ? t("dragOver", { name: tn(String(active.id) as WidgetId), place: order.indexOf(over.id as WidgetId) + 1, count: order.length }) : undefined),
          onDragEnd: ({ active, over }) => t("dragEnd", { name: tn(String(active.id) as WidgetId), place: over ? order.indexOf(over.id as WidgetId) + 1 : order.indexOf(active.id as WidgetId) + 1, count: order.length }),
          onDragCancel: ({ active }) => t("dragCancel", { name: tn(String(active.id) as WidgetId) }),
        },
      }}
    >
      <SortableContext items={order} strategy={rectSortingStrategy}>
        <div ref={grid} className="dashboard-grid is-arranging" data-dashboard-grid="" data-arranging="">
          {order.map((id) => (
            <Sortable key={id} id={id} span={spans[id].span} render={render} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}
