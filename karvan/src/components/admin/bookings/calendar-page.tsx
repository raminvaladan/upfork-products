"use client"

import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { DndContext, KeyboardCode, KeyboardSensor, PointerSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors, type CollisionDetection, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core"
import { ChevronLeft, ChevronRight, Filter, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useMemo, useRef, useState, type ReactNode } from "react"
import { toast } from "sonner"

import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { jumpCoordinates, useDropGuard } from "@/components/admin/ops-dnd"
import { PageHeader } from "@/components/admin/page-header"
import { StatusChip } from "@/components/data-table/columns"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { LocaleCalendar } from "@/components/ui/date-picker"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { hrefFor, routeById } from "@/config/routes"
import { daysFrom, dayOfMonth, monthLabel, monthWeeks, shiftMonth, weekdayLabel, weekStartOf } from "@/lib/admin/calendar-days"
import { useBookingRows } from "@/lib/api/console-hooks"
import { useApiQuery } from "@/lib/api/hooks"
import { opsApi, type OpsSchedule } from "@/lib/api/ops"
import { useToday } from "@/lib/clock-react"
import { addDays, diffDays, type ISODate } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import type { BookingStatus } from "@/lib/schemas/commerce"
import { dateOf, dayOf } from "@/lib/site/trip-search"
import { useInlineSize } from "@/lib/use-inline-size"
import { cn } from "@/lib/utils"

import { OpsSelect } from "./actions"
import { MoveConfirm, MovePicker, type MoveRequest } from "./move"
import { STATUS_TONES, STYLE_GROUPS, styleSlot } from "./shared"
import { BookingsViews, NewBookingButton } from "./views"

type View = "month" | "week" | "timeline"
type CalEvent = { ref: string; tourId: string; departureId: string; title: string; customer: string; start: ISODate; end: ISODate; status: BookingStatus; slot: number; seats: number }
type Target = { departureId: string; startDate: ISODate }

const STATUSES: BookingStatus[] = ["pending", "confirmed", "deposit_paid", "fully_paid", "completed", "cancelled"]
const TIMELINE_DAYS = 42
const MONTH_CHIPS = 3

/** Pointer first (the cell under the finger), then whatever the dragged bar overlaps: the keyboard centres it on a cell. */
const collide: CollisionDetection = (args) => {
  const hits = pointerWithin(args)
  return hits.length > 0 ? hits : rectIntersection(args)
}

/**
 * Row 50's calendar: Month, Week and Timeline (resource rows are tours), coloured by tour style, with a booking dragged to another date of its
 * tour and confirmed with the new price and any refund (`previewMove`), or moved from its card's date list without a pointer (§14).
 */
export function BookingsCalendarPage() {
  const t = useTranslations("adminBookings.calendar")
  const ts = useTranslations("admin.status")
  const locale = useLocale() as Locale
  const today = useToday()
  const rows = useBookingRows()
  const schedule = useApiQuery(["ops", "schedule"], () => opsApi.schedule())
  const [view, setView] = useState<View>("month")
  const [anchor, setAnchor] = useState<ISODate>(today)
  const [styles, setStyles] = useState<Set<number>>(() => new Set(STYLE_GROUPS.map((group) => group.slot)))
  const [statuses, setStatuses] = useState<Set<BookingStatus>>(() => new Set(STATUSES.filter((status) => status !== "cancelled")))
  const [tourId, setTourId] = useState("all")
  const [moving, setMoving] = useState<MoveRequest | null>(null)
  const [active, setActive] = useState<CalEvent | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const guard = useDropGuard()
  const box = useRef<HTMLDivElement>(null)
  const width = useInlineSize(box)
  const narrow = width !== null && width < 640

  const events = useMemo<CalEvent[]>(
    () =>
      (rows.data ?? [])
        .filter((row) => row.tour && statuses.has(row.booking.status) && styles.has(styleSlot(row.tour.style)) && (tourId === "all" || row.tour.id === tourId))
        .map((row) => ({
          ref: row.booking.id,
          tourId: row.booking.tourId,
          departureId: row.booking.departureId,
          title: row.tour?.title[locale] ?? "",
          customer: row.customer?.name[locale] ?? "",
          start: row.booking.startDate,
          end: row.booking.endDate,
          status: row.booking.status,
          slot: styleSlot(row.tour?.style ?? "cultural"),
          seats: row.seats,
        }))
        .sort((a, b) => a.start.localeCompare(b.start) || a.ref.localeCompare(b.ref)),
    [rows.data, statuses, styles, tourId, locale],
  )

  // The dates a booking may move to: its own tour's, later than today, with room for its party.
  const targetsOf = useMemo(() => {
    const byTour = new Map<string, OpsSchedule["departures"]>()
    for (const departure of schedule.data?.departures ?? []) {
      const list = byTour.get(departure.tourId) ?? []
      list.push(departure)
      byTour.set(departure.tourId, list)
    }
    return (event: CalEvent) => (byTour.get(event.tourId) ?? []).filter((departure) => departure.id !== event.departureId && departure.startDate > today && departure.seatsLeft >= event.seats && departure.status !== "cancelled")
  }, [schedule.data, today])
  const activeTargets = useMemo(() => new Map((active ? targetsOf(active) : []).map((departure) => [departure.startDate, departure])), [active, targetsOf])
  const movable = (event: CalEvent) => event.status !== "cancelled" && event.status !== "completed" && event.start > today

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: jumpCoordinates, keyboardCodes: { start: [KeyboardCode.Space], cancel: [KeyboardCode.Esc], end: [KeyboardCode.Space, KeyboardCode.Enter] } }),
  )
  const onStart = ({ active: dragged }: DragStartEvent) => setActive((dragged.data.current as { event: CalEvent }).event)
  const onEnd = ({ over }: DragEndEvent) => {
    guard.mark()
    const event = active
    setActive(null)
    if (!event || !over) return
    const target = (over.data.current as { target?: Target } | undefined)?.target
    if (target && target.startDate !== event.start) setMoving({ ref: event.ref, departureId: target.departureId, fromDate: event.start })
    else if (!target) toast.message(t("noDate"), { description: t("noDateBody") })
  }
  const describe = (id: unknown) => events.find((event) => event.ref === id)
  const announcements = {
    onDragStart: ({ active: dragged }: { active: { id: unknown } }) => t("dragStart", { ref: String(dragged.id), count: describe(dragged.id) ? targetsOf(describe(dragged.id) as CalEvent).length : 0 }),
    onDragOver: ({ over }: { over: { data: { current?: unknown } } | null }) => {
      const target = (over?.data.current as { target?: Target } | undefined)?.target
      return target ? t("dragOver", { date: formatLong(target.startDate) }) : t("dragNowhere")
    },
    onDragEnd: ({ over }: { over: { data: { current?: unknown } } | null }) => {
      const target = (over?.data.current as { target?: Target } | undefined)?.target
      return target ? t("dragEnd", { date: formatLong(target.startDate) }) : t("dragCancel")
    },
    onDragCancel: () => t("dragCancel"),
  }
  const f = useConsoleFormat()
  const formatLong = (day: ISODate) => f.day(day, "long")

  const shift = (by: 1 | -1) => setAnchor((day) => (view === "month" ? shiftMonth(day, locale, by) : addDays(day, by * (view === "week" ? 7 : 14))))
  const period = view === "month" ? monthLabel(anchor, locale) : view === "week" ? `${f.day(weekStartOf(anchor, locale), "dayMonth")} – ${f.day(addDays(weekStartOf(anchor, locale), 6), "medium")}` : `${f.day(weekStartOf(anchor, locale), "dayMonth")} – ${f.day(addDays(weekStartOf(anchor, locale), TIMELINE_DAYS - 1), "medium")}`
  const ready = rows.data && schedule.data
  const ctx: ViewProps = { events, anchor, today, locale, active, activeTargets, movable, guard, targetsOf, onMove: setMoving, narrow, onDay: (day) => { setAnchor(day); setView("week") } }

  return (
    <div className="console-page" data-bookings-calendar="" data-calendar-view={view}>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <NewBookingButton />
            <BookingsViews current="calendar" />
          </>
        }
      />
      <div className="ops-cal-bar" role="toolbar" aria-label={t("toolbar")}>
        <div className="ops-segment" role="group" aria-label={t("viewLabel")}>
          {(["month", "week", "timeline"] as const).map((item) => (
            <button key={item} type="button" className="ops-segment-item" aria-pressed={view === item} onClick={() => setView(item)} data-calendar-switch={item}>
              {t(`views.${item}`)}
            </button>
          ))}
        </div>
        <div className="ops-cal-nav">
          <Button variant="outline" size="icon-sm" onClick={() => shift(-1)} aria-label={t("previous")} data-calendar-prev="">
            <ChevronLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setAnchor(today)} data-calendar-today="">
            {t("today")}
          </Button>
          <Button variant="outline" size="icon-sm" onClick={() => shift(1)} aria-label={t("next")} data-calendar-next="">
            <ChevronRight aria-hidden="true" className="size-4 rtl:rotate-180" />
          </Button>
          <h2 className="ops-cal-period" aria-live="polite" data-calendar-period="">
            {period}
          </h2>
        </div>
        <Button variant="outline" size="sm" className="ops-cal-filters-toggle" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)} data-calendar-filters-toggle="">
          <Filter aria-hidden="true" className="size-4" />
          {t("filters")}
        </Button>
      </div>
      <div className="ops-cal-layout" ref={box}>
        <aside className={cn("ops-cal-side", filtersOpen && "is-open")} aria-label={t("filters")} data-calendar-side="">
          {/* One box from the first paint: the Jalali calendar arrives on demand behind a skeleton, and six weeks always (fixedWeeks), so
              the filters under it never move (CLS 0). Its cells fit the 17rem column. */}
          <div className="ops-mini-box [&>[data-slot=skeleton]]:m-0 [&>[data-slot=skeleton]]:h-[22.5rem] [&>[data-slot=skeleton]]:w-full">
            <LocaleCalendar mode="single" required fixedWeeks weekStartsOn={locale === "fa" ? 6 : 1} selected={dateOf(anchor)} month={dateOf(anchor)} onMonthChange={(month) => setAnchor(dayOf(month))} onSelect={(date) => date && setAnchor(dayOf(date))} className="ops-mini-cal [--cell-size:--spacing(9)]" data-mini-calendar="" />
          </div>
          <fieldset className="ops-filter-group">
            <legend>{t("styles")}</legend>
            {STYLE_GROUPS.map((group) => (
              <label key={group.slot} className="ops-filter-option">
                <Checkbox checked={styles.has(group.slot)} onCheckedChange={(checked) => setStyles((set) => toggle(set, group.slot, Boolean(checked)))} data-style-filter={group.slot} />
                <span className="ops-swatch" data-slot={group.slot} aria-hidden="true" />
                <span>{group.styles.map((style) => t(`style.${style}`)).join(t("and"))}</span>
              </label>
            ))}
          </fieldset>
          <fieldset className="ops-filter-group">
            <legend>{t("statuses")}</legend>
            {STATUSES.map((status) => (
              <label key={status} className="ops-filter-option">
                <Checkbox checked={statuses.has(status)} onCheckedChange={(checked) => setStatuses((set) => toggle(set, status, Boolean(checked)))} data-status-filter={status} />
                <span>{ts(status)}</span>
              </label>
            ))}
          </fieldset>
          <OpsSelect id="calendar-tour" label={t("tour")} value={tourId} onValue={setTourId} options={[{ value: "all", label: t("allTours") }, ...(schedule.data?.tours ?? []).map((tour) => ({ value: tour.id, label: tour.title[locale] }))]} />
        </aside>
        <div className="ops-cal-main" data-calendar-main="">
          {rows.isError || schedule.isError ? (
            <div className="dt-state" role="alert" data-calendar-state="error">
              <p className="text-sm font-semibold">{t("errorTitle")}</p>
              <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{t("errorBody")}</p>
              <Button size="sm" variant="outline" onClick={() => void Promise.all([rows.refetch(), schedule.refetch()])} data-calendar-retry="">
                {t("retry")}
              </Button>
            </div>
          ) : !ready ? (
            <div className="grid gap-2" aria-hidden="true" data-calendar-state="pending">
              <Skeleton className="h-9 w-full" />
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} className="h-28 w-full" />
              ))}
            </div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={collide} onDragStart={onStart} onDragEnd={onEnd} onDragCancel={() => setActive(null)} accessibility={{ announcements, screenReaderInstructions: { draggable: t("instructions") } }}>
              {events.length === 0 ? (
                <p className="ops-cal-empty" role="status" data-calendar-state="empty">
                  {t("empty")}
                </p>
              ) : null}
              {view === "month" ? <MonthView {...ctx} /> : view === "week" ? <WeekView {...ctx} /> : <TimelineView {...ctx} tours={schedule.data?.tours ?? []} departures={schedule.data?.departures ?? []} />}
            </DndContext>
          )}
        </div>
      </div>
      <MoveConfirm request={moving} onClose={() => setMoving(null)} />
    </div>
  )
}

