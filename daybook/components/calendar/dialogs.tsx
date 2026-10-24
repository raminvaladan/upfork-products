"use client"

import * as React from "react"
import { AlertTriangleIcon, PlusIcon, RepeatIcon, Trash2Icon } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { useCommands } from "./commands"
import { EventLine } from "./event-item"
import { dateLong } from "./format"
import { useOccurrences } from "./hooks"
import { occursOn } from "./logic"
import { CalendarSidebar } from "./sidebar"
import { useCalendar } from "./store"
import type { Scope } from "./types"
import { addDays, startOfDay } from "date-fns"

/** Every delete, and "Discard changes?", asks here (never window.confirm). */
export function ConfirmDialog() {
  const confirm = useCalendar((s) => s.confirm)
  const set = useCalendar((s) => s.set)
  const [shown, setShown] = React.useState(confirm)
  if (confirm && confirm !== shown) setShown(confirm)
  const destructive = shown?.tone !== "default"
  const close = (ok: boolean) => {
    const c = confirm
    set({ confirm: null })
    if (ok) c?.onConfirm()
    else c?.onCancel?.()
  }
  return (
    <AlertDialog open={!!confirm} onOpenChange={(o) => !o && close(false)}>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogMedia className={cn(destructive ? "bg-destructive/10 text-destructive dark:bg-destructive/20" : "bg-muted text-foreground")}>
            {destructive ? <Trash2Icon /> : <AlertTriangleIcon />}
          </AlertDialogMedia>
          <AlertDialogTitle>{shown?.title}</AlertDialogTitle>
          <AlertDialogDescription>{shown?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{shown?.action === "Discard" ? "Keep editing" : "Cancel"}</AlertDialogCancel>
          <AlertDialogAction variant={destructive ? "destructive" : "default"} onClick={() => close(true)}>
            {shown?.action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** A repeating event: This event / This and following events / All events. */
export function ScopeDialog() {
  const ask = useCalendar((s) => s.scopeAsk)
  const set = useCalendar((s) => s.set)
  const [shown, setShown] = React.useState(ask)
  const [scope, setScope] = React.useState<Scope>("this")
  if (ask && ask !== shown) {
    setShown(ask)
    setScope("this")
  }
  const done = (value: Scope | null) => {
    const a = ask
    set({ scopeAsk: null })
    a?.resolve(value)
  }
  const destructive = shown?.action === "Delete"
  const options: [Scope, string][] = [
    ["this", "This event"],
    ["following", "This and following events"],
    ...(shown?.allowAll ? ([["all", "All events"]] as [Scope, string][]) : []),
  ]
  return (
    <AlertDialog open={!!ask} onOpenChange={(o) => !o && done(null)}>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogMedia className={cn(destructive ? "bg-destructive/10 text-destructive dark:bg-destructive/20" : "bg-muted text-foreground")}>
            {destructive ? <Trash2Icon /> : <RepeatIcon />}
          </AlertDialogMedia>
          <AlertDialogTitle>{shown?.title}</AlertDialogTitle>
          <AlertDialogDescription>This event repeats. Which dates should change?</AlertDialogDescription>
        </AlertDialogHeader>
        <div role="radiogroup" aria-label="Apply to" className="grid gap-1">
          {options.map(([value, label]) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-[13px] transition-colors hover:bg-accent/60",
                scope === value && "border-primary bg-accent/60"
              )}
            >
              <input type="radio" name="scope" value={value} checked={scope === value} onChange={() => setScope(value)} className="size-4 accent-current" />
              {label}
            </label>
          ))}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant={destructive ? "destructive" : "default"} onClick={() => done(scope)}>
            {shown?.action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

const SHORTCUTS: [string[][], string][] = [
  [[["M"], ["W"], ["D"], ["A"]], "Month / Week / Day / Agenda"],
  [[["T"]], "Today"],
  [[["J"], ["K"]], "Next / previous period"],
  [[["←"], ["→"]], "Previous / next period (outside a grid)"],
  [[["C"]], "New event"],
  [[["/"]], "Search"],
  [[["↑"], ["↓"], ["←"], ["→"]], "Move between days or slots"],
  [[["Enter"]], "Open the focused day or event"],
  [[["Space"]], "Pick up the focused event, arrows move it"],
  [[["Delete"]], "Delete the focused event (asks first)"],
  [[["Esc"]], "Close"],
  [[["["]], "Show or hide the sidebar"],
  [[["Ctrl", "Enter"]], "Save the event form"],
  [[["?"]], "This list"],
]

export function ShortcutsDialog() {
  const open = useCalendar((s) => s.shortcutsOpen)
  const set = useCalendar((s) => s.set)
  return (
    <Dialog open={open} onOpenChange={(o) => set({ shortcutsOpen: o })}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>They pause while you type in a field.</DialogDescription>
        </DialogHeader>
        <dl className="grid gap-0.5 text-sm">
          {SHORTCUTS.map(([combos, what]) => (
            <div key={what} className="flex items-center justify-between gap-4 rounded-md px-2 py-1.5 odd:bg-muted/50">
              <dt className="text-foreground/85">{what}</dt>
              <dd className="flex flex-wrap items-center justify-end gap-1.5">
                {combos.map((keys, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <span className="text-xs text-muted-foreground">/</span>}
                    <KbdGroup>
                      {keys.map((k) => (
                        <Kbd key={k}>{k}</Kbd>
                      ))}
                    </KbdGroup>
                  </React.Fragment>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  )
}

/** Narrow layouts: the sidebar slides in as a sheet. */
export function NavSheet() {
  const open = useCalendar((s) => s.navOpen)
  const set = useCalendar((s) => s.set)
  const date = useCalendar((s) => s.date)
  // Picking a day closes the sheet.
  const first = React.useRef(true)
  React.useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    set({ navOpen: false })
  }, [date, set])
  return (
    <Sheet open={open} onOpenChange={(o) => set({ navOpen: o })}>
      <SheetContent side="left" className="w-[min(22rem,88vw)] gap-0 p-0 data-[side=left]:sm:max-w-sm">
        <SheetHeader className="sr-only">
          <SheetTitle>Calendars</SheetTitle>
          <SheetDescription>New event, the month, your calendars and teammates</SheetDescription>
        </SheetHeader>
        <CalendarSidebar className="h-full pt-10" />
      </SheetContent>
    </Sheet>
  )
}

/** Phones, Month view: tapping a day lists its events in a bottom sheet. */
export function DaySheet() {
  const day = useCalendar((s) => s.daySheet)
  const set = useCalendar((s) => s.set)
  const commands = useCommands()
  const [shown, setShown] = React.useState(day)
  if (day && day !== shown) setShown(day)
  const d = startOfDay(shown ?? new Date())
  const list = useOccurrences(d, addDays(d, 1)).filter((o) => occursOn(o, d))
  return (
    <Sheet open={!!day} onOpenChange={(o) => !o && set({ daySheet: null })}>
      <SheetContent side="bottom" className="max-h-[75dvh] gap-0 rounded-t-2xl p-0">
        <SheetHeader className="border-b px-4 py-3">
          <SheetTitle>{dateLong(d)}</SheetTitle>
          <SheetDescription>
            {list.length} event{list.length === 1 ? "" : "s"}
          </SheetDescription>
        </SheetHeader>
        <div className="overflow-y-auto p-2">
          {list.length === 0 && <p className="py-6 text-center text-[13px] text-muted-foreground">Nothing planned.</p>}
          {list.map((o) => (
            <EventLine
              key={o.key}
              o={o}
              day={d}
              onSelect={() => {
                set({ daySheet: null })
                commands.openEdit(o.key)
              }}
            />
          ))}
        </div>
        <div className="border-t p-3">
          <Button
            className="h-10 w-full"
            onClick={() => {
              set({ daySheet: null })
              const start = new Date(d)
              start.setHours(9, 0, 0, 0)
              commands.openCreate(start, new Date(start.getTime() + 3600000), false)
            }}
          >
            <PlusIcon /> New event
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
