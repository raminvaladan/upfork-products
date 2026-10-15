import { dateGroup, snippet, type DateGroup } from "./format"
import type { MailView } from "./store"
import type { FolderId, Message, Person, Thread } from "./types"

export const FOLDERS: FolderId[] = ["inbox", "snoozed", "drafts", "sent", "spam", "trash", "archive"]

export const FOLDER_NAMES: Record<FolderId, string> = {
  inbox: "Inbox",
  snoozed: "Snoozed",
  drafts: "Drafts",
  sent: "Sent",
  spam: "Spam",
  trash: "Trash",
  archive: "Archive",
}

export function lastMessage(thread: Thread): Message {
  return thread.messages[thread.messages.length - 1]
}

export function lastDate(thread: Thread): string {
  return lastMessage(thread).date
}

/** Who a row is "from": the first sender who isn't you, or you (sent mail, drafts). */
export function threadSender(thread: Thread, meId: string): string {
  return thread.messages.find((m) => m.from !== meId)?.from ?? thread.messages[0].from
}

/** Everyone on the thread, senders first, you last. */
export function participants(thread: Thread, meId: string): string[] {
  const ids = new Set<string>()
  for (const m of thread.messages) ids.add(m.from)
  for (const m of thread.messages) for (const id of [...m.to, ...(m.cc ?? [])]) ids.add(id)
  ids.delete(meId)
  return [...ids, meId]
}

export function hasAttachments(thread: Thread): boolean {
  return thread.messages.some((m) => (m.attachments?.length ?? 0) > 0)
}

export function folderCounts(threads: Thread[]): Record<FolderId, number> {
  const counts = Object.fromEntries(FOLDERS.map((f) => [f, 0])) as Record<FolderId, number>
  for (const t of threads) counts[t.folder]++
  return counts
}

/** Conversations per label, outside Spam and Trash (what a label view lists). */
export function labelCounts(threads: Thread[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const t of threads) {
    if (t.folder === "spam" || t.folder === "trash") continue
    for (const l of t.labels) counts[l] = (counts[l] ?? 0) + 1
  }
  return counts
}

export function inView(thread: Thread, view: Pick<MailView, "folder" | "label">): boolean {
  if (view.label) return thread.labels.includes(view.label) && thread.folder !== "spam" && thread.folder !== "trash"
  return thread.folder === view.folder
}

/** The query split into lower-case words; every word has to match somewhere. */
export function queryTerms(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean)
}

export function matchesQuery(thread: Thread, terms: string[], people: Record<string, Person>): boolean {
  if (terms.length === 0) return true
  const haystack = [
    thread.subject,
    ...thread.messages.flatMap((m) => {
      const from = people[m.from]
      return [from?.name ?? "", from?.email ?? "", m.text]
    }),
  ]
    .join("\n")
    .toLowerCase()
  return terms.every((term) => haystack.includes(term))
}

export function sortThreads(threads: Thread[], sort: MailView["sort"]): Thread[] {
  if (sort === "default") return threads
  const time = (t: Thread) => new Date(lastDate(t)).getTime()
  const sorted = [...threads]
  if (sort === "newest") sorted.sort((a, b) => time(b) - time(a))
  if (sort === "oldest") sorted.sort((a, b) => time(a) - time(b))
  if (sort === "unread") sorted.sort((a, b) => Number(b.unread) - Number(a.unread) || time(b) - time(a))
  return sorted
}

/** The list for a view before the Unread tab: folder or label, search, sort. */
export function viewThreads(threads: Thread[], view: MailView, people: Record<string, Person>): Thread[] {
  const terms = queryTerms(view.query)
  return sortThreads(
    threads.filter((t) => inView(t, view) && matchesQuery(t, terms, people)),
    view.sort,
  )
}

export type ListGroup = { title: string; threads: Thread[] }

/** Rows under sticky headers: by date when sorted by date, unread/read when unread first, none in default order. */
export function groupThreads(threads: Thread[], sort: MailView["sort"], now: Date = new Date()): ListGroup[] {
  if (sort === "default") return [{ title: "", threads }]
  if (sort === "unread") {
    const unread = threads.filter((t) => t.unread)
    const read = threads.filter((t) => !t.unread)
    return [
      { title: "Unread", threads: unread },
      { title: "Everything else", threads: read },
    ].filter((g) => g.threads.length > 0)
  }
  const groups: ListGroup[] = []
  let current: DateGroup | null = null
  for (const t of threads) {
    const group = dateGroup(lastDate(t), now)
    if (group !== current) {
      groups.push({ title: group, threads: [] })
      current = group
    }
    groups[groups.length - 1].threads.push(t)
  }
  return groups
}

/** Where the terms occur in a text, merged and sorted, for highlighting. */
export function matchRanges(text: string, terms: string[]): [number, number][] {
  if (terms.length === 0 || !text) return []
  const lower = text.toLowerCase()
  const ranges: [number, number][] = []
  for (const term of terms) {
    let from = 0
    for (;;) {
      const at = lower.indexOf(term, from)
      if (at === -1) break
      ranges.push([at, at + term.length])
      from = at + term.length
    }
  }
  ranges.sort((a, b) => a[0] - b[0])
  const merged: [number, number][] = []
  for (const r of ranges) {
    const last = merged[merged.length - 1]
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1])
    else merged.push([...r])
  }
  return merged
}

/** The preview line for a row: the latest message, or the part of it that matches the search. */
export function previewFor(thread: Thread, terms: string[]): string {
  const text = snippet(lastMessage(thread).text)
  if (terms.length === 0) return text
  for (const m of [...thread.messages].reverse()) {
    const body = snippet(m.text)
    const lower = body.toLowerCase()
    const at = Math.min(...terms.map((t) => lower.indexOf(t)).filter((i) => i >= 0))
    if (Number.isFinite(at)) return at > 40 ? `…${body.slice(at - 24)}` : body
  }
  return text
}
