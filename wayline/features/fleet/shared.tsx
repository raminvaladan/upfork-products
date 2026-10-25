"use client"

import { useRef, useState } from "react"
import { CalendarDays, FileUp, RefreshCw, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Field } from "@/components/system/form-page"
import { StatusBadge } from "@/components/system/status-badge"
import { InlineAlert } from "@/components/system/states"
import { useFormat, type Formatter } from "@/lib/format"
import { useSettings } from "@/lib/settings"
import { DOC_LABEL } from "@/lib/data/selectors/ops"
import { docStatus } from "@/lib/domain/thresholds"
import { DAY, HOUR, atLocal, dayStart, zoned } from "@/lib/data/time"
import type { ComplianceDocument, Fuel } from "@/lib/domain/types"
import type { HealthFactor } from "@/lib/data/selectors/fleet"
import { cn } from "@/lib/utils"

// ── Dates in the network's time zone ───────────────────────────────────────────────────────────────────────
/** A calendar date (year, month, day) for `ms` in the org time zone, as a local JS Date for the picker. */
export function pickerDate(ms: number, tz: string): Date {
  const z = zoned(ms, tz)
  return new Date(z.year, z.month - 1, z.day)
}

/** A picked calendar date at `minutes` after local midnight, in the org time zone. */
export function fromPicker(d: Date, tz: string, minutes = 17 * 60): number {
  const noon = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12)
  return atLocal(dayStart(noon, tz), minutes, tz)
}

/** A date button that opens the calendar; values are epoch ms in the org time zone. */
export function DateField({
  id,
  value,
  onChange,
  minutes = 17 * 60,
  min,
  max,
  invalid,
  placeholder = "Pick a date",
  className,
}: {
  id: string
  value: number | null
  onChange: (ms: number) => void
  /** Time of day the stored value lands on (documents expire at 17:00). */
  minutes?: number
  min?: number
  max?: number
  invalid?: boolean
  placeholder?: string
  className?: string
}) {
  const f = useFormat()
  const tz = useSettings((s) => s.timeZone)
  const [open, setOpen] = useState(false)
  const selected = value !== null ? pickerDate(value, tz) : undefined
  const disabled = [...(min !== undefined ? [{ before: pickerDate(min, tz) }] : []), ...(max !== undefined ? [{ after: pickerDate(max, tz) }] : [])]
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          aria-invalid={invalid || undefined}
          className={cn("h-9 w-full justify-start gap-2 rounded-[10px] px-3 font-normal", !value && "text-muted-foreground", invalid && "border-critical-line", className)}
        >
          <CalendarDays className="size-4 text-muted-foreground" />
          <span className={cn(value !== null && "num")}>{value !== null ? f.date(value) : placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          disabled={disabled.length ? disabled : undefined}
          onSelect={(d) => {
            if (!d) return
            onChange(fromPicker(d, tz, minutes))
            setOpen(false)
          }}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  )
}

/** A number input with its unit shown inside the field (end side). */
export function UnitInput({ id, value, onChange, unit, invalid, disabled, placeholder, decimals = true }: { id: string; value: string; onChange: (v: string) => void; unit: string; invalid?: boolean; disabled?: boolean; placeholder?: string; decimals?: boolean }) {
  return (
    <div className="relative">
      <Input
        id={id}
        inputMode={decimals ? "decimal" : "numeric"}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.replace(decimals ? /[^\d.-]/g : /[^\d-]/g, ""))}
        aria-invalid={invalid || undefined}
        className="num pe-14"
        autoComplete="off"
      />
      <span className="num pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-[12px] text-muted-foreground">{unit}</span>
    </div>
  )
}

/** "HH:MM" for minutes after midnight, and back. */
export const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
export const fromHhmm = (s: string) => {
  const [h, m] = s.split(":").map(Number)
  return (h || 0) * 60 + (m || 0)
}

