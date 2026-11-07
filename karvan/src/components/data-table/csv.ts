import { toLatinDigits } from "@/lib/digits"

/**
 * The DataTable's CSV (DECISIONS P7a.6), loaded only when someone exports. For a spreadsheet first and a person second:
 *   - UTF-8 with a byte-order mark, or Excel reads Persian as mojibake; CRLF line ends and RFC 4180 quoting.
 *   - Headers in the reader's language, as on screen. Money carries its currency in the header ("Total (USD)").
 *   - Values machine-readable: Latin digits, a dot for decimals, no grouping, ISO days (2026-11-07), money in whole units with two decimals.
 *   - A text cell that begins with = + - @ or a tab gets a leading apostrophe, so no cell runs as a formula (OWASP CSV injection).
 */

export type CsvColumn<T> = { header: string; kind: string; currency?: string; value: (row: T) => string | number | null }

const FORMULA = /^[=+\-@\t\r]/

function cellText(value: string | number | null, kind: string): string {
  if (value === null || value === undefined) return ""
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return ""
    if (kind === "money") return (value / 100).toFixed(2)
    if (kind === "progress") return value.toFixed(4)
    return String(value)
  }
  const text = kind === "number" || kind === "money" || kind === "date" ? toLatinDigits(value) : value
  return FORMULA.test(text) ? `'${text}` : text
}

const quote = (text: string) => (/[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text)

export function buildCsv<T>(columns: readonly CsvColumn<T>[], rows: readonly T[]): string {
  const head = columns.map((column) => quote(column.kind === "money" && column.currency ? `${column.header} (${column.currency})` : column.header)).join(",")
  const body = rows.map((row) => columns.map((column) => quote(cellText(column.value(row), column.kind))).join(","))
  return `﻿${[head, ...body].join("\r\n")}\r\n`
}

/** Hands the file to the browser. The name says which table and when: `karvan-bookings-2026-11-07.csv`. */
export function downloadCsv(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
