"use client"

import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarClock,
  HandCoins,
  IdCard,
  MessageSquareQuote,
  Minus,
  Sparkles,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { useState, type ReactNode } from "react"
import { toast } from "sonner"

import { ChartFrame, useChartDir } from "@/components/charts/kit/frame"
import { BarList, FunnelBars, Heatmap, Sparkline } from "@/components/charts/kit/plain"
import { col } from "@/components/data-table/columns"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { hrefFor, routeById } from "@/config/routes"
import { avatarSrc } from "@/lib/account/avatar"
import { useApproveRefund, useDashboardPart } from "@/lib/api/console-hooks"
import type { Period } from "@/lib/api/operations"
import { useNow } from "@/lib/clock-react"
import { formatTimeAgo } from "@/lib/format"
import { separator } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"
import { periodOf, presetDays, RANGE_PRESETS, type RangePreset } from "@/stores/console"
import { useToday } from "@/lib/clock-react"

import { useStaffId } from "../shell/top-bar"
import { useConsoleFormat } from "./format"
import { Widget } from "./widget"
import type { WidgetId } from "./registry"
import { DestinationsMap } from "./destinations"
import { LazyComboChart, LazyDataTable, LazyDonutChart, Near } from "./near"

export type Chrome = { onHide: () => void; editing: boolean; onMove: (by: -1 | 1) => void; handle?: ReactNode }
type Props = { period: Period; compare: boolean; chrome: Chrome }

const link = (route: string, params?: Record<string, string>, query?: Record<string, string>) =>
  hrefFor(routeById(route), { params, query })

// ---- 1. KPIs (row 42) ------------------------------------------------------------------------------------------------------

const KPI_ROUTES: Record<string, string> = {
  grossBookings: "sales",
  netRevenue: "sales",
  bookings: "bookings",
  travelers: "bookings",
  averageOrder: "sales",
  conversion: "marketing",
}

export function KpisWidget({ period, compare, chrome }: Props) {
  const t = useTranslations("admin.dashboard.kpis")
  const f = useConsoleFormat()
  const { rtl } = useChartDir()
  const query = useDashboardPart("kpis", period)
  const kpis = query.data ?? []
  const value = (unit: string, amount: number, exact = false) =>
    unit === "cents"
      ? exact
        ? f.moneyExact(amount)
        : f.money(amount)
      : unit === "ratio"
        ? f.percent(amount, 2)
        : f.number(amount)
  return (
    <Widget
      id="kpis"
      title={t("title")}
      query={query}
      empty={kpis.length > 0 && kpis.every((kpi) => kpi.value === 0 && kpi.previous === 0)}
      emptyTitle={t("emptyTitle")}
      emptyBody={t("emptyBody")}
      skeleton={
        <div className="kpi-grid">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="rounded-base" />
          ))}
        </div>
      }
      {...chrome}
    >
      <ul className="kpi-grid">
        {kpis.map((kpi) => {
          const up = kpi.delta !== null && kpi.delta > 0
          const down = kpi.delta !== null && kpi.delta < 0
          const DeltaIcon = up ? ArrowUpRight : down ? ArrowDownRight : Minus
          return (
            <li key={kpi.id} className="min-w-0">
              <IntentLink
                href={link("admin.reports", undefined, { tab: KPI_ROUTES[kpi.id] ?? "sales", kpi: kpi.id }) as never}
                className="kpi-card"
                data-kpi={kpi.id}
                data-kpi-value={kpi.value}
                data-kpi-previous={kpi.previous}
                data-kpi-delta={kpi.delta ?? ""}
              >
                <span className="kpi-label">{t(`names.${kpi.id}`)}</span>
                <Tooltip>
                  <TooltipTrigger render={<span className="kpi-value" />}>{value(kpi.unit, kpi.value)}</TooltipTrigger>
                  <TooltipContent side="bottom">
                    {t("exact", { now: value(kpi.unit, kpi.value, true), before: value(kpi.unit, kpi.previous, true) })}
                  </TooltipContent>
                </Tooltip>
                <span className="kpi-foot">
                  {compare ? (
                    <span className={cn("kpi-delta", up && "is-up", down && "is-down")} data-kpi-delta-text="">
                      <DeltaIcon aria-hidden="true" className="kpi-delta-icon" />
                      <bdi>{kpi.delta === null ? t("noBefore") : f.delta(kpi.delta)}</bdi>
                    </span>
                  ) : (
                    <span className="kpi-delta"> </span>
                  )}
                  <Sparkline
                    values={kpi.sparkline}
                    rtl={rtl}
                    tone={up ? "success" : down ? "destructive" : "primary"}
                    className="kpi-spark"
                  />
                </span>
                <span className="sr-only">
                  {t("summary", {
                    name: t(`names.${kpi.id}`),
                    now: value(kpi.unit, kpi.value, true),
                    before: value(kpi.unit, kpi.previous, true),
                    change: kpi.delta === null ? t("noBefore") : f.delta(kpi.delta),
                  })}
                </span>
              </IntentLink>
            </li>
          )
        })}
      </ul>
    </Widget>
  )
}

