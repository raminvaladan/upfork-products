"use client"

import { Download, FileSpreadsheet, X } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { FormSheet } from "@/components/kit/form-sheet"
import { Money } from "@/components/kit/money"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatBytes } from "@/features/transactions/receipt-dropzone"
import { useWorkspace } from "@/hooks/use-workspace"
import { categories } from "@/lib/data/categories"
import { today } from "@/lib/data/clock"
import { workspaceDay, type ISODay } from "@/lib/data/dates"
import { dataActions } from "@/lib/data/store"
import { downloadCsv } from "@/lib/csv"
import { formatDate, formatNumber, maskAccount } from "@/lib/format"
import { useAccounts } from "@/lib/queries/accounts"
import { cn } from "@/lib/utils"
import type { CategoryId, Transaction } from "@/types/finance"

type Parsed = { date: ISODay; merchant: string; amount: number; categoryId: CategoryId; note?: string }
type ParseResult = { rows: Parsed[]; problems: string[] }

/** Splits CSV text into rows of fields (quoted fields may hold commas, quotes and line breaks). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let field = ""
  let row: string[] = []
  let quoted = false
  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"'
        index++
      } else if (char === '"') quoted = false
      else field += char
    } else if (char === '"') quoted = true
    else if (char === ",") {
      row.push(field)
      field = ""
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index++
      row.push(field)
      rows.push(row)
      row = []
      field = ""
    } else field += char
  }
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((cells) => cells.some((cell) => cell.trim()))
}

/** "2026-10-26" or "10/26/2026" as an ISO day. */
function parseDay(value: string): ISODay | null {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value)
  const [year, month, day] = iso ? [iso[1], iso[2], iso[3]] : us ? [us[3], us[1].padStart(2, "0"), us[2].padStart(2, "0")] : []
  if (!year) return null
  const date = new Date(`${year}-${month}-${day}T00:00:00Z`)
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== `${year}-${month}-${day}` ? null : `${year}-${month}-${day}`
}

/**
 * Reads a bank export: a header row naming date, merchant (or description), amount (signed: − for money out) and
 * optionally category and note. Unknown categories fall back by sign (Refunds in, Vendor purchases out).
 */
export function readImport(text: string, latest: ISODay): ParseResult {
  const [header, ...lines] = parseCsv(text.replace(/^﻿/, ""))
  if (!header) return { rows: [], problems: ["The file is empty"] }
  const columns = header.map((cell) => cell.trim().toLowerCase())
  const at = (...names: string[]) => columns.findIndex((column) => names.includes(column))
  const date = at("date")
  const merchant = at("merchant", "counterparty", "payee", "description")
  const amount = at("amount")
  const category = at("category")
  const note = at("note", "memo")
  if (date < 0 || merchant < 0 || amount < 0) return { rows: [], problems: ["The header needs date, merchant and amount columns"] }
  const rows: Parsed[] = []
  const problems: string[] = []
  lines.forEach((cells, index) => {
    const line = index + 2
    const day = parseDay((cells[date] ?? "").trim())
    const value = Number((cells[amount] ?? "").replace(/[^0-9.\-−]/g, "").replace("−", "-"))
    const name = (cells[merchant] ?? "").trim()
    if (!day) return void problems.push(`Line ${line}: the date isn't a day (use 2026-10-26)`)
    if (day > latest) return void problems.push(`Line ${line}: the date is after today`)
    if (!name) return void problems.push(`Line ${line}: no merchant`)
    if (!Number.isFinite(value) || value === 0) return void problems.push(`Line ${line}: the amount isn't a number`)
    const wanted = (cells[category] ?? "").trim().toLowerCase()
    const group = value > 0 ? "income" : "expense"
    const match = categories.find((candidate) => candidate.group === group && (candidate.name.toLowerCase() === wanted || candidate.id === wanted))
    rows.push({ date: day, merchant: name, amount: Math.round(value * 100) / 100, categoryId: match?.id ?? (value > 0 ? "refunds" : "vendor-purchases"), note: (cells[note] ?? "").trim() || undefined })
  })
  return { rows, problems }
}

const template = [
  ["date", "merchant", "amount", "category", "note"],
  ["2026-10-20", "Halvorsen Supply", "-412.50", "Vendor purchases", "Packaging order"],
  ["2026-10-21", "Kestrel Robotics", "1250.00", "Advisory services", ""],
]

/**
 * Import CSV (§12.4 header action): pick the account the rows belong to, drop a bank export, check the preview, and
 * book the rows — tagged "imported", with Undo.
 */
