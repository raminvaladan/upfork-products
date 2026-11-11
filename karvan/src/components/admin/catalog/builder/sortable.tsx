"use client"

import { GripVertical } from "lucide-react"
import { useState, type ReactNode } from "react"

import { cn } from "@/lib/utils"

/**
 * A list that reorders (P7c's gallery and day cards). Until a handle is pointed at, touched or focused it is plain markup with each item's
 * Move buttons (the way that never needs dnd-kit, §14's drag-and-drop alternative); dnd-kit loads as a pointer or focus comes near, and the
 * same items then take a drag handle that works by pointer and by keyboard (Space, the arrows, Space; Escape puts it back). The handles are drawn from the start so nothing moves when it loads.
 */
export type SortableItem = { id: string }
export type HandleProps = { ref?: (node: HTMLElement | null) => void; attributes?: Record<string, unknown>; listeners?: Record<string, unknown>; label: string; live: boolean }
export type SortableProps<T extends SortableItem> = {
  items: readonly T[]
  onMove: (from: number, to: number) => void
  renderItem: (item: T, index: number, handle: ReactNode, state: { dragging: boolean }) => ReactNode
  handleLabel: (item: T, index: number) => string
  layout: "grid" | "list"
  className?: string
  label: string
  /** dnd-kit's spoken words in the reader's language. */
  words: { instructions: string; picked: (index: number) => string; over: (index: number) => string; dropped: (index: number) => string; cancelled: string }
  /** Where focus was when dnd-kit took over, so it lands on the same control in the new markup. */
  restore?: { id: string; focus: string } | null
}

type LiveModule = typeof import("./sortable-live")
let loading: Promise<LiveModule> | null = null
const load = () => (loading ??= import("./sortable-live"))

export function Handle({ label, live, ref, attributes, listeners }: HandleProps) {
  return (
    <button type="button" ref={ref} data-focus="handle" className={cn("tb-handle", live && "is-live")} aria-label={label} data-drag-handle={live ? "live" : "waiting"} {...(attributes ?? {})} {...(listeners ?? {})}>
      <GripVertical aria-hidden="true" className="size-4" />
    </button>
  )
}

export function Sortable<T extends SortableItem>(props: SortableProps<T>) {
  // The module itself, held once it has arrived: the plain list stays on screen until then, so nothing blinks (no Suspense fallback).
  const [live, setLive] = useState<{ module: LiveModule; restore: { id: string; focus: string } | null } | null>(null)
  if (live) {
    const Live = live.module.SortableLive as <V extends SortableItem>(props: SortableProps<V>) => ReactNode
    return <Live {...props} restore={live.restore} />
  }
  // The live list draws every item again, so a click arriving while it does is lost ("Add a stop" opened nothing on the first press:
  // LESSONS P7c.11). Near the list the module only loads; the list turns live when a handle is pointed at, touched or focused.
  const near = () => void load()
  const want = (target: EventTarget | null) => {
    if (!(target instanceof Element) || !target.closest("[data-drag-handle]")) return
    void load().then((module) => {
      // The live list draws the items again: remember the control that has focus now, by its item and its role.
      const active = document.activeElement as HTMLElement | null
      const id = active?.closest("[data-sort-id]")?.getAttribute("data-sort-id")
      const focus = active?.getAttribute("data-focus")
      setLive({ module, restore: id && focus ? { id, focus } : null })
    })
  }
  return (
    <ul className={cn(props.layout === "grid" ? "tb-sort-grid" : "tb-sort-list", props.className)} aria-label={props.label} onPointerEnter={near} onPointerOver={(event) => want(event.target)} onFocusCapture={(event) => { near(); want(event.target) }} onTouchStart={(event) => { near(); want(event.target) }} data-sortable="waiting">
      {props.items.map((item, index) => (
        <li key={item.id} className="tb-sort-item" data-sort-id={item.id}>
          {props.renderItem(item, index, <Handle label={props.handleLabel(item, index)} live={false} />, { dragging: false })}
        </li>
      ))}
    </ul>
  )
}
