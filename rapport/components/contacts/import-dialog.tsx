"use client"

import * as React from "react"
import { parsePhoneNumberFromString } from "libphonenumber-js"
import { ArrowLeftIcon, CheckCircle2Icon, FileSpreadsheetIcon, UploadIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { commands } from "./commands"
import { SAMPLE_CSV } from "./data"
import { parseCsv, slug } from "./logic"
import { book, clock, newId, useContacts } from "./store"
import type { Contact, Status } from "./types"

type Target = "skip" | "fullName" | "firstName" | "lastName" | "email" | "phone" | "city" | "company" | "jobTitle" | "labels" | "status" | "note"

const TARGETS: { value: Target; label: string; match: RegExp }[] = [
  { value: "skip", label: "Don't import", match: /^$/ },
  { value: "fullName", label: "Full name", match: /^(full ?name|name|contact)$/i },
  { value: "firstName", label: "First name", match: /^(first|first ?name|given ?name)$/i },
  { value: "lastName", label: "Last name", match: /^(last|last ?name|surname|family ?name)$/i },
  { value: "email", label: "Email", match: /e-?mail/i },
  { value: "phone", label: "Phone", match: /phone|mobile|tel/i },
  { value: "city", label: "City", match: /city|town|location/i },
  { value: "company", label: "Company", match: /company|organi[sz]ation|org/i },
  { value: "jobTitle", label: "Job title", match: /title|role|position/i },
  { value: "labels", label: "Labels", match: /label|tag|categor/i },
  { value: "status", label: "Status", match: /status/i },
  { value: "note", label: "Note", match: /note|comment/i },
]

const guess = (header: string): Target => TARGETS.find((t) => t.value !== "skip" && t.match.test(header.trim()))?.value ?? "skip"

interface Plan {
  fresh: Contact[]
  duplicates: number
  invalid: number
}

function plan(rows: string[][], mapping: Target[], existing: Contact[], labelIds: Map<string, string>): Plan {
  const seen = new Set(existing.map((c) => c.email.toLowerCase()))
  const fresh: Contact[] = []
  let duplicates = 0
  let invalid = 0
  const now = clock()
  for (const row of rows) {
    const get = (t: Target) => {
      const i = mapping.indexOf(t)
      return i >= 0 ? (row[i] ?? "").trim() : ""
    }
    let first = get("firstName")
    let last = get("lastName")
    if (!first && !last && get("fullName")) {
      const parts = get("fullName").split(/\s+/)
      first = parts[0] ?? ""
      last = parts.slice(1).join(" ")
    }
    const email = get("email").toLowerCase()
    if (!first || !/\S+@\S+\.\S+/.test(email)) {
      invalid++
      continue
    }
    if (seen.has(email)) {
      duplicates++
      continue
    }
    seen.add(email)
    const phone = get("phone") ? (parsePhoneNumberFromString(get("phone"), "US")?.number ?? "") : ""
    const status = (["active", "inactive", "prospect"] as Status[]).find((s) => s === get("status").toLowerCase()) ?? "prospect"
    const labels = get("labels")
      .split(/[,;|]/)
      .map((l) => labelIds.get(l.trim().toLowerCase()))
      .filter((l): l is string => !!l)
    const note = get("note")
    const id = `${slug(`${first} ${last}`) || "contact"}-${newId("imp")}`
    fresh.push({
      id,
      firstName: first,
      lastName: last,
      email,
      phone,
      city: get("city"),
      company: get("company"),
      jobTitle: get("jobTitle"),
      avatar: "",
      labels: [...new Set(labels)],
      status,
      favourite: false,
      place: "contacts",
      addedAt: now,
      note,
      notes: note ? [{ id: newId("note"), text: note, at: now, author: "me" }] : [],
      activity: [{ id: newId("act"), kind: "created", text: "Imported from CSV", at: now, actor: "me" }],
    })
  }
  return { fresh, duplicates, invalid }
}

/** Import CSV: drop a file (or try the sample), map its columns, review, import (with Undo). All in the browser. */
export function ImportDialog() {
  const open = useContacts((s) => s.importOpen)
  const contacts = useContacts((s) => s.contacts)
  const labels = useContacts((s) => s.labels)
  const [step, setStep] = React.useState<"upload" | "map" | "review">("upload")
  const [file, setFile] = React.useState<{ name: string; header: string[]; rows: string[][] } | null>(null)
  const [mapping, setMapping] = React.useState<Target[]>([])
  const [over, setOver] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const labelIds = React.useMemo(() => new Map(labels.map((l) => [l.name.toLowerCase(), l.id])), [labels])
  const result = React.useMemo(() => (file ? plan(file.rows, mapping, contacts, labelIds) : null), [file, mapping, contacts, labelIds])

  const reset = () => {
    setStep("upload")
    setFile(null)
    setMapping([])
  }
  const close = () => {
    book.ui({ importOpen: false })
    setTimeout(reset, 200)
  }
  const load = (name: string, text: string) => {
    const [header, ...rows] = parseCsv(text)
    if (!header?.length || !rows.length) return toast.error("That file has no rows to import")
    setFile({ name, header, rows })
    setMapping(header.map(guess))
    setStep("map")
  }
  const read = (f: File | undefined) => {
    if (!f) return
    if (!/\.csv$/i.test(f.name) && f.type !== "text/csv") return toast.error("Choose a .csv file")
    f.text().then((t) => load(f.name, t))
  }
  const mapped = mapping.includes("email") && (mapping.includes("fullName") || mapping.includes("firstName"))

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="gap-5 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import contacts</DialogTitle>
          <DialogDescription>
            {step === "upload" && "A CSV file with a header row. Nothing leaves your browser."}
            {step === "map" && "Match each column to a field. The first 5 rows are shown."}
            {step === "review" && "Check the numbers, then import. You can undo right after."}
          </DialogDescription>
        </DialogHeader>
        <ol className="flex items-center gap-2 text-xs" aria-label="Steps">
          {(["upload", "map", "review"] as const).map((s, i) => (
            <li key={s} className={cn("flex items-center gap-2", step === s ? "font-semibold text-foreground" : "text-muted-foreground")} aria-current={step === s ? "step" : undefined}>
              <span className={cn("flex size-5 items-center justify-center rounded-full border font-mono text-[10px]", step === s && "border-foreground bg-foreground text-background")}>{i + 1}</span>
              {["Upload", "Map columns", "Review"][i]}
              {i < 2 && <span aria-hidden className="h-px w-6 bg-border" />}
            </li>
          ))}
        </ol>

        {step === "upload" && (
          <div className="grid gap-3">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setOver(true)
              }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => {
                e.preventDefault()
                setOver(false)
                read(e.dataTransfer.files[0])
              }}
              className={cn(
                "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-muted/40 px-6 py-10 text-center transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                over && "border-foreground bg-muted"
              )}
            >
              <span className="flex size-10 items-center justify-center rounded-full border bg-background text-muted-foreground">
                <UploadIcon className="size-4" />
              </span>
              <span className="text-sm font-medium">Drop a CSV file here, or click to choose</span>
              <span className="text-xs text-muted-foreground">Columns like Name, Email, Phone, City, Company, Labels</span>
            </button>
            <input ref={inputRef} type="file" accept=".csv,text/csv" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => (read(e.target.files?.[0]), (e.target.value = ""))} />
            <Button variant="link" className="justify-self-center" onClick={() => load("sample-contacts.csv", SAMPLE_CSV)}>
              <FileSpreadsheetIcon />
              Try it with a sample file
            </Button>
          </div>
        )}

        {step === "map" && file && (
          <div className="grid min-w-0 gap-2">
            <p className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{file.name}</span> · {file.rows.length} rows
            </p>
            <div className="max-w-full overflow-x-auto rounded-lg border [scrollbar-width:thin]">
              <table className="w-max min-w-full text-xs">
                <thead>
                  <tr className="border-b bg-muted/40">
                    {file.header.map((h, i) => (
                      <th key={i} scope="col" className="min-w-36 p-2 text-left align-top font-normal">
                        <span className="mb-1.5 block truncate font-mono text-[11px] text-muted-foreground">{h}</span>
                        <Select
                          value={mapping[i]}
                          onValueChange={(v) => setMapping((m) => m.map((x, j) => (j === i ? (v as Target) : x === v && v !== "skip" ? "skip" : x)))}
                          items={TARGETS.map((t) => ({ value: t.value, label: t.label }))}
                        >
                          <SelectTrigger size="sm" aria-label={`Field for column ${h}`} className={cn("w-full", mapping[i] === "skip" && "text-muted-foreground")}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {TARGETS.map((t) => (
                              <SelectItem key={t.value} value={t.value}>
                                {t.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {file.rows.slice(0, 5).map((r, i) => (
                    <tr key={i} className="border-b last:border-0">
                      {file.header.map((_, j) => (
                        <td key={j} className={cn("max-w-48 truncate p-2", mapping[j] === "skip" && "text-muted-foreground/60")}>
                          {r[j]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!mapped && <p className="text-xs text-destructive">Map an Email column and a name column (full or first name) to continue.</p>}
          </div>
        )}

        {step === "review" && result && (
          <div className="grid gap-3">
            <div className="flex items-center gap-3 rounded-lg border bg-muted/40 px-4 py-3">
              <CheckCircle2Icon className="size-5 shrink-0" />
              <p className="text-sm">
                <span className="font-semibold">{result.fresh.length} new</span>
                {result.duplicates > 0 && `, ${result.duplicates} ${result.duplicates === 1 ? "duplicate" : "duplicates"} skipped`}
                {result.invalid > 0 && `, ${result.invalid} without a name or email skipped`}
              </p>
            </div>
            {result.fresh.length > 0 && (
              <p className="text-[13px] text-muted-foreground">
                {result.fresh
                  .slice(0, 6)
                  .map((c) => `${c.firstName} ${c.lastName}`.trim())
                  .join(", ")}
                {result.fresh.length > 6 && ` and ${result.fresh.length - 6} more`}. Imported contacts start as Prospect unless the file says otherwise.
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          {step !== "upload" && (
            <Button variant="ghost" className="sm:mr-auto" onClick={() => setStep(step === "review" ? "map" : "upload")}>
              <ArrowLeftIcon />
              Back
            </Button>
          )}
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          {step === "map" && (
            <Button disabled={!mapped} onClick={() => setStep("review")}>
              Continue
            </Button>
          )}
          {step === "review" && (
            <Button
              disabled={!result?.fresh.length}
              onClick={() => {
                commands.importMany(result!.fresh)
                close()
              }}
            >
              Import {result?.fresh.length ?? 0} {result?.fresh.length === 1 ? "contact" : "contacts"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
