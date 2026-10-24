"use client"

import * as React from "react"
import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { addDays, getDay } from "date-fns"
import { BellIcon, CalendarIcon, PlusIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import { PersonAvatar, RsvpIcon, rsvpLabel } from "./bits"
import { dateKey, dateShort, duration, monthDayYear, parseDateKey, time, weekdayNarrow } from "./format"
import { displayName } from "./people"
import { describe, nthOf, presetOf, presets, type RepeatPreset } from "./recurrence"
import type { Attendee, Person, Recurrence, Weekday } from "./types"

// ── Time ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** "2:30p", "2p", "14:30", "1430", "2.30 pm", "noon", "midnight" → minutes after midnight. */
export function parseTime(text: string): number | null {
  const t = text.trim().toLowerCase().replace(/\s+/g, "").replace(".", ":")
  if (!t) return null
  if (t === "noon") return 12 * 60
  if (t === "midnight") return 0
  const m = /^(\d{1,2})(?::?(\d{2}))?(a|am|p|pm)?$/.exec(t)
  if (!m) return null
  let h = Number(m[1])
  const min = m[2] ? Number(m[2]) : 0
  if (min > 59) return null
  if (m[3]) {
    if (h < 1 || h > 12) return null
    if (m[3].startsWith("p") && h !== 12) h += 12
    if (m[3].startsWith("a") && h === 12) h = 0
  } else if (h > 23) return null
  return h * 60 + min
}

const at = (minutes: number) => new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60)

/** Tab / Shift+Tab to the next field of the same form or dialog. */
function focusNext(from: HTMLElement, back: boolean) {
  const scope = from.closest("form, [role=dialog]") ?? document.body
  const list = Array.from(scope.querySelectorAll<HTMLElement>('input, button, select, textarea, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]')).filter(
    (el) => !el.hasAttribute("disabled") && el.tabIndex >= 0 && el.offsetParent !== null
  )
  const i = list.indexOf(from)
  list[back ? i - 1 : i + 1]?.focus()
}

/**
 * A time field you can type into ("2:30p") or pick from in 15-minute steps. With `from`, the list starts there and
 * shows each option's duration ("11:30 AM · 1 h 30 min").
 */
