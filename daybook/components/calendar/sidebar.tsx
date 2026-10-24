"use client"

import * as React from "react"
import { addDays, isSameDay, isSameMonth, startOfMonth, startOfWeek } from "date-fns"
import { CalendarClockIcon, CalendarDaysIcon, ChevronDownIcon, ChevronRightIcon, EyeIcon, MoreHorizontalIcon, PalmtreeIcon, PlusIcon } from "lucide-react"
import type { DayButtonProps } from "react-day-picker"
import { useShallow } from "zustand/react/shallow"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Checkbox } from "@/components/ui/checkbox"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { AvatarStack, PersonAvatar, Tip, useEventLook } from "./bits"
import { useCommands } from "./commands"
import { COLORS } from "./data"
import { countdown, dateKey, dateShort, time } from "./format"
import { useOccurrences } from "./hooks"
import { countByCategory, dotsByDay, upcoming, viewRange } from "./logic"
import { useCalendar, useCalendarApi } from "./store"
import type { Occurrence } from "./types"

export function CalendarSidebar({ className }: { className?: string }) {
  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className="p-3 pb-2">
        <NewEventButton />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 [scrollbar-width:thin]">
        <MiniCalendar />
        <div className="mt-3 space-y-1">
          <MyCalendars />
          <TeamCalendars />
        </div>
        <UpcomingCard />
      </div>
    </div>
  )
}

/** New event (C), with a menu for an all-day event or time out of office. */
export function NewEventButton({ compact }: { compact?: boolean }) {
  const commands = useCommands()
  const api = useCalendarApi()
  const at = (allDay: boolean) => {
    const s = api.getState()
    const base = new Date(s.date)
    if (allDay) return { start: base, end: addDays(base, 1) }
    const now = s.now
    const start = isSameDay(base, now) ? new Date(now) : new Date(base.setHours(9, 0, 0, 0))
    if (isSameDay(start, now)) {
      start.setMinutes(0, 0, 0)
      start.setHours(Math.min(23, start.getHours() + 1))
    }
    return { start, end: new Date(start.getTime() + 3600000) }
  }
  const create = (allDay: boolean, kind?: "out-of-office") => {
    const { start, end } = at(allDay)
    commands.openCreate(start, end, allDay, kind ? { kind, title: "Out of office", categoryId: "personal" } : undefined)
  }
  return (
    <div className="flex w-full">
      <Button className={cn("flex-1 justify-start rounded-r-none pointer-coarse:h-10", compact && "justify-center")} onClick={() => create(false)}>
        <PlusIcon />
        New event
        <kbd className="ml-auto rounded-sm bg-primary-foreground/15 px-1.5 font-sans text-[11px] font-medium text-primary-foreground/80" aria-hidden>
          C
        </kbd>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button aria-label="More ways to create" className="rounded-l-none border-l border-primary-foreground/15 px-2 pointer-coarse:h-10 pointer-coarse:px-3">
              <ChevronDownIcon />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem onClick={() => create(false)}>
            <CalendarClockIcon /> Event
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => create(true)}>
            <CalendarDaysIcon /> All-day event
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => create(true, "out-of-office")}>
            <PalmtreeIcon /> Out of office
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

const MiniContext = React.createContext<{ dots: Map<string, Occurrence[]>; band?: { from: Date; to: Date } }>({ dots: new Map() })

/** The month at a glance, synced with the main view: the visible week or day is banded, dots show what is on. */
function MiniCalendar() {
  const { date, view, settings, now, size } = useCalendar(useShallow((s) => ({ date: s.date, view: s.view, settings: s.settings, now: s.now, size: s.size })))
  const commands = useCommands()
  const month = startOfMonth(date)
  const gridStart = startOfWeek(month, { weekStartsOn: settings.weekStartsOn })
  const gridEnd = addDays(gridStart, 42)
  const list = useOccurrences(gridStart, gridEnd)
  const from = gridStart.getTime()
  const dots = React.useMemo(() => dotsByDay(list, new Date(from), addDays(new Date(from), 42)), [list, from])
  const range = view === "week" || view === "day" ? viewRange(view, date, settings, size === "sm") : null
  const band = range ? { from: range.days[0] ?? range.start, to: range.days[range.days.length - 1] ?? range.start } : undefined
  return (
    <MiniContext.Provider value={{ dots, band }}>
      <Calendar
        mode="single"
        required
        selected={date}
        onSelect={(d) => d && commands.goTo(d)}
        month={month}
        onMonthChange={(m) => {
          const day = Math.min(date.getDate(), new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate())
          commands.goTo(new Date(m.getFullYear(), m.getMonth(), day))
        }}
        today={now}
        weekStartsOn={settings.weekStartsOn}
        fixedWeeks
        showOutsideDays
        modifiers={band ? { band } : undefined}
        classNames={{
          month_caption: "flex h-8 items-center px-1 text-[13px] font-semibold",
          nav: "absolute top-0 right-0 flex items-center gap-0.5",
          button_previous: "inline-flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
          button_next: "inline-flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
          weekday: "flex-1 pb-1 text-[11px] font-medium text-muted-foreground uppercase",
          week: "mt-0.5 flex w-full",
          day: "relative flex-1 p-0 text-center",
          today: "",
          outside: "",
          selected: "",
        }}
        className="w-full bg-transparent p-0 [--cell-size:--spacing(8)]"
        components={{ DayButton: MiniDay }}
        labels={{ labelPrevious: () => "Previous month", labelNext: () => "Next month" }}
      />
    </MiniContext.Provider>
  )
}

