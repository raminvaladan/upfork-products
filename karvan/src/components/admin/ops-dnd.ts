"use client"

import { KeyboardCode, type KeyboardCoordinateGetter } from "@dnd-kit/core"
import { useRef } from "react"

/**
 * What the console's two drag surfaces (the bookings calendar and the board) share (P7b). The keyboard moves straight to the nearest drop
 * target that way on screen (LESSONS P3.19: inside a panel, go by geometry, which needs no RTL branch), never in 25-pixel steps; targets that
 * can't take this booking are disabled while it's held, so the arrows skip them.
 */
export const jumpCoordinates: KeyboardCoordinateGetter = (event, { context: { collisionRect, droppableRects, droppableContainers } }) => {
  const directions: string[] = [KeyboardCode.Down, KeyboardCode.Up, KeyboardCode.Left, KeyboardCode.Right]
  if (!directions.includes(event.code) || !collisionRect) return undefined
  event.preventDefault()
  const cx = collisionRect.left + collisionRect.width / 2
  const cy = collisionRect.top + collisionRect.height / 2
  let best: { rect: { left: number; top: number; width: number; height: number }; score: number } | null = null
  for (const entry of droppableContainers.getEnabled()) {
    const rect = droppableRects.get(entry.id)
    if (!rect) continue
    const dx = rect.left + rect.width / 2 - cx
    const dy = rect.top + rect.height / 2 - cy
    const ahead = event.code === KeyboardCode.Right ? dx > 4 : event.code === KeyboardCode.Left ? dx < -4 : event.code === KeyboardCode.Down ? dy > 4 : dy < -4
    if (!ahead) continue
    // Along the arrow counts once, across it three times: Right keeps to the row, Down to the column.
    const along = event.code === KeyboardCode.Right || event.code === KeyboardCode.Left ? Math.abs(dx) : Math.abs(dy)
    const across = event.code === KeyboardCode.Right || event.code === KeyboardCode.Left ? Math.abs(dy) : Math.abs(dx)
    const score = along + across * 3
    if (!best || score < best.score) best = { rect, score }
  }
  if (!best) return undefined
  return { x: best.rect.left + (best.rect.width - collisionRect.width) / 2, y: best.rect.top + (best.rect.height - collisionRect.height) / 2 }
}

/**
 * A press right after a mouse drop lands on what was dropped and opens it (UpFork L-GNKE): clicks are ignored for 400 ms after a drag ends.
 * `performance.now()`, never the wall clock, which the demo may freeze.
 */
export function useDropGuard() {
  const last = useRef(-Infinity)
  return {
    mark: () => {
      last.current = performance.now()
    },
    fresh: () => performance.now() - last.current < 400,
  }
}