const toggle = <T,>(set: Set<T>, value: T, on: boolean) => {
  const next = new Set(set)
  if (on) next.add(value)
  else next.delete(value)
  return next
}

type ViewProps = {
  events: CalEvent[]
  anchor: ISODate
  today: ISODate
  locale: Locale
  active: CalEvent | null
  activeTargets: Map<ISODate, { id: string; startDate: ISODate }>
  movable: (event: CalEvent) => boolean
  guard: ReturnType<typeof useDropGuard>
  targetsOf: (event: CalEvent) => { id: string; startDate: ISODate; seatsLeft: number; priceCents: number }[]
  onMove: (request: MoveRequest) => void
  narrow: boolean
  onDay: (day: ISODate) => void
}

/** A day that can take the booking in hand: a date of its own tour with room. Others are disabled while it's held, so the keyboard skips them. */
function DayDrop({ id, day, ctx, className, children, valid, style }: { id: string; day: ISODate; ctx: ViewProps; className?: string; children?: ReactNode; valid?: boolean; style?: React.CSSProperties }) {
  const target = ctx.activeTargets.get(day)
  const ok = valid ?? Boolean(target)
  const { setNodeRef, isOver } = useDroppable({ id, disabled: !ctx.active || !ok, data: { target: target ? { departureId: target.id, startDate: day } : undefined } })
  return (
    <div ref={setNodeRef} style={style} className={cn(className, ctx.active && ok && "is-target", isOver && ok && "is-over")} data-day={day} data-target={ctx.active && ok ? "" : undefined}>
      {children}
    </div>
  )
}