/** "Expires in 6 days" / "Expired 9 days ago" / the date for documents far out. */
export function expiryText(f: Formatter, expiresAt: number, now: number) {
  const days = Math.ceil((expiresAt - now) / DAY)
  if (expiresAt <= now) {
    const ago = Math.max(1, Math.round((now - expiresAt) / DAY))
    return now - expiresAt < DAY ? `Expired ${f.relative(expiresAt, now)}` : `Expired ${ago} day${ago === 1 ? "" : "s"} ago`
  }
  if (days <= 1) return `Expires ${f.when(expiresAt, now).toLowerCase()}`
  if (days <= 60) return `Expires in ${days} days`
  return `Valid to ${f.date(expiresAt)}`
}

export const FUEL_NAME: Record<Fuel, string> = { Diesel: "Diesel", Gasoline: "Gasoline", CNG: "CNG", Electric: "Electric" }

/** One line of text per health factor, formatted with the org's units. */
export function healthFactorText(f: Formatter, x: HealthFactor): string {
  switch (x.kind) {
    case "doc_expired":
      return `${DOC_LABEL[x.doc.kind]} expired`
    case "doc_expiring":
      return `${DOC_LABEL[x.doc.kind]} expires in ${x.days} day${x.days === 1 ? "" : "s"}`
    case "service_overdue":
      return `Service overdue by ${x.days} day${x.days === 1 ? "" : "s"}`
    case "workshop":
      return `In the workshop — ${x.record.title.toLowerCase()}`
    case "out_of_service":
      return `Out of service — ${x.reason.toLowerCase()}`
    case "age":
      return `${x.years} year${x.years === 1 ? "" : "s"} old`
    case "mileage":
      return `${f.distance(x.km * 1000, 0)} on the odometer`
  }
}

// ── Compliance documents ───────────────────────────────────────────────────────────────────────────────────
/** A compliance document row: kind, number, expiry and status, with a Replace action. */
export function DocItem({ doc, now, onReplace, disabled, disabledReason }: { doc: ComplianceDocument; now: number; onReplace?: () => void; disabled?: boolean; disabledReason?: string }) {
  const f = useFormat()
  const st = docStatus(doc.expiresAt, now)
  return (
    <li className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[12px] border p-3", st === "expired" ? "border-critical-line/35 bg-critical-bg" : st === "expiring" ? "border-warning-line/35" : "")}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[13.5px] font-semibold">{DOC_LABEL[doc.kind]}</p>
          <StatusBadge vocab="doc" status={st} />
        </div>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">
          <span className="num">{doc.number}</span> · <span className={cn(st === "expired" && "font-medium text-critical-fg", st === "expiring" && "font-medium text-warning-fg")}>{expiryText(f, doc.expiresAt, now)}</span>
        </p>
      </div>
      {onReplace && (
        <Button size="sm" variant={st === "valid" ? "ghost" : "outline"} onClick={onReplace} disabled={disabled} title={disabled ? disabledReason : undefined} className="min-h-9 sm:min-h-8">
          <RefreshCw /> Replace
        </Button>
      )}
    </li>
  )
}

/** Upload a renewed document: new number, issue and expiry dates, and the scan (kept in the browser). */
export function ReplaceDocDialog({
  open,
  onOpenChange,
  doc,
  owner,
  now,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  doc: ComplianceDocument | null
  owner: string
  now: number
  onConfirm: (doc: ComplianceDocument) => Promise<unknown> | void
}) {
  return (
    <Dialog open={open && !!doc} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">{doc && <ReplaceDocBody key={doc.id} doc={doc} owner={owner} now={now} onConfirm={onConfirm} onClose={() => onOpenChange(false)} />}</DialogContent>
    </Dialog>
  )
}

