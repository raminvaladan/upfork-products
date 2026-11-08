"use client"

import { BellRing, CreditCard, PenLine, Tags, UserRoundCog } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { PageHeader } from "@/components/admin/page-header"
import { col, StatusChip } from "@/components/data-table/columns"
import { DataTable } from "@/components/data-table/data-table"
import type { ColumnSpec, TableView } from "@/components/data-table/types"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { hrefFor, routeById } from "@/config/routes"
import { useBookingRows } from "@/lib/api/console-hooks"
import { useApiQuery } from "@/lib/api/hooks"
import { consoleApi } from "@/lib/api/operations"
import { opsApi } from "@/lib/api/ops"
import type { Locale } from "@/lib/i18n/locales"
import { CHANNELS } from "@/lib/schemas/vocabulary"
import { cn } from "@/lib/utils"

import { AssignDialog, RecordPaymentDialog, StatusDialog } from "./actions"
import { PAY_TONES, STATUS_ORDER, STATUS_TONES, TravelerStack, useOpsWrite, useStaffId } from "./shared"
import { BookingsViews, NewBookingButton } from "./views"

export type BookingRow = NonNullable<ReturnType<typeof useBookingRows>["data"]>[number]

const RANGES = ["past", "week", "month", "quarter", "later"] as const
const PAYMENTS = ["unpaid", "partial", "paid", "partly_refunded", "refunded"] as const