/** One booking on the calendar: a button that opens its card, and with a pointer or Space, a thing to drag to another date. */
function EventChip({ event, ctx, variant, style }: { event: CalEvent; ctx: ViewProps; variant: "chip" | "bar"; style?: React.CSSProperties }) {
  const t = useTranslations("adminBookings.calendar")
  const ts = useTranslations("admin.status")
  const f = useConsoleFormat()
  const [open, setOpen] = useState(false)
  const can = ctx.movable(event)
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: event.ref, disabled: !can, data: { event } })
  const moveStyle = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next && ctx.guard.fresh()) return
        setOpen(next)
      }}
    >
      <PopoverTrigger
        render={
          <button
            ref={setNodeRef}
            type="button"
            className={cn("ops-event", variant === "bar" && "is-bar", isDragging && "is-dragging", !can && "is-fixed")}
            data-slot={event.slot}
            data-status={event.status}
            data-event={event.ref}
            style={{ ...style, ...moveStyle }}
            {...attributes}
            {...listeners}
            aria-label={t("eventLabel", { ref: event.ref, tour: event.title, customer: event.customer, date: f.day(event.start, "long"), status: ts(event.status) })}
          />
        }
      >
        <bdi dir="ltr" className="ops-event-ref">
          {event.ref}
        </bdi>
        <bdi dir="auto" className="ops-event-title">
          {event.title}
        </bdi>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 gap-3 p-4" data-event-card={event.ref}>
        <div className="flex items-start justify-between gap-2">
          <IntentLink href={hrefFor(routeById("admin.bookings.detail"), { params: { ref: event.ref } }) as never} className="font-mono text-sm font-semibold text-primary-text underline-offset-2 hover:underline" data-event-open="">
            {event.ref}
          </IntentLink>
          <StatusChip tone={STATUS_TONES[event.status]}>{ts(event.status)}</StatusChip>
        </div>
        <p className="text-sm font-medium">
          <bdi dir="auto">{event.title}</bdi>
        </p>
        <p className="text-[0.8125rem] text-muted-foreground">
          <bdi dir="auto">{event.customer}</bdi>
          {f.locale === "fa" ? "، " : " · "}
          {t("seats", { count: event.seats })}
        </p>
        <p className="dt-num text-[0.8125rem]">
          {f.day(event.start, "dayMonth")} – {f.day(event.end, "medium")}
        </p>
        {can ? (
          <MovePicker
            bookingRef={event.ref}
            fromDate={event.start}
            dates={ctx.targetsOf(event).map((departure) => ({ id: departure.id, startDate: departure.startDate, seatsLeft: departure.seatsLeft, priceCents: departure.priceCents }))}
            onPick={(request) => {
              setOpen(false)
              ctx.onMove(request)
            }}
            compact
          />
        ) : (
          <p className="text-xs text-muted-foreground">{t("fixed")}</p>
        )}
      </PopoverContent>
    </Popover>
  )
}

