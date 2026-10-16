/** Chats, messages and projects: the shape the store persists (IndexedDB) and the mock AI writes into. */

export type ChatKind = "text" | "code" | "image"
export type Mode = "reasoning" | "research" | "image"
/** The Composer's Style menu (the temporary chat's tools, available everywhere). */
export type ResponseStyle = "default" | "quick" | "brainstorm" | "sensitive"

export interface Attachment {
  id: string
  name: string
  size: number
  type: string
  /** An object URL or data URL for images (previews); absent for other files. */
  url?: string
}

export interface ImageResult {
  id: string
  /** 1600 px wide. */
  src: string
  /** 640 px wide, for grids. */
  thumb: string
  /** A tiny blurred placeholder (data URL). */
  blur: string
  width: number
  height: number
  alt: string
  credit?: string
}

export interface Source {
  id: number
  title: string
  domain: string
  url: string
  snippet: string
}

export interface ResearchStep {
  label: string
  /** e.g. "14 sources" */
  detail?: string
  done: boolean
}

export type MessageStatus = "streaming" | "done" | "stopped" | "error"

export interface Message {
  id: string
  chatId: string
  role: "user" | "assistant"
  /** The message this one answers or follows; siblings (same parent) are branches. */
  parentId: string | null
  createdAt: number
  /** Markdown. */
  content: string
  status: MessageStatus
  attachments?: Attachment[]
  mode?: Mode | null
  style?: ResponseStyle
  model?: string
  /** Reasoning mode: "Thought for 12s" and its summary. */
  thinking?: { seconds: number; summary: string; done: boolean }
  research?: { steps: ResearchStep[]; sources: Source[] }
  images?: ImageResult[]
  /** Image generation: 0–1 while the picture resolves. */
  progress?: number
  feedback?: "like" | "dislike"
  error?: string
}

export interface Project {
  id: string
  name: string
  emoji: string
  /** One of the chart colours (1–5), for the icon tile. */
  color: 1 | 2 | 3 | 4 | 5
  /** A category key (catCoding, catWriting…), translated for display. */
  category: string | null
  description: string
  instructions: string
  files: { name: string; size: number }[]
  createdAt: number
  members: string[]
}

export interface Chat {
  id: string
  title: string
  kind: ChatKind
  projectId: string | null
  pinned: boolean
  archived: boolean
  createdAt: number
  updatedAt: number
  model: string
  mode: Mode | null
  style: ResponseStyle
  /** Which child is shown under each parent (branches); the newest when not set. */
  selected: Record<string, string>
  share: { public: boolean; revoked: boolean; people: string[] }
}

export interface CanvasDoc {
  id: string
  chatId: string
  title: string
  language: string
  versions: { id: string; code: string; at: number; note: string }[]
}