/** §10.4's list, on P7a's DataTable, written as columns over `useBookingRows`. Its saved views are selectors (`bookingQueues`), counted by them. */
export function BookingsListPage() {
  const t = useTranslations("adminBookings.list")
  const ts = useTranslations("admin.status")
  const tp = useTranslations("adminBookings.payment")
  const tc = useTranslations("admin.dashboard.channels.names")
  const tr = useTranslations("adminBookings.range")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const staffId = useStaffId()
  const { data: rows, status, refetch, dataUpdatedAt, isFetching } = useBookingRows()
  // Newest first until someone sorts: a booking just made at checkout or here heads the list.
  const data = useMemo(() => (rows ? [...rows].sort((a, b) => b.booking.createdAt.localeCompare(a.booking.createdAt)) : undefined), [rows])
  const counts = useApiQuery(["console", "bookingQueueCounts"], () => consoleApi.bookingQueueCounts())
  const team = useApiQuery(["ops", "wizardBase"], () => opsApi.wizardBase(), { staleTime: 60_000 })
  const [assign, setAssign] = useState<string[] | null>(null)
  const [statusOf, setStatusOf] = useState<string[] | null>(null)
  const [paying, setPaying] = useState<BookingRow | null>(null)
  const remind = useOpsWrite((refs: string[]) => opsApi.sendTemplate(refs, "reminder", staffId), (result) => {
    toast.success(t("reminded", { count: result.sent }), { description: result.skipped.length > 0 ? t("remindedSkipped", { count: result.skipped.length }) : t("remindedBody") })
  })

  const columns = useMemo<ColumnSpec<BookingRow>[]>(() => {
    const queue = (id: "action" | "upcoming" | "unpaid" | "cancelled") =>
      col.text<BookingRow>(`q_${id}`, { header: t(`views.${id}`), value: (row) => (row.queues[id] ? "1" : "0"), hidden: true, required: true, sortable: false, search: () => "", facet: { label: (value) => value, hidden: true } })
    return [
      col.text<BookingRow>("ref", { header: t("ref"), value: (row) => row.booking.id, primary: true, pin: "start", size: 140, cell: (row) => <bdi dir="ltr" className="font-mono text-[0.8125rem] font-semibold">{row.booking.id}</bdi> }),
      col.person<BookingRow>("customer", { header: t("customer"), value: (row) => row.customer?.name[locale] ?? "", avatar: (row) => row.customer?.avatarSeed ?? null, search: (row) => `${row.customer?.name.en ?? ""} ${row.customer?.name.fa ?? ""}`, size: 200, card: true }),
      col.text<BookingRow>("tour", { header: t("tour"), value: (row) => row.tour?.id ?? "", label: (id) => data?.find((row) => row.tour?.id === id)?.tour?.title[locale] ?? id, cell: (row) => <bdi dir="auto" className="truncate">{row.tour?.title[locale]}</bdi>, search: (row) => `${row.tour?.title.en ?? ""} ${row.tour?.title.fa ?? ""}`, csv: (row) => row.tour?.title[locale] ?? "", size: 230, card: true, facet: { label: (id) => data?.find((row) => row.tour?.id === id)?.tour?.title[locale] ?? id } }),
      col.status<BookingRow>("status", { header: t("status"), value: (row) => row.booking.status, label: (value) => ts(value as "pending"), tone: (value) => STATUS_TONES[value as "pending"] ?? "neutral", facet: { label: (value) => ts(value as "pending"), order: STATUS_ORDER } }),
      col.status<BookingRow>("payment", { header: t("payment"), value: (row) => row.money.paymentStatus, label: (value) => tp(value as "paid"), tone: (value) => PAY_TONES[value] ?? "neutral", facet: { label: (value) => tp(value as "paid"), order: PAYMENTS }, size: 150 }),
      col.date<BookingRow>("start", { header: t("start"), value: (row) => row.booking.startDate, card: true, size: 128 }),
      col.text<BookingRow>("range", { header: t("departure"), value: (row) => row.range, label: (value) => tr(value as "week"), hidden: true, facet: { label: (value) => tr(value as "week"), order: RANGES }, search: () => "" }),
      col.text<BookingRow>("destination", { header: t("destination"), value: (row) => row.destination?.id ?? "", label: (id) => data?.find((row) => row.destination?.id === id)?.destination?.name[locale] ?? id, cell: (row) => <bdi dir="auto">{row.destination?.name[locale]}</bdi>, csv: (row) => row.destination?.name[locale] ?? "", search: (row) => `${row.destination?.name.en ?? ""} ${row.destination?.name.fa ?? ""}`, hidden: true, facet: { label: (id) => data?.find((row) => row.destination?.id === id)?.destination?.name[locale] ?? id } }),
      col.custom<BookingRow>("travelers", { header: t("travelers"), value: (row) => row.seats, cell: (row) => <TravelerStack names={row.travelers.map((traveler) => traveler.name[locale])} seats={row.seats} />, csv: (row) => row.seats, size: 130, align: "start" }),
      col.money<BookingRow>("total", { header: t("total"), value: (row) => row.booking.totalCents, card: true }),
      col.progress<BookingRow>("paid", { header: t("paid"), value: (row) => (row.booking.totalCents === 0 ? 0 : row.money.paidCents / row.booking.totalCents), size: 150, card: true }),
      col.money<BookingRow>("due", { header: t("due"), value: (row) => row.money.dueCents, hidden: true }),
      col.text<BookingRow>("agent", { header: t("agent"), value: (row) => row.agent?.id ?? "none", label: (id) => (id === "none" ? t("noAgent") : (data?.find((row) => row.agent?.id === id)?.agent?.company[locale] ?? id)), csv: (row) => row.agent?.company[locale] ?? "", hidden: true, facet: { label: (id) => (id === "none" ? t("noAgent") : (data?.find((row) => row.agent?.id === id)?.agent?.company[locale] ?? id)) }, search: (row) => `${row.agent?.company.en ?? ""} ${row.agent?.company.fa ?? ""}` }),
      col.status<BookingRow>("channel", { header: t("channel"), value: (row) => row.booking.channel, label: (value) => tc(value as "direct"), tone: () => "neutral", facet: { label: (value) => tc(value as "direct"), order: CHANNELS }, size: 140 }),
      col.person<BookingRow>("assignee", { header: t("assignee"), value: (row) => row.assignee?.name[locale] ?? "", avatar: (row) => row.assignee?.avatarSeed ?? null, hidden: true, size: 180 }),
      col.date<BookingRow>("created", { header: t("created"), value: (row) => row.booking.createdAt.slice(0, 10), hidden: true }),
      queue("action"),
      queue("upcoming"),
      queue("unpaid"),
      queue("cancelled"),
    ]
  }, [data, locale, t, tc, tp, tr, ts])

  const views: TableView[] = [
    { id: "all", label: t("views.all"), count: counts.data?.all ?? null },
    { id: "action", label: t("views.action"), filters: { q_action: ["1"] }, count: counts.data?.action ?? null },
    { id: "upcoming", label: t("views.upcoming"), filters: { q_upcoming: ["1"] }, sort: [{ id: "start", desc: false }], count: counts.data?.upcoming ?? null },
    { id: "unpaid", label: t("views.unpaid"), filters: { q_unpaid: ["1"] }, sort: [{ id: "due", desc: true }], count: counts.data?.unpaid ?? null },
    { id: "cancelled", label: t("views.cancelled"), filters: { q_cancelled: ["1"] }, count: counts.data?.cancelled ?? null },
  ]

  return (
    <div className="console-page" data-bookings-list="">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <NewBookingButton />
            <BookingsViews current="list" />
          </>
        }
        updatedAt={dataUpdatedAt || undefined}
        onRefresh={() => void refetch()}
        refreshing={isFetching}
      />
      <DataTable<BookingRow>
        id="bookings"
        label={t("title")}
        rows={data}
        status={status}
        onRetry={() => void refetch()}
        columns={columns}
        getRowId={(row) => row.booking.id}
        rowLink={(row) => ({ route: "admin.bookings.detail", params: { ref: row.booking.id } })}
        rowOpens="peek"
        views={views}
        searchPlaceholder={t("search")}
        empty={{ title: t("emptyTitle"), body: t("emptyBody"), action: <NewBookingButton /> }}
        bulkActions={[
          { id: "remind", label: t("remind"), Icon: BellRing, run: (rows) => void remind.run(rows.map((row) => row.booking.id)) },
          { id: "status", label: t("changeStatus"), Icon: Tags, run: (rows) => setStatusOf(rows.map((row) => row.booking.id)) },
          { id: "assign", label: t("assign"), Icon: UserRoundCog, run: (rows) => setAssign(rows.map((row) => row.booking.id)) },
        ]}
        rowActions={(row) => [
          { id: "open", label: t("open"), link: { route: "admin.bookings.detail", params: { ref: row.booking.id } } },
          ...(row.booking.status !== "cancelled" && row.booking.status !== "completed" ? [{ id: "edit", label: t("edit"), link: { route: "admin.bookings.edit", params: { ref: row.booking.id } } }] : []),
          { id: "duplicate", label: t("duplicate"), link: { route: "admin.bookings.new", query: { from: row.booking.id } } },
        ]}
        peek={(row) => <BookingPeek row={row} onPay={() => setPaying(row)} onRemind={() => void remind.run([row.booking.id])} reminding={remind.isPending} />}
        peekTitle={(row) => row.booking.id}
        countLabel={(shown, total) => (shown === total ? t("count", { count: total }) : t("countOf", { shown, total }))}
      />
      {assign ? <AssignDialog open onOpenChange={(open) => !open && setAssign(null)} bookingIds={assign} staff={team.data?.staff ?? []} /> : null}
      {statusOf ? <StatusDialog open onOpenChange={(open) => !open && setStatusOf(null)} bookingIds={statusOf} /> : null}
      {paying ? <RecordPaymentDialog open onOpenChange={(open) => !open && setPaying(null)} bookingId={paying.booking.id} dueCents={paying.money.dueCents} /> : null}
      <span className="sr-only" aria-live="polite">
        {f.number(data?.length ?? 0)}
      </span>
    </div>
  )
}