export function TimeCombobox({
  value,
  onChange,
  hour12,
  from,
  label,
  invalid,
}: {
  value: number
  onChange: (minutes: number) => void
  hour12: boolean
  from?: number
  label: string
  invalid?: boolean
}) {
  const id = React.useId()
  const [text, setText] = React.useState(time(at(value), hour12))
  const [open, setOpen] = React.useState(false)
  const [active, setActive] = React.useState(0)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const listRef = React.useRef<HTMLDivElement>(null)
  const [shownFor, setShownFor] = React.useState(`${value}|${hour12}`)
  if (shownFor !== `${value}|${hour12}`) {
    setShownFor(`${value}|${hour12}`)
    setText(time(at(value), hour12))
  }
  const options = React.useMemo(() => {
    const out: { minutes: number; text: string; note?: string }[] = []
    for (let i = 0; i < 96; i++) {
      const m = from !== undefined ? (from + 15 * (i + 1)) % (24 * 60) : i * 15
      if (from !== undefined && from + 15 * (i + 1) >= 24 * 60) break
      out.push({ minutes: m, text: time(at(m), hour12), note: from !== undefined ? duration(m - from) : undefined })
    }
    return out
  }, [from, hour12])
  const openList = () => {
    if (open) return
    const idx = Math.max(0, options.findIndex((o) => o.minutes >= value))
    setActive(idx)
    setOpen(true)
    requestAnimationFrame(() => listRef.current?.querySelector(`[data-index="${idx}"]`)?.scrollIntoView({ block: "center" }))
  }
  const commit = (minutes: number | null) => {
    if (minutes === null) setText(time(at(value), hour12))
    else {
      onChange(minutes)
      setText(time(at(minutes), hour12))
    }
  }
  const move = (d: number) => {
    const next = Math.max(0, Math.min(options.length - 1, active + d))
    setActive(next)
    listRef.current?.querySelector(`[data-index="${next}"]`)?.scrollIntoView({ block: "nearest" })
  }
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={(v, details) => details.reason !== "trigger-press" && setOpen(v)}>
      <Input
        ref={inputRef}
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        aria-invalid={invalid || undefined}
        autoComplete="off"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          openList()
          const p = parseTime(e.target.value)
          if (p !== null) {
            const idx = options.findIndex((o) => o.minutes >= p)
            if (idx >= 0) {
              setActive(idx)
              listRef.current?.querySelector(`[data-index="${idx}"]`)?.scrollIntoView({ block: "nearest" })
            }
          }
        }}
        onFocus={(e) => e.currentTarget.select()}
        onClick={openList}
        onBlur={() => {
          commit(parseTime(text))
          setOpen(false)
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault()
            if (!open) openList()
            else move(e.key === "ArrowDown" ? 1 : -1)
          } else if (e.key === "Enter") {
            e.preventDefault()
            const typed = parseTime(text)
            commit(open && (typed === null || time(at(typed), hour12) === text) ? options[active]?.minutes ?? typed : typed)
            setOpen(false)
          } else if (e.key === "Tab" && open) {
            // The list lives in a popup: move on ourselves so focus never lands in it or on the page.
            e.preventDefault()
            commit(parseTime(text))
            setOpen(false)
            focusNext(e.currentTarget, e.shiftKey)
          } else if (e.key === "Escape" && open) {
            e.preventDefault()
            e.stopPropagation()
            setText(time(at(value), hour12))
            setOpen(false)
          }
        }}
        className="h-8 w-[6.75rem] font-mono text-[13px] tabular-nums"
      />
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner anchor={inputRef} side="bottom" align="start" sideOffset={4} className="isolate z-50">
          <PopoverPrimitive.Popup initialFocus={false} finalFocus={false} className="rounded-lg bg-popover shadow-md ring-1 ring-foreground/10 outline-none">
            <div ref={listRef} id={`${id}-list`} role="listbox" aria-label={label} className="max-h-60 w-56 overflow-y-auto p-1">
              {options.map((o, i) => (
                <div
                  key={o.minutes}
                  id={`${id}-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={o.minutes === value}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => {
                    commit(o.minutes)
                    setOpen(false)
                  }}
                  onPointerMove={() => setActive(i)}
                  className={cn(
                    "flex cursor-default items-center justify-between gap-3 rounded-md px-2 py-1.5 font-mono text-[13px] tabular-nums",
                    i === active && "bg-accent",
                    o.minutes === value && "font-semibold"
                  )}
                >
                  {o.text}
                  {o.note && <span className="font-sans text-[11px] text-muted-foreground">{o.note}</span>}
                </div>
              ))}
            </div>
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

// ── Date ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export function DateField({ value, onChange, label, weekStartsOn }: { value: string; onChange: (key: string) => void; label: string; weekStartsOn: 0 | 1 }) {
  const [open, setOpen] = React.useState(false)
  const date = parseDateKey(value)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="outline" size="sm" aria-label={`${label}: ${dateShort(date)}`} className="h-8 font-normal" />}>
        <CalendarIcon className="text-muted-foreground" />
        <span className="tabular-nums">{dateShort(date)}</span>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={label} className="w-auto p-1">
        <Calendar
          mode="single"
          required
          selected={date}
          defaultMonth={date}
          weekStartsOn={weekStartsOn}
          onSelect={(d) => {
            if (d) onChange(dateKey(d))
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

// ── Repeat ────────────────────────────────────────────────────────────────────────────────────────────────────────

export function RepeatField({ value, onChange, start }: { value: Recurrence | null; onChange: (r: Recurrence | null) => void; start: Date }) {
  const list = presets(start)
  const current = presetOf(value ?? undefined, start)
  const [custom, setCustom] = React.useState(current === "custom")
  const shown: RepeatPreset = custom ? "custom" : current
  return (
    <div className="space-y-2">
      <Select
        value={shown}
        onValueChange={(v) => {
          const id = v as RepeatPreset
          if (id === "custom") {
            setCustom(true)
            onChange(value ?? { freq: "weekly", interval: 1, byWeekday: [getDay(start) as Weekday] })
          } else {
            setCustom(false)
            onChange(list.find((p) => p.id === id)?.rule ?? null)
          }
        }}
      >
        <SelectTrigger aria-label="Repeat" className="w-full">
          <SelectValue>{() => (shown === "custom" && value ? describe(value, start) : list.find((p) => p.id === shown)?.label)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {list.map((p) => (
            <SelectItem key={p.id} value={p.id}>
              {p.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {shown === "custom" && value && <CustomRepeat rule={value} onChange={onChange} start={start} />}
    </div>
  )
}

function CustomRepeat({ rule, onChange, start }: { rule: Recurrence; onChange: (r: Recurrence) => void; start: Date }) {
  const ends = rule.until ? "on" : rule.count ? "after" : "never"
  const weekStart = addDays(start, -getDay(start))
  return (
    <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
      <div className="flex items-center gap-2 text-[13px]">
        <span>Every</span>
        <Input
          type="number"
          min={1}
          max={99}
          value={rule.interval}
          onChange={(e) => onChange({ ...rule, interval: Math.max(1, Math.min(99, Number(e.target.value) || 1)) })}
          aria-label="Repeat every"
          className="h-8 w-16 font-mono"
        />
        <Select
          value={rule.freq}
          onValueChange={(v) => {
            const freq = v as Recurrence["freq"]
            onChange({ ...rule, freq, byWeekday: freq === "weekly" ? rule.byWeekday ?? [getDay(start) as Weekday] : undefined, nth: freq === "monthly" ? rule.nth : undefined })
          }}
        >
          <SelectTrigger size="sm" aria-label="Unit" className="flex-1">
            <SelectValue>{(v: string) => `${{ daily: "day", weekly: "week", monthly: "month", yearly: "year" }[v]}${rule.interval > 1 ? "s" : ""}`}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(["daily", "weekly", "monthly", "yearly"] as const).map((f) => (
              <SelectItem key={f} value={f}>
                {{ daily: "day", weekly: "week", monthly: "month", yearly: "year" }[f]}
                {rule.interval > 1 ? "s" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {rule.freq === "weekly" && (
        <ToggleGroup
          multiple
          value={(rule.byWeekday ?? []).map(String)}
          onValueChange={(v) => v.length && onChange({ ...rule, byWeekday: v.map(Number).sort() as Weekday[] })}
          aria-label="Repeat on"
          spacing={1}
          className="w-full justify-between"
        >
          {Array.from({ length: 7 }, (_, i) => (
            <ToggleGroupItem
              key={i}
              value={String(i)}
              size="sm"
              aria-label={addDays(weekStart, i).toLocaleDateString("en-US", { weekday: "long" })}
              className="size-8 rounded-full! p-0 text-[12px] data-pressed:bg-primary data-pressed:text-primary-foreground"
            >
              {weekdayNarrow(addDays(weekStart, i)).slice(0, 1)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
      {rule.freq === "monthly" && (
        <Select value={rule.nth ? "nth" : "date"} onValueChange={(v) => onChange({ ...rule, nth: v === "nth" ? nthOf(start) : undefined })}>
          <SelectTrigger size="sm" aria-label="Monthly on" className="w-full">
            <SelectValue>{(v: string) => (v === "nth" ? describe({ freq: "monthly", interval: 1, nth: nthOf(start) }, start).replace("Monthly ", "") : `on day ${start.getDate()}`)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="date">on day {start.getDate()}</SelectItem>
            <SelectItem value="nth">{describe({ freq: "monthly", interval: 1, nth: nthOf(start) }, start).replace("Monthly ", "")}</SelectItem>
          </SelectContent>
        </Select>
      )}
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span>Ends</span>
        <Select
          value={ends}
          onValueChange={(v) =>
            onChange({
              ...rule,
              until: v === "on" ? dateKey(addDays(start, 90)) : undefined,
              count: v === "after" ? 10 : undefined,
            })
          }
        >
          <SelectTrigger size="sm" aria-label="Ends" className="w-28">
            <SelectValue>{(v: string) => ({ never: "Never", on: "On", after: "After" })[v]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="never">Never</SelectItem>
            <SelectItem value="on">On</SelectItem>
            <SelectItem value="after">After</SelectItem>
          </SelectContent>
        </Select>
        {ends === "on" && <DateField value={rule.until!} onChange={(until) => onChange({ ...rule, until })} label="Ends on" weekStartsOn={0} />}
        {ends === "after" && (
          <span className="flex items-center gap-2">
            <Input
              type="number"
              min={1}
              max={999}
              value={rule.count}
              onChange={(e) => onChange({ ...rule, count: Math.max(1, Math.min(999, Number(e.target.value) || 1)) })}
              aria-label="Number of times"
              className="h-8 w-16 font-mono"
            />
            times
          </span>
        )}
      </div>
      <p className="text-[12px] text-muted-foreground">{describe(rule, start)}</p>
      {rule.until && <span className="sr-only">Ends {monthDayYear(parseDateKey(rule.until))}</span>}
    </div>
  )
}

// ── Reminders ─────────────────────────────────────────────────────────────────────────────────────────────────────

const REMINDERS = [10, 30, 60, 24 * 60]

export function RemindersField({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  const free = REMINDERS.filter((m) => !value.includes(m))
  return (
    <div className="space-y-1.5">
      {value.map((m, i) => (
        <div key={m} className="flex items-center gap-2">
          <BellIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <Select value={m} onValueChange={(v) => onChange(value.map((x, j) => (j === i ? Number(v) : x)).sort((a, b) => a - b))}>
            <SelectTrigger size="sm" aria-label={`Reminder ${i + 1}`} className="flex-1">
              <SelectValue>{(v: number) => `${duration(v)} before`}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {REMINDERS.filter((r) => r === m || !value.includes(r)).map((r) => (
                <SelectItem key={r} value={r}>
                  {duration(r)} before
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove the ${duration(m)} reminder`} onClick={() => onChange(value.filter((x) => x !== m))}>
            <XIcon />
          </Button>
        </div>
      ))}
      {free.length > 0 && (
        <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => onChange([...value, free[0]].sort((a, b) => a - b))}>
          <PlusIcon /> Add reminder
        </Button>
      )}
    </div>
  )
}