// ---- 2. Revenue and bookings (row 43) ---------------------------------------------------------------------------------------

export function RevenueWidget({ compare, chrome, initial }: Omit<Props, "period"> & { initial: RangePreset }) {
  const t = useTranslations("admin.dashboard.revenue")
  const tr = useTranslations("admin.range")
  const f = useConsoleFormat()
  const today = useToday()
  const [preset, setPreset] = useState<RangePreset>(initial)
  const period = periodOf({ preset }, today)
  const query = useDashboardPart("revenue", period)
  const points = query.data ?? []
  const total = points.reduce((sum, point) => sum + point.revenueCents, 0)
  const before = points.reduce((sum, point) => sum + point.previousRevenueCents, 0)
  const bookings = points.reduce((sum, point) => sum + point.bookings, 0)
  return (
    <Widget
      id="revenue"
      title={t("title")}
      description={t("description", { days: presetDays(preset) })}
      query={query}
      empty={points.length > 0 && total === 0 && bookings === 0}
      emptyTitle={t("emptyTitle")}
      emptyBody={t("emptyBody")}
      skeleton={<Skeleton className="h-[31rem] rounded-base" />}
      headExtra={
        <div role="tablist" aria-label={t("rangeLabel")} className="widget-tabs" data-revenue-tabs="">
          {RANGE_PRESETS.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={item === preset}
              className="widget-tab"
              onClick={() => setPreset(item)}
              data-revenue-range={item}
            >
              {tr(`short.${item}`)}
            </button>
          ))}
        </div>
      }
      {...chrome}
    >
      <div className="revenue-totals">
        <p>
          <span className="widget-stat">{f.money(total)}</span>
          <span className="widget-stat-label">{t("revenue")}</span>
        </p>
        <p>
          <span className="widget-stat">{f.number(bookings)}</span>
          <span className="widget-stat-label">{t("bookings")}</span>
        </p>
        {compare ? (
          <p>
            <span className="widget-stat is-muted">{f.money(before)}</span>
            <span className="widget-stat-label">{t("before")}</span>
          </p>
        ) : null}
      </div>
      <ChartFrame
        name={t("title")}
        summary={t("summary", {
          days: presetDays(preset),
          revenue: f.money(total),
          bookings: f.number(bookings),
          before: f.money(before),
        })}
        table={{
          columns: [
            { id: "from", header: t("columns.from"), kind: "date" },
            { id: "revenue", header: t("columns.revenue"), kind: "money", align: "end" },
            { id: "bookings", header: t("columns.bookings"), kind: "number", align: "end" },
            { id: "previous", header: t("columns.previous"), kind: "money", align: "end" },
          ],
          rows: points.map((point) => ({
            from: point.from,
            revenue: point.revenueCents,
            bookings: point.bookings,
            previous: point.previousRevenueCents,
          })),
          format: (column, raw) =>
            raw === null
              ? ""
              : column === "from"
                ? f.day(String(raw), "medium")
                : column === "bookings"
                  ? f.number(Number(raw))
                  : f.money(Number(raw)),
        }}
      >
        <Near size={{ blockSize: 280 }}>
          <LazyComboChart
            data={points.map((point) => ({
              key: point.from,
              label: f.day(point.from),
              area: point.revenueCents,
              bars: point.bookings,
              ghost: point.previousRevenueCents,
            }))}
            names={{ area: t("revenue"), bars: t("bookings"), ghost: t("before") }}
            formatArea={f.money}
            formatBars={f.number}
            formatTick={f.moneyCompact}
            ghost={compare}
          />
        </Near>
      </ChartFrame>
    </Widget>
  )
}

