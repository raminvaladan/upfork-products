import type { Contact, Presence } from "@/lib/contacts"

export type { Contact, Presence }

export type MessageStatus = "sending" | "sent" | "delivered" | "read"

export type FileKind = "pdf" | "doc" | "sheet" | "zip" | "img" | "txt" | "audio" | "file"

export interface Attachment {
  id: string
  kind: "image" | "file" | "voice"
  name: string
  /** Bytes. */
  size: number
  mime?: string
  url?: string
  width?: number
  height?: number
  blurDataURL?: string
  caption?: string
  /** 0–1 while an upload runs; undefined once it is done. */
  progress?: number
  /** Voice notes: length in seconds. */
  duration?: number
}

export interface LinkPreview {
  url: string
  title: string
  description?: string
  domain: string
  image?: { src: string; width: number; height: number; blurDataURL?: string }
}

export interface Reaction {
  emoji: string
  userIds: string[]
}

export interface Message {
  id: string
  conversationId: string
  /** "me", a contact id, or "system". */
  senderId: string
  kind: "text" | "note" | "system"
  /** Markdown (bold, italic, code, links, lists). */
  text: string
  createdAt: number
  status?: MessageStatus
  replyToId?: string
  attachments?: Attachment[]
  link?: LinkPreview
  reactions?: Reaction[]
  editedAt?: number
  deleted?: boolean
  pinned?: boolean
  forwardedFrom?: string
}

export type MuteDuration = "1h" | "8h" | "1w" | "always"

export interface Conversation {
  id: string
  kind: "dm" | "group"
  /** DMs: the other person. */
  contactId?: string
  /** Groups. */
  name?: string
  description?: string
  /** Groups: everyone in it, "me" included. */
  memberIds: string[]
  adminIds: string[]
  /** A custom group photo (data URL or path); groups without one show a mosaic of their members. */
  photo?: string
  pinned: boolean
  favourite: boolean
  /** Timestamp the mute ends at, or Infinity for "Always"; 0 = not muted. */
  mutedUntil: number
  archived: boolean
  /** Unread incoming messages. */
  unread: number
  /** Marked unread by hand (shows a dot badge without a count). */
  markedUnread: boolean
  quickReplies: string[]
  blocked?: boolean
  createdAt: number
}

export interface Profile extends Contact {
  statusMessage: string
  statusEmoji: string
  statusClearAfter: "30m" | "1h" | "today" | "never"
}

export type ChatTab = "all" | "unread" | "groups" | "favourites"

export interface Draft {
  text: string
  replyToId?: string
}
