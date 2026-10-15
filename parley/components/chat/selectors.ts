import { firstName } from "@/lib/contacts"
import type { ChatData } from "./actions"
import { oneLine, plainText } from "./format"
import type { ChatTab, Contact, Conversation, Message } from "./types"

export function titleOf(c: Conversation, contacts: Record<string, Contact>) {
  if (c.kind === "group") return c.name ?? "Group"
  return contacts[c.contactId ?? ""]?.name ?? "Unknown contact"
}

export function contactOf(c: Conversation | undefined, contacts: Record<string, Contact>) {
  return c?.kind === "dm" ? contacts[c.contactId ?? ""] : undefined
}

export function lastMessage(list: Message[] | undefined) {
  return list?.length ? list[list.length - 1] : undefined
}

export function lastActivity(c: Conversation, messages: Record<string, Message[]>) {
  return lastMessage(messages[c.id])?.createdAt ?? c.createdAt
}

export function isUnread(c: Conversation) {
  return c.unread > 0 || c.markedUnread
}

export function sortByActivity(list: Conversation[], messages: Record<string, Message[]>) {
  return [...list].sort((a, b) => lastActivity(b, messages) - lastActivity(a, messages))
}

export function tabCounts(conversations: Conversation[]): Record<ChatTab, number> {
  const live = conversations.filter((c) => !c.archived)
  return {
    all: live.length,
    unread: live.filter(isUnread).length,
    groups: live.filter((c) => c.kind === "group").length,
    favourites: live.filter((c) => c.favourite).length,
  }
}

export function matchesTab(c: Conversation, tab: ChatTab) {
  if (tab === "unread") return isUnread(c)
  if (tab === "groups") return c.kind === "group"
  if (tab === "favourites") return c.favourite
  return true
}

export function matchesQuery(c: Conversation, data: Pick<ChatData, "contacts" | "messages">, query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  if (titleOf(c, data.contacts).toLowerCase().includes(q)) return true
  if (c.kind === "group" && c.memberIds.some((id) => data.contacts[id]?.name.toLowerCase().includes(q))) return true
  return (data.messages[c.id] ?? []).some((m) => !m.deleted && plainText(m.text).toLowerCase().includes(q))
}

export const TAB_SECTION: Record<ChatTab, string> = {
  all: "Recent",
  unread: "Unread",
  groups: "Groups",
  favourites: "Favourites",
}

export type Preview =
  | { kind: "typing"; who: string }
  | { kind: "draft"; text: string }
  | {
      kind: "message"
      mine: boolean
      sender?: string
      status?: Message["status"]
      icon?: "file" | "image" | "voice" | "note" | "deleted" | "system" | "link"
      text: string
    }
  | { kind: "empty" }

export function previewOf(
  c: Conversation,
  data: Pick<ChatData, "contacts" | "messages" | "drafts">,
  typingId: string | undefined,
  isActive: boolean
): Preview {
  if (typingId) {
    const who = data.contacts[typingId]?.name ?? "Someone"
    return { kind: "typing", who: firstName(who) }
  }
  const draft = data.drafts[c.id]?.trim()
  if (draft && !isActive) return { kind: "draft", text: oneLine(draft) }
  const m = lastMessage(data.messages[c.id])
  if (!m) return { kind: "empty" }
  const mine = m.senderId === "me"
  const sender = c.kind === "group" && !mine && m.kind !== "system" ? firstName(data.contacts[m.senderId]?.name ?? "") : undefined
  if (m.deleted) return { kind: "message", mine, sender, icon: "deleted", text: "This message was deleted" }
  if (m.kind === "system") return { kind: "message", mine: false, icon: "system", text: m.text }
  if (m.kind === "note") return { kind: "message", mine, icon: "note", text: oneLine(m.text) }
  const text = oneLine(m.text)
  const files = m.attachments ?? []
  const status = mine ? m.status : undefined
  if (files.length) {
    const first = files[0]
    if (first.kind === "voice") return { kind: "message", mine, sender, status, icon: "voice", text: text || "Voice message" }
    if (first.kind === "image") {
      const label = files.length > 1 ? `${files.length} photos` : "Photo"
      return { kind: "message", mine, sender, status, icon: "image", text: text || label }
    }
    return { kind: "message", mine, sender, status, icon: "file", text: text || first.name }
  }
  return { kind: "message", mine, sender, status, icon: m.link ? "link" : undefined, text }
}

/** Groups: members other than me, in order. */
export function otherMembers(c: Conversation) {
  return c.memberIds.filter((id) => id !== "me")
}

/** Media, files and links shared in a conversation, newest first. */
export function sharedContent(list: Message[] | undefined) {
  const media: Array<{ message: Message; attachment: NonNullable<Message["attachments"]>[number] }> = []
  const files: typeof media = []
  const links: Array<{ message: Message; url: string; title: string; domain: string }> = []
  for (const m of [...(list ?? [])].reverse()) {
    if (m.deleted) continue
    for (const a of m.attachments ?? []) (a.kind === "image" ? media : files).push({ message: m, attachment: a })
    if (m.link) links.push({ message: m, url: m.link.url, title: m.link.title, domain: m.link.domain })
    for (const match of m.text.matchAll(/https?:\/\/[^\s)]+/g)) {
      if (m.link?.url === match[0]) continue
      try {
        const u = new URL(match[0])
        links.push({ message: m, url: match[0], title: u.hostname.replace(/^www\./, "") + u.pathname, domain: u.hostname.replace(/^www\./, "") })
      } catch {}
    }
  }
  return { media, files, links }
}
