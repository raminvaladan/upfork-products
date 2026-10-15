import type { Attachment, FileKind } from "./types"

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

function startOfDay(ts: number) {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Whole calendar days between two timestamps (0 = same day). */
export function dayDiff(a: number, b: number) {
  return Math.round((startOfDay(a) - startOfDay(b)) / DAY)
}

export function isSameDay(a: number, b: number) {
  return startOfDay(a) === startOfDay(b)
}

export function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
}

/** Conversation list dates: the time today, "Yesterday", the weekday within 7 days, then "Jun 6". */
export function formatListDate(ts: number, now = Date.now()) {
  const diff = dayDiff(now, ts)
  if (diff <= 0) return formatTime(ts)
  if (diff === 1) return "Yesterday"
  if (diff < 7) return new Date(ts).toLocaleDateString("en-US", { weekday: "short" })
  const sameYear = new Date(ts).getFullYear() === new Date(now).getFullYear()
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  })
}

/** Date separators and sticky chips: "Today", "Yesterday", "Monday", then "Jun 5". */
export function formatDayLabel(ts: number, now = Date.now()) {
  const diff = dayDiff(now, ts)
  if (diff <= 0) return "Today"
  if (diff === 1) return "Yesterday"
  if (diff < 7) return new Date(ts).toLocaleDateString("en-US", { weekday: "long" })
  const sameYear = new Date(ts).getFullYear() === new Date(now).getFullYear()
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  })
}

/** "Thursday, June 11, 2026 at 4:12 PM" for timestamp tooltips. */
export function formatFullDate(ts: number) {
  const d = new Date(ts)
  const date = d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })
  return `${date} at ${formatTime(ts)}`
}

/** "last seen just now", "last seen 2h ago", "last seen yesterday", "last seen Jun 6". */
export function formatLastSeen(ts: number, now = Date.now()) {
  const ago = now - ts
  if (ago < MINUTE) return "last seen just now"
  if (ago < HOUR) return `last seen ${Math.floor(ago / MINUTE)}m ago`
  if (ago < 12 * HOUR || dayDiff(now, ts) === 0) return `last seen ${Math.floor(ago / HOUR)}h ago`
  if (dayDiff(now, ts) === 1) return "last seen yesterday"
  return `last seen ${new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  const mb = bytes / (1024 * 1024)
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`
}

export function formatDuration(seconds: number) {
  const s = Math.max(0, Math.round(seconds))
  const m = Math.floor(s / 60)
  const h = Math.floor(m / 60)
  const mm = String(m % 60).padStart(h ? 2 : 1, "0")
  const ss = String(s % 60).padStart(2, "0")
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

export function formatBadge(count: number) {
  return count > 99 ? "99+" : String(count)
}

export function fileKind(a: Pick<Attachment, "name" | "mime" | "kind">): FileKind {
  if (a.kind === "image") return "img"
  if (a.kind === "voice") return "audio"
  const ext = a.name.split(".").pop()?.toLowerCase() ?? ""
  if (ext === "pdf") return "pdf"
  if (["doc", "docx", "rtf", "odt", "pages"].includes(ext)) return "doc"
  if (["xls", "xlsx", "csv", "numbers", "ods"].includes(ext)) return "sheet"
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) return "zip"
  if (["png", "jpg", "jpeg", "gif", "webp", "svg", "avif"].includes(ext) || a.mime?.startsWith("image/")) return "img"
  if (["txt", "md", "log"].includes(ext)) return "txt"
  return "file"
}

export const FILE_KIND_LABEL: Record<FileKind, string> = {
  pdf: "PDF",
  doc: "DOC",
  sheet: "XLS",
  zip: "ZIP",
  img: "IMG",
  txt: "TXT",
  audio: "AUD",
  file: "FILE",
}

/** Strips markdown to one plain line, for list previews, quotes and toasts. */
export function plainText(markdown: string) {
  return markdown
    .replace(/```[a-z]*\n?([\s\S]*?)```/gi, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/(^|[^\w*])\*([^*\n]+)\*/g, "$1$2")
    .replace(/(^|[^\w_])_([^_\n]+)_/g, "$1$2")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim()
}

/** Markdown squeezed onto one line for previews: code fences and list markers go, inline marks stay. */
export function oneLine(markdown: string) {
  return markdown
    .replace(/```[a-z+-]*\n?([\s\S]*?)```/gi, "$1")
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim()
}
