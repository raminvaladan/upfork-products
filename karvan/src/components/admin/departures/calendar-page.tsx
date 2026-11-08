"use client"

import { ChevronLeft, ChevronRight, Filter } from "lucide-react"
import { useTranslations } from "next-intl"
import { useMemo, useState } from "react"

import { STYLE_GROUPS, styleSlot } from "@/components/admin/bookings/shared"
import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { PageHeader } from "@/components/admin/page-header"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { LocaleCalendar } from "@/components/ui/date-picker"
import { Skeleton } from "@/components/ui/skeleton"
import { hrefFor, routeById } from "@/config/routes"
import { dayOfMonth, monthLabel, weekStartOf } from "@/lib/admin/calendar-days"
import { useApiQuery } from "@/lib/api/hooks"
import { opsApi, type DepartureRow } from "@/lib/api/ops"
import { useToday } from "@/lib/clock-react"
import { addDays, diffDays, type ISODate } from "@/lib/clock"
import { dateOf, dayOf } from "@/lib/site/trip-search"
import { cn } from "@/lib/utils"

import { DepartureTools, DeparturesViews } from "./views"

const WEEKS = 26
/** Five steps of the theme's primary, P7a's heatmap's: never colour alone, the share is written in every cell. */
const stepOf = (ratio: number) => (ratio >= 0.9 ? 5 : ratio >= 0.7 ? 4 : ratio >= 0.45 ? 3 : ratio >= 0.2 ? 2 : 1)

/**
 * §10.5's availability calendar as a heatmap: a row per tour, a column per week, each departure's cell its share of seats taken, a link to its
 * manifest. A week in a blackout is hatched; a date at risk (close and short of its guarantee) is ringed.
 */