// ── People ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Search the team and clients by name or e-mail; picked people become chips with their reply. */
export function AttendeePicker({
  people,
  organizerId,
  value,
  onChange,
  me,
}: {
  people: Person[]
  organizerId: string
  value: Attendee[]
  onChange: (v: Attendee[]) => void
  me: string
}) {
  const byId = new Map(people.map((p) => [p.id, p]))
  const selected = value.map((a) => byId.get(a.personId)).filter(Boolean) as Person[]
  const options = people.filter((p) => p.id !== organizerId)
  const organizer = byId.get(organizerId)
  return (
    <div className="space-y-2">
      <Combobox
        items={options}
        multiple
        value={selected}
        onValueChange={(list: Person[]) =>
          onChange(list.map((p) => value.find((a) => a.personId === p.id) ?? { personId: p.id, rsvp: p.id === me ? "accepted" : "pending" }))
        }
        itemToStringLabel={(p: Person) => p.name}
        isItemEqualToValue={(a: Person, b: Person) => a.id === b.id}
        filter={(p: Person, q: string) => `${p.name} ${p.email} ${p.role ?? ""}`.toLowerCase().includes(q.trim().toLowerCase())}
      >
        <ComboboxInput placeholder="Add people by name or e-mail" aria-label="Add people" showTrigger={false} className="w-full" />
        <ComboboxContent className="w-(--anchor-width)">
          <ComboboxEmpty>No one by that name.</ComboboxEmpty>
          <ComboboxList>
            {(p: Person) => (
              <ComboboxItem key={p.id} value={p} className="gap-2.5 py-1.5">
                <PersonAvatar person={p} size="sm" />
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[13px] font-medium">{displayName(p)}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">{p.email}</span>
                </span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <ul className="flex flex-wrap gap-1.5" aria-label="Guests">
        {organizer && (
          <li className="inline-flex h-8 items-center gap-1.5 rounded-full border bg-muted/40 py-0.5 pr-3 pl-0.5" title={organizer.email}>
            <PersonAvatar person={organizer} size="sm" />
            <span className="text-[12px] font-medium">{displayName(organizer)}</span>
            <span className="text-[11px] text-muted-foreground">Organizer</span>
          </li>
        )}
        {value.map((a) => {
          const p = byId.get(a.personId)
          if (!p || p.id === organizerId) return null
          return (
            <li key={a.personId} className="inline-flex h-8 items-center gap-1.5 rounded-full border py-0.5 pr-1 pl-0.5" title={`${p.email} · ${rsvpLabel(a.rsvp)}`}>
              <span className="relative shrink-0">
                <PersonAvatar person={p} size="sm" />
                <RsvpIcon rsvp={a.rsvp} className="-right-0.5 -bottom-0.5 size-3 [&_svg]:size-2" />
              </span>
              <span className="text-[12px] font-medium">{displayName(p)}</span>
              <span className="sr-only">, {rsvpLabel(a.rsvp)}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`Remove ${p.name}`}
                onClick={() => onChange(value.filter((x) => x.personId !== a.personId))}
                className="size-6 rounded-full text-muted-foreground"
              >
                <XIcon />
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