// ---- 3. Booking pipeline ----------------------------------------------------------------------------------------------------

const STATUS_COLOR: Record<string, string> = {
  pending: "var(--chart-2)",
  confirmed: "var(--chart-3)",
  deposit_paid: "var(--chart-6)",
  fully_paid: "var(--chart-1)",
  completed: "var(--chart-5)",
  cancelled: "var(--chart-4)",
}

export function PipelineWidget({ period, chrome }: Props) {
  const t = useTranslations("admin.dashboard.pipeline")
  const ts = useTranslations("admin.status")
  const f = useConsoleFormat()
  const query = useDashboardPart("pipeline", period)
  const rows = query.data ?? []
  const total = rows.reduce((sum, row) => sum + row.count, 0)
  return (
    <Widget
      id="pipeline"
      title={t("title")}
      description={t("description")}
      query={query}
      empty={rows.length > 0 && total === 0}
      emptyTitle={t("emptyTitle")}
      emptyBody={t("emptyBody")}
      skeleton={<Skeleton className="mx-auto size-44 rounded-full" />}
      {...chrome}
    >
      <ChartFrame
        name={t("title")}
        summary={t("summary", {
          total: f.number(total),
          list: rows.map((row) => `${ts(row.status as "pending")} ${f.number(row.count)}`).join(separator(f.locale)),
        })}
        table={{
          columns: [
            { id: "status", header: t("status") },
            { id: "count", header: t("count"), kind: "number", align: "end" },
            { id: "share", header: t("share"), kind: "progress", align: "end" },
          ],
          rows: rows.map((row) => ({
            status: ts(row.status as "pending"),
            count: row.count,
            share: total === 0 ? 0 : row.count / total,
          })),
          format: (column, raw) =>
            column === "count"
              ? f.number(Number(raw))
              : column === "share"
                ? f.percent(Number(raw))
                : String(raw ?? ""),
        }}
      >
        <div className="pipeline">
          <Near size={{ inlineSize: 180, blockSize: 180 }}>
            <LazyDonutChart
              slices={rows.map((row) => ({
                key: row.status,
                name: ts(row.status as "pending"),
                value: row.count,
                color: STATUS_COLOR[row.status] ?? "var(--chart-1)",
              }))}
              total={f.number(total)}
              totalLabel={t("bookings")}
              format={f.number}
            />
          </Near>
          <ul className="pipeline-legend" data-pipeline-total={total}>
            {rows.map((row) => (
              <li key={row.status} data-pipeline-status={row.status} data-count={row.count}>
                <IntentLink
                  href={link("admin.bookings", undefined, { f: `status~${row.status}` }) as never}
                  className="pipeline-row"
                >
                  <span
                    className="pipeline-swatch"
                    style={{ backgroundColor: STATUS_COLOR[row.status] }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate">{ts(row.status as "pending")}</span>
                  <span className="kit-num font-semibold">{f.number(row.count)}</span>
                  <span className="kit-num w-10 text-end text-xs text-muted-foreground">
                    {f.percent(total === 0 ? 0 : row.count / total)}
                  </span>
                </IntentLink>
              </li>
            ))}
          </ul>
        </div>
      </ChartFrame>
    </Widget>
  )
}

// ---- 4. Departures this week (row 46) -----------------------------------------------------------------------------------------

export function DeparturesWidget({ period, chrome }: Props) {
  const t = useTranslations("admin.dashboard.departures")
  const f = useConsoleFormat()
  const query = useDashboardPart("departures", period)
  const rows = query.data ?? []
  return (
    <Widget
      id="departures"
      title={t("title")}
      description={query.data ? t("description", { count: rows.length }) : undefined}
      query={query}
      empty={query.isSuccess && rows.length === 0}
      emptyTitle={t("emptyTitle")}
      emptyBody={t("emptyBody")}
      skeleton={
        <div className="grid grid-cols-1 gap-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-16 rounded-base" />
          ))}
        </div>
      }
      {...chrome}
    >
      <ul className="departures-list" data-departures-count={rows.length}>
        {rows.slice(0, 6).map((row) => {
          const fill = row.capacity === 0 ? 0 : row.sold / row.capacity
          return (
            <li key={row.id} className="departure-row" data-departure={row.id}>
              <KarvanImage
                id={row.tour.photoIds[0] ?? ""}
                alt=""
                sizes="64px"
                ratio="1 / 1"
                className="departure-photo"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{row.tour.title[f.locale]}</p>
                <p className="departure-meta">
                  <span className="kit-num">{f.day(row.startDate, "weekday")}</span>
                  {row.guide ? (
                    <span className="departure-guide">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={avatarSrc(null, row.guide.avatarSeed)}
                        alt=""
                        width={20}
                        height={20}
                        loading="lazy"
                        className="size-5 rounded-full bg-muted"
                      />
                      <span className="truncate">{row.guide.name[f.locale]}</span>
                    </span>
                  ) : null}
                </p>
              </div>
              <div className="departure-fill">
                <span className="departure-fill-bar" aria-hidden="true">
                  <span style={{ inlineSize: `${Math.min(100, fill * 100)}%` }} />
                </span>
                <span className="kit-num text-xs">{t("seats", { sold: row.sold, capacity: row.capacity })}</span>
                <span className="kit-num text-xs text-muted-foreground">
                  {t("paid", { share: f.percent(row.paidShare) })}
                </span>
              </div>
              <span
                className={cn(
                  "departure-status",
                  row.guaranteed ? "is-guaranteed" : row.atRisk ? "is-risk" : "is-open",
                )}
                data-departure-status={row.guaranteed ? "guaranteed" : row.atRisk ? "at-risk" : "open"}
              >
                {row.guaranteed ? (
                  <BadgeCheck aria-hidden="true" className="size-3.5" />
                ) : row.atRisk ? (
                  <AlertTriangle aria-hidden="true" className="size-3.5" />
                ) : null}
                {t(row.guaranteed ? "guaranteed" : row.atRisk ? "atRisk" : "open")}
              </span>
              <IntentLink
                href={link("admin.departures.detail", { id: row.id }) as never}
                className="departure-open"
                data-open-manifest={row.id}
              >
                {t("manifest")}
                <span className="sr-only">{`, ${row.tour.title[f.locale]}, ${f.day(row.startDate, "long")}`}</span>
              </IntentLink>
            </li>
          )
        })}
      </ul>
      {rows.length > 6 ? (
        <IntentLink href={link("admin.departures") as never} className="widget-more">
          {t("all", { count: rows.length })}
        </IntentLink>
      ) : null}
    </Widget>
  )
}

