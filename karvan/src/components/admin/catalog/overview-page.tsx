"use client"

import { ExternalLink, Eye, Pencil, Star } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { toast } from "sonner"

import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { LazyComboChart, Near } from "@/components/admin/dashboard/near"
import { PageHeader } from "@/components/admin/page-header"
import { ChartFrame } from "@/components/charts/kit/frame"
import { Sparkline } from "@/components/charts/kit/plain"
import { StatusChip } from "@/components/data-table/columns"
import { KarvanImage } from "@/components/media/karvan-image"
import { PersonAvatar } from "@/components/media/person-avatar"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { hrefFor, routeById } from "@/config/routes"
import { catalogOpsApi, type TourOverview } from "@/lib/api/catalog-ops"
import { useApiMutation, useApiQuery } from "@/lib/api/hooks"
import { bestMonthName, formatRating } from "@/lib/format"
import { separator, type Locale } from "@/lib/i18n/locales"

import { CatalogNotFound, StateChip, useCatalogProblem, useStaffId } from "./shared"

const link = (route: string, params?: Record<string, string>) => hrefFor(routeById(route), { params })
const BOOKING_TONES: Record<string, "warning" | "lapis" | "accent" | "success" | "neutral" | "destructive"> = {
  pending: "warning",
  confirmed: "lapis",
  deposit_paid: "accent",
  fully_paid: "success",
  completed: "neutral",
  cancelled: "destructive",
}

/** Row 56: a tour's performance from the book (B5), its next dates (the manifest), recent bookings and reviews. */
export function TourOverviewPage({ id }: { id: string }) {
  const t = useTranslations("adminCatalog.overview")
  const query = useApiQuery(["catalog", "overview", id], () => catalogOpsApi.overview(id))
  const { data, status, refetch, dataUpdatedAt, isFetching } = query
  if (status === "pending")
    return (
      <div className="console-page" aria-hidden="true" data-overview-state="pending">
        <Skeleton className="h-16 w-2/3" />
        <div className="cat-kpis mt-4">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-base" />
          ))}
        </div>
        <Skeleton className="mt-4 h-80 w-full" />
      </div>
    )
  if (status === "error")
    return (
      <div className="console-page">
        <div className="dt-state" role="alert" data-overview-state="error">
          <p className="text-sm font-semibold">{t("errorTitle")}</p>
          <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{t("errorBody")}</p>
          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            {t("retry")}
          </Button>
        </div>
      </div>
    )
  if (!data)
    return (
      <div className="console-page">
        <CatalogNotFound kind="tour" id={id} />
      </div>
    )
  return <Overview data={data} updatedAt={dataUpdatedAt} onRefresh={() => void refetch()} refreshing={isFetching} />
}

