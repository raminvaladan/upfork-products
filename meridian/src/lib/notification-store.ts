"use client"

import * as React from "react"

import { buildNotifications } from "@/lib/data/notifications"
import type { ApprovalDecision, Notification } from "@/types/notification"

/**
 * The notification center's state for this visit: read flags, dismissals and approval decisions. In memory only, so a
 * reload brings the demo's approvals back. Phase 3 can move the decisions into the data layer's mutations (§13).
 */

export type NotificationItem = Notification & { decision?: ApprovalDecision }

type State = { items: NotificationItem[] }

const initial: State = { items: buildNotifications() }
let state = initial
const listeners = new Set<() => void>()

function update(next: (items: NotificationItem[]) => NotificationItem[]) {
  state = { items: next(state.items) }
  listeners.forEach((listener) => listener())
}

function patch(id: string, change: Partial<NotificationItem>) {
  update((items) => items.map((item) => (item.id === id ? { ...item, ...change } : item)))
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const notificationActions = {
  markRead: (id: string) => patch(id, { read: true }),
  markAllRead: () => update((items) => items.map((item) => ({ ...item, read: true }))),
  dismiss: (id: string) => {
    const index = state.items.findIndex((item) => item.id === id)
    const removed = state.items[index]
    update((items) => items.filter((item) => item.id !== id))
    return () => {
      if (removed) update((items) => [...items.slice(0, index), removed, ...items.slice(index)])
    }
  },
  /** Settings → Privacy & data: clears the history. Returns an undo. */
  clearAll: () => {
    const before = state.items
    update(() => [])
    return () => update(() => before)
  },
  decide: (id: string, decision: ApprovalDecision) => patch(id, { decision, read: true }),
  undoDecision: (id: string) => patch(id, { decision: undefined }),
}

export function useNotifications() {
  const { items } = React.useSyncExternalStore(
    subscribe,
    () => state,
    () => initial,
  )
  return React.useMemo(
    () => ({
      items,
      unread: items.filter((item) => !item.read).length,
      pendingApprovals: items.filter((item) => item.kind === "approval" && !item.decision).length,
    }),
    [items],
  )
}