// ---- 5. Action center (row 44) ------------------------------------------------------------------------------------------------

export function ActionsWidget({ period, chrome }: Props) {
  const t = useTranslations("admin.dashboard.actions")
  const f = useConsoleFormat()
  const staffId = useStaffId()
  const query = useDashboardPart("actions", period)
  const approve = useApproveRefund()
  const [busy, setBusy] = useState<string | null>(null)
  const data = query.data
  const items = data
    ? ([
        {
          id: "refunds",
          Icon: HandCoins,
          count: data.pendingRefunds.length,
          href: link("admin.refunds", undefined, { f: "status~pending" }),
          tone: "warning",
        },
        {
          id: "balances",
          Icon: CalendarClock,
          count: data.unpaidBalances.length,
          href: link("admin.bookings", undefined, { view: "unpaid" }),
          tone: "lapis",
        },
        {
          id: "reviews",
          Icon: MessageSquareQuote,
          count: data.reviewsAwaiting.length,
          href: link("admin.reviews", undefined, { f: "status~pending" }),
          tone: "accent",
        },
        {
          id: "leads",
          Icon: Sparkles,
          count: data.silentLeads.length,
          href: link("admin.leads", undefined, { view: "no-reply" }),
          tone: "primary",
        },
        {
          id: "passports",
          Icon: IdCard,
          count: data.expiringPassports.length,
          href: link("admin.departures", undefined, { view: "documents" }),
          tone: "destructive",
        },
      ] as const)
    : []
  const total = items.reduce((sum, item) => sum + item.count, 0)
  return (
    <Widget
      id="actions"
      title={t("title")}
      description={data ? t("description", { count: total }) : undefined}
      query={query}
      empty={query.isSuccess && total === 0}
      emptyTitle={t("emptyTitle")}
      emptyBody={t("emptyBody")}
      skeleton={
        <div className="grid grid-cols-1 gap-2">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-12 rounded-base" />
          ))}
        </div>
      }
      {...chrome}
    >
      <ul className="actions-list" data-actions-total={total}>
        {items.map((item) => (
          <li key={item.id} className="action-item" data-action={item.id} data-count={item.count}>
            <span className={cn("action-icon", `tone-${item.tone}`)} aria-hidden="true">
              <item.Icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{t(`items.${item.id}.title`, { count: item.count })}</span>
              <span className="block truncate text-xs text-muted-foreground">{t(`items.${item.id}.body`)}</span>
            </span>
            <IntentLink href={item.href as never} className="action-go" data-action-go={item.id}>
              {t(`items.${item.id}.go`)}
            </IntentLink>
          </li>
        ))}
      </ul>
      {data && data.pendingRefunds.length > 0 ? (
        <div className="action-refunds" data-action-refunds="">
          <p className="text-xs font-semibold text-muted-foreground">{t("oldest")}</p>
          {data.pendingRefunds.slice(0, 2).map((refund) => (
            <div key={refund.id} className="action-refund" data-action-refund={refund.id}>
              <span className="min-w-0 flex-1 truncate text-[0.8125rem]">
                <bdi dir="ltr" className="font-medium">
                  {refund.bookingId}
                </bdi>
                {separator(f.locale)}
                <span className="kit-num">{f.moneyExact(refund.amountCents)}</span>
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={busy !== null}
                onClick={() => {
                  setBusy(refund.id)
                  approve.mutate(
                    { refundId: refund.id, staffId },
                    {
                      onSuccess: () => toast.success(t("approved", { ref: refund.bookingId })),
                      onError: () => toast.error(t("approveFailed")),
                      onSettled: () => setBusy(null),
                    },
                  )
                }}
                data-action-approve={refund.id}
              >
                {busy === refund.id ? t("approving") : t("approve")}
              </Button>
            </div>
          ))}
        </div>
      ) : null}
    </Widget>
  )
}