function MiniDay({ day, modifiers, className, ...props }: DayButtonProps) {
  const { dots, band } = React.useContext(MiniContext)
  const list = dots.get(dateKey(day.date)) ?? []
  const count = list.length
  const shown = list.slice(0, 3)
  const ref = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])
  void className
  const button = (
    <button
      ref={ref}
      {...props}
      aria-label={undefined}
      className={cn(
        "relative mx-auto flex h-9 w-full flex-col items-center justify-start gap-0.5 rounded-md pt-1 font-mono text-[12px] tabular-nums outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
        modifiers.outside && "text-muted-foreground",
        modifiers.band && "rounded-none bg-accent",
        modifiers.band && band && isSameDay(day.date, band.from) && "rounded-l-md",
        modifiers.band && band && isSameDay(day.date, band.to) && "rounded-r-md",
        modifiers.selected && !modifiers.today && "ring-1 ring-primary ring-inset",
        modifiers.today && "bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
      )}
    >
      {day.date.getDate()}
      <span className="sr-only">
        , {dateShort(day.date)}
        {count ? `, ${count} event${count === 1 ? "" : "s"}` : ""}
        {modifiers.today ? ", today" : ""}
      </span>
      <span className="flex h-1.5 items-center gap-px" aria-hidden>
        {shown.map((o) => (
          <MiniDot key={o.key} o={o} today={!!modifiers.today} />
        ))}
        {count > 3 && <span className={cn("-mt-px text-[8px] leading-none font-medium text-foreground/70", modifiers.today && "text-primary-foreground/80")}>+{count - 3}</span>}
      </span>
    </button>
  )
  if (!count) return button
  return <Tip label={`${count} event${count === 1 ? "" : "s"}`}>{button}</Tip>
}

function MiniDot({ o, today }: { o: Occurrence; today: boolean }) {
  const { colors } = useEventLook(o)
  return <span className={cn("size-1 rounded-full", today ? "bg-primary-foreground/80" : colors.dot)} />
}

function Section({ title, count, children, defaultOpen = true }: { title: string; count?: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean }) {
  return (
    <Collapsible defaultOpen={defaultOpen} className="group/section">
      <CollapsibleTrigger className="flex h-8 w-full items-center gap-1 rounded-md px-1.5 text-[12px] font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
        <ChevronRightIcon className="size-3.5 transition-transform duration-150 group-data-[open]/section:rotate-90 motion-reduce:transition-none" />
        {title}
        {count !== undefined && <span className="ml-auto font-mono text-[11px] font-normal tabular-nums">{count}</span>}
      </CollapsibleTrigger>
      <CollapsibleContent className="pb-2">{children}</CollapsibleContent>
    </Collapsible>
  )
}

/** The five calendars (categories): colour checkbox, name and how many events the view shows; Show only on hover. */
function MyCalendars() {
  const { categories, hidden, set, view, date, settings, size } = useCalendar(
    useShallow((s) => ({ categories: s.categories, hidden: s.hidden, set: s.set, view: s.view, date: s.date, settings: s.settings, size: s.size }))
  )
  const commands = useCommands()
  const range = viewRange(view, date, settings, size === "sm")
  const list = useOccurrences(range.start, range.end)
  const counts = countByCategory(list)
  const all = hidden.length === 0
  const none = categories.every((c) => hidden.includes(c.id))
  const toggle = (id: string) => set({ hidden: hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id] })
  return (
    <Section title="My calendars">
      <div className="space-y-px">
        <label className="flex h-8 cursor-pointer items-center gap-2.5 rounded-md px-2 text-[13px] font-medium hover:bg-accent/60 pointer-coarse:h-10">
          <Checkbox
            checked={all}
            indeterminate={!all && !none}
            onCheckedChange={() => set({ hidden: all ? categories.map((c) => c.id) : [] })}
            aria-label="All calendars"
          />
          All
        </label>
        {categories.map((c) => {
          const on = !hidden.includes(c.id)
          return (
            <div key={c.id} className="group/row flex h-8 items-center gap-2.5 rounded-md px-2 hover:bg-accent/60 pointer-coarse:h-10">
              <Checkbox
                checked={on}
                onCheckedChange={() => toggle(c.id)}
                aria-label={`${c.name} calendar`}
                className={cn("border-transparent bg-muted", COLORS[c.color].check)}
              />
              <button type="button" onClick={() => toggle(c.id)} className="min-w-0 flex-1 truncate text-left text-[13px] outline-none" tabIndex={-1}>
                {c.name}
              </button>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums group-focus-within/row:hidden group-hover/row:hidden">{counts[c.id] ?? 0}</span>
              <Tip label={`Show only ${c.name}`}>
                <button
                  type="button"
                  onClick={() => set({ hidden: categories.filter((x) => x.id !== c.id).map((x) => x.id) })}
                  aria-label={`Show only ${c.name}`}
                  className="hidden size-6 items-center justify-center rounded text-muted-foreground outline-none group-focus-within/row:inline-flex group-hover/row:inline-flex hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <EyeIcon className="size-3.5" />
                </button>
              </Tip>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button
                      type="button"
                      aria-label={`${c.name} options`}
                      className="hidden size-6 items-center justify-center rounded text-muted-foreground outline-none group-focus-within/row:inline-flex group-hover/row:inline-flex hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[popup-open]:inline-flex"
                    />
                  }
                >
                  <MoreHorizontalIcon className="size-3.5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuItem onClick={() => set({ hidden: categories.filter((x) => x.id !== c.id).map((x) => x.id) })}>Show only this calendar</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => toggle(c.id)}>{on ? "Hide" : "Show"} {c.name}</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => {
                      const start = new Date(date)
                      start.setHours(9, 0, 0, 0)
                      commands.openCreate(start, new Date(start.getTime() + 3600000), false, { categoryId: c.id })
                    }}
                  >
                    <PlusIcon /> New {c.name} event
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        })}
      </div>
    </Section>
  )
}

