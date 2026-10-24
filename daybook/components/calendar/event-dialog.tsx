"use client"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import { ArrowRightIcon, CopyIcon, MapPinIcon, Trash2Icon, VideoIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { useShallow } from "zustand/react/shallow"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { draftSpan, validate, type Draft } from "./actions"
import { useCommands } from "./commands"
import { COLORS } from "./data"
import { AttendeePicker, DateField, RemindersField, RepeatField, TimeCombobox } from "./fields"
import { dateKey, parseDateKey } from "./format"
import { TimeZonePicker } from "./settings"
import { useCalendar } from "./store"
import { addDays, differenceInCalendarDays } from "date-fns"

const DescriptionEditor = React.lazy(() => import("./description-editor"))

const meetCode = () => {
  const a = "abcdefghijkmnopqrstuvwxyz"
  const pick = (n: number) => Array.from({ length: n }, () => a[Math.floor(Math.random() * a.length)]).join("")
  return `https://meet.example.com/${pick(3)}-${pick(4)}-${pick(3)}`
}

/** Create Event / Edit Event: every field, validation, Repeat, reminders, people, Delete, ⌘/Ctrl+Enter to save. */
export function EventDialog() {
  const editor = useCalendar((s) => s.editor)
  const set = useCalendar((s) => s.set)
  const commands = useCommands()
  const open = !!editor
  const [draft, setDraft] = React.useState<Draft | null>(editor?.draft ?? null)
  const [initial, setInitial] = React.useState("")
  const [submitted, setSubmitted] = React.useState(false)
  const [touched, setTouched] = React.useState(false)
  const [stamp, setStamp] = React.useState<object | null>(null)
  if (editor && stamp !== editor) {
    setStamp(editor)
    setDraft(editor.draft)
    setInitial(JSON.stringify(editor.draft))
    setSubmitted(false)
    setTouched(false)
  }
  const dirty = !!draft && JSON.stringify(draft) !== initial
  React.useEffect(() => set({ dirty }), [dirty, set])

  const requestClose = () => {
    if (!dirty) return commands.closeEditor()
    set({
      confirm: {
        title: "Discard changes?",
        description: "Your changes to this event haven't been saved.",
        action: "Discard",
        tone: "destructive",
        onConfirm: () => commands.closeEditor(),
      },
    })
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(v, details) => {
        if (v) return
        // Escape in an open list (people, Repeat, a time) closes only that list.
        if (details?.reason === "escape-key" && document.querySelector('[role="listbox"], [data-slot="combobox-content"], [data-slot="select-content"]')) return
        requestClose()
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[min(860px,calc(100dvh-2rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(56rem,calc(100%-2rem))] max-sm:inset-0 max-sm:top-0 max-sm:left-0 max-sm:h-dvh max-sm:max-h-none max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none"
      >
        {editor && draft && (
          <EditorBody
            mode={editor.mode}
            draft={draft}
            setDraft={(fn) => {
              setTouched(true)
              setDraft((d) => (d ? fn(d) : d))
            }}
            submitted={submitted}
            touched={touched}
            onSubmit={() => {
              setSubmitted(true)
              if (Object.keys(validate(draft)).length) return
              commands.save(draft)
            }}
            onClose={requestClose}
            onDelete={() => {
              const o = editor.key ? commands.find(editor.key) : null
              if (o) commands.remove(o)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function EditorBody({
  mode,
  draft,
  setDraft,
  submitted,
  touched,
  onSubmit,
  onClose,
  onDelete,
}: {
  mode: "create" | "edit"
  draft: Draft
  setDraft: (fn: (d: Draft) => Draft) => void
  submitted: boolean
  touched: boolean
  onSubmit: () => void
  onClose: () => void
  onDelete: () => void
}) {
  const { categories, people, me, hour12, weekStartsOn } = useCalendar(
    useShallow((s) => ({ categories: s.categories, people: s.people, me: s.me, hour12: s.settings.hour12, weekStartsOn: s.settings.weekStartsOn }))
  )
  const errors = validate(draft)
  const valid = Object.keys(errors).length === 0
  const [titleLeft, setTitleLeft] = React.useState(false)
  const titleError = (submitted || titleLeft) && errors.title ? errors.title : undefined
  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }))
  const start = parseDateKey(draft.startDate)
  const sameDay = draft.startDate === draft.endDate
  const titleRef = React.useRef<HTMLInputElement>(null)

  /** Moving the start keeps the length (Google Calendar's behaviour). */
  const setStart = (date: string, minutes: number) =>
    setDraft((d) => {
      const { start: s0, end: e0 } = draftSpan(d)
      const length = e0.getTime() - s0.getTime()
      const next = { ...d, startDate: date, startTime: minutes }
      const { start: s1 } = draftSpan(next)
      const end = new Date(s1.getTime() + length)
      if (d.allDay) {
        const days = differenceInCalendarDays(parseDateKey(d.endDate), parseDateKey(d.startDate))
        return { ...next, endDate: dateKey(addDays(parseDateKey(date), days)) }
      }
      return { ...next, endDate: dateKey(end), endTime: end.getHours() * 60 + end.getMinutes() }
    })

  return (
    <form
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault()
          onSubmit()
        }
      }}
    >
      <div className="flex items-start gap-3 border-b px-5 pt-4 pb-3">
        <div className="min-w-0 flex-1">
          <DialogTitle className="text-[15px] font-semibold">{mode === "create" ? "Create Event" : "Edit Event"}</DialogTitle>
          <DialogDescription className="text-[12px]">{mode === "create" ? "Add a new event to your calendar" : "Edit the details of this event"}</DialogDescription>
        </div>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose} className="-mr-1.5 pointer-coarse:size-10">
          <XIcon />
        </Button>
      </div>

      <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_18.5rem]">
        <div className="space-y-5 px-5 py-4">
          <div>
            <input
              ref={titleRef}
              autoFocus
              value={draft.title}
              onChange={(e) => patch({ title: e.target.value })}
              onBlur={() => setTitleLeft(true)}
              placeholder="Add title"
              aria-label="Title"
              aria-invalid={!!titleError || undefined}
              aria-describedby={titleError ? "event-title-error" : undefined}
              className="w-full bg-transparent text-[22px] leading-tight font-semibold tracking-tight outline-none placeholder:text-muted-foreground/60"
            />
            <div className={cn("mt-1 h-px bg-border", titleError && "bg-destructive")} />
            {titleError && (
              <p id="event-title-error" role="alert" className="mt-1.5 text-[12px] font-medium text-destructive">
                {titleError}
              </p>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <DateField value={draft.startDate} onChange={(v) => setStart(v, draft.startTime)} label="Start date" weekStartsOn={weekStartsOn} />
              <AnimatePresence initial={false}>
                {!draft.allDay && (
                  <motion.div key="st" initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: "auto" }} exit={{ opacity: 0, width: 0 }} transition={{ duration: 0.18, ease: "easeOut" }}>
                    <TimeCombobox value={draft.startTime} onChange={(m) => setStart(draft.startDate, m)} hour12={hour12} label="Start time" />
                  </motion.div>
                )}
              </AnimatePresence>
              <ArrowRightIcon aria-hidden className="size-4 text-muted-foreground" />
              <AnimatePresence initial={false}>
                {!draft.allDay && (
                  <motion.div key="et" initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: "auto" }} exit={{ opacity: 0, width: 0 }} transition={{ duration: 0.18, ease: "easeOut" }}>
                    <TimeCombobox
                      value={draft.endTime}
                      onChange={(m) => patch({ endTime: m })}
                      hour12={hour12}
                      from={sameDay ? draft.startTime : undefined}
                      label="End time"
                      invalid={!!errors.end}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
              <DateField value={draft.endDate} onChange={(v) => patch({ endDate: v })} label="End date" weekStartsOn={weekStartsOn} />
            </div>
            {errors.end && (touched || submitted) && (
              <p role="alert" className="text-[12px] font-medium text-destructive">
                {errors.end}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="flex items-center gap-2">
                <Switch id="event-all-day" checked={draft.allDay} onCheckedChange={(v) => patch({ allDay: v, ...(v ? { endDate: draft.endDate < draft.startDate ? draft.startDate : draft.endDate } : {}) })} />
                <Label htmlFor="event-all-day" className="text-[13px] font-normal">
                  All day
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch id="event-ooo" checked={draft.kind === "out-of-office"} onCheckedChange={(v) => patch({ kind: v ? "out-of-office" : "event" })} />
                <Label htmlFor="event-ooo" className="text-[13px] font-normal">
                  Out of office
                </Label>
              </div>
            </div>
            <div className="max-w-sm">
              <Label className="mb-1.5 block text-[12px] text-muted-foreground">Repeat</Label>
              <RepeatField value={draft.recurrence} onChange={(r) => patch({ recurrence: r })} start={start} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="event-location" className="text-[12px] text-muted-foreground">
              Location
            </Label>
            <div className="relative">
              <MapPinIcon aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="event-location" value={draft.location} onChange={(e) => patch({ location: e.target.value })} placeholder="Add a place or address" className="h-9 pl-8" />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[12px] text-muted-foreground">Video call</span>
            {draft.videoUrl ? (
              <div className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5">
                <VideoIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                <a href={draft.videoUrl} target="_blank" rel="noreferrer noopener" className="min-w-0 flex-1 truncate font-mono text-[12px] underline-offset-2 hover:underline">
                  {draft.videoUrl.replace(/^https?:\/\//, "")}
                </a>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Copy the call link"
                  onClick={() => navigator.clipboard?.writeText(draft.videoUrl).then(() => toast("Call link copied"))}
                >
                  <CopyIcon />
                </Button>
                <Button type="button" variant="ghost" size="icon-xs" aria-label="Remove the video call" onClick={() => patch({ videoUrl: "" })}>
                  <XIcon />
                </Button>
              </div>
            ) : (
              <Button type="button" variant="outline" size="sm" onClick={() => patch({ videoUrl: meetCode() })}>
                <VideoIcon /> Add video call
              </Button>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="block text-[12px] text-muted-foreground">Description</span>
            <React.Suspense fallback={<Skeleton className="h-[136px] w-full rounded-lg" />}>
              <DescriptionEditor value={draft.description} onChange={(html) => patch({ description: html })} />
            </React.Suspense>
          </div>
        </div>

        <div className="space-y-5 border-t bg-muted/20 px-5 py-4 md:border-t-0 md:border-l">
          <div className="space-y-1.5">
            <span className="block text-[12px] text-muted-foreground" id="event-calendar-label">
              Calendar
            </span>
            <div role="radiogroup" aria-labelledby="event-calendar-label" className="flex flex-wrap gap-1.5">
              {categories.map((c) => {
                const on = c.id === draft.categoryId
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => patch({ categoryId: c.id })}
                    className={cn(
                      "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-9",
                      on ? cn(COLORS[c.color].chip, "border-transparent") : "bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    <span aria-hidden className={cn("size-2 rounded-full", COLORS[c.color].dot)} />
                    {c.name}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="space-y-1.5">
            <span className="block text-[12px] text-muted-foreground">People</span>
            <AttendeePicker people={people} organizerId={draft.organizerId} value={draft.attendees} onChange={(attendees) => patch({ attendees })} me={me} />
          </div>
          <div className="space-y-1.5">
            <span className="block text-[12px] text-muted-foreground">Reminders</span>
            <RemindersField value={draft.reminders} onChange={(reminders) => patch({ reminders })} />
          </div>
          {!draft.allDay && (
            <div className="space-y-1.5">
              <Label htmlFor="event-tz" className="text-[12px] text-muted-foreground">
                Time zone
              </Label>
              <TimeZonePicker id="event-tz" value={draft.timeZone} onChange={(timeZone) => patch({ timeZone })} className="w-full" />
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 border-t px-5 py-3">
        {mode === "edit" && (
          <Button type="button" variant="destructive" size="sm" onClick={onDelete}>
            <Trash2Icon /> Delete
          </Button>
        )}
        <span className="ml-auto hidden text-[11px] text-muted-foreground sm:inline">
          <kbd className="font-sans">Ctrl</kbd> + <kbd className="font-sans">Enter</kbd> to save
        </span>
        <Button type="button" variant="outline" size="sm" onClick={onClose} className="max-sm:ml-auto">
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={!valid} className="min-w-16">
          Save
        </Button>
      </div>
    </form>
  )
}