function MonthView(ctx: ViewProps) {
  const t = useTranslations("adminBookings.calendar")
  const f = useConsoleFormat()
  const { first, last, weeks } = monthWeeks(ctx.anchor, ctx.locale)
  const byDay = new Map<ISODate, CalEvent[]>()
  for (const event of ctx.events) byDay.set(event.start, [...(byDay.get(event.start) ?? []), event])
  const [picked, setPicked] = useState<ISODate | null>(null)
  const pickedDay = picked && picked >= first && picked <= last ? picked : null
  return (
    <div className="ops-month" data-month={first} data-narrow={ctx.narrow ? "" : undefined}>
      <div className="ops-month-head" aria-hidden="true">
        {(weeks[0] ?? []).map((day) => (
          <span key={day}>{weekdayLabel(day, ctx.locale)}</span>
        ))}
      </div>
      <div className="ops-month-grid">
        {weeks.flat().map((day) => {
          const list = byDay.get(day) ?? []
          const outside = day < first || day > last
          const extra = list.length - MONTH_CHIPS
          return (
            <DayDrop key={day} id={`day:${day}`} day={day} ctx={ctx} className={cn("ops-day", outside && "is-outside", day === ctx.today && "is-today", pickedDay === day && "is-picked")}>
              {ctx.narrow ? (
                <button type="button" className="ops-day-tap" onClick={() => setPicked(day)} aria-label={t("dayLabel", { date: f.day(day, "long"), count: list.length })} aria-pressed={pickedDay === day} data-day-tap={day}>
                  <span className="ops-day-number">{f.number(dayOfMonth(day, ctx.locale))}</span>
                  <span className="ops-dots" aria-hidden="true">
                    {list.slice(0, 4).map((event) => (
                      <span key={event.ref} className="ops-dot" data-slot={event.slot} />
                    ))}
                  </span>
                </button>
              ) : (
                <>
                  <span className="ops-day-number" aria-hidden="true">
                    {f.number(dayOfMonth(day, ctx.locale))}
                  </span>
                  <div className="ops-day-events">
                    {list.slice(0, extra > 0 ? MONTH_CHIPS - 1 : MONTH_CHIPS).map((event) => (
                      <EventChip key={event.ref} event={event} ctx={ctx} variant="chip" />
                    ))}
                    {extra > 0 ? <MorePopover day={day} events={list.slice(MONTH_CHIPS - 1)} ctx={ctx} /> : null}
                  </div>
                </>
              )}
            </DayDrop>
          )
        })}
      </div>
      {ctx.narrow ? <DayList day={pickedDay ?? (ctx.today >= first && ctx.today <= last ? ctx.today : first)} events={byDay} ctx={ctx} /> : null}
    </div>
  )
}