/** Teammates with their photos: switching one on overlays their events (marked with their photo). */
function TeamCalendars() {
  const { people, me, team, set } = useCalendar(useShallow((s) => ({ people: s.people, me: s.me, team: s.team, set: s.set })))
  const teammates = people.filter((p) => p.id !== me && !p.external)
  return (
    <Section title="Team calendars" count={team.length ? `${team.length} on` : undefined} defaultOpen>
      <div className="space-y-px">
        {teammates.map((p) => {
          const on = team.includes(p.id)
          return (
            <label key={p.id} className="flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 hover:bg-accent/60 pointer-coarse:h-10">
              <Checkbox checked={on} onCheckedChange={() => set({ team: on ? team.filter((t) => t !== p.id) : [...team, p.id] })} aria-label={`${p.name}'s calendar`} />
              <PersonAvatar person={p} size="xs" className="size-6" />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-[13px]">{p.name}</span>
                <span className="block truncate text-[11px] text-muted-foreground">{p.role}</span>
              </span>
            </label>
          )
        })}
      </div>
    </Section>
  )
}

/** The next three events with a live countdown. */
function UpcomingCard() {
  const { events, now, tz, me, hidden, hour12 } = useCalendar(
    useShallow((s) => ({ events: s.events, now: s.now, tz: s.settings.timeZone, me: s.me, hidden: s.hidden, hour12: s.settings.hour12 }))
  )
  const commands = useCommands()
  const list = React.useMemo(() => upcoming(events, now, tz, { me, hidden, team: [] }), [events, now, tz, me, hidden])
  return (
    <section aria-label="Upcoming" className="mt-3 rounded-xl border bg-card p-3">
      <h2 className="mb-2 text-[12px] font-semibold text-muted-foreground">Upcoming</h2>
      {list.length === 0 && <p className="py-2 text-[12px] text-muted-foreground">Nothing coming up.</p>}
      <ul className="space-y-1">
        {list.map((o) => (
          <li key={o.key}>
            <UpcomingRow
              o={o}
              label={o.allDay ? `${isSameDay(o.start, now) ? "Today" : dateShort(o.start)} · All day` : `${isSameMonth(o.start, now) && isSameDay(o.start, now) ? "" : `${dateShort(o.start)} · `}${time(o.start, hour12)}`}
              countdown={o.start <= now ? "now" : countdown(o.start, now)}
              onOpen={(el) => {
                commands.goTo(o.start)
                commands.openQuickView(o.key, el)
              }}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

function UpcomingRow({ o, label, countdown, onOpen }: { o: Occurrence; label: string; countdown: string; onOpen: (el: HTMLElement) => void }) {
  const { colors, ooo } = useEventLook(o)
  const people = [...new Set([o.event.organizerId, ...(o.event.attendees ?? []).map((a) => a.personId)].filter(Boolean) as string[])]
  return (
    <button
      type="button"
      onClick={(e) => onOpen(e.currentTarget)}
      className="relative flex w-full items-center gap-2.5 rounded-lg py-1.5 pr-1.5 pl-3.5 text-left outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span aria-hidden className={cn("absolute inset-y-2 left-1 w-[3px] rounded-full", ooo ? "bg-muted-foreground/40" : colors.dot)} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="font-mono tabular-nums">{label}</span>
          <span aria-hidden>·</span>
          <span className={cn("font-medium", countdown === "now" ? "text-foreground" : "")}>{countdown}</span>
        </span>
        <span className="block truncate text-[13px] font-medium">{o.event.title}</span>
      </span>
      {people.length > 1 && <AvatarStack ids={people} max={3} size="xs" />}
    </button>
  )
}
