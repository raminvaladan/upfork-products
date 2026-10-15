"use client"

import * as React from "react"
import { toast } from "sonner"
import { useMailContext, visibleList } from "./mail-context"
import { FOLDER_NAMES } from "./selectors"
import { patches, type ThreadPatch } from "./store"
import type { FolderId } from "./types"

const UNDO_MS = 5000

const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many)

/**
 * Every action on conversations, with the toast and Undo that go with it. The toolbar, the row's quick actions, its
 * context menu, the bulk bar and the keyboard shortcuts all call these, so they behave the same everywhere.
 */
export function useThreadActions() {
  const { store, config, requestDelete } = useMailContext()

  return React.useMemo(() => {
    const state = () => store.getState()

    /** The conversation to show next when the open one leaves the list. */
    const nextAfter = (ids: readonly string[]): string | null | undefined => {
      const { selectedId } = state()
      if (!selectedId || !ids.includes(selectedId)) return undefined
      if (config.layout === "one") return null
      const list = visibleList(state()).map((t) => t.id)
      const at = list.indexOf(selectedId)
      const gone = new Set(ids)
      const after = list.slice(at + 1).find((id) => !gone.has(id))
      const before = list
        .slice(0, Math.max(at, 0))
        .reverse()
        .find((id) => !gone.has(id))
      return after ?? before ?? null
    }

    /** Applies a change that takes conversations out of the list, with an Undo toast. */
    const move = (ids: readonly string[], patch: ThreadPatch, message: string) => {
      if (ids.length === 0) return
      const { actions, selectedId, checked } = state()
      const next = nextAfter(ids)
      const undo = actions.change(ids, patch)
      if (next !== undefined) actions.select(next)
      if (checked.length) actions.setChecked(checked.filter((id) => !ids.includes(id)))
      toast(message, {
        duration: UNDO_MS,
        action: {
          label: "Undo",
          onClick: () => {
            undo()
            if (next !== undefined) actions.select(selectedId)
          },
        },
      })
    }

    const count = (ids: readonly string[]) => (ids.length === 1 ? "Conversation" : `${ids.length} conversations`)
    const to = (folder: FolderId) => patches.move(folder)

    const api = {
      archive: (ids: readonly string[]) => move(ids, to("archive"), `${count(ids)} archived`),
      trash: (ids: readonly string[]) => move(ids, to("trash"), `${count(ids)} moved to Trash`),
      spam: (ids: readonly string[]) => move(ids, to("spam"), `${count(ids)} marked as spam`),
      notSpam: (ids: readonly string[]) => move(ids, to("inbox"), `${count(ids)} moved to Inbox`),
      restore: (ids: readonly string[]) => move(ids, to("inbox"), `${count(ids)} moved to Inbox`),
      moveTo: (ids: readonly string[], folder: FolderId) => move(ids, to(folder), `${count(ids)} moved to ${FOLDER_NAMES[folder]}`),
      /** Asks first; the dialog calls deleteNow. */
      deleteForever: (ids: readonly string[]) => requestDelete([...ids]),
      deleteNow: (ids: readonly string[]) => move(ids, patches.remove(), `${count(ids)} deleted forever`),
      snooze: (ids: readonly string[], until: Date, label: string) =>
        move(ids, patches.snooze(until), `${count(ids)} snoozed until ${label}`),

      /** Stars all when any is unstarred, otherwise unstars all. */
      toggleStar: (ids: readonly string[]) => {
        const threads = state().threads.filter((t) => ids.includes(t.id))
        if (threads.length === 0) return
        const star = threads.some((t) => !t.starred)
        state().actions.change(ids, patches.star(star))
      },
      setRead: (ids: readonly string[], read: boolean) => {
        if (ids.length === 0) return
        const undo = state().actions.change(ids, patches.read(read))
        if (ids.length > 1)
          toast(`${ids.length} conversations marked as ${read ? "read" : "unread"}`, {
            duration: UNDO_MS,
            action: { label: "Undo", onClick: undo },
          })
      },
      /** Marks read when any is unread, otherwise unread. */
      toggleRead: (ids: readonly string[]) => {
        const threads = state().threads.filter((t) => ids.includes(t.id))
        api.setRead(
          ids,
          threads.some((t) => t.unread),
        )
      },
      setLabel: (ids: readonly string[], labelId: string, on: boolean) => {
        if (ids.length === 0) return
        const label = state().labels.find((l) => l.id === labelId)
        const { actions, view } = state()
        // Taking the label off in its own view takes the conversations out of the list.
        const leaves = !on && view.label === labelId
        const next = leaves ? nextAfter(ids) : undefined
        const undo = actions.change(ids, patches.toggleLabel(labelId, on))
        if (next !== undefined) actions.select(next)
        toast(on ? `Label “${label?.name}” added` : `Label “${label?.name}” removed`, {
          id: `label-${labelId}`,
          duration: UNDO_MS,
          action: { label: "Undo", onClick: undo },
        })
      },
      toggleMute: (id: string) => {
        const thread = state().threads.find((t) => t.id === id)
        if (!thread) return
        state().actions.change([id], patches.mute(!thread.muted))
      },
    }
    return api
  }, [store, config.layout, requestDelete])
}

export type ThreadActions = ReturnType<typeof useThreadActions>

export { plural }
