"use client"

import * as React from "react"
import { useStore } from "zustand"
import { inView, matchesQuery, queryTerms, sortThreads } from "./selectors"
import type { MailState, MailStore } from "./store"
import type { Draft, ReplyMode, Thread } from "./types"

export type MailLayout = "three" | "two" | "one"

/** One-off requests between parts of the UI (a shortcut asking the toolbar to open its label picker, …). */
export type MailEvent =
  | { type: "focus-search" }
  | { type: "open-labels" }
  | { type: "open-snooze" }
  | { type: "reply"; mode: ReplyMode }
  | { type: "open-folders" }

type Listener = (event: MailEvent) => void

export interface MailConfig {
  layout: MailLayout
  onSend?: (draft: Draft) => void
  onReply?: (thread: Thread, mode: ReplyMode, html: string) => void
}

interface MailContextValue {
  store: MailStore
  config: MailConfig
  emit: (event: MailEvent) => void
  subscribe: (listener: Listener) => () => void
  /** Opens the "Delete forever" confirmation for these threads. */
  requestDelete: (ids: string[]) => void
  /** Opens the keyboard shortcuts sheet. */
  showShortcuts: () => void
}

const MailContext = React.createContext<MailContextValue | null>(null)

export function MailProvider({ value, children }: { value: MailContextValue; children: React.ReactNode }) {
  return <MailContext.Provider value={value}>{children}</MailContext.Provider>
}

export function useMailContext(): MailContextValue {
  const value = React.useContext(MailContext)
  if (!value) throw new Error("Mail components must be rendered inside <Mail>.")
  return value
}

export function useMail<T>(selector: (state: MailState) => T): T {
  return useStore(useMailContext().store, selector)
}

export function useMailActions() {
  return useMail((s) => s.actions)
}

export function useMailEvent(listener: Listener) {
  const { subscribe } = useMailContext()
  const latest = React.useRef(listener)
  React.useEffect(() => {
    latest.current = listener
  })
  React.useEffect(() => subscribe((event) => latest.current(event)), [subscribe])
}

export function createBus() {
  const listeners = new Set<Listener>()
  return {
    emit: (event: MailEvent) => listeners.forEach((l) => l(event)),
    subscribe: (listener: Listener) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
  }
}

/** The view's list before the Unread tab is applied (the tab's badge counts from it). */
export function viewList(state: Pick<MailState, "threads" | "view" | "people">): Thread[] {
  const terms = queryTerms(state.view.query)
  return sortThreads(
    state.threads.filter((t) => inView(t, state.view) && matchesQuery(t, terms, state.people)),
    state.view.sort,
  )
}

/** The rows the list shows, in order. */
export function visibleList(state: Pick<MailState, "threads" | "view" | "people">): Thread[] {
  const list = viewList(state)
  return state.view.tab === "unread" ? list.filter((t) => t.unread) : list
}

/** The visible rows, recomputed only when their inputs change. */
export function useVisibleThreads() {
  const threads = useMail((s) => s.threads)
  const view = useMail((s) => s.view)
  const people = useMail((s) => s.people)
  return React.useMemo(() => {
    const all = viewList({ threads, view, people })
    const visible = view.tab === "unread" ? all.filter((t) => t.unread) : all
    return { all, visible, unread: all.filter((t) => t.unread).length }
  }, [threads, view, people])
}