// ---- 6. Conversion funnel (row 45) ---------------------------------------------------------------------------------------------

export function FunnelWidget({ period, chrome }: Props) {
  const t = useTranslations("admin.dashboard.funnel")
  const f = useConsoleFormat()
  const query = useDashboardPart("funnel", period)
  const steps = query.data ?? []
  const first = steps[0]?.count ?? 0
  const last = steps.at(-1)?.count ?? 0
  return (
    <Widget
      id="funnel"
      title={t("title")}
      description={t("description")}
      query={query}
      empty={query.isSuccess && first === 0}
      emptyTitle={t("emptyTitle")}
      emptyBody={t("emptyBody")}
      skeleton={
        <div className="grid grid-cols-1 gap-3">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-9 rounded-base" style={{ inlineSize: `${100 - index * 15}%` }} />
          ))}
        </div>
      }
      {...chrome}
    >
      <ChartFrame
        name={t("title")}
        summary={t("summary", {
          sessions: f.number(first),
          confirmed: f.number(last),
          rate: f.percent(first === 0 ? 0 : last / first, 2),
        })}
        table={{
          columns: [
            { id: "step", header: t("step") },
            { id: "count", header: t("count"), kind: "number", align: "end" },
            { id: "rate", header: t("rate"), kind: "progress", align: "end" },
            { id: "drop", header: t("drop"), kind: "number", align: "end" },
          ],
          rows: steps.map((step, index) => ({
            step: t(`steps.${step.id}`),
            count: step.count,
            rate: index === 0 ? null : step.fromPrevious,
            drop: index === 0 ? null : step.dropOff,
          })),
          format: (column, raw) =>
            raw === null
              ? "—"
              : column === "rate"
                ? f.percent(Number(raw), 1)
                : column === "step"
                  ? String(raw)
                  : f.number(Number(raw)),
        }}
      >
        <FunnelBars
          steps={steps.map((step, index) => ({
            id: step.id,
            label: t(`steps.${step.id}`),
            count: f.number(step.count),
            share: first === 0 ? 0 : step.count / first,
            step: index === 0 ? "" : t("carried", { rate: f.percent(step.fromPrevious, 1) }),
            drop: index === 0 ? null : f.number(step.dropOff),
          }))}
          dropLabel={(drop) => t("dropped", { count: drop })}
        />
      </ChartFrame>
    </Widget>
  )
}

