"use client"

import * as React from "react"
import { CalendarCheckIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, KeyboardIcon, MenuIcon, PanelLeftIcon } from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import { Tip } from "./bits"
import { useCommands } from "./commands"
import { monthShort } from "./format"
import { viewTitle } from "./logic"
import { CalendarSearch } from "./search"
import { SettingsPopover } from "./settings"
import { useCalendar } from "./store"
import type { View } from "./types"

export const VIEWS: { id: View; label: string; key: string }[] = [
  { id: "month", label: "Month", key: "M" },
  { id: "week", label: "Week", key: "W" },
  { id: "day", label: "Day", key: "D" },
  { id: "agenda", label: "Agenda", key: "A" },
]

export function CalendarToolbar() {
  const { view, date, settings, size, sidebarOpen, set } = useCalendar(
    useShallow((s) => ({ view: s.view, date: s.date, settings: s.settings, size: s.size, sidebarOpen: s.sidebarOpen, set: s.set }))
  )
  const commands = useCommands()
  const wide = size === "xl" || size === "lg"
  const compact = !wide
  const title = viewTitle(view, date, settings, size === "sm")
  const unit = view === "month" ? "month" : view === "week" ? (size === "sm" ? "3 days" : "week") : view === "day" ? "day" : "30 days"
  const viewSelect = (
    <Select value={view} onValueChange={(v) => v && commands.setView(v as View)}>
      <SelectTrigger size="sm" aria-label={`View: ${VIEWS.find((x) => x.id === view)?.label}`} className="w-[6.5rem] pointer-coarse:h-10">
        <SelectValue>{(v: View) => VIEWS.find((x) => x.id === v)?.label}</SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        {VIEWS.map((v) => (
          <SelectItem key={v.id} value={v.id}>
            {v.label}
            <kbd className="ml-auto pl-4 font-sans text-[11px] text-muted-foreground">{v.key}</kbd>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
  if (size === "sm")
    return (
      <div className="shrink-0 space-y-1 border-b px-2 py-1.5" role="toolbar" aria-label="Calendar">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" aria-label="Open calendars" onClick={() => set({ navOpen: true })} className="size-10">
            <MenuIcon />
          </Button>
          <div className="min-w-0 flex-1">
            <TitlePicker title={title} />
          </div>
          <CalendarSearch />
          <SettingsPopover />
        </div>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm" onClick={commands.today} className="h-10">
            <CalendarCheckIcon /> Today
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={`Previous ${unit}`} onClick={() => commands.step(-1)} className="size-10">
            <ChevronLeftIcon />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={`Next ${unit}`} onClick={() => commands.step(1)} className="size-10">
            <ChevronRightIcon />
          </Button>
          <div className="ml-auto">{viewSelect}</div>
        </div>
      </div>
    )
  return (
    <div className="flex h-14 shrink-0 items-center gap-1.5 border-b px-2 sm:gap-2 sm:px-3" role="toolbar" aria-label="Calendar">
      {wide ? (
        <Tip label={sidebarOpen ? "Hide sidebar" : "Show sidebar"} kbd="[">
          <Button variant="ghost" size="icon-sm" aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"} aria-pressed={sidebarOpen} onClick={() => set({ sidebarOpen: !sidebarOpen })}>
            <PanelLeftIcon />
          </Button>
        </Tip>
      ) : (
        <Tip label="Calendars" kbd="[">
          <Button variant="ghost" size="icon-sm" aria-label="Open calendars" onClick={() => set({ navOpen: true })} className="pointer-coarse:size-10">
            <MenuIcon />
          </Button>
        </Tip>
      )}
      <Tip label="Today" kbd="T">
        <Button variant="outline" size={compact ? "icon-sm" : "sm"} onClick={commands.today} aria-label="Today" className="pointer-coarse:size-10 sm:pointer-coarse:w-auto">
          <CalendarCheckIcon />
          {!compact && "Today"}
        </Button>
      </Tip>
      <div className="flex items-center">
        <Tip label={`Previous ${unit}`} kbd="K">
          <Button variant="ghost" size="icon-sm" aria-label={`Previous ${unit}`} onClick={() => commands.step(-1)} className="pointer-coarse:size-10">
            <ChevronLeftIcon />
          </Button>
        </Tip>
        <Tip label={`Next ${unit}`} kbd="J">
          <Button variant="ghost" size="icon-sm" aria-label={`Next ${unit}`} onClick={() => commands.step(1)} className="pointer-coarse:size-10">
            <ChevronRightIcon />
          </Button>
        </Tip>
      </div>
      <TitlePicker title={title} />
      <div className="ml-auto flex items-center gap-1">
        <CalendarSearch />
        <SettingsPopover />
        {size === "xl" ? <ViewSegments /> : viewSelect}
        {wide && (
          <Tip label="Keyboard shortcuts" kbd="?">
            <Button variant="ghost" size="icon-sm" aria-label="Keyboard shortcuts" onClick={() => set({ shortcutsOpen: true })}>
              <KeyboardIcon />
            </Button>
          </Tip>
        )}
      </div>
    </div>
  )
}

/** Month / Week / Day / Agenda as a segmented control (wide screens). */
function ViewSegments() {
  const view = useCalendar((s) => s.view)
  const commands = useCommands()
  return (
    <ToggleGroup
      value={[view]}
      onValueChange={(v) => v[0] && commands.setView(v[0] as View)}
      aria-label="View"
      spacing={0}
      className="rounded-lg bg-muted p-0.5"
    >
      {VIEWS.map((v) => (
        <Tip key={v.id} label={v.label} kbd={v.key}>
          <ToggleGroupItem
            value={v.id}
            size="sm"
            className="h-7 rounded-md! border-0 px-3 text-[13px] text-foreground/70 data-pressed:bg-background data-pressed:text-foreground data-pressed:shadow-sm"
          >
            {v.label}
          </ToggleGroupItem>
        </Tip>
      ))}
    </ToggleGroup>
  )
}

/** The title doubles as a month and year picker. */
function TitlePicker({ title }: { title: string }) {
  const date = useCalendar((s) => s.date)
  const commands = useCommands()
  const [open, setOpen] = React.useState(false)
  const [year, setYear] = React.useState(date.getFullYear())
  return (
    <Popover
      open={open}
      onOpenChange={(v) => {
        if (v) setYear(date.getFullYear())
        setOpen(v)
      }}
    >
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={`${title}. Pick a month`}
            className="group/title flex max-w-full min-w-0 items-center gap-1 rounded-md px-1.5 py-1 text-[17px] font-semibold tracking-tight outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring @3xl:text-[20px]"
          />
        }
      >
        <span className="truncate" aria-live="polite">
          {title}
        </span>
        <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[popup-open]/title:rotate-180 motion-reduce:transition-none" />
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Pick a month" className="w-64 p-3">
        <div className="mb-2 flex items-center justify-between">
          <Button variant="ghost" size="icon-sm" aria-label="Previous year" onClick={() => setYear((y) => y - 1)}>
            <ChevronLeftIcon />
          </Button>
          <span className="font-mono text-[14px] font-semibold tabular-nums">{year}</span>
          <Button variant="ghost" size="icon-sm" aria-label="Next year" onClick={() => setYear((y) => y + 1)}>
            <ChevronRightIcon />
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-1" role="grid" aria-label={`Months of ${year}`}>
          {Array.from({ length: 12 }, (_, m) => {
            const on = date.getFullYear() === year && date.getMonth() === m
            const first = new Date(year, m, 1)
            return (
              <button
                key={m}
                type="button"
                aria-current={on ? "date" : undefined}
                onClick={() => {
                  const day = Math.min(date.getDate(), new Date(year, m + 1, 0).getDate())
                  commands.goTo(new Date(year, m, day))
                  setOpen(false)
                }}
                className={cn(
                  "h-9 rounded-md text-[13px] outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                  on && "bg-primary text-primary-foreground hover:bg-primary/90"
                )}
              >
                {monthShort(first)}
              </button>
            )
          })}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 w-full"
          onClick={() => {
            commands.today()
            setOpen(false)
          }}
        >
          This month
        </Button>
      </PopoverContent>
    </Popover>
  )
}
