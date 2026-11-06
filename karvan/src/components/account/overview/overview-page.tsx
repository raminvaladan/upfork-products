"use client"

import { ArrowUpRight, CalendarDays, Check, CircleAlert, CloudRain, FileText, MessageCircle, Route, Thermometer, Wallet } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { AccountGate, AccountPageHead, Bone, EmptyState, Sparkline, useAccountMoney } from "@/components/account/parts"
import { Ring } from "@/components/account/shell"
import { KarvanImage } from "@/components/media/karvan-image"
import { Countdown } from "@/components/site/deals/countdown"
import { IntentLink } from "@/components/site/intent-link"
import { buttonVariants } from "@/components/ui/button"
import type { AccountRows } from "@/lib/account/rows"
import { nextTripOf, readinessOf, statsOf, tripsOf, type ReadinessItem, type Trip } from "@/lib/account/trips"
import { useTripCatalog, useTripResource } from "@/lib/account/use-account"
import { diffDays, instantOn, monthOf } from "@/lib/clock"
import { useToday } from "@/lib/clock-react"
import { formatDay, formatDayRange, formatNumber, monthName } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

import { OverviewMore } from "./overview-more"

/** The hour a trip's countdown aims at: nine in the morning on day one, the operator's time, a whole hour so the last tick lands on it (LESSONS P5a.27). */
export const DEPARTURE_HOUR = 9

const tripHref = (trip: Trip, tab?: string) => `/account/trips/${trip.booking.id}${tab ? `?tab=${tab}` : ""}`

/** Typical weather for the trip's month at its first place, from the tour's climate table: averages, and the chips say so (DECISIONS P6a.7). */
function WeatherChips({ trip }: { trip: Trip }) {
  const t = useTranslations("account.overview.hero")
  const locale = useLocale() as Locale
  const resource = useTripResource(trip.tour?.slug ?? null)
  const know = resource.data?.know
  const month = monthOf(trip.booking.startDate)
  const n = (value: number) => formatNumber(locale, value)
  return (
    <div className="account-weather" data-weather="">
      <p className="text-xs text-night-foreground/80">{know ? t("weatherLabel", { month: monthName(locale, month), place: know.climatePlace }) : <Bone className="h-3 w-40 opacity-40" />}</p>
      <ul className="mt-1.5 flex flex-wrap gap-1.5">
        {know ? (
          <>
            <li className="account-weather-chip">
              <Thermometer aria-hidden="true" className="size-3.5" />
              {t("high", { value: n(know.climate.high[month - 1] as number) })}
            </li>
            <li className="account-weather-chip">
              <Thermometer aria-hidden="true" className="size-3.5 opacity-70" />
              {t("low", { value: n(know.climate.low[month - 1] as number) })}
            </li>
            <li className="account-weather-chip">
              <CloudRain aria-hidden="true" className="size-3.5" />
              {t("rain", { value: n(know.climate.rainMm[month - 1] as number) })}
            </li>
          </>
        ) : (
          [0, 1, 2].map((index) => <li key={index} className="account-weather-chip w-20" aria-hidden="true" />)
        )}
      </ul>
    </div>
  )
}

