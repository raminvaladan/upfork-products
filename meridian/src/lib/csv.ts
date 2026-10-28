/**
 * CSV export shared by the chart kit ("Download CSV") and the DataTable ("Export CSV"): RFC 4180 quoting, a UTF-8
 * byte-order mark so spreadsheet apps read accents and the minus sign, plain numbers (no currency symbols or grouping)
 * so the figures stay numbers.
 */

export type CsvValue = string | number | boolean | null | undefined

const quote = (value: CsvValue) => {
  if (value === null || value === undefined) return ""
  const text = typeof value === "number" ? (Number.isFinite(value) ? String(value) : "") : String(value)
  return /[",\r\n]/.test(text) || /^\s|\s$/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export function toCsv(header: string[], rows: CsvValue[][]) {
  return [header, ...rows].map((row) => row.map(quote).join(",")).join("\r\n")
}

/** A file name from a title: "Revenue by stream" → "revenue-by-stream-2026-10-28.csv". */
export function csvFileName(title: string, day: string) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
  return `${slug || "export"}-${day}.csv`
}

export function downloadFile(name: string, content: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement("a")
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Revoke after the browser has started the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadCsv(name: string, header: string[], rows: CsvValue[][]) {
  downloadFile(name, `﻿${toCsv(header, rows)}`, "text/csv;charset=utf-8")
}
