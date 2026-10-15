"use client"

import * as React from "react"
import { FOLDERS } from "./selectors"
import type { MailStore } from "./store"
import type { FolderId } from "./types"

export interface UrlView {
  folder?: FolderId
  label?: string | null
  selectedId?: string | null
}

/** ?folder=…&label=…&id=… from the address bar. */
export function readUrl(): UrlView {
  if (typeof window === "undefined") return {}
  const params = new URLSearchParams(window.location.search)
  const folder = params.get("folder") as FolderId | null
  return {
    folder: folder && FOLDERS.includes(folder) ? folder : undefined,
    label: params.get("label"),
    selectedId: params.get("id"),
  }
}

function write(view: { folder: FolderId; label: string | null; id: string | null }, push: boolean) {
  const url = new URL(window.location.href)
  const set = (key: string, value: string | null) => (value ? url.searchParams.set(key, value) : url.searchParams.delete(key))
  set("folder", view.label ? null : view.folder === "inbox" ? null : view.folder)
  set("label", view.label)
  set("id", view.id)
  if (url.href === window.location.href) return
  try {
    // Keep whatever the host app keeps in history state (Next.js does).
    if (push) window.history.pushState(window.history.state, "", url)
    else window.history.replaceState(window.history.state, "", url)
  } catch {
    // Sandboxed frames can refuse history changes; the mail works the same without them.
  }
}

/**
 * Mirrors the folder, label and open conversation in the address bar so views can be linked and Back works:
 * changing folder or opening a conversation adds a history entry, moving between conversations replaces it.
 */
export function useUrlSync(store: MailStore, enabled: boolean) {
  React.useEffect(() => {
    if (!enabled) return
    let applying = false
    let previous = store.getState()

    const unsubscribe = store.subscribe((state) => {
      const changedView = state.view.folder !== previous.view.folder || state.view.label !== previous.view.label
      const changedId = state.selectedId !== previous.selectedId
      const opened = changedId && !previous.selectedId && !!state.selectedId
      previous = state
      if (applying || (!changedView && !changedId)) return
      write({ folder: state.view.folder, label: state.view.label, id: state.selectedId }, changedView || opened)
    })

    const onPop = () => {
      const url = readUrl()
      const { actions, view } = store.getState()
      applying = true
      if (url.label) {
        if (url.label !== view.label) actions.openLabel(url.label)
      } else if ((url.folder ?? "inbox") !== view.folder || view.label) actions.openFolder(url.folder ?? "inbox")
      actions.select(url.selectedId ?? null)
      applying = false
    }

    window.addEventListener("popstate", onPop)
    return () => {
      unsubscribe()
      window.removeEventListener("popstate", onPop)
    }
  }, [store, enabled])
}
