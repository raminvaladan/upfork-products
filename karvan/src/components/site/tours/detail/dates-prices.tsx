"use client"

import { CalendarDays, Check, Table2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useMemo, useState } from "react"

import { useMoney } from "@/components/site/use-money"
import { useToday } from "@/lib/clock-react"
import { formatDayRange, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { monthsAhead } from "@/lib/site/months-ahead"
import type { DepartureRow } from "@/lib/site/tour-page"
import { cn } from "@/lib/utils"

import { useBookingData, useBookingDraft, useBookingQuote } from "./booking-store"

const FEW_SEATS = 6
const STATUS_CLASS: Record<string, string> = {
  guaranteed: "status-guaranteed",
  few_seats: "status-few",
  sold_out: "status-full",
  waitlist: "status-full",
  available: "status-open",
}

/** Chooses the date everywhere at once. On a wide screen the widget is right there; on a phone the bar opens the sheet, so the choice isn't left behind a closed door. */
function useSelect() {
  const set = useBookingDraft((state) => state.set)
  return (id: string) => {
    set({ departureId: id })
    window.dispatchEvent(new Event("karvan:open-booking"))
  }
}

function WaitlistButton({ departure }: { departure: DepartureRow }) {
  const t = useTranslations("tour.dates")
  const { adults, children, infants } = {
    adults: useBookingDraft((state) => state.adults),
    children: useBookingDraft((state) => state.children),
    infants: useBookingDraft((state) => state.infants),
  }
  const [state, setState] = useState<"idle" | "sending" | "done" | "failed">("idle")
  return (
    <button
      type="button"
      disabled={state === "sending" || state === "done"}
      data-waitlist={departure.id}
      data-waitlist-state={state}
      className="dates-select dates-select-quiet"
      onClick={async () => {
        setState("sending")
        try {
          const { departuresApi } = await import("@/lib/api/catalog")
          await departuresApi.joinWaitlist(departure.id, adults + children + infants)
          setState("done")
        } catch {
          setState("failed")
        }
      }}
    >
      {state === "done" ? t("waitlistJoined") : state === "failed" ? t("waitlistFailed") : t("waitlistJoin")}
    </button>
  )
}

function DepartureTable({ departures }: { departures: readonly DepartureRow[] }) {
  const t = useTranslations("tour.dates")
  const s = useTranslations("tour.status")
  const locale = useLocale() as Locale
  const money = useMoney()
  const select = useSelect()
  const chosen = useBookingDraft((state) => state.departureId)
  return (
    <div className="dates-table" data-departures-table="">
      <div role="row" className="dates-row dates-head" aria-hidden="true">
        <span>{t("headDates")}</span>
        <span>{t("headStatus")}</span>
        <span>{t("headSeats")}</span>
        <span className="text-end">{t("headPrice")}</span>
        <span />
      </div>
      <ul className="contents">
        {departures.map((departure) => {
          const full = departure.seats === 0
          const on = chosen === departure.id
          const fill = Math.round(((departure.capacity - departure.seats) / Math.max(1, departure.capacity)) * 100)
          return (
            <li
              key={departure.id}
              className={cn("dates-row", on && "dates-row-on", full && "dates-row-full", !full && "dates-row-open")}
              data-departure={departure.id}
              data-status={departure.status}
              data-seats={departure.seats}
              onClick={(event) => {
                // Clickable rows (BUILD-RULES): anywhere on an open row chooses it, the button is what a keyboard reaches.
                if (!full && !(event.target as HTMLElement).closest("button")) select(departure.id)
              }}
            >
              <span className={cn("text-sm font-medium", full && "text-muted-foreground line-through")}>
                {formatDayRange(locale, departure.start, departure.end)}
              </span>
              <span className={cn("dates-status", STATUS_CLASS[departure.status])}>{s(departure.status)}</span>
              <span className="dates-seats">
                <span aria-hidden="true" className="dates-seats-bar">
                  <span style={{ width: `${fill}%` }} className={cn(departure.seats <= FEW_SEATS && "bg-warning!")} />
                </span>
                <span className="text-xs text-muted-foreground">
                  {full
                    ? s(`${departure.status === "waitlist" ? "waitlist" : "sold_out"}Why`, {
                        capacity: departure.capacity,
                      })
                    : t("seatsLeft", { count: departure.seats })}
                </span>
              </span>
              <span className="dates-price">
                {departure.sale ? (
                  <s className="block text-xs font-normal text-muted-foreground">{money(departure.price)}</s>
                ) : null}
                <span className={cn("font-semibold", full && "text-muted-foreground")}>
                  {money(departure.sale ?? departure.price)}
                </span>
              </span>
              {full ? (
                departure.status === "waitlist" ? (
                  <WaitlistButton departure={departure} />
                ) : (
                  <span className="dates-select dates-select-off" aria-disabled="true" data-full-reason="">
                    {s("sold_out")}
                  </span>
                )
              ) : (
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => select(departure.id)}
                  className={cn("dates-select", on && "dates-select-on")}
                  data-select={departure.id}
                >
                  {on ? <Check aria-hidden="true" className="size-4" /> : null}
                  {on ? t("selected") : t("select")}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** The price calendar: a month a row, each departure a cell the colour of its price. Real buttons rather than an SVG, because each one is a thing you choose (DECISIONS P4b.8). */
function PriceHeatmap({
  departures,
  months,
}: {
  departures: readonly DepartureRow[]
  months: readonly { label: string; from: string; to: string }[]
}) {
  const t = useTranslations("tour.dates")
  const s = useTranslations("tour.status")
  const locale = useLocale() as Locale
  const money = useMoney()
  const select = useSelect()
  const chosen = useBookingDraft((state) => state.departureId)
  const prices = departures.filter((item) => item.seats > 0).map((item) => item.sale ?? item.price)
  const low = Math.min(...prices)
  const high = Math.max(...prices)
  const day = new Intl.DateTimeFormat(locale === "fa" ? "fa-IR-u-ca-persian" : "en", {
    day: "numeric",
    timeZone: "UTC",
  })
  return (
    <div data-price-heatmap="">
      <ol className="heatmap">
        {months.map((month) => {
          const inside = departures.filter((item) => item.start >= month.from && item.start <= month.to)
          if (inside.length === 0) return null
          return (
            <li key={month.from} className="heatmap-row">
              <span className="heatmap-month">{month.label}</span>
              <ul className="heatmap-cells">
                {inside.map((departure) => {
                  const price = departure.sale ?? departure.price
                  const full = departure.seats === 0
                  const share = high === low ? 0.4 : (price - low) / (high - low)
                  return (
                    <li key={departure.id}>
                      <button
                        type="button"
                        disabled={full}
                        aria-pressed={chosen === departure.id}
                        aria-label={`${formatDayRange(locale, departure.start, departure.end)}, ${full ? s("sold_out") : money(price)}`}
                        onClick={() => select(departure.id)}
                        className="heatmap-cell"
                        data-cell={departure.id}
                        style={
                          full
                            ? undefined
                            : {
                                backgroundColor: `color-mix(in oklab, var(--primary) ${Math.round(14 + share * 56)}%, var(--card))`,
                                color: share > 0.55 ? "var(--primary-foreground)" : undefined,
                              }
                        }
                      >
                        <span className="text-sm font-semibold">
                          {day.format(Date.parse(`${departure.start}T00:00:00Z`))}
                        </span>
                        <span className="text-[0.6875rem]">
                          {full ? s("sold_out") : money(price, { compact: true })}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </li>
          )
        })}
      </ol>
      <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground" data-heatmap-legend="">
        {t("legendLow", { price: money(low, { compact: true }) })}
        <span aria-hidden="true" className="heatmap-scale" />
        {t("legendHigh", { price: money(high, { compact: true }) })}
      </p>
    </div>
  )
}

/** Dates and prices (§8.3): month tabs over a departures table, or the same dates as a price calendar. Everything from the book: what's left, what's guaranteed, what a deal really takes off. */
export function DatesPrices() {
  const t = useTranslations("tour.dates")
  const locale = useLocale() as Locale
  const today = useToday()
  const { departures } = useBookingData()
  const { departure } = useBookingQuote()
  const months = useMemo(() => monthsAhead(locale, today), [locale, today])
  const withDepartures = useMemo(
    () => months.filter((month) => departures.some((item) => item.start >= month.from && item.start <= month.to)),
    [months, departures],
  )
  const [month, setMonth] = useState<string | null>(null)
  const [view, setView] = useState<"table" | "calendar">("table")
  const inMonth = (from: string, to: string) => departures.filter((item) => item.start >= from && item.start <= to)
  const active = withDepartures.find((item) => item.from === month)
  const rows = active ? inMonth(active.from, active.to) : departures
  const soldOut = departures.every((item) => item.seats === 0)
  return (
    <div data-dates="">
      {soldOut ? (
        <p className="mb-4 rounded-base bg-muted px-4 py-3 text-sm" role="status" data-dates-full="">
          {t("allFull")}
        </p>
      ) : null}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div
          className="scroll-rail -mx-1 flex min-w-0 flex-[1_1_100%] sm:flex-[1_1_0%] [scrollbar-width:none] gap-1.5 overflow-x-auto px-1 py-0.5"
          role="group"
          aria-label={t("monthLabel")}
          data-month-tabs=""
        >
          <button
            type="button"
            aria-pressed={month === null}
            onClick={() => setMonth(null)}
            className="filter-chip shrink-0 px-3"
          >
            {t("allMonths", { count: departures.length })}
          </button>
          {withDepartures.map((item) => (
            <button
              key={item.from}
              type="button"
              aria-pressed={month === item.from}
              onClick={() => setMonth(item.from)}
              className="filter-chip shrink-0 px-3"
              data-month-tab={item.from}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div role="group" aria-label={t("viewLabel")} className="flex shrink-0 rounded-control bg-muted p-1">
          <button
            type="button"
            aria-pressed={view === "table"}
            onClick={() => setView("table")}
            className="flex min-h-9 items-center gap-1.5 rounded-[0.5625rem] px-2.5 text-[0.8125rem] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-xs"
            data-dates-view="table"
          >
            <Table2 aria-hidden="true" className="size-4" />
            {t("viewTable")}
          </button>
          <button
            type="button"
            aria-pressed={view === "calendar"}
            onClick={() => setView("calendar")}
            className="flex min-h-9 items-center gap-1.5 rounded-[0.5625rem] px-2.5 text-[0.8125rem] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-xs"
            data-dates-view="calendar"
          >
            <CalendarDays aria-hidden="true" className="size-4" />
            {t("viewCalendar")}
          </button>
        </div>
      </div>
      {view === "table" ? (
        <DepartureTable departures={rows} />
      ) : (
        <PriceHeatmap departures={rows} months={withDepartures} />
      )}
      {departure ? (
        <p className="sr-only" role="status">
          {t("selectedNote", {
            dates: formatDayRange(locale, departure.start, departure.end),
            count: formatNumber(locale, departure.seats),
          })}
        </p>
      ) : null}
    </div>
  )
}
