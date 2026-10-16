"use client"

/**
 * The workspace store: projects, chats, messages, Canvas documents, usage and settings, persisted to IndexedDB
 * (idb-keyval, writes debounced) so nothing disappears on refresh. Temporary chats live only in memory.
 */
import { del, get, set as idbSet } from "idb-keyval"
import { create } from "zustand"
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware"
import { DEFAULT_MODEL } from "@/config/models"
import { ME } from "@/config/people"
import { buildSeed } from "./seed"
import type { CanvasDoc, Chat, Message, Mode, Project, ResponseStyle } from "./types"

export interface Settings {
  sendKey: "enter" | "mod-enter"
  instructions: string
  defaultStyle: ResponseStyle
  memory: boolean
  profile: { name: string; email: string; avatar: string }
}

export interface WorkspaceData {
  projects: Record<string, Project>
  chats: Record<string, Chat>
  messages: Record<string, Message>
  canvas: Record<string, CanvasDoc>
  usage: { used: number; limit: number }
  settings: Settings
  /** Sidebar: which projects are open. */
  expanded: Record<string, boolean>
  seeded: boolean
}

interface Runtime {
  hydrated: boolean
  /** Temporary chat mode (the header toggle). */
  temporary: boolean
  /** The Canvas document open beside the conversation. */
  canvasId: string | null
}

export type WorkspaceState = WorkspaceData & Runtime

const DEFAULT_SETTINGS: Settings = {
  sendKey: "enter",
  instructions: "",
  defaultStyle: "default",
  memory: true,
  profile: { name: ME.name, email: ME.email, avatar: ME.avatar },
}

let pending: ReturnType<typeof setTimeout> | undefined
let lastName = ""
let lastValue = ""
// The store module is also loaded while the server renders a page, where there is no IndexedDB: it only persists in the browser.
const hasIdb = () => typeof indexedDB !== "undefined"

const flush = () => {
  if (pending === undefined) return
  clearTimeout(pending)
  pending = undefined
  void idbSet(lastName, lastValue).catch(() => {})
}
// Reloading or closing the tab inside the coalescing window would lose the last change: write it now.
if (typeof window !== "undefined") window.addEventListener("pagehide", flush)

/** IndexedDB, with writes coalesced: streaming updates the store many times a second. */
const idbStorage: StateStorage = {
  getItem: async (name) => (hasIdb() ? ((await get<string>(name)) ?? null) : null),
  setItem: (name, value) => {
    if (!hasIdb()) return
    lastName = name
    lastValue = value
    clearTimeout(pending)
    pending = setTimeout(flush, 600)
  },
  removeItem: (name) => (hasIdb() ? del(name) : undefined),
}

export const useWorkspace = create<WorkspaceState>()(
  persist(
    (): WorkspaceState => ({
      projects: {},
      chats: {},
      messages: {},
      canvas: {},
      usage: { used: 1240, limit: 10_000 },
      settings: DEFAULT_SETTINGS,
      expanded: { p_layout: true },
      seeded: false,
      hydrated: false,
      temporary: false,
      canvasId: null,
    }),
    {
      name: "wisp:workspace",
      version: 1,
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => {
        const temp = new Set(Object.values(s.chats).filter((c) => c.id.startsWith("t_")).map((c) => c.id))
        return {
          projects: s.projects,
          chats: Object.fromEntries(Object.entries(s.chats).filter(([id]) => !temp.has(id))),
          messages: Object.fromEntries(Object.entries(s.messages).filter(([, m]) => !temp.has(m.chatId))),
          canvas: s.canvas,
          usage: s.usage,
          settings: s.settings,
          expanded: s.expanded,
          seeded: s.seeded,
        }
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<WorkspaceData>
        // A refresh in the middle of an answer leaves it "streaming": it was stopped.
        const messages = Object.fromEntries(Object.entries(p.messages ?? {}).map(([id, m]) => [id, m.status === "streaming" ? { ...m, status: "stopped" as const } : m]))
        return { ...current, ...p, messages, settings: { ...DEFAULT_SETTINGS, ...p.settings } }
      },
      onRehydrateStorage: () => (state) => {
        if (state && !state.seeded) useWorkspace.setState({ ...buildSeed(), seeded: true })
        useWorkspace.setState({ hydrated: true })
      },
    }
  )
)

