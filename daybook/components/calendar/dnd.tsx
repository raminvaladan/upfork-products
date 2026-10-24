"use client"

import * as React from "react"
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragMoveEvent,
  type KeyboardCoordinateGetter,
} from "@dnd-kit/core"
import { useCalendarApi } from "./store"
import type { Occurrence } from "./types"

export interface DragData {
  kind: "move" | "resize"
  occurrence: Occurrence
  /** Where it was picked up: a month cell, the all-day row or the time grid. */
  area: "month" | "allday" | "grid"
}

/**
 * The views tell the drag layer how far one keyboard step goes (a day column, a week row, a 15-minute slot) and
 * what the drop would mean, so arrow keys move by whole slots and screen readers hear "Tue, Oct 20 · 2:00 PM".
 */
export interface DragBridge {
  step: { x: number; y: number }
  label: string
  onMove?: (e: DragMoveEvent) => void
  onEnd?: (e: DragEndEvent) => void
  onCancel?: () => void
}

let lastDrop = 0
/** A drag just ended: the click the pointer-up fires must not open the event. */
export const justDragged = () => Date.now() - lastDrop < 400

/** What a view hands the drag layer when one of its events is picked up. */
export interface DragBridgeApi {
  configure: (b: Omit<DragBridge, "label">) => void
  setLabel: (label: string) => void
}

export const DragBridgeContext = React.createContext<DragBridgeApi | null>(null)

export function useDragBridge() {
  const ref = React.useContext(DragBridgeContext)
  if (!ref) throw new Error("useDragBridge must be used inside <CalendarDnd>")
  return ref
}

export function CalendarDnd({ children }: { children: React.ReactNode }) {
  const store = useCalendarApi()
  const bridge = React.useRef<DragBridge>({ step: { x: 40, y: 14 }, label: "" })
  const api = React.useMemo<DragBridgeApi>(
    () => ({
      configure: (b) => {
        bridge.current = { ...b, label: "" }
      },
      setLabel: (label) => {
        bridge.current.label = label
      },
    }),
    []
  )
  const getter = React.useCallback<KeyboardCoordinateGetter>((event, { currentCoordinates }) => {
    const { x, y } = bridge.current.step
    switch (event.code) {
      case "ArrowRight":
        return { ...currentCoordinates, x: currentCoordinates.x + x }
      case "ArrowLeft":
        return { ...currentCoordinates, x: currentCoordinates.x - x }
      case "ArrowDown":
        return { ...currentCoordinates, y: currentCoordinates.y + y }
      case "ArrowUp":
        return { ...currentCoordinates, y: currentCoordinates.y - y }
    }
    return undefined
  }, [])
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 300, tolerance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: getter,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    })
  )
  const title = (data: unknown) => (data as DragData | undefined)?.occurrence.event.title ?? "Event"
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      `Picked up ${title(active.data.current)}. Use the arrow keys to move it by a day or 15 minutes, Space to drop, Escape to cancel.`,
    onDragMove: () => (bridge.current.label ? `${bridge.current.label}` : undefined),
    onDragOver: () => undefined,
    onDragEnd: ({ active }) => `${title(active.data.current)} dropped${bridge.current.label ? ` at ${bridge.current.label}` : ""}.`,
    onDragCancel: ({ active }) => `Moving ${title(active.data.current)} was cancelled.`,
  }
  return (
    <DragBridgeContext.Provider value={api}>
      <DndContext
        sensors={sensors}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable: "To move an event, press Space, then the arrow keys; Space again drops it, Escape cancels. Enter opens it.",
          },
        }}
        onDragStart={() => {
          bridge.current.label = ""
          store.getState().set({ dragging: true, hover: null, quickView: null })
        }}
        onDragMove={(e) => bridge.current.onMove?.(e)}
        onDragEnd={(e) => {
          lastDrop = Date.now()
          store.getState().set({ dragging: false })
          bridge.current.onEnd?.(e)
        }}
        onDragCancel={() => {
          lastDrop = Date.now()
          store.getState().set({ dragging: false })
          bridge.current.onCancel?.()
        }}
      >
        {children}
      </DndContext>
    </DragBridgeContext.Provider>
  )
}
