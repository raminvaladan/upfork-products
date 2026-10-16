"use client"

/** What the sidebar, header and palette do to chats and projects: toasts (with Undo) and confirmations. */
import * as React from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { ui } from "@/lib/ui"
import { stop } from "./runner"
import { removeChats, removeProject, restore, snapshot, updateChat, ws } from "./store"

const title = (id: string) => ws.get().chats[id]?.title ?? ""

export function chatUrl(id: string) {
  return `/chat/${id}`
}

export function useChatCommands() {
  const t = useTranslations("shell")
  const tc = useTranslations("common")
  const router = useRouter()

  return React.useMemo(() => {
    const undoable = (message: string, fn: () => void) => {
      const before = snapshot()
      fn()
      toast(message, { action: { label: tc("undo"), onClick: () => restore(before) } })
    }
    const leaveIfOpen = (ids: string[]) => {
      if (typeof window === "undefined") return
      const open = /\/chat\/([^/?#]+)/.exec(window.location.pathname)?.[1]
      if (open && ids.includes(open)) router.push("/")
    }
    return {
      togglePin(id: string) {
        const c = ws.get().chats[id]
        if (!c) return
        undoable(c.pinned ? t("unpinnedToast", { title: c.title }) : t("pinnedToast", { title: c.title }), () => updateChat(id, { pinned: !c.pinned }))
      },
      archive(id: string) {
        undoable(t("archivedToast", { title: title(id) }), () => {
          stop({ chatId: id })
          updateChat(id, { archived: true, pinned: false })
          leaveIfOpen([id])
        })
      },
      restore(ids: string[]) {
        for (const id of ids) updateChat(id, { archived: false })
      },
      remove(ids: string[], ask = true) {
        const run = () =>
          undoable(ids.length === 1 ? t("chatDeleted", { title: title(ids[0]) }) : t("chatDeleted", { title: String(ids.length) }), () => {
            for (const id of ids) stop({ chatId: id })
            removeChats(ids)
            leaveIfOpen(ids)
          })
        if (!ask) return run()
        ui.confirm({
          title: t("deleteChatTitle", { title: ids.length === 1 ? title(ids[0]) : String(ids.length) }),
          description: t("deleteChatBody"),
          action: tc("delete"),
          onConfirm: run,
        })
      },
      rename(id: string, next: string) {
        const clean = next.trim()
        if (!clean || clean === title(id)) return
        undoable(t("renamed", { title: clean }), () => updateChat(id, { title: clean }))
      },
      move(id: string, projectId: string | null) {
        const c = ws.get().chats[id]
        if (!c || c.projectId === projectId) return
        const name = projectId ? ws.get().projects[projectId]?.name ?? "" : t("yourChats")
        undoable(t("movedTo", { title: c.title, project: name }), () => updateChat(id, { projectId }))
      },
      async shareLink(id: string) {
        const url = `${window.location.origin}${chatUrl(id)}`
        try {
          await navigator.clipboard.writeText(url)
        } catch {}
        updateChat(id, { share: { ...(ws.get().chats[id]?.share ?? { people: [], revoked: false }), public: true, revoked: false } })
        toast.success(t("linkCopied"))
      },
      deleteProject(id: string) {
        const p = ws.get().projects[id]
        if (!p) return
        const count = Object.values(ws.get().chats).filter((c) => c.projectId === id).length
        ui.confirm({
          title: t("deleteProjectTitle", { name: p.name }),
          description: t("deleteProjectBody", { count, n: String(count) }),
          action: t("deleteProject"),
          onConfirm: () => undoable(t("projectDeleted", { name: p.name }), () => removeProject(id)),
        })
      },
    }
  }, [t, tc, router])
}