export function DeparturesCalendarPage() {
  const t = useTranslations("adminDepartures.calendar")
  const f = useConsoleFormat()
  const locale = f.locale
  const today = useToday()
  const { data, status, refetch } = useApiQuery(["ops", "departureRows"], () => opsApi.departureRows())
  const blackouts = useApiQuery(["ops", "blackouts"], () => opsApi.blackouts())
  const [start, setStart] = useState<ISODate>(() => weekStartOf(today, locale))
  const [styles, setStyles] = useState<Set<number>>(() => new Set(STYLE_GROUPS.map((group) => group.slot)))
  const [riskOnly, setRiskOnly] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const weeks = Array.from({ length: WEEKS }, (_, index) => addDays(start, index * 7))
  const end = addDays(start, WEEKS * 7 - 1)
  const tours = useMemo(() => {
    const byTour = new Map<string, { tour: NonNullable<DepartureRow["tour"]>; cells: Map<number, DepartureRow> }>()
    for (const row of data ?? []) {
      if (!row.tour || row.view.cancelled || row.view.startDate < start || row.view.startDate > end || !styles.has(styleSlot(row.tour.style))) continue
      if (riskOnly && !row.view.atRisk) continue
      const entry = byTour.get(row.tour.id) ?? { tour: row.tour, cells: new Map<number, DepartureRow>() }
      entry.cells.set(Math.floor(diffDays(start, row.view.startDate) / 7), row)
      byTour.set(row.tour.id, entry)
    }
    return [...byTour.values()].sort((a, b) => a.tour.title[locale].localeCompare(b.tour.title[locale], locale))
  }, [data, start, end, styles, riskOnly, locale])
  const allTours = useMemo(() => [...new Map((data ?? []).flatMap((row) => (row.tour ? [[row.tour.id, { id: row.tour.id, title: row.tour.title }] as const] : []))).values()], [data])
  const blackoutWeek = (week: ISODate) => (blackouts.data ?? []).find((item) => item.tourId === null && item.from <= addDays(week, 6) && item.to >= week)
  return (
    <div className="console-page" data-departures-calendar="">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <DepartureTools tours={allTours} />
            <DeparturesViews current="calendar" />
          </>
        }
      />
      <div className="ops-cal-bar" role="toolbar" aria-label={t("toolbar")}>
        <div className="ops-cal-nav">
          <Button variant="outline" size="icon-sm" onClick={() => setStart((day) => addDays(day, -91))} aria-label={t("previous")} data-heat-prev="">
            <ChevronLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setStart(weekStartOf(today, locale))} data-heat-today="">
            {t("today")}
          </Button>
          <Button variant="outline" size="icon-sm" onClick={() => setStart((day) => addDays(day, 91))} aria-label={t("next")} data-heat-next="">
            <ChevronRight aria-hidden="true" className="size-4 rtl:rotate-180" />
          </Button>
          <h2 className="ops-cal-period" aria-live="polite">
            {f.day(start, "medium")} – {f.day(end, "medium")}
          </h2>
        </div>
        <Button variant="outline" size="sm" className="ops-cal-filters-toggle" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)}>
          <Filter aria-hidden="true" className="size-4" />
          {t("filters")}
        </Button>
      </div>
      <div className="ops-cal-layout">
        <aside className={cn("ops-cal-side", filtersOpen && "is-open")} aria-label={t("filters")}>
          {/* The bookings calendar's box (calendar-page there): the Jalali month arrives on demand without moving the filters. */}
          <div className="ops-mini-box [&>[data-slot=skeleton]]:m-0 [&>[data-slot=skeleton]]:h-[22.5rem] [&>[data-slot=skeleton]]:w-full">
            <LocaleCalendar mode="single" required fixedWeeks weekStartsOn={locale === "fa" ? 6 : 1} selected={dateOf(start)} onSelect={(date) => date && setStart(weekStartOf(dayOf(date), locale))} className="ops-mini-cal [--cell-size:--spacing(9)]" />
          </div>
          <fieldset className="ops-filter-group">
            <legend>{t("styles")}</legend>
            {STYLE_GROUPS.map((group) => (
              <label key={group.slot} className="ops-filter-option">
                <Checkbox
                  checked={styles.has(group.slot)}
                  onCheckedChange={(checked) =>
                    setStyles((set) => {
                      const next = new Set(set)
                      if (checked) next.add(group.slot)
                      else next.delete(group.slot)
                      return next
                    })
                  }
                />
                <span className="ops-swatch" data-slot={group.slot} aria-hidden="true" />
                <span>{group.styles.map((style) => t(`style.${style}`)).join(t("and"))}</span>
              </label>
            ))}
          </fieldset>
          <label className="ops-filter-option">
            <Checkbox checked={riskOnly} onCheckedChange={(checked) => setRiskOnly(Boolean(checked))} data-heat-risk="" />
            <span>{t("riskOnly")}</span>
          </label>
          <div className="ops-heat-legend" aria-label={t("legend")}>
            {/* A swatch beside plain text: small words on the darker steps fell under 4.5:1 in the light theme (axe, P7b). */}
            {[1, 2, 3, 4, 5].map((step) => (
              <span key={step} className="ops-heat-legend-item">
                <span className="kit-heat-cell ops-heat-swatch" data-step={step} aria-hidden="true" />
                {t(`steps.${step}` as "steps.1")}
              </span>
            ))}
          </div>
        </aside>
        <div className="ops-cal-main">
          {status === "error" ? (
            <div className="dt-state" role="alert">
              <p className="text-sm font-semibold">{t("errorTitle")}</p>
              <Button size="sm" variant="outline" onClick={() => void refetch()}>
                {t("retry")}
              </Button>
            </div>
          ) : status === "pending" ? (
            <Skeleton className="h-96 w-full" />
          ) : tours.length === 0 ? (
            <p className="ops-cal-empty" role="status" data-heat-state="empty">
              {t("empty")}
            </p>
          ) : (
            <div className="ops-heat" role="region" aria-label={t("title")} tabIndex={0} data-heatmap={tours.length}>
              <table className="ops-heat-table">
                <caption className="sr-only">{t("caption")}</caption>
                <thead>
                  <tr>
                    <th scope="col" className="ops-heat-corner">
                      {t("tour")}
                    </th>
                    {weeks.map((week) => {
                      const blackout = blackoutWeek(week)
                      return (
                        <th key={week} scope="col" className={cn("ops-heat-week", blackout && "is-blackout")} title={blackout?.reason[locale]}>
                          <span className="dt-num">{f.number(dayOfMonth(week, locale))}</span>
                          {dayOfMonth(week, locale) <= 7 ? <span className="ops-heat-month">{monthLabel(week, locale).split(" ")[0]}</span> : null}
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {tours.map(({ tour, cells }) => (
                    <tr key={tour.id} data-heat-row={tour.id}>
                      <th scope="row" className="ops-heat-name" data-slot={styleSlot(tour.style)}>
                        <bdi dir="auto">{tour.title[locale]}</bdi>
                      </th>
                      {weeks.map((week, index) => {
                        const row = cells.get(index)
                        if (!row) return <td key={week} className={cn("ops-heat-gap", blackoutWeek(week) && "is-blackout")} />
                        const ratio = row.view.capacity === 0 ? 0 : (row.view.sold + row.view.held) / row.view.capacity
                        return (
                          <td key={week}>
                            <IntentLink
                              href={hrefFor(routeById("admin.departures.detail"), { params: { id: row.view.id } }) as never}
                              className={cn("kit-heat-cell ops-heat-cell", row.view.atRisk && "is-risk")}
                              data-step={stepOf(ratio)}
                              data-heat-cell={row.view.id}
                              aria-label={t("cell", { tour: tour.title[locale], date: f.day(row.view.startDate, "long"), share: f.percent(ratio), left: Math.max(0, row.view.seatsLeft) })}
                            >
                              {f.number(Math.round(ratio * 100))}
                            </IntentLink>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
