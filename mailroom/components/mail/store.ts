import { createStore } from "zustand/vanilla"
import { htmlToText, isEmail } from "./format"
import type {
  ComposeMode,
  ComposeSession,
  Draft,
  FolderId,
  LabelColor,
  MailData,
  MailLabel,
  Message,
  Person,
  ReplyMode,
  SortOrder,
  Thread,
} from "./types"

/* ── Pure thread operations (tested in store.test.ts) ─────────────────────────────────────────────────────────── */

/** What a change replaced, so Undo can put it back exactly. */
export type Snapshot = { thread: Thread; index: number }[]

/** A change to one thread: the new thread, or null to delete it. */
export type ThreadPatch = (thread: Thread) => Thread | null

export function applyPatch(threads: Thread[], ids: readonly string[], patch: ThreadPatch): { threads: Thread[]; snapshot: Snapshot } {
  const wanted = new Set(ids)
  const snapshot: Snapshot = []
  const next: Thread[] = []
  threads.forEach((thread, index) => {
    if (!wanted.has(thread.id)) return void next.push(thread)
    snapshot.push({ thread, index })
    const changed = patch(thread)
    if (changed) next.push(changed)
  })
  return { threads: next, snapshot }
}

/** Puts the snapshot's threads back: replaced where they still exist, re-inserted at their old place where not. */
export function restoreSnapshot(threads: Thread[], snapshot: Snapshot, remove: readonly string[] = []): Thread[] {
  const removed = new Set(remove)
  const byId = new Map(snapshot.map((s) => [s.thread.id, s.thread]))
  const next = threads.filter((t) => !removed.has(t.id)).map((t) => byId.get(t.id) ?? t)
  const present = new Set(next.map((t) => t.id))
  for (const { thread, index } of [...snapshot].sort((a, b) => a.index - b.index)) {
    if (present.has(thread.id)) continue
    next.splice(Math.min(index, next.length), 0, thread)
  }
  return next
}

export const patches = {
  move:
    (folder: FolderId): ThreadPatch =>
    (t) => ({ ...t, folder, snoozedUntil: undefined }),
  remove: (): ThreadPatch => () => null,
  star:
    (starred: boolean): ThreadPatch =>
    (t) => ({ ...t, starred }),
  read:
    (read: boolean): ThreadPatch =>
    (t) => ({ ...t, unread: !read }),
  labels:
    (labels: string[]): ThreadPatch =>
    (t) => ({ ...t, labels }),
  toggleLabel:
    (label: string, on: boolean): ThreadPatch =>
    (t) => ({ ...t, labels: on ? [...new Set([...t.labels, label])] : t.labels.filter((l) => l !== label) }),
  snooze:
    (until: Date): ThreadPatch =>
    (t) => ({ ...t, folder: "snoozed", snoozedUntil: until.toISOString() }),
  mute:
    (muted: boolean): ThreadPatch =>
    (t) => ({ ...t, muted }),
}

/* ── Store ────────────────────────────────────────────────────────────────────────────────────────────────────── */

export interface MailView {
  folder: FolderId
  /** A label view lists every conversation with the label, except Spam and Trash. */
  label: string | null
  tab: "all" | "unread"
  query: string
  sort: SortOrder
}

export interface ReplyDraft {
  html: string
  mode: ReplyMode
  savedAt: number
}

export interface MailState {
  me: Person
  people: Record<string, Person>
  labels: MailLabel[]
  threads: Thread[]
  view: MailView
  /** The conversation in the reading pane. */
  selectedId: string | null
  /** Rows ticked for bulk actions. */
  checked: string[]
  /** Where a Shift+click range starts. */
  anchorId: string | null
  loading: boolean
  compose: ComposeSession | null
  replyDrafts: Record<string, ReplyDraft>
  actions: MailActions
}