/** The side peek (§10.4): who, what, when and the money, with the quick actions; the full page is the drawer's own link. */
function BookingPeek({ row, onPay, onRemind, reminding }: { row: BookingRow; onPay: () => void; onRemind: () => void; reminding: boolean }) {
  const t = useTranslations("adminBookings.peek")
  const ts = useTranslations("admin.status")
  const tp = useTranslations("adminBookings.payment")
  const f = useConsoleFormat()
  const locale = f.locale
  const open = row.booking.status !== "cancelled" && row.booking.status !== "completed"
  const owes = open && row.money.dueCents > 0
  return (
    <div className="grid gap-5" data-peek-body="" data-peek-ref={row.booking.id}>
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip tone={STATUS_TONES[row.booking.status]}>{ts(row.booking.status)}</StatusChip>
        <StatusChip tone={PAY_TONES[row.money.paymentStatus] ?? "neutral"}>{tp(row.money.paymentStatus)}</StatusChip>
      </div>
      <dl className="ops-facts">
        <div className="col-span-full">
          <dt>{t("customer")}</dt>
          <dd>
            <bdi dir="auto">{row.customer?.name[locale]}</bdi>
          </dd>
        </div>
        <div className="col-span-full">
          <dt>{t("tour")}</dt>
          <dd>
            <bdi dir="auto">{row.tour?.title[locale]}</bdi>
          </dd>
        </div>
        <div>
          <dt>{t("dates")}</dt>
          <dd className="dt-num">
            {f.day(row.booking.startDate, "dayMonth")} – {f.day(row.booking.endDate, "medium")}
          </dd>
        </div>
        <div>
          <dt>{t("travelers")}</dt>
          <dd>
            <TravelerStack names={row.travelers.map((traveler) => traveler.name[locale])} seats={row.seats} />
          </dd>
        </div>
        <div>
          <dt>{t("total")}</dt>
          <dd className="dt-num">{f.moneyExact(row.booking.totalCents)}</dd>
        </div>
        <div>
          <dt>{t("paid")}</dt>
          <dd className="dt-num">{f.moneyExact(row.money.paidCents)}</dd>
        </div>
        <div>
          <dt>{t("due")}</dt>
          <dd className={cn("dt-num", row.money.dueCents > 0 && "font-semibold")}>{f.moneyExact(row.money.dueCents)}</dd>
        </div>
        <div>
          <dt>{t("nextDue")}</dt>
          <dd className="dt-num">{row.nextDue && owes ? f.day(row.nextDue, "medium") : "—"}</dd>
        </div>
        <div>
          <dt>{t("assignee")}</dt>
          <dd>
            <bdi dir="auto">{row.assignee?.name[locale] ?? "—"}</bdi>
          </dd>
        </div>
        <div>
          <dt>{t("agent")}</dt>
          <dd>
            <bdi dir="auto">{row.agent?.company[locale] ?? t("direct")}</bdi>
          </dd>
        </div>
      </dl>
      <div className="grid gap-2" data-peek-actions="">
        <p className="text-xs font-semibold text-muted-foreground">{t("actions")}</p>
        <div className="flex flex-wrap gap-2">
          {owes ? (
            <Button size="sm" onClick={onPay} data-peek-action="payment">
              <CreditCard aria-hidden="true" className="size-4" />
              {t("recordPayment")}
            </Button>
          ) : null}
          {owes ? (
            <Button size="sm" variant="outline" onClick={onRemind} disabled={reminding} data-peek-action="remind">
              <BellRing aria-hidden="true" className="size-4" />
              {t("remind")}
            </Button>
          ) : null}
          {open ? (
            <Button size="sm" variant="outline" render={<IntentLink href={hrefFor(routeById("admin.bookings.edit"), { params: { ref: row.booking.id } }) as never} />} nativeButton={false} data-peek-action="edit">
              <PenLine aria-hidden="true" className="size-4" />
              {t("edit")}
            </Button>
          ) : null}
        </div>
        {!open ? <p className="text-xs text-muted-foreground">{t("closed")}</p> : null}
      </div>
    </div>
  )
}