// ---- 7. Channel performance (row 47) -------------------------------------------------------------------------------------------

export function ChannelsWidget({ period, chrome }: Props) {
  const t = useTranslations("admin.dashboard.channels")
  const f = useConsoleFormat()
  const query = useDashboardPart("channels", period)
  const rows = query.data ?? []
  const total = rows.reduce((sum, row) => sum + row.revenueCents, 0)
  return (
    <Widget
      id="channels"
      title={t("title")}
      description={t("description")}
      query={query}
      empty={query.isSuccess && rows.every((row) => row.sessions === 0)}
      emptyTitle={t("emptyTitle")}
      emptyBody={t("emptyBody")}
      skeleton={<Skeleton className="h-56 rounded-base" />}
      {...chrome}
    >
      <ChartFrame
        name={t("title")}
        summary={t("summary", {
          list: rows
            .map((row) => `${t(`names.${row.channel}`)} ${f.money(row.revenueCents)}`)
            .join(separator(f.locale)),
        })}
        table={{
          columns: [
            { id: "channel", header: t("channel") },
            { id: "sessions", header: t("sessions"), kind: "number", align: "end" },
            { id: "bookings", header: t("bookings"), kind: "number", align: "end" },
            { id: "conversion", header: t("conversion"), kind: "progress", align: "end" },
            { id: "revenue", header: t("revenue"), kind: "money", align: "end" },
          ],
          rows: rows.map((row) => ({
            channel: t(`names.${row.channel}`),
            sessions: row.sessions,
            bookings: row.bookings,
            conversion: row.conversion,
            revenue: row.revenueCents,
          })),
          format: (column, raw) =>
            column === "channel"
              ? String(raw)
              : column === "revenue"
                ? f.money(Number(raw))
                : column === "conversion"
                  ? f.percent(Number(raw), 2)
                  : f.number(Number(raw)),
        }}
      >
        <BarList
          items={[...rows]
            .sort((a, b) => b.revenueCents - a.revenueCents)
            .map((row) => ({
              key: row.channel,
              label: t(`names.${row.channel}`),
              value: f.money(row.revenueCents),
              share: total === 0 ? 0 : row.revenueCents / total,
              meta: (
                <span className="kit-num">
                  {t("meta", { bookings: f.number(row.bookings), rate: f.percent(row.conversion, 2) })}
                </span>
              ),
            }))}
        />
      </ChartFrame>
    </Widget>
  )
}

// ---- 8. Activity and team on duty (row 11) -------------------------------------------------------------------------------------

