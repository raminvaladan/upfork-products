"use client"

import { useMemo, useState } from "react"
import { parseAsBoolean, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs"
import type { DateRange } from "react-day-picker"
import { CalendarRange } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { DAY, dayStart, zoned } from "@/lib/data/time"
import { reportPeriod, type ReportPeriod } from "@/lib/data/selectors/reports"
import { useMediaQuery } from "@/lib/use-media"
import { cn } from "@/lib/utils"

export const PERIOD_PRESETS = ["7d", "30d", "60d", "custom"] as const
export type PeriodPreset = (typeof PERIOD_PRESETS)[number]
const PRESET_DAYS: Record<Exclude<PeriodPreset, "custom">, number> = { "7d": 7, "30d": 30, "60d": 60 }

/** Period + compare live in the URL (`period`, `from`, `to`, `compare`) so a report link reopens the same view. */
export function useReportQuery() {
  return useQueryStates(
    {
      period: parseAsStringLiteral(PERIOD_PRESETS).withDefault("30d"),
      from: parseAsString,
      to: parseAsString,
      compare: parseAsBoolean.withDefault(false),
    },
    { history: "replace" },
  )
}

const isoDay = (ms: number, tz: string) => {
  const z = zoned(ms, tz)
  return `${z.year}-${String(z.month).padStart(2, "0")}-${String(z.day).padStart(2, "0")}`
}
const parseDay = (s: string | null, tz: string) => {
  const m = s?.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return m ? dayStart(Date.UTC(+m[1], +m[2] - 1, +m[3], 12), tz) : null
}

export interface ResolvedPeriod {
  p: ReportPeriod
  preset: PeriodPreset
  compare: boolean
  label: string
  prevLabel: string
}

/** The report period from the URL, clamped to the demo's history and today. */
export function useReportPeriod(): ResolvedPeriod {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const [q] = useReportQuery()
  return useMemo(() => {
    const today = dayStart(now, db.tz)
    const base = reportPeriod(db, now, 1)
    let preset: PeriodPreset = q.period
    let days = preset === "custom" ? 30 : PRESET_DAYS[preset]
    let offset = 0
    if (preset === "custom") {
      const a = parseDay(q.from, db.tz)
      const b = parseDay(q.to, db.tz)
      if (a !== null && b !== null) {
        const from = Math.max(base.earliest, Math.min(a, b))
        const to = Math.min(today, Math.max(a, b))
        days = Math.max(1, Math.round((to - from) / DAY) + 1)
        offset = Math.max(0, Math.round((today - to) / DAY))
      } else preset = "30d"
    }
    const p = reportPeriod(db, now, days, offset)
    const yr = (ms: number) => zoned(ms, db.tz).year !== zoned(now, db.tz).year
    const range = (a: number, b: number) => (a === b ? f.date(a, yr(a)) : `${f.date(a, yr(a))} – ${f.date(b, yr(b))}`)
    const label = preset === "custom" ? range(p.from, p.end) : `Last ${days} days`
    return { p, preset, compare: q.compare, label, prevLabel: range(p.prevFrom, p.prevEnd) }
  }, [db, now, f, q.period, q.from, q.to, q.compare])
}

/** Presets, a custom range inside the 75-day history, and the compare toggle. */
export function PeriodPicker() {
  const db = useDb()
  const now = useNow(60_000)
  const [q, setQ] = useReportQuery()
  const { p, preset, compare, label, prevLabel } = useReportPeriod()
  const [open, setOpen] = useState(false)
  const wide = useMediaQuery("(min-width: 768px)")
  const toDate = (ms: number) => {
    const z = zoned(ms, db.tz)
    return new Date(z.year, z.month - 1, z.day)
  }
  const [range, setRange] = useState<DateRange | undefined>(undefined)
  const today = dayStart(now, db.tz)
  const fromDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 print:hidden">
      <div className="flex items-center rounded-[10px] border bg-surface p-0.5" role="radiogroup" aria-label="Period">
        {(["7d", "30d", "60d"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={preset === k}
            onClick={() => setQ({ period: k, from: null, to: null })}
            className={cn("num h-8 rounded-[8px] px-2.5 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground", preset === k && "bg-accent text-foreground")}
          >
            {k.toUpperCase()}
          </button>
        ))}
        <Popover
          open={open}
          onOpenChange={(o) => {
            setOpen(o)
            if (o) setRange({ from: toDate(p.from), to: toDate(p.end) })
          }}
        >
          <PopoverTrigger asChild>
            <button
              type="button"
              role="radio"
              aria-checked={preset === "custom"}
              className={cn("flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground", preset === "custom" && "bg-accent text-foreground")}
            >
              <CalendarRange className="size-3.5" />
              {preset === "custom" ? <span className="num">{label}</span> : "Custom"}
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <div className="border-b px-4 py-3">
              <p className="text-[13px] font-semibold">Custom range</p>
              <p className="text-[12px] text-muted-foreground">Any days inside the {Math.round((today - p.earliest) / DAY) + 1}-day history, up to today.</p>
            </div>
            <Calendar
              mode="range"
              numberOfMonths={wide ? 2 : 1}
              selected={range}
              onSelect={setRange}
              defaultMonth={toDate(p.from)}
              startMonth={toDate(p.earliest)}
              endMonth={toDate(today)}
              disabled={[{ before: toDate(p.earliest) }, { after: toDate(today) }]}
              excludeDisabled
            />
            <div className="flex items-center justify-end gap-2 border-t px-4 py-3">
              <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={!range?.from}
                onClick={() => {
                  if (!range?.from) return
                  setQ({ period: "custom", from: fromDate(range.from), to: fromDate(range.to ?? range.from) })
                  setOpen(false)
                }}
              >
                Apply range
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="report-compare" checked={compare} onCheckedChange={(v) => setQ({ compare: v || null })} />
        <Label htmlFor="report-compare" className="text-[13px] font-normal">
          Compare to previous period
        </Label>
        {compare && <span className="num hidden text-[12px] text-faint-foreground sm:inline">{prevLabel}</span>}
      </div>
      {q.period === "custom" && !q.from && <span className="sr-only">Custom range not set; showing the last 30 days.</span>}
    </div>
  )
}

export { isoDay }
