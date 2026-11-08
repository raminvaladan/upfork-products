"use client"

import { DndContext, KeyboardCode, KeyboardSensor, PointerSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors, type CollisionDetection, type DragEndEvent, type DragOverEvent, type DragStartEvent } from "@dnd-kit/core"
import { Ban, CircleAlert, GripVertical } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { jumpCoordinates, useDropGuard } from "@/components/admin/ops-dnd"
import { PageHeader } from "@/components/admin/page-header"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { hrefFor, routeById } from "@/config/routes"
import { BOARD_COLUMNS, judgeMove, WIP_LIMITS, type MoveVerdict } from "@/lib/admin/booking-flow"
import { useBookingRows } from "@/lib/api/console-hooks"
import { opsApi } from "@/lib/api/ops"
import { useToday } from "@/lib/clock-react"
import { addDays, diffDays } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import { refundPct } from "@/lib/pricing"
import type { BookingStatus } from "@/lib/schemas/commerce"
import { cn } from "@/lib/utils"

import { CancelDialog, RecordPaymentDialog } from "./actions"
import type { BookingRow } from "./list-page"
import { PaidBar, useOpsWrite, useStaffId } from "./shared"
import { BookingsViews, NewBookingButton } from "./views"

const PAGE = 24
const collide: CollisionDetection = (args) => {
  const hits = pointerWithin(args)
  return hits.length > 0 ? hits : rectIntersection(args)
}

/**
 * The board (row 50): a column per status with its count, its money and, where the pipeline can clog, its WIP limit. A drop is judged by the
 * status machine (`judgeMove`, DECISIONS P7b.3): a label move is written, a move that means money opens Record payment, a cancellation opens
 * its dialog, and the rest are refused and say why. Space lifts a card, the arrows go between columns, Space drops (§14).
 */