export function ActivityWidget({ period, chrome }: Props) {
  const t = useTranslations("admin.dashboard.activity")
  const f = useConsoleFormat()
  const now = useNow()
  const query = useDashboardPart("activity", period)
  const data = query.data
  return (
    <Widget
      id="activity"
      title={t("title")}
      query={query}
      empty={query.isSuccess && (data?.activity.length ?? 0) === 0}
      emptyTitle={t("emptyTitle")}
      emptyBody={t("emptyBody")}
      skeleton={
        <div className="grid grid-cols-1 gap-2">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-10 rounded-base" />
          ))}
        </div>
      }
      {...chrome}
    >
      {data ? (
        <>
          <ol className="activity-list">
            {data.activity.slice(0, 7).map(({ event, actor }) => (
              <li key={event.id} className="activity-item" data-activity={event.action}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatarSrc(null, actor?.avatarSeed ?? event.actorId)}
                  alt=""
                  width={28}
                  height={28}
                  loading="lazy"
                  className="size-7 shrink-0 rounded-full bg-muted"
                />
                <p className="min-w-0 flex-1 text-[0.8125rem] leading-snug">
                  {t.rich(`actions.${event.action.replace(".", "_") as "booking_created"}`, {
                    who: actor?.name[f.locale] ?? t("someone"),
                    what: event.entityId,
                    b: (chunks) => <span className="font-semibold">{chunks}</span>,
                    id: (chunks) => (
                      <bdi dir="ltr" className="font-medium">
                        {chunks}
                      </bdi>
                    ),
                  })}
                  {now ? (
                    <span className="block text-[0.6875rem] text-muted-foreground">
                      {formatTimeAgo(f.locale, event.createdAt, now)}
                    </span>
                  ) : null}
                </p>
              </li>
            ))}
          </ol>
          <div className="team-on-duty" data-team-count={data.team.length}>
            <p className="text-xs font-semibold text-muted-foreground">{t("team", { count: data.team.length })}</p>
            <ul className="team-list">
              {data.team.map((person) => (
                <li key={person.id} title={`${person.name[f.locale]}${separator(f.locale)}${person.title[f.locale]}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={avatarSrc(null, person.avatarSeed)}
                    alt={`${person.name[f.locale]}${separator(f.locale)}${person.title[f.locale]}`}
                    width={32}
                    height={32}
                    loading="lazy"
                    className="size-8 rounded-full bg-muted ring-2 ring-card"
                  />
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : null}
    </Widget>
  )
}

// ---- 9. Top tours (row 49) -------------------------------------------------------------------------------------------------------

type TourRow = {
  tour: { id: string; title: { en: string; fa: string }; photoIds: string[] }
  bookings: number
  revenueCents: number
  rating: number
  reviews: number
  occupancy: number
}

export function ToursWidget({ period, chrome }: Props) {
  const t = useTranslations("admin.dashboard.tours")
  const f = useConsoleFormat()
  const query = useDashboardPart("tours", period)
  const rows = (query.data ?? []) as unknown as TourRow[]
  const columns = [
    col.custom<TourRow>("tour", {
      header: t("tour"),
      value: (row) => row.tour.title[f.locale],
      primary: true,
      required: true,
      size: 300,
      cell: (row) => (
        <span className="flex min-w-0 items-center gap-2.5">
          <KarvanImage
            id={row.tour.photoIds[0] ?? ""}
            alt=""
            sizes="40px"
            ratio="1 / 1"
            className="size-8 shrink-0 rounded-control"
          />
          <bdi dir="auto" className="truncate font-medium">
            {row.tour.title[f.locale]}
          </bdi>
        </span>
      ),
      search: (row) => `${row.tour.title.en} ${row.tour.title.fa}`,
    }),
    col.number<TourRow>("bookings", { header: t("bookings"), value: (row) => row.bookings, card: true, size: 120 }),
    col.money<TourRow>("revenue", { header: t("revenue"), value: (row) => row.revenueCents, card: true, size: 140 }),
    col.custom<TourRow>("rating", {
      header: t("rating"),
      value: (row) => row.rating,
      align: "end",
      card: true,
      cell: (row) =>
        row.reviews > 0 ? (
          <span className="kit-num" data-rating={row.rating} data-reviews={row.reviews}>
            {t("ratingOf", { rating: f.number(row.rating), count: row.reviews })}
          </span>
        ) : (
          <span className="text-muted-foreground">{t("noReviews")}</span>
        ),
      size: 150,
    }),
    col.progress<TourRow>("occupancy", {
      header: t("occupancy"),
      value: (row) => row.occupancy,
      card: true,
      size: 160,
    }),
  ]
  return (
    <Widget
      id="tours"
      title={t("title")}
      description={t("description")}
      query={query}
      empty={query.isSuccess && rows.length === 0}
      emptyTitle={t("emptyTitle")}
      emptyBody={t("emptyBody")}
      skeleton={<Skeleton className="h-80 rounded-base" />}
      {...chrome}
    >
      <Near size={{ blockSize: "20rem" }}>
        <LazyDataTable
          id="top-tours"
          label={t("title")}
          rows={rows}
          status="success"
          columns={columns}
          getRowId={(row) => row.tour.id}
          rowLink={(row) => ({ route: "admin.tours.detail", params: { id: row.tour.id } })}
          toolbar={false}
          urlKey="tt"
          cardBelow={560}
        />
      </Near>
    </Widget>
  )
}

// ---- 10. Occupancy heatmap (row 46) -----------------------------------------------------------------------------------------------

export function OccupancyWidget({ period, chrome }: Props) {
  const t = useTranslations("admin.dashboard.occupancy")
  const f = useConsoleFormat()
  const query = useDashboardPart("occupancy", period)
  const data = query.data
  return (
    <Widget
      id="occupancy"
      title={t("title")}
      description={t("description")}
      query={query}
      empty={query.isSuccess && (data?.rows.every((row) => row.cells.every((cell) => cell === null)) ?? true)}
      emptyTitle={t("emptyTitle")}
      emptyBody={t("emptyBody")}
      skeleton={<Skeleton className="h-80 rounded-base" />}
      {...chrome}
    >
      {data ? (
        <>
          <Heatmap
            caption={t("title")}
            rowHead={t("tour")}
            empty={t("noDeparture")}
            columns={data.weeks.map((week) => ({
              key: week.from,
              label: f.day(week.from),
              long: t("week", { from: f.day(week.from, "medium"), to: f.day(week.to, "medium") }),
            }))}
            rows={data.rows.map((row) => ({
              key: row.tour.id,
              label: (
                <bdi dir="auto" className="truncate">
                  {row.tour.title[f.locale]}
                </bdi>
              ),
              cells: row.cells.map((cell) =>
                cell ? { share: cell.occupancy, text: f.percent(cell.occupancy) } : null,
              ),
            }))}
            cellLabel={(rowIndex, columnIndex) => {
              const row = data.rows[rowIndex]
              const cell = row?.cells[columnIndex]
              const week = data.weeks[columnIndex]
              return cell && row && week
                ? t("cell", {
                    tour: row.tour.title[f.locale],
                    from: f.day(week.from, "medium"),
                    share: f.percent(cell.occupancy),
                  })
                : t("noDeparture")
            }}
          />
          <div className="heat-legend" aria-hidden="true">
            <span>{t("legendLow")}</span>
            {[1, 2, 3, 4, 5].map((step) => (
              <span key={step} className="heat-legend-step" data-step={step} />
            ))}
            <span>{t("legendHigh")}</span>
          </div>
        </>
      ) : null}
    </Widget>
  )
}

export function DestinationsWidget({ period, chrome }: Props) {
  const t = useTranslations("admin.dashboard.destinations")
  const query = useDashboardPart("destinations", period)
  const rows = query.data ?? []
  return (
    <Widget
      id="destinations"
      title={t("title")}
      description={t("description")}
      query={query}
      empty={query.isSuccess && rows.every((row) => row.revenueCents === 0)}
      emptyTitle={t("emptyTitle")}
      emptyBody={t("emptyBody")}
      skeleton={
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Skeleton className="h-72 rounded-base" />
          <Skeleton className="h-72 rounded-base" />
        </div>
      }
      {...chrome}
    >
      <DestinationsMap rows={rows} />
    </Widget>
  )
}

export const WIDGET_COMPONENTS: Record<Exclude<WidgetId, "revenue">, (props: Props) => ReactNode> = {
  kpis: KpisWidget,
  pipeline: PipelineWidget,
  departures: DeparturesWidget,
  actions: ActionsWidget,
  funnel: FunnelWidget,
  channels: ChannelsWidget,
  activity: ActivityWidget,
  destinations: DestinationsWidget,
  tours: ToursWidget,
  occupancy: OccupancyWidget,
}
