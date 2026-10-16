/** Pure helpers: filtering, sorting, grouping, counts, formatting, CSV and vCard. No React, no store. */
import { parsePhoneNumberFromString } from "libphonenumber-js"
import type { Contact, DateRange, Filters, Folder, Label, LabelColor, Sort, Status } from "./types"

export const LABEL_COLORS: LabelColor[] = ["blue", "purple", "emerald", "amber", "orange", "pink"]

/** Whole class names, so Tailwind finds them. */
export const LABEL_DOT: Record<LabelColor, string> = {
  blue: "bg-blue-500",
  purple: "bg-purple-500",
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  orange: "bg-orange-500",
  pink: "bg-pink-500",
}

export const STATUS_LABEL: Record<Status, string> = { active: "Active", inactive: "Inactive", prospect: "Prospect" }
export const STATUSES: Status[] = ["active", "inactive", "prospect"]

export const FOLDER_LABEL: Record<Folder, string> = {
  all: "All Contacts",
  favourites: "Favourites",
  spam: "Spam",
  blocked: "Blocked",
}

export const DATE_RANGE_LABEL: Record<DateRange, string> = {
  any: "Any time",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  "12m": "Last 12 months",
  older: "Over a year ago",
}

export const EMPTY_FILTERS: Filters = {
  folder: "all",
  label: null,
  status: [],
  labels: [],
  labelMatch: "any",
  city: null,
  added: "any",
  hasPhone: false,
  favourite: false,
  query: "",
}

const DAY = 86_400_000

export const fullName = (c: Pick<Contact, "firstName" | "lastName">) => `${c.firstName} ${c.lastName}`.trim()

export function initials(c: Pick<Contact, "firstName" | "lastName">) {
  return ((c.firstName[0] ?? "") + (c.lastName[0] ?? "")).toUpperCase() || "?"
}

export const isNew = (c: Contact, now: number) => now - c.addedAt < 30 * DAY

export function inFolder(c: Contact, folder: Folder) {
  if (folder === "spam") return c.place === "spam"
  if (folder === "blocked") return c.place === "blocked"
  return c.place === "contacts" && (folder === "all" || c.favourite)
}

function inRange(at: number, range: DateRange, now: number) {
  const age = now - at
  if (range === "30d") return age <= 30 * DAY
  if (range === "90d") return age <= 90 * DAY
  if (range === "12m") return age <= 365 * DAY
  if (range === "older") return age > 365 * DAY
  return true
}

/** The popover's filters (status, labels, city, date, phone, favourite): what the sidebar counts follow too. */
export function matchesRefinements(c: Contact, f: Filters, now: number) {
  if (f.status.length && !f.status.includes(c.status)) return false
  if (f.labels.length) {
    const hit = f.labelMatch === "all" ? f.labels.every((l) => c.labels.includes(l)) : f.labels.some((l) => c.labels.includes(l))
    if (!hit) return false
  }
  if (f.city && c.city !== f.city) return false
  if (!inRange(c.addedAt, f.added, now)) return false
  if (f.hasPhone && !c.phone) return false
  if (f.favourite && !c.favourite) return false
  return true
}

export const digits = (s: string) => s.replace(/\D/g, "")

export type MatchField = "name" | "email" | "phone" | "city" | "company" | "note"

/** Where the query matches a contact (name first), or null. Phones match on digits ("4567" finds +1 753 456-7890). */
export function matchField(c: Contact, query: string): MatchField | null {
  const q = query.trim().toLowerCase()
  if (!q) return "name"
  if (fullName(c).toLowerCase().includes(q)) return "name"
  if (c.email.toLowerCase().includes(q)) return "email"
  const d = digits(q)
  if (d.length >= 3 && d.length === q.replace(/[\s()+.-]/g, "").length && digits(c.phone).includes(d)) return "phone"
  if (c.city.toLowerCase().includes(q)) return "city"
  if (`${c.company} ${c.jobTitle}`.toLowerCase().includes(q)) return "company"
  if ([c.note, ...c.notes.map((n) => n.text)].some((t) => t.toLowerCase().includes(q))) return "note"
  return null
}

/** The note text around a match, for the row's "Matched in note" line. */
export function noteSnippet(c: Contact, query: string) {
  const q = query.trim().toLowerCase()
  const text = [c.note, ...c.notes.map((n) => n.text)].find((t) => t.toLowerCase().includes(q)) ?? ""
  const i = text.toLowerCase().indexOf(q)
  if (i < 0) return text
  const start = Math.max(0, i - 24)
  return (start > 0 ? "…" : "") + text.slice(start, i + q.length + 48) + (i + q.length + 48 < text.length ? "…" : "")
}