export const ws = {
  get: () => useWorkspace.getState(),
  set: (patch: Partial<WorkspaceState> | ((s: WorkspaceState) => Partial<WorkspaceState>)) => useWorkspace.setState(patch),
}

let seq = 0
export const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${(++seq).toString(36)}`
export const clock = () => Date.now()

// Reading ---------------------------------------------------------------------------------------------------------

export interface ThreadItem {
  message: Message
  /** Branches: the ids of this message and its siblings, and where this one sits. */
  siblings: string[]
  index: number
}

/** The visible conversation: from the first message down, following the chosen branch at every fork. */
export function threadOf(chat: Chat | undefined, messages: Record<string, Message>): ThreadItem[] {
  if (!chat) return []
  const children = new Map<string | null, Message[]>()
  for (const m of Object.values(messages)) {
    if (m.chatId !== chat.id) continue
    const list = children.get(m.parentId) ?? []
    list.push(m)
    children.set(m.parentId, list)
  }
  for (const list of children.values()) list.sort((a, b) => a.createdAt - b.createdAt)
  const out: ThreadItem[] = []
  let parent: string | null = null
  for (let guard = 0; guard < 100_000; guard++) {
    const list = children.get(parent)
    if (!list?.length) break
    const chosen = list.find((m) => m.id === chat.selected[parent ?? "root"]) ?? list[list.length - 1]
    out.push({ message: chosen, siblings: list.map((m) => m.id), index: list.indexOf(chosen) })
    parent = chosen.id
  }
  return out
}

// Writing ---------------------------------------------------------------------------------------------------------

export function createChat(opts: { title: string; kind?: Chat["kind"]; projectId?: string | null; mode?: Mode | null; style?: ResponseStyle; model?: string; temporary?: boolean }) {
  const now = clock()
  const chat: Chat = {
    id: newId(opts.temporary ? "t" : "c"),
    title: opts.title,
    kind: opts.kind ?? (opts.mode === "image" ? "image" : "text"),
    projectId: opts.projectId ?? null,
    pinned: false,
    archived: false,
    createdAt: now,
    updatedAt: now,
    model: opts.model ?? DEFAULT_MODEL,
    mode: opts.mode ?? null,
    style: opts.style ?? ws.get().settings.defaultStyle,
    selected: {},
    share: { public: false, revoked: false, people: [] },
  }
  ws.set((s) => ({ chats: { ...s.chats, [chat.id]: chat } }))
  return chat
}

export function updateChat(id: string, patch: Partial<Chat>) {
  ws.set((s) => (s.chats[id] ? { chats: { ...s.chats, [id]: { ...s.chats[id], ...patch } } } : {}))
}

export function putMessage(m: Message) {
  ws.set((s) => ({ messages: { ...s.messages, [m.id]: m } }))
}

export function patchMessage(id: string, patch: Partial<Message> | ((m: Message) => Partial<Message>)) {
  ws.set((s) => {
    const m = s.messages[id]
    if (!m) return {}
    return { messages: { ...s.messages, [id]: { ...m, ...(typeof patch === "function" ? patch(m) : patch) } } }
  })
}

/** Removes chats and everything in them (messages, Canvas documents). */
export function removeChats(ids: string[]) {
  const drop = new Set(ids)
  ws.set((s) => ({
    chats: Object.fromEntries(Object.entries(s.chats).filter(([id]) => !drop.has(id))),
    messages: Object.fromEntries(Object.entries(s.messages).filter(([, m]) => !drop.has(m.chatId))),
    canvas: Object.fromEntries(Object.entries(s.canvas).filter(([, d]) => !drop.has(d.chatId))),
  }))
}

export function upsertProject(p: Project) {
  ws.set((s) => ({ projects: { ...s.projects, [p.id]: p }, expanded: { ...s.expanded, [p.id]: true } }))
}

export function removeProject(id: string) {
  ws.set((s) => {
    const projects = { ...s.projects }
    delete projects[id]
    // The project's chats stay, out of the project.
    const chats = Object.fromEntries(Object.entries(s.chats).map(([cid, c]) => [cid, c.projectId === id ? { ...c, projectId: null } : c]))
    return { projects, chats }
  })
}

/** The whole workspace back as it was (Undo). */
export const snapshot = () => {
  const { projects, chats, messages, canvas } = ws.get()
  return { projects, chats, messages, canvas }
}
export const restore = (data: ReturnType<typeof snapshot>) => ws.set(data)
