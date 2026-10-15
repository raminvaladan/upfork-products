export type FolderId = "inbox" | "snoozed" | "drafts" | "sent" | "spam" | "trash" | "archive"

/** The five label hues. Anything else would be a new colour, so labels pick from these. */
export type LabelColor = "violet" | "teal" | "orange" | "lime" | "pink"

export interface MailLabel {
  id: string
  name: string
  color: LabelColor
}

/** Icons an organisation or system sender can show instead of a face (lucide names, mapped in mail-avatar.tsx). */
export type OrgIcon = "shopping" | "network" | "forum" | "sale" | "megaphone" | "server" | "bank" | "bot" | "building"

export interface Person {
  id: string
  name: string
  email: string
  /** A photo URL for people; organisations get a rounded-square icon avatar instead. */
  avatar?: string
  kind: "person" | "org"
  icon?: OrgIcon
  /** Shown in the sender card. */
  role?: string
}

export type AttachmentKind = "pdf" | "image" | "doc" | "sheet" | "slides" | "archive" | "other"

export interface Attachment {
  id: string
  name: string
  /** Bytes. */
  size: number
  kind: AttachmentKind
  /** Where the file can be fetched from; local files added in Compose carry an object URL. */
  url?: string
}

export interface Message {
  id: string
  from: string
  to: string[]
  cc?: string[]
  /** ISO date. */
  date: string
  /**
   * Plain text: blank lines split paragraphs, `- ` and `1. ` lines make lists, `> ` lines are quoted text
   * (hidden behind a toggle). Messages written in this client carry `html` as well, from the editor.
   */
  text: string
  html?: string
  attachments?: Attachment[]
}

export interface Draft {
  to: string[]
  cc: string[]
  bcc: string[]
  subject: string
  html: string
  attachments: Attachment[]
}

export interface Thread {
  id: string
  subject: string
  folder: FolderId
  labels: string[]
  unread: boolean
  starred: boolean
  muted: boolean
  messages: Message[]
  /** The Reply-To address shown in the thread header, when it differs from the sender's. */
  replyTo?: string
  /** Inbox again at this ISO date. */
  snoozedUntil?: string
  /** Threads in Drafts open in the Compose window with this. */
  draft?: Draft
}

export type SortOrder = "default" | "newest" | "oldest" | "unread"

export type ReplyMode = "reply" | "replyAll" | "forward"

export type ComposeMode = "expanded" | "minimized" | "fullscreen"

export interface ComposeSession {
  /** A new key remounts the window with fresh content. */
  key: string
  mode: ComposeMode
  initial: Draft
  /** Set when the session edits a thread in Drafts. */
  draftId?: string
}

export interface MailData {
  me: Person
  people: Person[]
  labels: MailLabel[]
  threads: Thread[]
}
