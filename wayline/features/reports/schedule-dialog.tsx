"use client"

import { useEffect, useState } from "react"
import { CalendarClock, Mail, X } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Field } from "@/components/system/form-page"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat, type Formatter } from "@/lib/format"
import { atLocal, dayStart, zoned, DAY, HOUR } from "@/lib/data/time"
import { logReportScheduled } from "@/lib/api-network"
import { REPORT_TABS, tabLabel } from "./config"
import { SCHEDULES_KEY, useStoredList } from "./storage"
import { cn } from "@/lib/utils"

export type Frequency = "daily" | "weekly" | "monthly"

export interface ReportSchedule {
  id: string
  name: string
  report: string
  frequency: Frequency
  /** Weekday (0 = Sunday) for weekly, day of month (1–28) for monthly. */
  day: number
  /** Minutes after local midnight. */
  time: number
  recipients: string[]
  format: "pdf" | "csv"
  days: 7 | 30 | 60
  createdAt: number
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const FREQ_LABEL: Record<Frequency, string> = { daily: "Daily", weekly: "Weekly", monthly: "Monthly" }

/** The next time a schedule fires, in the network's time zone. */
export function nextRun(s: Pick<ReportSchedule, "frequency" | "day" | "time">, now: number, tz: string) {
  let day = dayStart(now, tz)
  for (let i = 0; i < 64; i++) {
    const at = atLocal(day, s.time, tz)
    const z = zoned(day + 12 * HOUR, tz)
    const match = s.frequency === "daily" || (s.frequency === "weekly" && z.weekday === s.day) || (s.frequency === "monthly" && z.day === s.day)
    if (match && at > now) return at
    day = dayStart(day + 36 * HOUR, tz)
  }
  return now + DAY
}

export function cadence(s: Pick<ReportSchedule, "frequency" | "day" | "time">, f: Formatter, now: number, tz: string) {
  const at = f.time(atLocal(dayStart(now, tz), s.time, tz))
  if (s.frequency === "daily") return `Every day at ${at}`
  if (s.frequency === "weekly") return `Every ${WEEKDAYS[s.day]} at ${at}`
  return `Monthly on day ${s.day} at ${at}`
}

/** Schedule a report by email (UI only: saved to this browser, nothing is sent). */
export function ScheduleDialog({ open, onOpenChange, report }: { open: boolean; onOpenChange: (o: boolean) => void; report: string }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const [list, setList] = useStoredList<ReportSchedule>(SCHEDULES_KEY)
  const [name, setName] = useState("")
  const [which, setWhich] = useState(report)
  const [frequency, setFrequency] = useState<Frequency>("weekly")
  const [day, setDay] = useState(1)
  const [time, setTime] = useState(8 * 60)
  const [format, setFormat] = useState<"pdf" | "csv">("pdf")
  const [days, setDays] = useState<7 | 30 | 60>(7)
  const [recipients, setRecipients] = useState<string[]>([])
  const [draft, setDraft] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [tried, setTried] = useState(false)

  useEffect(() => {
    if (!open) return
    const r = report === "custom" ? "delivery" : report
    setWhich(r)
    setName(`${tabLabel(r)} — weekly`)
    setFrequency("weekly")
    setDay(1)
    setTime(8 * 60)
    setFormat("pdf")
    setDays(7)
    setRecipients([])
    setDraft("")
    setError(null)
    setTried(false)
  }, [open, report])

  /** Adds the valid addresses in `raw`; invalid ones stay in the input with an error. */
  const addRecipient = (raw: string) => {
    const parts = raw.split(/[,;\s]+/).map((x) => x.trim().toLowerCase()).filter(Boolean)
    const valid = parts.filter((p) => EMAIL.test(p))
    const bad = parts.filter((p) => !EMAIL.test(p))
    if (valid.length) setRecipients((r) => [...new Set([...r, ...valid])])
    setDraft(bad.join(", "))
    setError(bad.length ? `“${bad[0]}” isn't a valid email address.` : null)
    return { ok: bad.length === 0, added: valid }
  }
  const times = Array.from({ length: 15 }, (_, i) => (6 + i) * 60)
  const preview = nextRun({ frequency, day, time }, now, db.tz)
  const nameError = tried && !name.trim() ? "Give the schedule a name." : undefined
  const recipientError = error ?? (tried && !recipients.length ? "Add at least one recipient." : undefined)

  const save = () => {
    setTried(true)
    const res = addRecipient(draft)
    const all = [...new Set([...recipients, ...res.added])]
    if (!name.trim() || !all.length || !res.ok) return
    const s: ReportSchedule = { id: `sch-${Date.now().toString(36)}`, name: name.trim(), report: which, frequency, day: frequency === "monthly" ? Math.min(28, Math.max(1, day)) : frequency === "weekly" ? day % 7 : 0, time, recipients: all, format, days, createdAt: Date.now() }
    setList([...list, s])
    logReportScheduled(s.name, FREQ_LABEL[frequency], all.length)
    toast.success("Report scheduled", { description: `Next run ${f.when(nextRun(s, now, db.tz), now)} to ${all.length} recipient${all.length === 1 ? "" : "s"} (demo — nothing is sent).` })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarClock className="size-4 text-muted-foreground" /> Schedule report
          </DialogTitle>
          <DialogDescription>Email a report to your team on a fixed cadence. In this demo the schedule is saved to your browser and nothing is sent.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
          noValidate
        >
          <Field id="sch-name" label="Name" required error={nameError}>
            <Input id="sch-name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!nameError} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="sch-report" label="Report">
              <Select value={which} onValueChange={setWhich}>
                <SelectTrigger id="sch-report" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_TABS.filter((t) => t.id !== "custom").map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="sch-period" label="Covers">
              <Select value={String(days)} onValueChange={(v) => setDays(Number(v) as 7 | 30 | 60)}>
                <SelectTrigger id="sch-period" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[7, 30, 60].map((d) => (
                    <SelectItem key={d} value={String(d)}>
                      Last {d} days
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[13px]">Frequency</Label>
            <div role="radiogroup" aria-label="Frequency" className="grid grid-cols-3 gap-1 rounded-[10px] border bg-surface-sunken p-1">
              {(["daily", "weekly", "monthly"] as Frequency[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={frequency === k}
                  onClick={() => {
                    setFrequency(k)
                    setDay(1)
                    setName((n) => n.replace(/— (daily|weekly|monthly)$/i, `— ${k}`))
                  }}
                  className={cn("h-8 rounded-[7px] text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground", frequency === k && "bg-surface text-foreground shadow-card hairline")}
                >
                  {FREQ_LABEL[k]}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {frequency !== "daily" && (
              <Field id="sch-day" label={frequency === "weekly" ? "Day" : "Day of month"}>
                <Select value={String(day)} onValueChange={(v) => setDay(Number(v))}>
                  <SelectTrigger id="sch-day" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {frequency === "weekly"
                      ? [1, 2, 3, 4, 5, 6, 0].map((d) => (
                          <SelectItem key={d} value={String(d)}>
                            {WEEKDAYS[d]}
                          </SelectItem>
                        ))
                      : Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                          <SelectItem key={d} value={String(d)}>
                            <span className="num">{d}</span>
                          </SelectItem>
                        ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
            <Field id="sch-time" label="Time" description="Network time zone">
              <Select value={String(time)} onValueChange={(v) => setTime(Number(v))}>
                <SelectTrigger id="sch-time" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {times.map((t) => (
                    <SelectItem key={t} value={String(t)}>
                      <span className="num">{f.time(atLocal(dayStart(now, db.tz), t, db.tz))}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field id="sch-to" label="Recipients" required description="Press Enter or comma after each address." error={recipientError}>
            <div className={cn("flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-input px-2 py-1.5 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50", recipientError && "border-critical-line")}>
              {recipients.map((r) => (
                <span key={r} className="flex h-6 items-center gap-1 rounded-full bg-surface-sunken ps-2 pe-1 text-[12px]">
                  <Mail className="size-3 text-muted-foreground" />
                  {r}
                  <button type="button" aria-label={`Remove ${r}`} onClick={() => setRecipients((x) => x.filter((y) => y !== r))} className="rounded-full p-0.5 hover:bg-accent">
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              <input
                id="sch-to"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value)
                  setError(null)
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === "," || e.key === ";") {
                    e.preventDefault()
                    addRecipient(draft)
                  } else if (e.key === "Backspace" && !draft && recipients.length) setRecipients((x) => x.slice(0, -1))
                }}
                onBlur={() => draft.trim() && addRecipient(draft)}
                placeholder={recipients.length ? "" : "name@company.example"}
                className="h-6 min-w-[160px] flex-1 bg-transparent text-[13px] outline-none placeholder:text-faint-foreground"
                aria-invalid={!!recipientError}
              />
            </div>
          </Field>
          <div className="space-y-1.5">
            <Label className="text-[13px]">Format</Label>
            <div role="radiogroup" aria-label="Format" className="grid grid-cols-2 gap-1 rounded-[10px] border bg-surface-sunken p-1">
              {(
                [
                  ["pdf", "PDF summary"],
                  ["csv", "CSV data"],
                ] as const
              ).map(([k, l]) => (
                <button key={k} type="button" role="radio" aria-checked={format === k} onClick={() => setFormat(k)} className={cn("h-8 rounded-[7px] text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground", format === k && "bg-surface text-foreground shadow-card hairline")}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <p className="rounded-[10px] bg-surface-sunken px-3 py-2 text-[12.5px] text-muted-foreground">
            {cadence({ frequency, day, time }, f, now, db.tz)} · next run <span className="num font-medium text-foreground">{f.when(preview, now)}</span>
          </p>
          <button type="submit" hidden />
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save}>
            <CalendarClock /> Schedule report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