function Overview({
  data,
  updatedAt,
  onRefresh,
  refreshing,
}: {
  data: TourOverview
  updatedAt: number
  onRefresh: () => void
  refreshing: boolean
}) {
  const t = useTranslations("adminCatalog.overview")
  const tb = useTranslations("admin.status")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const staffId = useStaffId()
  const problem = useCatalogProblem()
  const { tour, stats, series, totals, upcoming, recent, reviews, rating, state } = data
  const status = useApiMutation((action: "publish" | "unpublish" | "restore") =>
    catalogOpsApi.setStatus([tour.id], action, staffId),
  )
  const rtl = locale === "fa"
  const conversion = totals.views > 0 ? totals.bookings / totals.views : 0
  const occupancy = stats.occupancy
  const act = async (action: "publish" | "unpublish" | "restore") => {
    try {
      await status.mutateAsync(action)
      toast.success(t(`done.${action}`))
    } catch (error) {
      problem(error)
    }
  }
  const kpis = [
    { id: "views", value: f.number(totals.views), spark: series.map((row) => row.views) },
    { id: "conversion", value: f.percent(conversion, 1), spark: series.map((row) => row.conversion) },
    { id: "revenue", value: f.money(totals.revenueCents), spark: series.map((row) => row.revenueCents) },
    { id: "occupancy", value: f.percent(occupancy), spark: series.map((row) => row.occupancy ?? 0) },
    {
      id: "rating",
      value: rating.count ? formatRating(locale, rating.average) : "—",
      spark: series.map((row) => row.rating ?? 0),
    },
  ]
  // A month as the reader names it: Jalali in Persian, the month that covers most of the Gregorian one (P4c.9).
  const month = (key: string) => bestMonthName(locale, Number(key.slice(5, 7)))
  return (
    <div className="console-page cat-overview" data-tour-overview={tour.id}>
      <PageHeader
        title={tour.title[locale]}
        description={
          <span className="ops-head-line">
            <StateChip state={state} />
            <bdi dir="ltr" className="font-mono text-[0.75rem]">
              {tour.slug}
            </bdi>
            <span>{t("facts", { days: f.number(tour.durationDays), dates: f.number(stats.upcomingCount) })}</span>
          </span>
        }
        updatedAt={updatedAt || undefined}
        onRefresh={onRefresh}
        refreshing={refreshing}
      />
      {/* Four or five actions starve the title beside it (LESSONS P7b.1): they get a row of their own under the head. */}
      <div className="ops-quick" data-overview-actions="">
        <Button
          render={<IntentLink href={link("admin.tours.edit", { id: tour.id }) as never} />}
          nativeButton={false}
          data-edit-tour=""
        >
          <Pencil aria-hidden="true" className="size-4" />
          {t("edit")}
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            window.open(
              hrefFor(routeById("admin.tours.preview"), { params: { id: tour.id }, locale }),
              "_blank",
              "noopener",
            )
          }
          data-preview-tour=""
        >
          <Eye aria-hidden="true" className="size-4" />
          {t("preview")}
        </Button>
        {state === "published" ? (
          <Button
            variant="outline"
            render={<a href={`${locale === "fa" ? "/fa" : ""}/tours/${tour.slug}`} target="_blank" rel="noopener" />}
            nativeButton={false}
            data-live-tour=""
          >
            <ExternalLink aria-hidden="true" className="size-4" />
            {t("live")}
          </Button>
        ) : state === "archived" ? (
          <Button variant="outline" onClick={() => void act("restore")} data-restore-tour="">
            {t("restore")}
          </Button>
        ) : (
          <Button variant="outline" onClick={() => void act("publish")} data-publish-tour="">
            {t("publish")}
          </Button>
        )}
        {state === "published" || state === "scheduled" ? (
          <Button variant="ghost" onClick={() => void act("unpublish")} data-unpublish-tour="">
            {t("unpublish")}
          </Button>
        ) : null}
      </div>
      <ul className="cat-kpis cat-kpis-5" aria-label={t("kpisLabel")}>
        {kpis.map((kpi) => (
          <li key={kpi.id} className="min-w-0">
            <div className="kpi-card" data-kpi={kpi.id}>
              <span className="kpi-label">{t(`kpis.${kpi.id}` as "kpis.views")}</span>
              <span className="kpi-value">{kpi.value}</span>
              <span className="kpi-foot">
                <span className="kpi-delta text-muted-foreground">
                  {t(`kpis.${kpi.id}Note` as "kpis.ratingNote", { count: rating.count })}
                </span>
                <Sparkline values={kpi.spark} rtl={rtl} className="kpi-spark" />
              </span>
            </div>
          </li>
        ))}
      </ul>
      <div className="cat-overview-grid">
        <section className="cat-panel" aria-labelledby="cat-views-chart">
          <h2 id="cat-views-chart" className="cat-panel-title">
            {t("viewsChart")}
          </h2>
          <ChartFrame
            name={t("viewsChart")}
            summary={t("viewsSummary", {
              views: f.number(totals.views),
              bookings: f.number(totals.bookings),
              rate: f.percent(conversion, 1),
            })}
            table={{
              columns: [
                { id: "month", header: t("month") },
                { id: "views", header: t("kpis.views"), kind: "number", align: "end" },
                { id: "bookings", header: t("bookings"), kind: "number", align: "end" },
                { id: "conversion", header: t("kpis.conversion"), kind: "number", align: "end" },
              ],
              rows: series.map((row) => ({
                month: month(row.month),
                views: row.views,
                bookings: row.bookings,
                conversion: row.conversion,
              })),
              format: (column, value) =>
                column === "conversion"
                  ? f.percent(Number(value), 1)
                  : column === "month"
                    ? String(value)
                    : f.number(Number(value)),
            }}
          >
            <Near size={{ blockSize: 280 }}>
              <LazyComboChart
                data={series.map((row) => ({
                  key: row.month,
                  label: month(row.month),
                  area: row.views,
                  bars: row.bookings,
                  ghost: null,
                }))}
                names={{ area: t("kpis.views"), bars: t("bookings"), ghost: "" }}
                formatArea={f.number}
                formatBars={f.number}
                formatTick={f.compact}
                ghost={false}
              />
            </Near>
          </ChartFrame>
        </section>
        <section className="cat-panel" aria-labelledby="cat-revenue-chart">
          <h2 id="cat-revenue-chart" className="cat-panel-title">
            {t("revenueChart")}
          </h2>
          <ChartFrame
            name={t("revenueChart")}
            summary={t("revenueSummary", { revenue: f.money(totals.revenueCents), occupancy: f.percent(occupancy) })}
            table={{
              columns: [
                { id: "month", header: t("month") },
                { id: "revenue", header: t("kpis.revenue"), kind: "money", align: "end" },
                { id: "occupancy", header: t("kpis.occupancy"), kind: "number", align: "end" },
                { id: "rating", header: t("kpis.rating"), kind: "number", align: "end" },
              ],
              rows: series.map((row) => ({
                month: month(row.month),
                revenue: row.revenueCents,
                occupancy: row.occupancy,
                rating: row.rating,
              })),
              format: (column, value) =>
                value === null
                  ? "—"
                  : column === "revenue"
                    ? f.money(Number(value))
                    : column === "occupancy"
                      ? f.percent(Number(value))
                      : column === "rating"
                        ? formatRating(locale, Number(value))
                        : String(value),
            }}
          >
            <Near size={{ blockSize: 280 }}>
              <LazyComboChart
                data={series.map((row) => ({
                  key: row.month,
                  label: month(row.month),
                  area: row.revenueCents,
                  bars: Math.round((row.occupancy ?? 0) * 100),
                  ghost: null,
                }))}
                names={{ area: t("kpis.revenue"), bars: t("kpis.occupancy"), ghost: "" }}
                formatArea={f.money}
                formatBars={(value) => f.percent(value / 100)}
                formatTick={f.moneyCompact}
                ghost={false}
              />
            </Near>
          </ChartFrame>
        </section>
      </div>
      <div className="cat-overview-lists">
        <section className="cat-panel" aria-labelledby="cat-upcoming" data-overview-upcoming={upcoming.length}>
          <h2 id="cat-upcoming" className="cat-panel-title">
            {t("upcoming")}
          </h2>
          {upcoming.length ? (
            <ul className="cat-list">
              {upcoming.map((view) => (
                <li key={view.id}>
                  <IntentLink
                    href={link("admin.departures.detail", { id: view.id }) as never}
                    className="cat-list-row"
                    data-upcoming={view.id}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.8125rem] font-medium">{f.day(view.startDate, "medium")}</span>
                      <span className="block text-xs text-muted-foreground">
                        {t("seats", {
                          sold: f.number(view.sold),
                          capacity: f.number(view.capacity),
                          left: f.number(Math.max(0, view.seatsLeft)),
                        })}
                      </span>
                    </span>
                    <span className="cat-occ" aria-hidden="true">
                      <span
                        style={{
                          inlineSize: `${Math.round(((view.sold + view.held) / Math.max(1, view.capacity)) * 100)}%`,
                        }}
                      />
                    </span>
                    <span className="dt-num text-[0.8125rem]">{f.money(view.effectivePriceCents)}</span>
                  </IntentLink>
                </li>
              ))}
            </ul>
          ) : (
            <Empty
              title={t("noDatesTitle")}
              body={t("noDatesBody")}
              action={
                <Button
                  size="sm"
                  variant="outline"
                  render={<IntentLink href={link("admin.tours.edit", { id: tour.id }) as never} />}
                  nativeButton={false}
                >
                  {t("addDates")}
                </Button>
              }
            />
          )}
        </section>
        <section className="cat-panel" aria-labelledby="cat-recent" data-overview-recent={recent.length}>
          <h2 id="cat-recent" className="cat-panel-title">
            {t("recent")}
          </h2>
          {recent.length ? (
            <ul className="cat-list">
              {recent.map(({ booking, customer, seats }) => (
                <li key={booking.id}>
                  <IntentLink
                    href={link("admin.bookings.detail", { ref: booking.id }) as never}
                    className="cat-list-row"
                    data-recent={booking.id}
                  >
                    <PersonAvatar
                      seed={customer?.avatarSeed ?? booking.customerId}
                      name={customer?.name[locale] ?? ""}
                      size="sm"
                    />
                    <span className="min-w-0 flex-1">
                      <bdi dir="ltr" className="block font-mono text-[0.75rem]">
                        {booking.id}
                      </bdi>
                      <span className="block truncate text-xs text-muted-foreground" dir="auto">
                        {customer?.name[locale]}
                        {separator(locale)}
                        {t("travelers", { count: seats, shown: f.number(seats) })}
                      </span>
                    </span>
                    <StatusChip tone={BOOKING_TONES[booking.status] ?? "neutral"}>
                      {tb(booking.status as "pending")}
                    </StatusChip>
                    <span className="dt-num text-[0.8125rem]">{f.money(booking.totalCents)}</span>
                  </IntentLink>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title={t("noBookingsTitle")} body={t("noBookingsBody")} />
          )}
        </section>
        <section className="cat-panel" aria-labelledby="cat-reviews" data-overview-reviews={reviews.length}>
          <h2 id="cat-reviews" className="cat-panel-title">
            {t("reviews", { count: rating.count, shown: f.number(rating.count) })}
          </h2>
          {reviews.length ? (
            <ul className="cat-reviews">
              {reviews.map((review) => (
                <li key={review.id} className="cat-review" data-review={review.id}>
                  <p className="flex items-center gap-1 text-[0.8125rem] font-medium">
                    <Star aria-hidden="true" className="size-3.5 fill-current text-highlight" />
                    <span>{formatRating(locale, review.rating)}</span>
                    <span className="text-muted-foreground">
                      {separator(locale).trimEnd()} {f.day(review.createdAt.slice(0, 10), "medium")}
                    </span>
                  </p>
                  <p className="line-clamp-3 text-[0.8125rem] text-muted-foreground" dir="auto" lang={review.language}>
                    {review.body}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title={t("noReviewsTitle")} body={t("noReviewsBody")} />
          )}
        </section>
        <section className="cat-panel" aria-labelledby="cat-photos">
          <h2 id="cat-photos" className="cat-panel-title">
            {t("photos", { count: tour.photoIds.length, shown: f.number(tour.photoIds.length) })}
          </h2>
          <ul className="cat-photos">
            {tour.photoIds.slice(0, 6).map((photo) => (
              <li key={photo}>
                <KarvanImage
                  id={photo}
                  alt=""
                  sizes="8rem"
                  ratio="4 / 3"
                  focal={tour.media?.[photo]?.focal}
                  className="rounded-control"
                />
              </li>
            ))}
          </ul>
          <Button
            size="sm"
            variant="outline"
            render={<IntentLink href={link("admin.tours.edit", { id: tour.id }) as never} />}
            nativeButton={false}
          >
            {t("editMedia")}
          </Button>
        </section>
      </div>
    </div>
  )
}

function Empty({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="cat-empty">
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-[0.8125rem] text-muted-foreground">{body}</p>
      {action}
    </div>
  )
}
