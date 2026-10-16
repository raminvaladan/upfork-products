/** The six label hues (dots in neutral chips). New labels pick from these, never a new colour. */
export type LabelColor = "blue" | "purple" | "emerald" | "amber" | "orange" | "pink"

export interface Label {
  id: string
  name: string
  color: LabelColor
}

export type Status = "active" | "inactive" | "prospect"
/** Where a contact lives: the address book, or the Spam / Blocked folders. */
export type Place = "contacts" | "spam" | "blocked"
export type Folder = "all" | "favourites" | "spam" | "blocked"

export type ActivityKind = "created" | "email" | "chat" | "meeting" | "call" | "label" | "note"

export interface Activity {
  id: string
  kind: ActivityKind
  text: string
  /** Optional second line (an e-mail subject, a quoted message, a meeting's length). */
  detail?: string
  at: number
  /** "me" or the contact's own id. */
  actor: string
}

export interface Note {
  id: string
  text: string
  at: number
  /** "me", or a teammate's id (their notes are read-only). */
  author: string
  editedAt?: number
}

export interface Contact {
  id: string
  firstName: string
  lastName: string
  email: string
  /** E.164, or "". */
  phone: string
  city: string
  company: string
  jobTitle: string
  /** Path, URL or data: URL of the photo; "" shows initials. */
  avatar: string
  /** Label ids, in the order they were added. */
  labels: string[]
  status: Status
  favourite: boolean
  place: Place
  /** Epoch ms. */
  addedAt: number
  /** The free-text note (also the first entry of the Notes tab). */
  note: string
  notes: Note[]
  activity: Activity[]
}

export type DateRange = "any" | "30d" | "90d" | "12m" | "older"

export interface Filters {
  folder: Folder
  /** A sidebar label (narrows the folder). */
  label: string | null
  status: Status[]
  labels: string[]
  labelMatch: "any" | "all"
  city: string | null
  added: DateRange
  hasPhone: boolean
  favourite: boolean
  query: string
}

export type SortField = "name" | "added" | "city" | "status" | "email"
export interface Sort {
  field: SortField
  dir: "asc" | "desc"
}

export type View = "list" | "grid" | "table"
export type Density = "comfortable" | "compact"

/** Hrefs for the detail's actions. Each defaults to a plain link (tel:, mailto:, sms:, an .ics invite). */
export interface ContactLinks {
  call?: (c: Contact) => string
  email?: (c: Contact) => string
  message?: (c: Contact) => string
  schedule?: (c: Contact) => string
}

/** The form's values (what the Edit and New forms read and write). */
export interface ContactDraft {
  firstName: string
  lastName: string
  email: string
  phone: string
  city: string
  company: string
  jobTitle: string
  avatar: string
  labels: string[]
  status: Status
  favourite: boolean
  note: string
}