export function filterContacts(contacts: Contact[], f: Filters, now: number) {
  return contacts.filter(
    (c) => inFolder(c, f.folder) && (!f.label || c.labels.includes(f.label)) && matchesRefinements(c, f, now) && matchField(c, f.query) !== null
  )
}

/** How many of the popover's filters are on (the badge on the Filter button). */
export function refinementCount(f: Filters) {
  return (
    (f.status.length ? 1 : 0) + (f.labels.length ? 1 : 0) + (f.city ? 1 : 0) + (f.added !== "any" ? 1 : 0) + (f.hasPhone ? 1 : 0) + (f.favourite ? 1 : 0)
  )
}

export const hasAnyFilter = (f: Filters) => refinementCount(f) > 0 || !!f.query.trim() || !!f.label || f.folder !== "all"

const STATUS_ORDER: Record<Status, number> = { active: 0, prospect: 1, inactive: 2 }
const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true })

export function sortContacts(list: Contact[], sort: Sort) {
  const sign = sort.dir === "asc" ? 1 : -1
  const byName = (a: Contact, b: Contact) => collator.compare(fullName(a), fullName(b))
  const compare: Record<Sort["field"], (a: Contact, b: Contact) => number> = {
    name: (a, b) => sign * byName(a, b),
    // "Ascending" for dates reads as newest first, like every inbox.
    added: (a, b) => sign * (b.addedAt - a.addedAt) || byName(a, b),
    // Contacts without a city go last, whichever way the list runs.
    city: (a, b) => (!a.city !== !b.city ? (a.city ? -1 : 1) : sign * collator.compare(a.city, b.city)) || byName(a, b),
    status: (a, b) => sign * (STATUS_ORDER[a.status] - STATUS_ORDER[b.status]) || byName(a, b),
    email: (a, b) => sign * collator.compare(a.email, b.email),
  }
  return [...list].sort(compare[sort.field])
}

export interface Group {
  key: string
  title: string
  items: Contact[]
}

export const letterOf = (c: Contact) => {
  const ch = (c.firstName || c.lastName).charAt(0).toUpperCase()
  return /[A-Z]/.test(ch) ? ch : "#"
}

const monthTitle = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" })

/** Groups a sorted list: by first letter (name, e-mail), month added, city or status. */
export function groupContacts(list: Contact[], sort: Sort): Group[] {
  const groups: Group[] = []
  const keyOf = (c: Contact): [string, string] => {
    if (sort.field === "added") {
      const d = new Date(c.addedAt)
      return [`${d.getFullYear()}-${d.getMonth()}`, monthTitle.format(d)]
    }
    if (sort.field === "city") return [c.city || "~", c.city || "No city"]
    if (sort.field === "status") return [c.status, STATUS_LABEL[c.status]]
    if (sort.field === "email") {
      const ch = c.email.charAt(0).toUpperCase()
      return [ch, ch]
    }
    const l = letterOf(c)
    return [l, l]
  }
  for (const c of list) {
    const [key, title] = keyOf(c)
    const last = groups[groups.length - 1]
    if (last?.key === key) last.items.push(c)
    else groups.push({ key, title, items: [c] })
  }
  return groups
}

/** Sidebar counts: every folder and label, after the popover's filters (not the search). */
export function sidebarCounts(contacts: Contact[], f: Filters, labels: Label[], now: number) {
  const refined = contacts.filter((c) => matchesRefinements(c, f, now))
  const folders = { all: 0, favourites: 0, spam: 0, blocked: 0 } as Record<Folder, number>
  const byLabel: Record<string, number> = Object.fromEntries(labels.map((l) => [l.id, 0]))
  for (const c of refined) {
    for (const folder of ["all", "favourites", "spam", "blocked"] as Folder[]) if (inFolder(c, folder)) folders[folder]++
    // Labels count the folder you're in (All Contacts outside Spam and Blocked).
    if (inFolder(c, f.folder === "spam" || f.folder === "blocked" ? f.folder : "all"))
      for (const l of c.labels) if (l in byLabel) byLabel[l]++
  }
  return { folders, labels: byLabel }
}

/** "+1 (753) 456-7890" for North American numbers, the international format elsewhere. */
export function formatPhone(e164: string) {
  if (!e164) return ""
  const d = digits(e164)
  if (e164.startsWith("+1") && d.length === 11) return `+1 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7)}`
  return parsePhoneNumberFromString(e164)?.formatInternational() ?? e164
}

export const telHref = (e164: string) => `tel:${e164.replace(/[^\d+]/g, "")}`

const longDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" })
const dateTime = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })
export const formatDate = (ms: number) => longDate.format(ms)
export const formatDateTime = (ms: number) => dateTime.format(ms)

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" })
export function formatRelative(ms: number, now: number) {
  const diff = ms - now
  const abs = Math.abs(diff)
  if (abs < 60_000) return "just now"
  const steps: [number, Intl.RelativeTimeFormatUnit][] = [
    [3_600_000, "minute"],
    [DAY, "hour"],
    [7 * DAY, "day"],
    [30 * DAY, "week"],
    [365 * DAY, "month"],
    [Infinity, "year"],
  ]
  const size: Record<string, number> = { minute: 60_000, hour: 3_600_000, day: DAY, week: 7 * DAY, month: 30 * DAY, year: 365 * DAY }
  const [, unit] = steps.find(([limit]) => abs < limit)!
  return rtf.format(Math.round(diff / size[unit]), unit)
}

/** Splits `text` around every case-insensitive occurrence of `query` (for <mark>). */
export function highlightParts(text: string, query: string): { text: string; hit: boolean }[] {
  const q = query.trim()
  if (!q) return [{ text, hit: false }]
  const parts: { text: string; hit: boolean }[] = []
  const lower = text.toLowerCase()
  const needle = q.toLowerCase()
  let at = 0
  for (let i = lower.indexOf(needle); i >= 0; i = lower.indexOf(needle, at)) {
    if (i > at) parts.push({ text: text.slice(at, i), hit: false })
    parts.push({ text: text.slice(i, i + q.length), hit: true })
    at = i + q.length
  }
  if (at < text.length) parts.push({ text: text.slice(at), hit: false })
  return parts
}

// CSV and vCard ------------------------------------------------------------------------------------------------

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)

export function toCsv(list: Contact[], labels: Label[]) {
  const name = (id: string) => labels.find((l) => l.id === id)?.name ?? id
  const head = ["First name", "Last name", "Email", "Phone", "City", "Company", "Job title", "Labels", "Status", "Favourite", "Added on", "Note"]
  const rows = list.map((c) => [
    c.firstName,
    c.lastName,
    c.email,
    formatPhone(c.phone),
    c.city,
    c.company,
    c.jobTitle,
    c.labels.map(name).join(", "),
    STATUS_LABEL[c.status],
    c.favourite ? "Yes" : "",
    new Date(c.addedAt).toISOString().slice(0, 10),
    c.note,
  ])
  return [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n"
}

const vcfText = (v: string) => v.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1")

export function toVcf(list: Contact[], labels: Label[]) {
  const name = (id: string) => labels.find((l) => l.id === id)?.name ?? id
  return list
    .map((c) =>
      [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:${vcfText(c.lastName)};${vcfText(c.firstName)};;;`,
        `FN:${vcfText(fullName(c))}`,
        c.company && `ORG:${vcfText(c.company)}`,
        c.jobTitle && `TITLE:${vcfText(c.jobTitle)}`,
        c.email && `EMAIL;TYPE=INTERNET:${c.email}`,
        c.phone && `TEL;TYPE=CELL:${c.phone}`,
        c.city && `ADR;TYPE=WORK:;;;${vcfText(c.city)};;;`,
        c.labels.length && `CATEGORIES:${c.labels.map((l) => vcfText(name(l))).join(",")}`,
        c.note && `NOTE:${vcfText(c.note)}`,
        "END:VCARD",
      ]
        .filter(Boolean)
        .join("\r\n")
    )
    .join("\r\n") + "\r\n"
}

/** RFC 4180-ish: quoted cells, doubled quotes, commas and line breaks inside quotes, \r\n or \n rows. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  const src = text.replace(/^\uFEFF/, "")
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"' && cell === "") quoted = true
    else if (ch === ",") {
      row.push(cell.trim())
      cell = ""
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++
      row.push(cell.trim())
      if (row.some((c) => c)) rows.push(row)
      row = []
      cell = ""
    } else cell += ch
  }
  row.push(cell.trim())
  if (row.some((c) => c)) rows.push(row)
  return rows
}

/** Saves text as a file (export, vCard). */
export function downloadText(filename: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** A one-hour invite tomorrow at 10:00 with the contact as attendee: opens in any calendar app. */
export function icsHref(c: Contact, now = Date.now()) {
  const start = new Date(now + DAY)
  start.setHours(10, 0, 0, 0)
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Rapport//Contacts//EN",
    "BEGIN:VEVENT",
    `UID:${c.id}-${start.getTime()}@rapport`,
    `DTSTAMP:${stamp(new Date(now))}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start.getTime() + 3_600_000))}`,
    `SUMMARY:${vcfText(`Meeting with ${fullName(c)}`)}`,
    `ATTENDEE;CN=${vcfText(fullName(c))}:mailto:${c.email}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n")
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`
}

export const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