export function BookingsBoardPage() {
  const t = useTranslations("adminBookings.board")
  const ts = useTranslations("admin.status")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const today = useToday()
  const staffId = useStaffId()
  const { data, status, refetch, dataUpdatedAt, isFetching } = useBookingRows()
  const [active, setActive] = useState<BookingRow | null>(null)
  const [over, setOver] = useState<BookingStatus | null>(null)
  const [paying, setPaying] = useState<{ row: BookingRow; cents: number } | null>(null)
  const [cancelling, setCancelling] = useState<BookingRow | null>(null)
  const [shown, setShown] = useState<Record<string, number>>({})
  const guard = useDropGuard()
  const move = useOpsWrite((input: { ref: string; to: BookingStatus }) => opsApi.setStatus(input.ref, input.to, staffId), (_, input) => toast.success(t("moved", { ref: input.ref, status: ts(input.to) })))

  // Finished columns hold the last 30 days; open ones hold everything, nearest departure first.
  const columns = useMemo(() => {
    const since = addDays(today, -30)
    const out = new Map<BookingStatus, BookingRow[]>(BOARD_COLUMNS.map((column) => [column, []]))
    for (const row of data ?? []) {
      const { status: state } = row.booking
      if (state === "completed" && row.booking.endDate < since) continue
      if (state === "cancelled" && (row.booking.cancelledAt ?? row.booking.createdAt).slice(0, 10) < since) continue
      out.get(state)?.push(row)
    }
    for (const list of out.values()) list.sort((a, b) => a.booking.startDate.localeCompare(b.booking.startDate) || a.booking.id.localeCompare(b.booking.id))
    return out
  }, [data, today])

  const verdictFor = (row: BookingRow, to: BookingStatus): MoveVerdict =>
    judgeMove(row.booking.status, to, { firstPartCents: row.booking.schedule[0]?.amountCents ?? row.booking.totalCents, paidCents: row.money.paidCents, dueCents: row.money.dueCents, endDate: row.booking.endDate, today })
  const sayVerdict = (verdict: MoveVerdict, to: BookingStatus) =>
    verdict.kind === "allowed" ? t("canMove", { status: ts(to) }) : verdict.kind === "payment" ? t("needsPayment", { amount: f.moneyExact(verdict.amountCents) }) : verdict.kind === "cancel" ? t("opensCancel") : t(`refused.${verdict.reason}`)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: jumpCoordinates, keyboardCodes: { start: [KeyboardCode.Space], cancel: [KeyboardCode.Esc], end: [KeyboardCode.Space, KeyboardCode.Enter] } }),
  )
  const onStart = ({ active: dragged }: DragStartEvent) => setActive((dragged.data.current as { row: BookingRow }).row)
  const onOver = ({ over: target }: DragOverEvent) => setOver((target?.id as BookingStatus | undefined) ?? null)
  const onEnd = ({ over: target }: DragEndEvent) => {
    guard.mark()
    const row = active
    setActive(null)
    setOver(null)
    if (!row || !target) return
    const to = target.id as BookingStatus
    if (to === row.booking.status) return
    const verdict = verdictFor(row, to)
    if (verdict.kind === "allowed") void move.run({ ref: row.booking.id, to })
    else if (verdict.kind === "payment") setPaying({ row, cents: verdict.amountCents })
    else if (verdict.kind === "cancel") setCancelling(row)
    else toast.error(t("refusedTitle", { status: ts(to) }), { description: t(`refused.${verdict.reason}`) })
  }
  const announcements = {
    onDragStart: ({ active: dragged }: { active: { id: unknown } }) => t("dragStart", { ref: String(dragged.id) }),
    onDragOver: ({ over: target }: { over: { id: unknown } | null }) => (target && active ? `${ts(target.id as BookingStatus)}: ${sayVerdict(verdictFor(active, target.id as BookingStatus), target.id as BookingStatus)}` : t("dragNowhere")),
    onDragEnd: ({ over: target }: { over: { id: unknown } | null }) => (target ? t("dragEnd", { status: ts(target.id as BookingStatus) }) : t("dragCancel")),
    onDragCancel: () => t("dragCancel"),
  }

  return (
    <div className="console-page" data-bookings-board="">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <NewBookingButton />
            <BookingsViews current="board" />
          </>
        }
        updatedAt={dataUpdatedAt || undefined}
        onRefresh={() => void refetch()}
        refreshing={isFetching}
      />
      {status === "error" ? (
        <div className="dt-state" role="alert" data-board-state="error">
          <p className="text-sm font-semibold">{t("errorTitle")}</p>
          <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{t("errorBody")}</p>
          <Button size="sm" variant="outline" onClick={() => void refetch()} data-board-retry="">
            {t("retry")}
          </Button>
        </div>
      ) : status === "pending" ? (
        <div className="ops-board" aria-hidden="true" data-board-state="pending">
          {BOARD_COLUMNS.map((column) => (
            <div key={column} className="ops-col">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-28 w-full" />
            </div>
          ))}
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={collide} onDragStart={onStart} onDragOver={onOver} onDragEnd={onEnd} onDragCancel={() => (setActive(null), setOver(null))} accessibility={{ announcements, screenReaderInstructions: { draggable: t("instructions") } }}>
          <div className="ops-board" data-board="">
            {BOARD_COLUMNS.map((column) => {
              const list = columns.get(column) ?? []
              const limit = WIP_LIMITS[column]
              const verdict = active ? verdictFor(active, column) : null
              return (
                <BoardColumn
                  key={column}
                  id={column}
                  title={ts(column)}
                  count={list.length}
                  totalCents={list.reduce((sum, row) => sum + row.booking.totalCents, 0)}
                  limit={limit}
                  verdict={active && active.booking.status !== column ? verdict : null}
                  isOver={over === column}
                  note={column === "completed" || column === "cancelled" ? t("last30") : null}
                >
                  {list.length === 0 ? <p className="ops-col-empty">{t("emptyColumn")}</p> : null}
                  {list.slice(0, shown[column] ?? PAGE).map((row) => (
                    <BoardCard key={row.booking.id} row={row} locale={locale} guard={guard} />
                  ))}
                  {list.length > (shown[column] ?? PAGE) ? (
                    <Button variant="ghost" size="sm" className="w-full" onClick={() => setShown((value) => ({ ...value, [column]: (value[column] ?? PAGE) + PAGE }))} data-board-more={column}>
                      {t("showMore", { count: Math.min(PAGE, list.length - (shown[column] ?? PAGE)) })}
                    </Button>
                  ) : null}
                </BoardColumn>
              )
            })}
          </div>
        </DndContext>
      )}
      {paying ? <RecordPaymentDialog open onOpenChange={(open) => !open && setPaying(null)} bookingId={paying.row.booking.id} dueCents={paying.row.money.dueCents} suggestCents={paying.cents} /> : null}
      {cancelling ? (
        <CancelDialog open onOpenChange={(open) => !open && setCancelling(null)} bookingId={cancelling.booking.id} paidCents={cancelling.money.paidCents} policyPct={refundPct(diffDays(today, cancelling.booking.startDate), cancelling.tour?.freeCancellation ?? false)} />
      ) : null}
    </div>
  )
}