export interface MailActions {
  setView: (view: Partial<MailView>) => void
  openFolder: (folder: FolderId) => void
  openLabel: (label: string) => void
  select: (id: string | null) => void
  setChecked: (ids: string[], anchorId?: string | null) => void
  setLoading: (loading: boolean) => void
  /** Changes threads and returns how to undo it. */
  change: (ids: readonly string[], patch: ThreadPatch) => () => void
  addLabel: (name: string, color: LabelColor) => MailLabel
  openCompose: (initial?: Partial<Draft>, draftId?: string) => void
  setComposeMode: (mode: ComposeMode) => void
  closeCompose: () => void
  /** Saves (or updates) a thread in Drafts and returns its id. */
  saveDraft: (draft: Draft, draftId?: string) => string
  /** Sends a new message; returns its thread id and how to undo it. */
  send: (draft: Draft, draftId?: string) => { id: string; undo: () => void }
  /** Adds a reply (or a forward, to `forwardTo`) to a thread; returns how to undo it. */
  reply: (
    threadId: string,
    mode: ReplyMode,
    html: string,
    options?: { forwardTo?: string[]; attachments?: Draft["attachments"] },
  ) => () => void
  setReplyDraft: (threadId: string, draft: ReplyDraft | null) => void
  /** Moves snoozed threads whose time has come back to the Inbox. */
  wakeSnoozed: (now?: Date) => string[]
}

export const emptyDraft = (): Draft => ({ to: [], cc: [], bcc: [], subject: "", html: "", attachments: [] })

