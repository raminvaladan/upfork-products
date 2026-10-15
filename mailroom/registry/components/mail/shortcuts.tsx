"use client"

import * as React from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { isTyping } from "./hooks"
import { modKey } from "./keys"
import { useMailContext, visibleList } from "./mail-context"
import { Keys } from "./parts"
import type { FolderId } from "./types"
import { useThreadActions } from "./use-thread-actions"

const SHORTCUTS: { group: string; items: { keys: string[]; label: string }[] }[] = [
  {
    group: "Move around",
    items: [
      { keys: ["J", "K"], label: "Next / previous conversation" },
      { keys: ["Enter", "O"], label: "Open the conversation" },
      { keys: ["Esc"], label: "Close, or clear the selection" },
      { keys: ["/"], label: "Search" },
      { keys: ["G I"], label: "Go to Inbox" },
      { keys: ["G S"], label: "Go to Sent" },
      { keys: ["G D"], label: "Go to Drafts" },
    ],
  },
  {
    group: "Act on a conversation",
    items: [
      { keys: ["E"], label: "Archive" },
      { keys: ["#"], label: "Move to trash" },
      { keys: ["!"], label: "Mark as spam" },
      { keys: ["S"], label: "Star or unstar" },
      { keys: ["U"], label: "Mark as unread" },
      { keys: ["L"], label: "Labels" },
      { keys: ["H"], label: "Snooze" },
      { keys: ["X"], label: "Select" },
    ],
  },
  {
    group: "Write",
    items: [
      { keys: ["C"], label: "Compose" },
      { keys: ["R"], label: "Reply" },
      { keys: ["A"], label: "Reply all" },
      { keys: ["F"], label: "Forward" },
      { keys: ["MOD ↵"], label: "Send" },
      { keys: ["?"], label: "Show this cheat sheet" },
    ],
  },
]

export function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const mod = modKey()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>Work through your mail without the mouse. Shortcuts pause while you type.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
          {SHORTCUTS.map((section) => (
            <section key={section.group} className={section.group === "Act on a conversation" ? "sm:row-span-2" : undefined}>
              <h3 className="mb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{section.group}</h3>
              <dl className="grid gap-1.5">
                {section.items.map((item) => (
                  <div key={item.label} className="flex items-center justify-between gap-4 text-sm">
                    <dt className="text-foreground/90">{item.label}</dt>
                    <dd className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                      {item.keys.map((k, i) => (
                        <React.Fragment key={k}>
                          {i > 0 && <span>/</span>}
                          <Keys keys={k.replace("MOD", mod)} />
                        </React.Fragment>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

const GO: Record<string, FolderId> = { i: "inbox", s: "sent", d: "drafts" }

/**
 * Gmail-style single keys (see SHORTCUTS). They act on the ticked conversations when there are any, otherwise on the
 * open one, and stay out of the way while you type, while a menu or dialog has focus, and with modifier keys held.
 */
export function useMailShortcuts({
  enabled,
  onOpen,
  onBack,
  onHelp,
}: {
  enabled: boolean
  onOpen: (id: string) => void
  onBack: () => boolean
  onHelp: () => void
}) {
  const { store, emit } = useMailContext()
  const actions = useThreadActions()
  const latest = React.useRef({ onOpen, onBack, onHelp, actions })
  React.useEffect(() => {
    latest.current = { onOpen, onBack, onHelp, actions }
  })

  React.useEffect(() => {
    if (!enabled) return
    let pendingG = 0

    const handler = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (isTyping(target)) return
      // Focus inside a menu, list box or dialog (one that isn't on its way out) keeps the keys for itself.
      const layer = target?.closest?.("[role=menu], [role=listbox], [cmdk-root], [role=dialog], [role=alertdialog]")
      if (layer && layer.getAttribute("data-state") !== "closed") return
      if (document.querySelector("[role=dialog][aria-modal=true][data-state=open], [role=alertdialog][data-state=open]")) return

      const { onOpen, onBack, onHelp, actions } = latest.current
      const state = store.getState()
      const list = visibleList(state)
      const selected = state.selectedId ? list.find((t) => t.id === state.selectedId) : undefined
      const targets = state.checked.length ? state.checked : selected ? [selected.id] : []
      const key = event.key
      const lower = key.length === 1 ? key.toLowerCase() : key
      const run = (fn: () => void) => {
        event.preventDefault()
        fn()
      }

      if (pendingG && Date.now() - pendingG < 1200 && GO[lower]) {
        pendingG = 0
        return run(() => {
          state.actions.openFolder(GO[lower])
          state.actions.select(null)
        })
      }
      pendingG = 0

      const step = (by: number) => {
        if (list.length === 0) return
        const at = selected ? list.indexOf(selected) : -1
        const next = list[Math.min(list.length - 1, Math.max(0, at === -1 ? 0 : at + by))]
        state.actions.select(next.id)
      }

      switch (key === "?" || key === "#" || key === "!" || key === "/" ? key : lower) {
        case "j":
          return run(() => step(1))
        case "k":
          return run(() => step(-1))
        case "o":
          return selected ? run(() => onOpen(selected.id)) : undefined
        case "Enter":
          if (target && target !== document.body && target.closest("button, a, [role=button], input, [tabindex]")) return
          return selected ? run(() => onOpen(selected.id)) : undefined
        case "Escape":
          if (state.checked.length) return run(() => state.actions.setChecked([], null))
          if (onBack()) return event.preventDefault()
          if (state.selectedId) return run(() => state.actions.select(null))
          return
        case "/":
          return run(() => emit({ type: "focus-search" }))
        case "?":
          return run(onHelp)
        case "g":
          pendingG = Date.now()
          return event.preventDefault()
        case "c":
          return run(() => state.actions.openCompose())
        case "x":
          if (!selected) return
          return run(() =>
            state.actions.setChecked(
              state.checked.includes(selected.id) ? state.checked.filter((id) => id !== selected.id) : [...state.checked, selected.id],
              selected.id,
            ),
          )
      }

      if (targets.length === 0) return
      switch (key === "#" || key === "!" ? key : lower) {
        case "e": {
          const inArchive = targets.every((id) => state.threads.find((t) => t.id === id)?.folder === "archive")
          return run(() => (inArchive ? actions.restore(targets) : actions.archive(targets)))
        }
        case "#": {
          const inTrash = targets.every((id) => state.threads.find((t) => t.id === id)?.folder === "trash")
          return run(() => (inTrash ? actions.deleteForever(targets) : actions.trash(targets)))
        }
        case "!":
          return run(() => actions.spam(targets))
        case "s":
          return run(() => actions.toggleStar(targets))
        case "u":
          return run(() => actions.setRead(targets, false))
        case "l":
          return selected && !state.checked.length ? run(() => emit({ type: "open-labels" })) : undefined
        case "h":
          return selected && !state.checked.length ? run(() => emit({ type: "open-snooze" })) : undefined
        case "r":
          return selected && selected.folder !== "drafts" ? run(() => emit({ type: "reply", mode: "reply" })) : undefined
        case "a":
          return selected && selected.folder !== "drafts" ? run(() => emit({ type: "reply", mode: "replyAll" })) : undefined
        case "f":
          return selected && selected.folder !== "drafts" ? run(() => emit({ type: "reply", mode: "forward" })) : undefined
      }
    }

    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [enabled, store, emit])
}