/** "+3 more" (row 50): the day's other bookings in a popover, each with its card. On a phone the day's list sits under the month instead. */
function MorePopover({ day, events, ctx }: { day: ISODate; events: CalEvent[]; ctx: ViewProps }) {
  const t = useTranslations("adminBookings.calendar")
  const f = useConsoleFormat()
  return (
    // Modal, with its own close: the chips it covers are out of reach and out of the reading order while it is open (axe's target size, P7b.9).
    <Popover modal>
      <PopoverTrigger render={<button type="button" className="ops-more" data-more={day} />}>{t("more", { count: events.length })}</PopoverTrigger>
      <PopoverContent align="start" className="w-72 gap-2 p-3" data-more-popover={day}>
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-muted-foreground">{f.day(day, "long")}</p>
          <PopoverPrimitive.Close render={<Button type="button" variant="ghost" size="icon-sm" aria-label={t("moreClose")} />}>
            <X aria-hidden="true" />
          </PopoverPrimitive.Close>
        </div>
        <div className="grid gap-1">
          {events.map((event) => (
            <EventChip key={event.ref} event={event} ctx={ctx} variant="chip" />
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

function DayList({ day, events, ctx }: { day: ISODate; events: Map<ISODate, CalEvent[]>; ctx: ViewProps }) {
  const t = useTranslations("adminBookings.calendar")
  const f = useConsoleFormat()
  const list = events.get(day) ?? []
  return (
    <section className="ops-day-list" aria-label={f.day(day, "long")} data-day-list={day}>
      <h3 className="text-sm font-semibold">{f.day(day, "long")}</h3>
      {list.length === 0 ? <p className="text-[0.8125rem] text-muted-foreground">{t("dayEmpty")}</p> : null}
      <div className="grid gap-1.5">
        {list.map((event) => (
          <EventChip key={event.ref} event={event} ctx={ctx} variant="bar" />
        ))}
      </div>
    </section>
  )
}

/** Bars from a trip's first day to its last, in lanes, across the week's seven columns: right to left in Persian, as the grid's direction is. */
function lanesFor(events: CalEvent[], from: ISODate, days: number) {
  const to = addDays(from, days - 1)
  const lanes: ISODate[] = []
  return events
    .filter((event) => event.end >= from && event.start <= to)
    .map((event) => {
      const startCol = Math.max(0, diffDays(from, event.start))
      const endCol = Math.min(days - 1, diffDays(from, event.end))
      let lane = lanes.findIndex((end) => end < (event.start < from ? from : event.start))
      if (lane === -1) {
        lane = lanes.length
        lanes.push(event.end)
      } else lanes[lane] = event.end
      return { event, startCol, endCol, lane }
    })
}

function WeekView(ctx: ViewProps) {
  const t = useTranslations("adminBookings.calendar")
  const f = useConsoleFormat()
  const start = weekStartOf(ctx.anchor, ctx.locale)
  const days = daysFrom(start, 7)
  const placed = lanesFor(ctx.events, start, 7)
  const laneCount = Math.max(1, ...placed.map((item) => item.lane + 1))
  if (ctx.narrow) {
    const byDay = new Map<ISODate, CalEvent[]>()
    for (const item of placed) for (const day of days.filter((day) => day >= item.event.start && day <= item.event.end).slice(0, 1)) byDay.set(day, [...(byDay.get(day) ?? []), item.event])
    return (
      <div className="ops-week-agenda" data-week={start}>
        {days.map((day) => (
          <DayList key={day} day={day} events={byDay} ctx={ctx} />
        ))}
      </div>
    )
  }
  return (
    <div className="ops-week" data-week={start} style={{ "--lanes": laneCount } as React.CSSProperties}>
      <div className="ops-week-head">
        {days.map((day) => (
          <span key={day} className={cn(day === ctx.today && "is-today")}>
            <span className="text-muted-foreground">{weekdayLabel(day, ctx.locale)}</span> <span className="dt-num font-semibold">{f.number(dayOfMonth(day, ctx.locale))}</span>
          </span>
        ))}
      </div>
      <div className="ops-week-body">
        {days.map((day, index) => (
          <DayDrop key={day} id={`week:${day}`} day={day} ctx={ctx} className="ops-week-col" style={{ gridColumn: index + 1 }}>
            <span className="sr-only">{f.day(day, "long")}</span>
          </DayDrop>
        ))}
        {placed.map(({ event, startCol, endCol, lane }) => (
          <EventChip key={event.ref} event={event} ctx={ctx} variant="bar" style={{ gridColumn: `${startCol + 1} / ${endCol + 2}`, gridRow: lane + 1 }} />
        ))}
      </div>
      {placed.length === 0 ? <p className="ops-cal-empty">{t("weekEmpty")}</p> : null}
    </div>
  )
}

/** Resource rows (row 50): one per tour, days across, its bookings as bars and its dates as the places they can be dropped. */
function TimelineView(ctx: ViewProps & { tours: { id: string; title: { en: string; fa: string }; style: string }[]; departures: { id: string; tourId: string; startDate: ISODate; seatsLeft: number }[] }) {
  const t = useTranslations("adminBookings.calendar")
  const f = useConsoleFormat()
  const start = weekStartOf(ctx.anchor, ctx.locale)
  const end = addDays(start, TIMELINE_DAYS - 1)
  const days = daysFrom(start, TIMELINE_DAYS)
  const tourIds = new Set(ctx.events.filter((event) => event.end >= start && event.start <= end).map((event) => event.tourId))
  const tours = ctx.tours.filter((tour) => tourIds.has(tour.id))
  return (
    <div className="ops-timeline" data-timeline={start} role="region" aria-label={t("timelineLabel")} tabIndex={0}>
      <div className="ops-tl-grid" style={{ "--days": TIMELINE_DAYS } as React.CSSProperties}>
        <div className="ops-tl-corner">{t("tourColumn")}</div>
        <div className="ops-tl-days" aria-hidden="true">
          {days.map((day) => (
            <span key={day} className={cn(day === ctx.today && "is-today", dayOfMonth(day, ctx.locale) === 1 && "is-first")}>
              <span>{weekdayLabel(day, ctx.locale).slice(0, ctx.locale === "fa" ? 1 : 2)}</span>
              <span className="dt-num">{f.number(dayOfMonth(day, ctx.locale))}</span>
            </span>
          ))}
        </div>
        {tours.map((tour) => {
          const placed = lanesFor(ctx.events.filter((event) => event.tourId === tour.id), start, TIMELINE_DAYS)
          const lanes = Math.max(1, ...placed.map((item) => item.lane + 1))
          const dates = ctx.departures.filter((departure) => departure.tourId === tour.id && departure.startDate >= start && departure.startDate <= end)
          return (
            <div key={tour.id} className="ops-tl-row" data-timeline-row={tour.id} style={{ "--lanes": lanes } as React.CSSProperties}>
              <div className="ops-tl-name" data-slot={styleSlot(tour.style)}>
                <bdi dir="auto">{tour.title[ctx.locale]}</bdi>
              </div>
              <div className="ops-tl-track">
                {dates.map((departure) => (
                  <DayDrop key={departure.id} id={`tl:${departure.id}`} day={departure.startDate} ctx={ctx} valid={ctx.active?.tourId === tour.id && ctx.activeTargets.has(departure.startDate)} className="ops-tl-date" style={{ gridColumn: diffDays(start, departure.startDate) + 1 }}>
                    <span className="sr-only">{f.day(departure.startDate, "long")}</span>
                  </DayDrop>
                ))}
                {placed.map(({ event, startCol, endCol, lane }) => (
                  <EventChip key={event.ref} event={event} ctx={ctx} variant="bar" style={{ gridColumn: `${startCol + 1} / ${endCol + 2}`, gridRow: lane + 1 }} />
                ))}
              </div>
            </div>
          )
        })}
      </div>
      {tours.length === 0 ? <p className="ops-cal-empty">{t("timelineEmpty")}</p> : null}
    </div>
  )
}