function BoardColumn({ id, title, count, totalCents, limit, verdict, isOver, note, children }: { id: BookingStatus; title: string; count: number; totalCents: number; limit?: number; verdict: MoveVerdict | null; isOver: boolean; note: string | null; children: React.ReactNode }) {
  const t = useTranslations("adminBookings.board")
  const f = useConsoleFormat()
  const { setNodeRef } = useDroppable({ id })
  const over = limit !== undefined && count > limit
  const state = verdict ? (verdict.kind === "forbidden" ? "refused" : verdict.kind === "allowed" ? "allowed" : "asks") : undefined
  return (
    <section ref={setNodeRef} className={cn("ops-col", isOver && "is-over")} aria-labelledby={`col-${id}`} data-column={id} data-drop={state} data-wip={over ? "over" : limit !== undefined ? "within" : undefined}>
      <header className="ops-col-head">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <h2 id={`col-${id}`} className="truncate text-sm font-semibold">
            {title}
          </h2>
          <span className="ops-col-count dt-num" data-column-count={count}>
            {f.number(count)}
          </span>
        </div>
        <p className="dt-num text-xs text-muted-foreground" data-column-total={totalCents}>
          {f.money(totalCents)}
        </p>
        {limit !== undefined ? (
          <p className={cn("ops-wip", over && "is-over")} data-wip-limit={limit}>
            {over ? <CircleAlert aria-hidden="true" className="size-3.5" /> : null}
            {over ? t("wipOver", { count, limit }) : t("wipWithin", { count, limit })}
          </p>
        ) : null}
        {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
        {state === "refused" ? (
          <p className="ops-col-refused" aria-hidden="true">
            <Ban className="size-3.5" />
            {t("notHere")}
          </p>
        ) : null}
      </header>
      <div className="ops-col-cards">{children}</div>
    </section>
  )
}

function BoardCard({ row, locale, guard }: { row: BookingRow; locale: Locale; guard: ReturnType<typeof useDropGuard> }) {
  const t = useTranslations("adminBookings.board")
  const f = useConsoleFormat()
  const fixed = row.booking.status === "completed" || row.booking.status === "cancelled"
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: row.booking.id, disabled: fixed, data: { row } })
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined
  const href = hrefFor(routeById("admin.bookings.detail"), { params: { ref: row.booking.id } })
  return (
    <article ref={setNodeRef} style={style} className={cn("ops-card", isDragging && "is-dragging")} data-card={row.booking.id} data-slot={row.tour ? undefined : undefined}>
      <div className="flex items-start justify-between gap-2">
        <IntentLink
          href={href as never}
          className="font-mono text-[0.8125rem] font-semibold text-primary-text underline-offset-2 hover:underline"
          onClick={(event) => {
            if (guard.fresh()) event.preventDefault()
          }}
          data-card-open=""
        >
          {row.booking.id}
        </IntentLink>
        {!fixed ? (
          <button type="button" className="ops-card-handle" {...attributes} {...listeners} aria-label={t("handle", { ref: row.booking.id })} data-card-handle={row.booking.id}>
            <GripVertical aria-hidden="true" className="size-4" />
          </button>
        ) : null}
      </div>
      <p className="truncate text-[0.8125rem] font-medium">
        <bdi dir="auto">{row.customer?.name[locale]}</bdi>
      </p>
      <p className="truncate text-xs text-muted-foreground">
        <bdi dir="auto">{row.tour?.title[locale]}</bdi>
      </p>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="dt-num text-muted-foreground">{f.day(row.booking.startDate, "dayMonth")}</span>
        <span className="dt-num font-semibold">{f.money(row.booking.totalCents)}</span>
      </div>
      <PaidBar ratio={row.booking.totalCents === 0 ? 1 : row.money.paidCents / row.booking.totalCents} label={t("paidLabel", { paid: f.money(row.money.paidCents), total: f.money(row.booking.totalCents) })} />
    </article>
  )
}
