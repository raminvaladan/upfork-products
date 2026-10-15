import type { AttachmentKind } from "./types"

const DAY = 86_400_000

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

/** Whole calendar days between two dates (0 = same day, 1 = yesterday). */
export function daysBetween(date: Date, now: Date): number {
  return Math.round((startOfDay(now) - startOfDay(date)) / DAY)
}

/** "Just now", "12 minutes ago", "2 hours ago", "Yesterday", "Oct 12", "Oct 12, 2025". */
export function relativeTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  const diff = now.getTime() - date.getTime()
  const days = daysBetween(date, now)
  if (days <= 0) {
    if (diff < 60_000) return "Just now"
    const minutes = Math.floor(diff / 60_000)
    if (minutes < 60) return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`
    const hours = Math.floor(minutes / 60)
    return `${hours} ${hours === 1 ? "hour" : "hours"} ago`
  }
  if (days === 1) return "Yesterday"
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  })
}

/** "Wednesday, October 15, 2026 at 9:14 AM" for tooltips. */
export function fullDate(iso: string): string {
  const date = new Date(iso)
  return `${date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })} at ${shortTime(iso)}`
}

/** "Oct 13, 9:14 AM" in message headers. */
export function messageDate(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  const days = daysBetween(date, now)
  if (days <= 0) return `Today, ${shortTime(iso)}`
  if (days === 1) return `Yesterday, ${shortTime(iso)}`
  return `${date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  })}, ${shortTime(iso)}`
}

export function shortTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
}

export type DateGroup = "Today" | "Yesterday" | "This week" | "Earlier"

export function dateGroup(iso: string, now: Date = new Date()): DateGroup {
  const days = daysBetween(new Date(iso), now)
  if (days <= 0) return "Today"
  if (days === 1) return "Yesterday"
  if (days < 7) return "This week"
  return "Earlier"
}

export function fileSize(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`
  if (bytes < 1_000_000) return `${Math.round(bytes / 1000)} KB`
  return `${(bytes / 1_000_000).toFixed(1)} MB`
}

export function attachmentKind(name: string, type = ""): AttachmentKind {
  const ext = name.split(".").pop()?.toLowerCase() ?? ""
  if (type.startsWith("image/") || ["png", "jpg", "jpeg", "gif", "webp", "avif", "svg"].includes(ext)) return "image"
  if (ext === "pdf" || type === "application/pdf") return "pdf"
  if (["doc", "docx", "txt", "md", "rtf", "pages"].includes(ext)) return "doc"
  if (["xls", "xlsx", "csv", "numbers"].includes(ext)) return "sheet"
  if (["ppt", "pptx", "key"].includes(ext)) return "slides"
  if (["zip", "rar", "7z", "gz", "tar"].includes(ext)) return "archive"
  return "other"
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const EMAIL = /^[^\s@<>(),;:"[\]]+@[^\s@<>(),;:"[\]]+\.[^\s@<>(),;:"[\]]{2,}$/

export function isEmail(value: string): boolean {
  return EMAIL.test(value.trim())
}

/** Plain text from editor HTML, for previews and search. */
export function htmlToText(html: string): string {
  return html
    .replace(/<\/(p|li|h[1-6]|blockquote)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

/** The first line of real text in a message: quoted lines and blank lines skipped. */
export function snippet(text: string): string {
  return text
    .split("\n")
    .filter((line) => line.trim() && !line.trimStart().startsWith(">"))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
}