export function ImportSheet({ open, onOpenChange, onImported }: { open: boolean; onOpenChange: (open: boolean) => void; onImported?: (rows: Transaction[]) => void }) {
  const { entityId } = useWorkspace()
  const accounts = useAccounts()
  const latest = workspaceDay(today())
  const input = React.useRef<HTMLInputElement>(null)
  const [accountId, setAccountId] = React.useState("")
  const [file, setFile] = React.useState<{ name: string; size: number; result: ParseResult } | null>(null)
  const [over, setOver] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setFile(null)
      setError(null)
      setAccountId(accounts.data?.accounts.find((account) => account.primary)?.id ?? "")
    }
  }

  async function take(next: File | undefined) {
    if (!next) return
    if (!/\.csv$/i.test(next.name) && next.type !== "text/csv") return setError("Choose a .csv file")
    setError(null)
    setFile({ name: next.name, size: next.size, result: readImport(await next.text(), latest) })
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!accountId) return setError("Choose the account these rows belong to")
    if (!file) return setError("Choose a CSV file")
    if (!file.result.rows.length) return setError("No row in this file can be imported")
    const account = accounts.data?.accounts.find((candidate) => candidate.id === accountId)
    const added = file.result.rows.map((row) =>
      dataActions.addTransaction(entityId, { ...row, accountId, method: account?.group === "wallet" ? "Wallet" : "Bank transfer", tags: ["imported"] }),
    )
    onOpenChange(false)
    onImported?.(added)
    toast(`${formatNumber(added.length)} ${added.length === 1 ? "transaction" : "transactions"} imported`, {
      description: `Into ${account?.name ?? "the account"}`,
      action: { label: "Undo", onClick: () => dataActions.removeTransactions(entityId, added.map((row) => row.id)) },
    })
  }

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="Import CSV" description="Add transactions from a bank or card export." formId="import-transactions" submitLabel={file?.result.rows.length ? `Import ${formatNumber(file.result.rows.length)}` : "Import"}>
      <form id="import-transactions" onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="import-account">Account</Label>
          <Select value={accountId} onValueChange={setAccountId}>
            <SelectTrigger id="import-account" className="w-full">
              <SelectValue placeholder="Choose an account" />
            </SelectTrigger>
            <SelectContent>
              {accounts.data?.accounts
                .filter((account) => account.status === "active")
                .map((account) => (
                  <SelectItem key={account.id} value={account.id}>
                    {account.name} <span className="font-mono text-caption text-muted-foreground">{account.group === "bank" ? maskAccount(account.number) : ""}</span>
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="import-file">File</Label>
            <Button type="button" variant="link" size="sm" className="h-auto px-0" onClick={() => downloadCsv("transactions-template.csv", template[0], template.slice(1))}>
              <Download strokeWidth={1.75} />
              Template
            </Button>
          </div>
          {file ? (
            <div className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5">
              <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <FileSpreadsheet strokeWidth={1.75} className="size-4" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-body-strong">{file.name}</span>
                <span className="text-caption text-muted-foreground">
                  {formatBytes(file.size)} · {formatNumber(file.result.rows.length)} ready
                  {file.result.problems.length > 0 && ` · ${formatNumber(file.result.problems.length)} skipped`}
                </span>
              </span>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${file.name}`} onClick={() => setFile(null)}>
                <X strokeWidth={1.75} />
              </Button>
            </div>
          ) : (
            <button
              id="import-file"
              type="button"
              onClick={() => input.current?.click()}
              onDragOver={(event) => {
                event.preventDefault()
                setOver(true)
              }}
              onDragLeave={() => setOver(false)}
              onDrop={(event) => {
                event.preventDefault()
                setOver(false)
                void take(event.dataTransfer.files[0])
              }}
              className={cn(
                "flex w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed bg-card px-4 py-8 text-center transition-colors duration-(--dur-fast) hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                over && "border-primary bg-primary-soft/40",
              )}
            >
              <FileSpreadsheet aria-hidden strokeWidth={1.75} className="size-5 text-muted-foreground" />
              <span className="text-body-strong">Drop a CSV file or choose one</span>
              <span className="text-caption text-muted-foreground">Columns: date, merchant, amount (− for money out), category, note</span>
            </button>
          )}
          <input
            ref={input}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              void take(event.target.files?.[0])
              event.target.value = ""
            }}
          />
          {error && <p className="text-caption text-negative-text">{error}</p>}
        </div>

        {file && file.result.rows.length > 0 && (
          <div className="flex flex-col gap-1">
            <span className="text-caption text-muted-foreground">Preview</span>
            <ul className="flex flex-col divide-y rounded-lg border bg-card px-3">
              {file.result.rows.slice(0, 5).map((row, index) => (
                <li key={index} className="flex items-baseline gap-3 py-2 text-small">
                  <span className="w-14 shrink-0 text-muted-foreground tabular-nums">{formatDate(row.date, "short")}</span>
                  <span className="min-w-0 flex-1 truncate">{row.merchant}</span>
                  <Money value={row.amount} sign tone={row.amount > 0 ? "positive" : "default"} />
                </li>
              ))}
            </ul>
            {file.result.rows.length > 5 && <span className="text-caption text-muted-foreground">and {formatNumber(file.result.rows.length - 5)} more</span>}
          </div>
        )}
        {file && file.result.problems.length > 0 && (
          <div className="flex flex-col gap-1 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2.5 text-small text-warning-text">
            <span className="font-medium">Skipped</span>
            <ul className="flex flex-col gap-0.5">
              {file.result.problems.slice(0, 4).map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </div>
        )}
      </form>
    </FormSheet>
  )
}