let uid = 0
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(uid++).toString(36)}`

export function createMailStore(data: MailData, initial: Partial<MailView> & { selectedId?: string | null } = {}) {
  const { selectedId = null, ...view } = initial
  return createStore<MailState>()((set, get) => {
    /** The person for an address: a known one, or a new contact named after the address. */
    const personFor = (address: string): Person => {
      const { people, me } = get()
      const email = address.trim().toLowerCase()
      if (email === me.email) return me
      const known = Object.values(people).find((p) => p.email.toLowerCase() === email)
      if (known) return known
      const created: Person = { id: email, name: email.split("@")[0], email, kind: "person" }
      set((s) => ({ people: { ...s.people, [created.id]: created } }))
      return created
    }

    const draftMessage = (draft: Draft, id: string): Message => ({
      id,
      from: get().me.id,
      to: draft.to.filter(isEmail).map((a) => personFor(a).id),
      cc: draft.cc.filter(isEmail).map((a) => personFor(a).id),
      date: new Date().toISOString(),
      text: htmlToText(draft.html),
      html: draft.html,
      attachments: draft.attachments.length ? draft.attachments : undefined,
    })

    const actions: MailActions = {
      setView: (next) => set((s) => ({ view: { ...s.view, ...next } })),
      openFolder: (folder) => set((s) => ({ view: { ...s.view, folder, label: null, tab: "all" }, checked: [], anchorId: null })),
      openLabel: (label) => set((s) => ({ view: { ...s.view, label, tab: "all" }, checked: [], anchorId: null })),
      select: (id) => set({ selectedId: id }),
      setChecked: (ids, anchorId) => set((s) => ({ checked: ids, anchorId: anchorId === undefined ? s.anchorId : anchorId })),
      setLoading: (loading) => set({ loading }),

      change: (ids, patch) => {
        const { threads, snapshot } = applyPatch(get().threads, ids, patch)
        set({ threads })
        return () => set((s) => ({ threads: restoreSnapshot(s.threads, snapshot) }))
      },

      addLabel: (name, color) => {
        const base =
          name
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || "label"
        const taken = new Set(get().labels.map((l) => l.id))
        let id = base
        for (let n = 2; taken.has(id); n++) id = `${base}-${n}`
        const label: MailLabel = { id, name: name.trim(), color }
        set((s) => ({ labels: [...s.labels, label] }))
        return label
      },

      openCompose: (initial, draftId) => {
        const current = get().compose
        if (current && !initial && !draftId) {
          set({ compose: { ...current, mode: current.mode === "minimized" ? "expanded" : current.mode } })
          return
        }
        set({ compose: { key: newId("compose"), mode: "expanded", initial: { ...emptyDraft(), ...initial }, draftId } })
      },
      setComposeMode: (mode) => set((s) => (s.compose ? { compose: { ...s.compose, mode } } : s)),
      closeCompose: () => set({ compose: null }),

      saveDraft: (draft, draftId) => {
        const id = draftId ?? newId("draft")
        const message = draftMessage(draft, `${id}-m`)
        const existing = get().threads.find((t) => t.id === id)
        const thread: Thread = {
          id,
          subject: draft.subject.trim() || "(no subject)",
          folder: "drafts",
          labels: existing?.labels ?? [],
          unread: false,
          starred: existing?.starred ?? false,
          muted: false,
          messages: [message],
          draft,
        }
        set((s) => ({ threads: existing ? s.threads.map((t) => (t.id === id ? thread : t)) : [thread, ...s.threads] }))
        set((s) => (s.compose && !s.compose.draftId ? { compose: { ...s.compose, draftId: id } } : s))
        return id
      },

      send: (draft, draftId) => {
        const before = get().threads
        const removed = draftId ? before.filter((t) => t.id === draftId) : []
        const id = newId("sent")
        const thread: Thread = {
          id,
          subject: draft.subject.trim() || "(no subject)",
          folder: "sent",
          labels: removed[0]?.labels ?? [],
          unread: false,
          starred: false,
          muted: false,
          messages: [draftMessage(draft, `${id}-m`)],
        }
        const snapshot: Snapshot = removed.map((t) => ({ thread: t, index: before.indexOf(t) }))
        set((s) => ({ threads: [thread, ...s.threads.filter((t) => t.id !== draftId)] }))
        return { id, undo: () => set((s) => ({ threads: restoreSnapshot(s.threads, snapshot, [id]) })) }
      },

      reply: (threadId, mode, html, { forwardTo = [], attachments = [] } = {}) => {
        const { threads, me } = get()
        const thread = threads.find((t) => t.id === threadId)
        if (!thread) return () => {}
        const last = thread.messages[thread.messages.length - 1]
        const others = (ids: string[]) => ids.filter((id) => id !== me.id)
        const sender = last.from === me.id ? last.to[0] : last.from
        const to = mode === "forward" ? forwardTo.filter(isEmail).map((a) => personFor(a).id) : [sender]
        const cc =
          mode === "replyAll" ? [...new Set(others([last.from, ...last.to, ...(last.cc ?? [])]))].filter((id) => id !== sender) : []
        const message: Message = {
          id: newId("reply"),
          from: me.id,
          to,
          cc,
          date: new Date().toISOString(),
          text: htmlToText(html),
          html,
          attachments: attachments.length ? attachments : undefined,
        }
        return actions.change([threadId], (t) => ({ ...t, unread: false, messages: [...t.messages, message] }))
      },

      setReplyDraft: (threadId, draft) =>
        set((s) => {
          const next = { ...s.replyDrafts }
          if (draft) next[threadId] = draft
          else delete next[threadId]
          return { replyDrafts: next }
        }),

      wakeSnoozed: (now = new Date()) => {
        const due = get()
          .threads.filter((t) => t.folder === "snoozed" && t.snoozedUntil && new Date(t.snoozedUntil) <= now)
          .map((t) => t.id)
        if (due.length) actions.change(due, (t) => ({ ...t, folder: "inbox", snoozedUntil: undefined, unread: true }))
        return due
      },
    }

    return {
      me: data.me,
      people: Object.fromEntries([data.me, ...data.people].map((p) => [p.id, p])),
      labels: data.labels,
      threads: data.threads,
      view: { folder: "inbox", label: null, tab: "all", query: "", sort: "newest", ...view },
      selectedId,
      checked: [],
      anchorId: null,
      loading: true,
      compose: null,
      replyDrafts: {},
      actions,
    }
  })
}

export type MailStore = ReturnType<typeof createMailStore>
