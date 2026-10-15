/**
 * Markdown formatting helpers for the composer's textarea: which marks wrap the caret, and edits that keep the
 * browser's own undo history (insertText through execCommand, with setRangeText as the fallback).
 */

export type Mark = "bold" | "italic" | "strike" | "code"

export const MARKERS: Record<Mark, string> = {
  bold: "**",
  italic: "_",
  strike: "~~",
  code: "`",
}

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function lineBounds(value: string, pos: number) {
  const start = value.lastIndexOf("\n", pos - 1) + 1
  const nl = value.indexOf("\n", pos)
  return { start, end: nl === -1 ? value.length : nl }
}

/** The marked span around [start, end] on its line, if any: [open marker index, close marker index]. */
export function findSpan(value: string, start: number, end: number, mark: Mark): [number, number] | null {
  const m = MARKERS[mark]
  const line = lineBounds(value, start)
  if (end > line.end) return null
  const text = value.slice(line.start, line.end)
  const inner = mark === "bold" ? "(?:(?!\\*\\*).)+?" : mark === "strike" ? "(?:(?!~~).)+?" : `[^${escape(m)}]+?`
  const re = new RegExp(`${escape(m)}(${inner})${escape(m)}`, "g")
  for (const match of text.matchAll(re)) {
    const open = line.start + (match.index ?? 0)
    const close = open + match[0].length - m.length
    if (mark === "italic" && (value[open - 1] === "_" || value[close + 1] === "_")) continue
    if (start >= open + m.length && end <= close) return [open, close]
    if (start >= open && end <= close + m.length && start !== end) return [open, close]
  }
  return null
}

export function activeMarks(value: string, start: number, end: number) {
  const marks = new Set<Mark | "list">()
  for (const mark of Object.keys(MARKERS) as Mark[]) if (findSpan(value, start, end, mark)) marks.add(mark)
  const line = lineBounds(value, start)
  if (/^\s*[-*]\s/.test(value.slice(line.start, line.end))) marks.add("list")
  return marks
}

/** Replaces [start, end] with `text` and selects [selStart, selEnd] (relative to `start`). */
export function replaceRange(
  el: HTMLTextAreaElement,
  start: number,
  end: number,
  text: string,
  selStart = text.length,
  selEnd = selStart
) {
  el.focus()
  el.setSelectionRange(start, end)
  let ok = false
  try {
    ok = document.execCommand("insertText", false, text)
  } catch {
    ok = false
  }
  if (!ok || el.value.slice(start, start + text.length) !== text) {
    el.setRangeText(text, start, end, "end")
    el.dispatchEvent(new Event("input", { bubbles: true }))
  }
  el.setSelectionRange(start + selStart, start + selEnd)
}

export function toggleMark(el: HTMLTextAreaElement, mark: Mark) {
  const { value, selectionStart: s, selectionEnd: e } = el
  const m = MARKERS[mark]
  const span = findSpan(value, s, e, mark)
  if (span) {
    const [open, close] = span
    const inner = value.slice(open + m.length, close)
    replaceRange(el, open, close + m.length, inner, Math.max(0, s - open - m.length), Math.max(0, e - open - m.length))
    return
  }
  const selected = value.slice(s, e)
  // Keep surrounding spaces outside the marks ("**word** " not "**word **").
  const lead = selected.match(/^\s*/)?.[0] ?? ""
  const trail = selected.match(/\s*$/)?.[0] ?? ""
  const core = selected.slice(lead.length, selected.length - trail.length)
  const text = `${lead}${m}${core}${m}${trail}`
  if (!core) replaceRange(el, s, e, `${m}${m}`, m.length, m.length)
  else replaceRange(el, s, e, text, lead.length + m.length, lead.length + m.length + core.length)
}

export function toggleList(el: HTMLTextAreaElement) {
  const { value, selectionStart: s, selectionEnd: e } = el
  const from = value.lastIndexOf("\n", s - 1) + 1
  const nl = value.indexOf("\n", e)
  const to = nl === -1 ? value.length : nl
  const lines = value.slice(from, to).split("\n")
  const all = lines.every((l) => /^\s*[-*]\s/.test(l))
  const next = lines.map((l) => (all ? l.replace(/^(\s*)[-*]\s/, "$1") : `- ${l}`)).join("\n")
  replaceRange(el, from, to, next, next.length, next.length)
}

