"use client"

/**
 * Demo realism: receipts move from sending to read, people type and answer in DMs, uploads show progress, and a
 * colleague writes in now and then so the list reorders. Remove this file (and its calls in composer.tsx and
 * chat-layout.tsx) when the chat runs on a real backend.
 */
import * as A from "./actions"
import { cannedReply } from "./data"
import { chat, newId } from "./store"
import type { Message } from "./types"

const replies = new Map<string, number>()

function isOpen(conversationId: string) {
  return chat.get().activeId === conversationId && typeof document !== "undefined" && document.visibilityState === "visible"
}

export function receive(conversationId: string, senderId: string, text: string) {
  const message: Message = {
    id: newId("msg"),
    conversationId,
    senderId,
    kind: "text",
    text,
    createdAt: Date.now(),
  }
  chat.apply((d) => A.receiveMessage(d, message, isOpen(conversationId)))
  chat.ui((s) => ({ typing: { ...s.typing, [conversationId]: undefined } }))
}

function setTyping(conversationId: string, contactId: string | undefined) {
  chat.ui((s) => ({ typing: { ...s.typing, [conversationId]: contactId } }))
}

/** Walks a message I sent through its receipts and, in DMs, has the other person answer. */
export function afterSend(conversationId: string, messageId: string) {
  const status = (s: Message["status"]) =>
    chat.apply((d) => A.setMessageStatus(d, conversationId, messageId, s!))
  window.setTimeout(() => status("sent"), 380)

  const state = chat.get()
  const c = state.conversations.find((x) => x.id === conversationId)
  if (!c || c.blocked) return
  if (c.kind === "group") {
    window.setTimeout(() => status("delivered"), 900)
    window.setTimeout(() => status("read"), 2600)
    return
  }
  const contact = state.contacts[c.contactId ?? ""]
  if (!contact) return
  if (contact.presence === "offline") {
    window.setTimeout(() => status("delivered"), 1200)
    return
  }
  window.setTimeout(() => status("delivered"), 800)
  window.setTimeout(() => chat.apply((d) => A.markMineRead(d, conversationId)), 1300)
  // One answer per burst: if I keep typing, the reply waits for the last message.
  const turn = (replies.get(conversationId) ?? 0) + 1
  replies.set(conversationId, turn)
  window.setTimeout(() => {
    if (replies.get(conversationId) !== turn) return
    setTyping(conversationId, contact.id)
    window.setTimeout(() => {
      if (replies.get(conversationId) !== turn) {
        setTyping(conversationId, undefined)
        return
      }
      const conversation = chat.get().conversations.find((x) => x.id === conversationId)
      if (!conversation) return setTyping(conversationId, undefined)
      receive(conversationId, contact.id, cannedReply(conversation, turn - 1))
    }, 1500)
  }, 1500)
}

/** Runs a fake upload for every file of a message I sent: the card's bar fills, then the file is ready. */
export function simulateUploads(conversationId: string, message: Message) {
  for (const a of message.attachments ?? []) {
    if (a.progress === undefined) continue
    const total = 900 + Math.min(2400, a.size / 1500)
    const started = performance.now()
    const tick = () => {
      const p = Math.min(1, (performance.now() - started) / total)
      chat.apply((d) => A.updateAttachment(d, conversationId, message.id, a.id, { progress: p < 1 ? p : undefined }))
      if (p < 1) window.setTimeout(tick, 120)
    }
    window.setTimeout(tick, 120)
  }
}

let started = false
/** A colleague writes in a few seconds after the demo opens: the list reorders and a badge appears. */
export function startDemoActivity() {
  if (started) return
  started = true
  window.setTimeout(() => {
    if (chat.get().activeId === "david-park") return
    setTyping("david-park", "david-park")
    window.setTimeout(() => receive("david-park", "david-park", "Staging looks good — smoke tests are **green** ✅"), 2600)
  }, 9000)
}
