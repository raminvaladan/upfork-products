"use client"

/**
 * The chat's user-facing commands: each runs a pure action, then shows a toast with Undo (sonner). The
 * destructive ones (clear, delete, block, leave) ask first in an AlertDialog.
 */
import { toast } from "sonner"
import { firstName, type Presence } from "@/lib/contacts"
import * as A from "./actions"
import { chat, newId } from "./store"
import { titleOf } from "./selectors"
import type { MuteDuration } from "./types"

type Navigator = { open: (id: string) => void; close: () => void }
let navigator: Navigator = { open: () => {}, close: () => {} }
/** ChatLayout registers how to open and close conversations (they live in the URL: ?c=…). */
export function setNavigator(next: Navigator) {
  navigator = next
}
export const nav = {
  open: (id: string) => navigator.open(id),
  close: () => navigator.close(),
}

function title(id: string) {
  const s = chat.get()
  const c = s.conversations.find((x) => x.id === id)
  return c ? titleOf(c, s.contacts) : "Chat"
}

/** Applies `fn`, then offers Undo for `seconds`. */
function withUndo(message: string, fn: (d: A.ChatData) => A.ChatData, after?: () => void) {
  const before = chat.get().snapshot()
  const activeBefore = chat.get().activeId
  chat.apply(fn)
  after?.()
  toast(message, {
    action: {
      label: "Undo",
      onClick: () => {
        chat.get().restore(before)
        if (activeBefore && activeBefore !== chat.get().activeId) nav.open(activeBefore)
      },
    },
  })
}

function confirm(req: { title: string; description: string; action: string; icon?: "trash" | "eraser" | "ban" | "logout" }, run: () => void) {
  chat.ui({ confirm: { ...req, onConfirm: run } })
}

const MUTE_LABEL: Record<MuteDuration, string> = { "1h": "for 1 hour", "8h": "for 8 hours", "1w": "for 1 week", always: "" }

export const commands = {
  togglePin(id: string) {
    const c = chat.get().conversations.find((x) => x.id === id)
    if (!c) return
    withUndo(c.pinned ? `Unpinned ${title(id)}` : `Pinned ${title(id)}`, (d) => A.pinChat(d, id))
  },

  mute(id: string, duration: MuteDuration | null) {
    withUndo(
      duration ? `Muted ${title(id)} ${MUTE_LABEL[duration]}`.trim() : `Unmuted ${title(id)}`,
      (d) => A.muteChat(d, id, duration, Date.now())
    )
  },

  toggleMute(id: string) {
    const c = chat.get().conversations.find((x) => x.id === id)
    if (!c) return
    commands.mute(id, c.mutedUntil > Date.now() ? null : "always")
  },

  toggleFavourite(id: string) {
    const c = chat.get().conversations.find((x) => x.id === id)
    if (!c) return
    withUndo(c.favourite ? `Removed ${title(id)} from favourites` : `Added ${title(id)} to favourites`, (d) =>
      A.toggleFavourite(d, id)
    )
  },

  markRead(id: string) {
    chat.apply((d) => A.markRead(d, id))
  },

  markUnread(id: string) {
    chat.apply((d) => A.markUnread(d, id))
    if (chat.get().activeId === id) nav.close()
  },

  toggleRead(id: string) {
    const c = chat.get().conversations.find((x) => x.id === id)
    if (!c) return
    if (c.unread > 0 || c.markedUnread) commands.markRead(id)
    else commands.markUnread(id)
  },

  archive(id: string, archived = true) {
    withUndo(archived ? `Archived ${title(id)}` : `Moved ${title(id)} out of the archive`, (d) => A.archiveChat(d, id, archived))
  },

  clearChat(id: string) {
    confirm(
      {
        title: `Clear the chat with ${title(id)}?`,
        description: "Every message in this conversation is removed for you. Other people keep their copy.",
        action: "Clear chat",
        icon: "eraser",
      },
      () => withUndo(`Cleared ${title(id)}`, (d) => A.clearChat(d, id, newId("sys"), Date.now()))
    )
  },

  deleteChat(id: string) {
    confirm(
      {
        title: `Delete ${title(id)}?`,
        description: "The conversation and its messages are removed from your list.",
        action: "Delete",
        icon: "trash",
      },
      () =>
        withUndo(`Deleted ${title(id)}`, (d) => A.leaveGroup(d, id), () => {
          if (chat.get().activeId === id) nav.close()
        })
    )
  },

  blockContact(contactId: string) {
    const s = chat.get()
    const name = s.contacts[contactId]?.name ?? "this contact"
    const dm = s.conversations.find((c) => c.kind === "dm" && c.contactId === contactId)
    if (dm?.blocked) {
      withUndo(`Unblocked ${name}`, (d) => A.blockContact(d, contactId, false, newId("sys"), Date.now()))
      return
    }
    confirm(
      {
        title: `Block ${name}?`,
        description: `${firstName(name)} can no longer message or call you. You can unblock them from this panel.`,
        action: "Block",
        icon: "ban",
      },
      () => withUndo(`Blocked ${name}`, (d) => A.blockContact(d, contactId, true, newId("sys"), Date.now()))
    )
  },

  deleteContact(contactId: string) {
    const s = chat.get()
    const name = s.contacts[contactId]?.name ?? "this contact"
    const dm = s.conversations.find((c) => c.kind === "dm" && c.contactId === contactId)
    confirm(
      {
        title: `Delete ${name}?`,
        description: "The contact and your conversation with them are removed. This cannot be undone after the toast closes.",
        action: "Delete contact",
        icon: "trash",
      },
      () =>
        withUndo(`Deleted ${name}`, (d) => A.deleteContact(d, contactId), () => {
          if (dm && chat.get().activeId === dm.id) nav.close()
          chat.ui({ detailsSheetOpen: false })
        })
    )
  },

  leaveGroup(id: string) {
    confirm(
      {
        title: `Leave ${title(id)}?`,
        description: "You stop getting its messages. An admin can add you back.",
        action: "Leave group",
        icon: "logout",
      },
      () =>
        withUndo(`You left ${title(id)}`, (d) => A.leaveGroup(d, id), () => {
          if (chat.get().activeId === id) nav.close()
          chat.ui({ detailsSheetOpen: false })
        })
    )
  },

  deleteMessage(conversationId: string, messageId: string) {
    confirm(
      {
        title: "Delete this message?",
        description: "It is replaced by “This message was deleted” for everyone in the chat.",
        action: "Delete",
        icon: "trash",
      },
      () => withUndo("Message deleted", (d) => A.deleteMessage(d, conversationId, messageId))
    )
  },

  pinMessage(conversationId: string, messageId: string) {
    const m = chat.get().messages[conversationId]?.find((x) => x.id === messageId)
    if (!m) return
    withUndo(m.pinned ? "Message unpinned" : "Message pinned", (d) => A.pinMessage(d, conversationId, messageId))
  },

  setStatus(presence: Presence) {
    chat.apply((d) => A.setStatus(d, presence))
  },
}