/** The dialog's form; mounted fresh each time the dialog opens, so its state starts clean. */
function ReplaceDocBody({ doc, owner, now, onConfirm, onClose }: { doc: ComplianceDocument; owner: string; now: number; onConfirm: (doc: ComplianceDocument) => Promise<unknown> | void; onClose: () => void }) {
  const f = useFormat()
  const tz = useSettings((s) => s.timeZone)
  const years = doc.kind === "license" ? 4 : doc.kind === "medical" || doc.kind === "hazmat" ? 2 : 1
  const [number, setNumber] = useState("")
  const [issued, setIssued] = useState<number | null>(() => atLocal(dayStart(now, tz), 9 * 60, tz))
  const [expires, setExpires] = useState<number | null>(() => atLocal(dayStart(dayStart(now, tz) + years * 365 * DAY + 12 * HOUR, tz), 17 * 60, tz))
  const [file, setFile] = useState<File | null>(null)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const errors = {
    number: number.trim().length < 4 ? "Enter the document number printed on the certificate." : undefined,
    expires: expires === null ? "Pick the expiry date." : expires <= now ? "The new document must expire in the future." : issued !== null && expires <= issued ? "Expiry must be after the issue date." : undefined,
  }
  const ok = !errors.number && !errors.expires
  const st = expires ? docStatus(expires, now) : null

  return (
    <>
      <DialogHeader>
        <DialogTitle>Replace {DOC_LABEL[doc.kind].toLowerCase()}</DialogTitle>
        <DialogDescription>
          {owner} · current <span className="num">{doc.number}</span>, {expiryText(f, doc.expiresAt, now).toLowerCase()}.
        </DialogDescription>
      </DialogHeader>
      <form
        id="replace-doc"
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault()
          setTried(true)
          if (!ok || expires === null) return
          setBusy(true)
          try {
            await onConfirm({ id: `${doc.id.split("-R")[0]}-R${Date.now().toString(36).slice(-4).toUpperCase()}`, kind: doc.kind, number: number.trim().toUpperCase(), issuedAt: issued ?? now, expiresAt: expires })
            onClose()
          } catch {
            // The write path already showed an error toast.
          } finally {
            setBusy(false)
          }
        }}
        noValidate
      >
        <Field id="doc-number" label="Document number" required error={tried ? errors.number : undefined}>
          <Input id="doc-number" value={number} onChange={(e) => setNumber(e.target.value)} placeholder={doc.number.replace(/\d/g, "0")} className="num uppercase" aria-invalid={tried && !!errors.number} autoComplete="off" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="doc-issued" label="Issued">
            <DateField id="doc-issued" value={issued} onChange={setIssued} minutes={9 * 60} max={now} />
          </Field>
          <Field id="doc-expires" label="Expires" required error={tried ? errors.expires : undefined}>
            <DateField id="doc-expires" value={expires} onChange={setExpires} min={now + DAY} invalid={tried && !!errors.expires} />
          </Field>
        </div>
        <Field id="doc-file" label="Scan or photo" description="PDF or image. Kept in this browser for the demo.">
          <input ref={fileRef} id="doc-file" type="file" accept="application/pdf,image/*" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          {file ? (
            <div className="flex items-center gap-2 rounded-[10px] border bg-surface-sunken px-3 py-2 text-[13px]">
              <FileUp className="size-4 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <span className="num text-[12px] text-muted-foreground">{f.number(Math.max(1, Math.round(file.size / 1024)))} KB</span>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove file" onClick={() => setFile(null)}>
                <X />
              </Button>
            </div>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()} className="flex w-full flex-col items-center gap-1 rounded-[12px] border border-dashed px-4 py-5 text-center text-[13px] text-muted-foreground transition-colors hover:border-border-strong hover:bg-accent">
              <FileUp className="size-5" />
              <span>
                <span className="font-medium text-signal-ink">Choose a file</span> or take a photo
              </span>
            </button>
          )}
        </Field>
        {st && st !== "valid" && expires && expires > now && (
          <InlineAlert tone="warning" title="This document expires within 30 days">
            It will show as expiring straight away. Check the date on the certificate.
          </InlineAlert>
        )}
      </form>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" form="replace-doc" disabled={busy}>
          <RefreshCw /> Replace document
        </Button>
      </DialogFooter>
    </>
  )
}
