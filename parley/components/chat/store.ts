"use client"

import { create } from "zustand"
import { CONTACTS, ME } from "@/lib/contacts"
import * as A from "./actions"
import { buildDemoData } from "./data"
import type { Attachment, ChatTab, Contact, Message, Profile } from "./types"

export interface ConfirmRequest {
  title: string
  description: string
  action: string
  icon?: "trash" | "eraser" | "ban" | "logout"
  onConfirm: () => void
}

export interface LightboxState {
  images: Attachment[]
  index: number
  senderId?: string
  at?: number
}

interface UIState {
  /** The demo data has been built (on the client, so dates follow the visitor's clock). */
  ready: boolean
  startedAt: number
  activeId: string | null
  tab: ChatTab
  query: string
  replyTo: Record<string, string | undefined>
  editing: Record<string, string | undefined>
  mode: Record<string, "reply" | "note">
  /** conversation id → id of the contact who is typing there. */
  typing: Record<string, string | undefined>
  /** The details panel (≥ xl) and the details sheet (below xl). */
  detailsOpen: boolean
  detailsSheetOpen: boolean
  profileOpen: boolean
  invite: { open: boolean; conversationId?: string }
  newChat: { open: boolean; tab: "message" | "group" }
  call: { conversationId: string; video: boolean } | null
  lightbox: LightboxState | null
  shortcutsOpen: boolean
  forward: { conversationId: string; messageId: string } | null
  search: { open: boolean; query: string; index: number }
  /** A message to scroll to and pulse (reply quotes, pinned bar, search, deep links). */
  focusMessage: { id: string; seq: number } | null
  confirm: ConfirmRequest | null
  /** Asks the composer of the open conversation to take focus (or insert text). */
  composerRequest: { seq: number; insert?: string; link?: boolean } | null
  reactRequest: { messageId: string; seq: number } | null
  /** Touch: the long-press action sheet. */
  actionSheet: { conversationId: string; messageId: string } | null
  /** conversation id → the first message that was unread when it was opened (the "New messages" divider). */
  unreadAnchor: Record<string, string | undefined>
}

export type ChatStore = A.ChatData & UIState & {
  init: () => void
  apply: (fn: (data: A.ChatData) => A.ChatData) => void
  snapshot: () => A.ChatData
  restore: (data: A.ChatData) => void
  set: (patch: Partial<UIState> | ((s: ChatStore) => Partial<UIState>)) => void
}

const emptyProfile: Profile = { ...ME, statusMessage: "", statusEmoji: "", statusClearAfter: "never" }

/** The current time, for event handlers (keeps render code free of Date.now()). */
export const clock = () => Date.now()

let seq = 0
/** A short unique id for new messages, groups and attachments. */
export function newId(prefix = "id") {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq.toString(36)}`
}

export const useChat = create<ChatStore>()((set, get) => ({
  me: emptyProfile,
  contacts: {},
  conversations: [],
  messages: {},
  drafts: {},

  ready: false,
  startedAt: 0,
  activeId: null,
  tab: "all",
  query: "",
  replyTo: {},
  editing: {},
  mode: {},
  typing: {},
  detailsOpen: true,
  detailsSheetOpen: false,
  profileOpen: false,
  invite: { open: false },
  newChat: { open: false, tab: "message" },
  call: null,
  lightbox: null,
  shortcutsOpen: false,
  forward: null,
  search: { open: false, query: "", index: 0 },
  focusMessage: null,
  confirm: null,
  composerRequest: null,
  reactRequest: null,
  actionSheet: null,
  unreadAnchor: {},

  init: () => {
    if (get().startedAt) return
    const now = Date.now()
    const { conversations, messages } = buildDemoData(now)
    const byConversation: Record<string, Message[]> = {}
    for (const m of messages) (byConversation[m.conversationId] ??= []).push(m)
    for (const list of Object.values(byConversation)) list.sort((a, b) => a.createdAt - b.createdAt)
    const contacts: Record<string, Contact> = {}
    for (const c of CONTACTS) contacts[c.id] = { ...c, tags: [...c.tags] }
    set({ startedAt: now, conversations, messages: byConversation, contacts, me: { ...emptyProfile } })
  },

  apply: (fn) => set((s) => fn(s)),
  snapshot: () => {
    const { me, contacts, conversations, messages, drafts } = get()
    return { me, contacts, conversations, messages, drafts }
  },
  restore: (data) => set(data),
  set: (patch) => set((s) => (typeof patch === "function" ? patch(s) : patch)),
}))

export const chat = {
  get: () => useChat.getState(),
  apply: (fn: (data: A.ChatData) => A.ChatData) => useChat.getState().apply(fn),
  ui: (patch: Partial<UIState> | ((s: ChatStore) => Partial<UIState>)) => useChat.getState().set(patch),
}

/** The time a contact was last seen (offline people: "last seen 2h ago"). */
export function lastSeenAt(contact: Contact, startedAt: number) {
  return startedAt - (contact.lastSeenMinutesAgo ?? 5) * 60_000
}

// Development only: the store on window.__parley for debugging in the browser console.
if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
  ;(window as unknown as { __parley?: typeof useChat }).__parley = useChat
}