function NextTripHero({ trip }: { trip: Trip }) {
  const t = useTranslations("account.overview.hero")
  const ts = useTranslations("account.status")
  const locale = useLocale() as Locale
  const today = useToday()
  const { money } = useAccountMoney()
  const { booking, tour } = trip
  const days = diffDays(today, booking.startDate)
  const underway = days <= 0
  const actions = [
    { id: "itinerary", href: tripHref(trip, "itinerary"), Icon: Route },
    { id: "documents", href: tripHref(trip, "documents"), Icon: FileText },
    ...(trip.money.dueCents > 0 ? [{ id: "pay", href: tripHref(trip, "payments"), Icon: Wallet }] : []),
    { id: "message", href: tripHref(trip, "messages"), Icon: MessageCircle },
  ]
  return (
    <section className="account-hero" aria-labelledby="next-trip-title" data-next-trip={booking.id}>
      {tour ? <KarvanImage id={tour.photoId} alt="" sizes="(min-width: 1280px) 60vw, 100vw" ratio="fill" priority className="account-hero-photo" /> : null}
      <span aria-hidden="true" className="account-hero-scrim" />
      <div className="account-hero-body">
        <div className="flex flex-wrap items-center gap-2">
          <span className="account-status" data-status={booking.status}>
            {ts(booking.status)}
          </span>
          <span className="text-xs font-medium text-night-foreground/85">{t("eyebrow")}</span>
        </div>
        <h2 id="next-trip-title" className="account-hero-title">
          <IntentLink href={tripHref(trip) as never} className="account-hero-link" data-next-trip-link="">
            {tour?.title ?? booking.id}
          </IntentLink>
        </h2>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-night-foreground/90">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays aria-hidden="true" className="size-4" />
            {formatDayRange(locale, booking.startDate, booking.endDate)}
          </span>
          {tour ? <span>{t("route", { from: tour.startCity, to: tour.endCity })}</span> : null}
        </p>
        <div className="account-hero-row">
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wide text-night-foreground/80 uppercase">{underway ? t("underway") : t("countdownLabel")}</p>
            <Countdown to={instantOn(booking.startDate, DEPARTURE_HOUR)} label={t("countdownAria", { title: tour?.title ?? booking.id })} ended={<span className="text-sm font-medium">{t("underway")}</span>} units={["days", "hours", "minutes"]} className="account-countdown" />
          </div>
          {tour ? <WeatherChips trip={trip} /> : null}
        </div>
        <ul className="account-hero-actions">
          {actions.map(({ id, href, Icon }) => (
            <li key={id}>
              <IntentLink href={href as never} className="account-hero-action" data-quick-action={id}>
                <Icon aria-hidden="true" className="size-4" />
                {id === "pay" ? t("actions.pay", { amount: money(trip.money.dueCents) }) : t(`actions.${id as "itinerary" | "documents" | "message"}`)}
              </IntentLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** §9.1's checklist with its ring: each line from the booking or the traveler rows, each a link to where it's fixed. */
function Readiness({ trip }: { trip: Trip }) {
  const t = useTranslations("account.overview.ready")
  const locale = useLocale() as Locale
  const today = useToday()
  const items = readinessOf(trip, today)
  const done = items.filter((item) => item.done).length
  const n = (value: number) => formatNumber(locale, value)
  const line = (item: ReadinessItem) => {
    if (item.id === "balance" && !item.done && item.on) return t("balance.due", { date: formatDay(locale, item.on) })
    if (item.id === "packing" && !item.done && item.on) return t("packing.due", { date: formatDay(locale, item.on) })
    if (item.id === "passports" && !item.done && item.count > 0) return t("passports.short", { count: item.count })
    if (item.id === "named" && !item.done) return t("named.missing", { count: item.count })
    if (item.id === "dietary" && item.done) return item.count > 0 ? t("dietary.some", { count: item.count }) : t("dietary.none")
    return t(`${item.id}.${item.done ? "done" : "todo"}`)
  }
  return (
    <section className="account-card account-ready" aria-labelledby="ready-title" data-readiness={`${done}/${items.length}`}>
      <div className="flex items-center gap-4">
        <Ring value={done / items.length} size={64} stroke={6} className="text-primary">
          <span className="text-sm font-semibold text-foreground">{t("ringValue", { done: n(done), total: n(items.length) })}</span>
        </Ring>
        <div className="min-w-0">
          <h2 id="ready-title" className="type-h4">
            {t("title")}
          </h2>
          <p className="text-[0.8125rem] text-muted-foreground">{done === items.length ? t("allDone") : t("lead", { left: n(items.length - done) })}</p>
        </div>
      </div>
      <ul className="account-ready-list">
        {items.map((item) => (
          <li key={item.id}>
            <IntentLink href={tripHref(trip, item.tab) as never} className="account-ready-item" data-ready-item={item.id} data-done={item.done ? "" : undefined}>
              <span className={cn("account-ready-mark", item.done ? "bg-success-soft text-success-text" : "bg-warning-soft text-warning-text")} aria-hidden="true">
                {item.done ? <Check className="size-3.5" /> : <CircleAlert className="size-3.5" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">
                  {t(`${item.id}.title`)}
                  <span className="sr-only">{item.done ? t("srDone") : t("srTodo")}</span>
                </span>
                <span className="block text-xs text-muted-foreground">{line(item)}</span>
              </span>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100" />
            </IntentLink>
          </li>
        ))}
      </ul>
    </section>
  )
}

function StatTiles({ trips, rows }: { trips: Trip[]; rows: AccountRows }) {
  const t = useTranslations("account.overview.stats")
  const locale = useLocale() as Locale
  const stats = statsOf(trips, rows)
  const tiles = [
    { id: "trips", value: stats.trips, series: stats.series.trips },
    { id: "countries", value: stats.countries, series: stats.series.countries },
    { id: "nights", value: stats.nights, series: stats.series.nights },
    { id: "points", value: stats.points, series: stats.series.points },
  ] as const
  return (
    <section aria-label={t("label")} className="account-stats">
      {tiles.map((tile) => (
        <div key={tile.id} className="account-card account-stat" data-stat={tile.id} data-value={tile.value}>
          <p className="text-[0.8125rem] font-medium text-muted-foreground">{t(`${tile.id}.label`)}</p>
          <p className="account-stat-value">{formatNumber(locale, tile.value)}</p>
          <Sparkline values={tile.series} className="text-primary-text" />
          <p className="text-xs text-muted-foreground">{t(`${tile.id}.note`, { count: tile.series.length })}</p>
        </div>
      ))}
    </section>
  )
}

/** No trip ahead, but some behind: where next, with the last trip remembered. */
function NothingAhead({ last }: { last: Trip | null }) {
  const t = useTranslations("account.overview.nothingAhead")
  return (
    <section className="account-card account-hero-empty" data-next-trip="none">
      <EmptyState
        illustration="compass"
        name="no-upcoming"
        title={t("title")}
        body={last?.tour ? t("bodyLast", { title: last.tour.title }) : t("body")}
        actions={
          <>
            <IntentLink href="/tours" className={buttonVariants({ className: "h-11" })}>
              {t("explore")}
            </IntentLink>
            <IntentLink href="/plan-a-trip" className={buttonVariants({ variant: "outline", className: "h-11" })}>
              {t("plan")}
            </IntentLink>
          </>
        }
      />
    </section>
  )
}

function OverviewSkeleton() {
  return (
    <div className="account-page">
      <div className="account-page-head">
        <div className="grid grid-cols-1 gap-2">
          <Bone className="h-8 w-64" />
          <Bone className="h-4 w-96 max-w-full" />
        </div>
      </div>
      <div className="account-overview-top">
        <Bone className="account-hero min-h-[26rem] rounded-media" />
        <Bone className="min-h-[26rem] rounded-card" />
      </div>
      <div className="account-stats">
        {[0, 1, 2, 3].map((index) => (
          <Bone key={index} className="h-40 rounded-card" />
        ))}
      </div>
    </div>
  )
}

function OverviewBody({ rows }: { rows: AccountRows }) {
  const t = useTranslations("account.overview")
  const locale = useLocale() as Locale
  const today = useToday()
  const catalog = useTripCatalog()
  if (!catalog.data) return <OverviewSkeleton />
  const trips = tripsOf(rows, catalog.data, today)
  const next = nextTripOf(trips)
  const past = trips.filter((trip) => trip.phase === "past").sort((a, b) => b.booking.endDate.localeCompare(a.booking.endDate))
  const first = (rows.customer?.name[locale] ?? "").split(" ")[0] ?? ""
  const days = next ? diffDays(today, next.booking.startDate) : 0
  const lead = next ? (days > 0 ? t("leadNext", { title: next.tour?.title ?? next.booking.id, days: formatNumber(locale, days), count: days }) : t("leadUnderway", { title: next.tour?.title ?? next.booking.id })) : trips.length > 0 ? t("leadNone") : t("leadFirst")
  if (trips.length === 0) {
    return (
      <div className="account-page" data-overview="first">
        <AccountPageHead title={first ? t("hello", { name: first }) : t("helloAnon")} lead={lead} />
        <section className="account-card">
          <EmptyState
            illustration="suitcase"
            name="no-trips"
            title={t("first.title")}
            body={t("first.body")}
            actions={
              <>
                <IntentLink href="/tours" className={buttonVariants({ className: "h-11" })}>
                  {t("first.explore")}
                </IntentLink>
                <IntentLink href="/plan-a-trip" className={buttonVariants({ variant: "outline", className: "h-11" })}>
                  {t("first.plan")}
                </IntentLink>
                <IntentLink href="/onboarding" className={buttonVariants({ variant: "ghost", className: "h-11" })}>
                  {t("first.preferences")}
                </IntentLink>
              </>
            }
          />
        </section>
        <OverviewMore rows={rows} trips={trips} />
      </div>
    )
  }
  return (
    <div className="account-page" data-overview="trips">
      <AccountPageHead title={first ? t("hello", { name: first }) : t("helloAnon")} lead={lead} />
      <div className="account-overview-top">
        {next ? <NextTripHero trip={next} /> : <NothingAhead last={past[0] ?? null} />}
        {next ? <Readiness trip={next} /> : null}
      </div>
      <StatTiles trips={trips} rows={rows} />
      <OverviewMore rows={rows} trips={trips} />
    </div>
  )
}

/** My Karvan's front page (§9.1, row 35). */
export function OverviewPage() {
  return <AccountGate skeleton={<OverviewSkeleton />}>{(rows) => <OverviewBody rows={rows} />}</AccountGate>
}
