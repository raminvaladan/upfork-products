"use client"

import * as React from "react"
import { Command as CommandPrimitive } from "cmdk"
import { MapPinIcon, SearchIcon } from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { CategoryDot, OwnerMark, Tip } from "./bits"
import { useCommands } from "./commands"
import { dateKey, dateLong, relativeDay, time } from "./format"
import { useCategories } from "./hooks"
import { searchEvents } from "./logic"
import { useCalendar, useCalendarApi } from "./store"
import type { Occurrence } from "./types"

/** Search (/): title, place, description and people; results by date; Enter jumps there and opens the event. */
export function CalendarSearch() {
  const { open, set, events, people, tz, now, me, hidden, team, hour12 } = useCalendar(
    useShallow((s) => ({
      open: s.searchOpen,
      set: s.set,
      events: s.events,
      people: s.people,
      tz: s.settings.timeZone,
      now: s.now,
      me: s.me,
      hidden: s.hidden,
      team: s.team,
      hour12: s.settings.hour12,
    }))
  )
  const api = useCalendarApi()
  const commands = useCommands()
  const categories = useCategories()
  const [query, setQuery] = React.useState("")
  const trigger = React.useRef<HTMLButtonElement>(null)
  const results = React.useMemo(() => searchEvents(events, query, people, tz, now, { me, hidden, team }), [events, query, people, tz, now, me, hidden, team])
  const groups = React.useMemo(() => {
    const map = new Map<string, Occurrence[]>()
    for (const o of results) {
      const k = dateKey(o.start)
      map.set(k, [...(map.get(k) ?? []), o])
    }
    return [...map.values()]
  }, [results])

  const pick = (o: Occurrence) => {
    set({ searchOpen: false })
    setQuery("")
    commands.goTo(o.start, api.getState().view === "agenda" ? undefined : api.getState().view)
    // Open it next to the event once the view has drawn it; else next to the search button.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = document.querySelector(`[data-occurrence-key="${CSS.escape(o.key)}"]`)
        el?.scrollIntoView({ block: "nearest" })
        commands.openQuickView(o.key, el ?? trigger.current ?? document.body)
      })
    )
  }

  return (
    <Popover open={open} onOpenChange={(v) => set({ searchOpen: v })}>
      <Tip label="Search events" kbd="/">
        <PopoverTrigger render={<Button ref={trigger} variant="ghost" size="icon-sm" aria-label="Search events" className="pointer-coarse:size-10" />}>
          <SearchIcon />
        </PopoverTrigger>
      </Tip>
      <PopoverContent align="end" aria-label="Search events" className="w-[min(26rem,calc(100vw-24px))] p-0">
        <Command shouldFilter={false} label="Search events" className="rounded-lg!">
          <div className="flex items-center gap-2 border-b px-3">
            <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
            <CommandPrimitive.Input
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder="Search title, place, notes or people"
              className="h-11 w-full bg-transparent text-[14px] outline-none placeholder:text-muted-foreground"
            />
          </div>
          <CommandList className="max-h-[min(24rem,60vh)] p-1">
            {query.trim() ? (
              <CommandEmpty>No events match “{query.trim()}”.</CommandEmpty>
            ) : (
              <p className="px-3 py-6 text-center text-[13px] text-muted-foreground">Type to search your calendars and the teammates&apos; you show.</p>
            )}
            {groups.map((list) => {
              const day = list[0].start
              return (
                <CommandGroup key={dateKey(day)} heading={`${relativeDay(day, now) ? `${relativeDay(day, now)} · ` : ""}${dateLong(day)}${day.getFullYear() !== now.getFullYear() ? `, ${day.getFullYear()}` : ""}`}>
                  {list.map((o) => {
                    const people = (o.event.attendees ?? []).length
                    return (
                      <CommandPrimitive.Item
                        key={o.key}
                        value={o.key}
                        onSelect={() => pick(o)}
                        className={cn(
                          "flex cursor-default items-center gap-2.5 rounded-md px-2 py-2 outline-none data-[selected=true]:bg-accent"
                        )}
                      >
                        <CategoryDot category={categories.get(o.event.categoryId)} />
                        <span className="w-16 shrink-0 font-mono text-[11px] text-foreground/65 tabular-nums">{o.allDay ? "All day" : time(o.start, hour12)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <OwnerMark id={o.owner} />
                            <span className="truncate text-[13px] font-medium">{o.event.title}</span>
                          </span>
                          {(o.event.location || people > 0) && (
                            <span className="flex items-center gap-1 truncate text-[11px] text-foreground/65">
                              {o.event.location && <MapPinIcon aria-hidden className="size-3 shrink-0" />}
                              {[o.event.location, people ? `${people} guest${people === 1 ? "" : "s"}` : null].filter(Boolean).join(" · ")}
                            </span>
                          )}
                        </span>
                      </CommandPrimitive.Item>
                    )
                  })}
                </CommandGroup>
              )
            })}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
