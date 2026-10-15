"use client"

import * as React from "react"
import { CalendarDaysIcon, ChevronLeftIcon, ClockIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { useMailEvent } from "./mail-context"
import { Hint } from "./parts"

const SnoozeCalendar = React.lazy(() => import("./snooze-calendar"))

type Preset = { id: string; label: string; date: Date }

function at(date: Date, hours: number, minutes = 0): Date {
  const d = new Date(date)
  d.setHours(hours, minutes, 0, 0)
  return d
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

/** Later today, Tomorrow, This weekend, Next week: each skipped when it would land in the past or on another preset. */
export function snoozePresets(now: Date = new Date()): Preset[] {
  const later = now.getHours() < 15 ? at(now, 18) : new Date(now.getTime() + 3 * 3_600_000)
  const presets: Preset[] = []
  if (later.getDate() === now.getDate() && now.getHours() < 21) presets.push({ id: "later", label: "Later today", date: roundUp(later) })
  presets.push({ id: "tomorrow", label: "Tomorrow", date: at(addDays(now, 1), 8) })
  const day = now.getDay()
  if (day >= 1 && day <= 4) presets.push({ id: "weekend", label: "This weekend", date: at(addDays(now, 6 - day), 9) })
  presets.push({ id: "week", label: "Next week", date: at(addDays(now, (8 - day) % 7 || 7), 8) })
  return presets
}

function roundUp(date: Date): Date {
  const d = new Date(date)
  const m = d.getMinutes()
  if (m % 30) d.setMinutes(m + (30 - (m % 30)), 0, 0)
  return d
}

export function describeSnooze(date: Date, now: Date = new Date()): string {
  const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
  const sameDay = date.toDateString() === now.toDateString()
  if (sameDay) return `today, ${time}`
  if (date.toDateString() === addDays(now, 1).toDateString()) return `tomorrow, ${time}`
  return `${date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}, ${time}`
}

/** The clock button in the toolbar and its menu of snooze times, with a date picker for anything else. */
export function SnoozeMenu({ onSnooze, disabled }: { onSnooze: (until: Date, label: string) => void; disabled?: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [picking, setPicking] = React.useState(false)
  const [now, setNow] = React.useState(() => new Date())
  const [day, setDay] = React.useState<Date | undefined>(undefined)
  const [time, setTime] = React.useState("08:00")
  const presets = React.useMemo(() => snoozePresets(now), [now])

  const change = (next: boolean) => {
    setOpen(next)
    if (next) {
      setNow(new Date())
      setPicking(false)
      setDay(addDays(new Date(), 1))
    }
  }

  useMailEvent((event) => {
    if (event.type === "open-snooze" && !disabled) change(true)
  })

  const choose = (date: Date) => {
    onSnooze(date, describeSnooze(date))
    setOpen(false)
  }

  const picked = (() => {
    if (!day) return null
    const [h, m] = time.split(":").map(Number)
    return at(day, h || 0, m || 0)
  })()
  const valid = picked !== null && picked.getTime() > now.getTime()

  return (
    <Popover open={open} onOpenChange={change}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Snooze"
              disabled={disabled}
              className="text-muted-foreground hover:text-foreground"
            >
              <ClockIcon />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>
          <Hint label="Snooze" keys="H" />
        </TooltipContent>
      </Tooltip>
      <PopoverContent align="start" className={cn("p-1", picking ? "w-auto" : "w-64")}>
        {!picking ? (
          <div role="menu" aria-label="Snooze until">
            <div className="px-2 pt-1.5 pb-1 text-xs font-medium text-muted-foreground">Snooze until…</div>
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                role="menuitem"
                onClick={() => choose(p.date)}
                className="flex h-9 w-full items-center justify-between gap-3 rounded-md px-2 text-sm outline-none hover:bg-accent focus-visible:bg-accent"
              >
                {p.label}
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {p.date.toLocaleDateString("en-US", { weekday: "short" })},{" "}
                  {p.date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                </span>
              </button>
            ))}
            <div className="my-1 h-px bg-border" />
            <button
              type="button"
              role="menuitem"
              onClick={() => setPicking(true)}
              className="flex h-9 w-full items-center gap-2 rounded-md px-2 text-sm outline-none hover:bg-accent focus-visible:bg-accent"
            >
              <CalendarDaysIcon className="size-4 text-muted-foreground" />
              Pick date & time
            </button>
          </div>
        ) : (
          <div className="grid gap-2 p-1">
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon-xs" aria-label="Back to presets" onClick={() => setPicking(false)}>
                <ChevronLeftIcon />
              </Button>
              <span className="text-sm font-medium">Pick date & time</span>
            </div>
            <React.Suspense fallback={<div aria-hidden className="h-[300px] w-[250px] rounded-md border" />}>
              <SnoozeCalendar day={day} onDay={setDay} from={new Date(now.getFullYear(), now.getMonth(), now.getDate())} />
            </React.Suspense>
            <div className="flex items-center gap-2">
              <label htmlFor="snooze-time" className="text-sm text-muted-foreground">
                Time
              </label>
              <input
                id="snooze-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="h-8 flex-1 rounded-md border border-input bg-transparent px-2 font-mono text-sm tabular-nums shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30 dark:[color-scheme:dark]"
              />
              <Button size="sm" disabled={!valid} onClick={() => picked && choose(picked)}>
                Snooze
              </Button>
            </div>
            {!valid && picked && <p className="text-xs text-destructive">Pick a time in the future.</p>}
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
