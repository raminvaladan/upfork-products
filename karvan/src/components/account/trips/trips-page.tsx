"use client"

import { CalendarDays, MapPin, Plus, Search, Users, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { AccountGate, AccountPageHead, Bone, EmptyState, useAccountMoney } from "@/components/account/parts"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { PillTabs } from "@/components/site/pill-tabs"
import { MiniSelect } from "@/components/site/tours/mini-select"
import { buttonVariants } from "@/components/ui/button"
import type { AccountRows } from "@/lib/account/rows"
import { nextAction, sortTrips, TRIP_SORTS, tripMatches, tripsOf, type NextAction, type Trip, type TripPhase, type TripSort } from "@/lib/account/trips"
import { useTripCatalog } from "@/lib/account/use-account"
import { useToday } from "@/lib/clock-react"
import { normalizeName } from "@/lib/digits"
import { formatDay, formatDayRange, formatNumber, formatYear } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { Lead } from "@/lib/schemas/commerce"
import { useUrlFilters } from "@/lib/site/use-url-filters"
import { cn } from "@/lib/utils"

const TABS = ["upcoming", "past", "cancelled", "requests"] as const
type Tab = (typeof TABS)[number]
const KEYS = ["tab", "q", "sort", "status", "year"] as const
type Initial = Record<(typeof KEYS)[number], string | null>

const isTab = (value: string | null): value is Tab => TABS.includes(value as Tab)
const isSort = (value: string | null): value is TripSort => TRIP_SORTS.includes(value as TripSort)

/** Where a trip's next action goes: a tab of its own page, the tour page to book again, or the reviews page. */
function actionHref(trip: Trip, action: NextAction) {
  if (action.id === "rebook") return trip.tour ? `/tours/${trip.tour.slug}` : "/tours"
  if (action.id === "review") return `/account/trips/${trip.booking.id}?review=1`
  return `/account/trips/${trip.booking.id}?tab=${action.tab}`
}

/** The travelers on a trip as small faces, each from its own row; seats nobody's named yet are counted, not drawn. */
function Faces({ trip }: { trip: Trip }) {
  const t = useTranslations("account.trips.card")
  const locale = useLocale() as Locale
  const shown = trip.travelers.slice(0, 4)
  const missing = Math.max(0, trip.seats - trip.travelers.length)
  return (
    <div className="flex items-center gap-2">
      <ul className="account-faces" aria-label={t("travelers", { count: trip.seats })}>
        {shown.map((person) => (
          <li key={person.id} title={person.name[locale]}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/avatar/${encodeURIComponent(person.id)}.svg`} alt={person.name[locale]} width={28} height={28} loading="lazy" />
          </li>
        ))}
      </ul>
      <span className="text-xs text-muted-foreground">{missing > 0 ? t("unnamed", { count: missing }) : t("travelers", { count: trip.seats })}</span>
    </div>
  )
}

function TripCard({ trip, today }: { trip: Trip; today: string }) {
  const t = useTranslations("account.trips.card")
  const ts = useTranslations("account.status")
  const locale = useLocale() as Locale
  const { money } = useAccountMoney()
  const { booking, tour } = trip
  const action = nextAction(trip, today)
  const href = `/account/trips/${booking.id}`
  const paidShare = Math.round(trip.money.progress * 100)
  const label = action.id === "pay" ? t("actions.pay", { amount: money(action.cents) }) : action.id === "refund" ? t("actions.refund", { amount: money(action.cents) }) : t(`actions.${action.id}`)
  return (
    <article className="account-trip" data-trip={booking.id} data-phase={trip.phase}>
      <div className="account-trip-photo">
        {tour ? <KarvanImage id={tour.photoId} alt="" sizes="(min-width: 1536px) 22vw, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" ratio="fill" /> : null}
        <span className="account-status account-trip-status" data-status={booking.status}>
          {ts(booking.status)}
        </span>
      </div>
      <div className="account-trip-body">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin aria-hidden="true" className="size-3.5" />
          {tour?.place}
          <span dir="ltr" className="ms-auto font-mono text-[0.6875rem]">
            {booking.id}
          </span>
        </p>
        <h3 className="type-h4 leading-snug">
          <IntentLink href={href as never} className="account-trip-link" data-trip-link="">
            {tour?.title ?? booking.id}
          </IntentLink>
        </h3>
        <p className="flex items-center gap-1.5 text-[0.8125rem]">
          <CalendarDays aria-hidden="true" className="size-4 text-muted-foreground" />
          {formatDayRange(locale, booking.startDate, booking.endDate)}
        </p>
        <Faces trip={trip} />
        <div className="account-pay" data-paid={paidShare}>
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span>{trip.phase === "cancelled" ? t("refunded", { amount: money(trip.money.refundedCents) }) : t("paid", { paid: money(trip.money.paidCents), total: money(booking.totalCents) })}</span>
            <span className="text-muted-foreground">{trip.phase === "cancelled" ? null : trip.money.dueCents > 0 ? t("left", { amount: money(trip.money.dueCents) }) : t("paidUp")}</span>
          </div>
          <div className="account-pay-bar" role="img" aria-label={t("paidShare", { pct: formatNumber(locale, paidShare) })}>
            <span style={{ inlineSize: `${paidShare}%` }} />
          </div>
        </div>
        <div className="account-trip-foot">
          <IntentLink href={actionHref(trip, action) as never} className={buttonVariants({ variant: action.id === "pay" || action.id === "review" ? "default" : "outline", className: "h-10 w-full" })} data-next-action={action.id}>
            {label}
          </IntentLink>
        </div>
      </div>
    </article>
  )
}

/** A custom-trip request (§9.2's Requests): where it is on the designer's road, from the lead's own stage. */
function RequestCard({ lead }: { lead: Lead }) {
  const t = useTranslations("account.trips.requests")
  const locale = useLocale() as Locale
  const stages = ["new", "contacted", "proposal", "negotiation", "won"] as const
  const at = lead.stage === "lost" ? -1 : stages.indexOf(lead.stage as (typeof stages)[number])
  return (
    <article className="account-card account-request" data-request={lead.id} data-stage={lead.stage}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="account-status" data-status={lead.stage === "won" ? "fully_paid" : lead.stage === "lost" ? "cancelled" : "confirmed"}>
          {t(`stage.${lead.stage}`)}
        </span>
        <span className="text-xs text-muted-foreground">{t("sent", { date: formatDay(locale, lead.createdAt.slice(0, 10)) })}</span>
      </div>
      <h3 className="type-h4">{lead.request[locale]}</h3>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Users aria-hidden="true" className="size-4" />
          {t("travelers", { count: lead.travelers })}
        </span>
      </p>
      <ol className="account-request-steps" aria-label={t("stepsLabel")}>
        {stages.map((stage, index) => (
          <li key={stage} data-state={at < 0 ? "later" : index < at ? "done" : index === at ? "now" : "later"}>
            <span className="sr-only">{t(`stage.${stage}`)}</span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted-foreground">{lead.stage === "lost" ? t("lostNote") : t(`note.${lead.stage}`)}</p>
      <div className="mt-auto pt-1">
        <IntentLink href={"/account/messages" as never} className={buttonVariants({ variant: "outline", className: "h-10 w-full" })}>
          {t("action")}
        </IntentLink>
      </div>
    </article>
  )
}

function TripsSkeleton() {
  return (
    <div className="account-trips-grid">
      {[0, 1, 2].map((index) => (
        <Bone key={index} className="h-[28rem] rounded-card" />
      ))}
    </div>
  )
}

function TripsBody({ rows, initial }: { rows: AccountRows; initial: Initial }) {
  const t = useTranslations("account.trips")
  const locale = useLocale() as Locale
  const today = useToday()
  const catalog = useTripCatalog()
  const [values, set] = useUrlFilters(KEYS, initial)
  const tab: Tab = isTab(values.tab) ? values.tab : "upcoming"
  const sort: TripSort = isSort(values.sort) ? values.sort : "soonest"
  const trips = catalog.data ? tripsOf(rows, catalog.data, today) : []
  const inTab = (phase: TripPhase) => trips.filter((trip) => trip.phase === phase)
  const counts = { upcoming: inTab("upcoming").length, past: inTab("past").length, cancelled: inTab("cancelled").length, requests: rows.leads.length }
  const statuses = [...new Set(trips.filter((trip) => trip.phase === tab).map((trip) => trip.booking.status))]
  const years = [...new Set(trips.filter((trip) => trip.phase === tab).map((trip) => trip.booking.startDate.slice(0, 4)))].sort().reverse()
  const status = values.status && statuses.includes(values.status as never) ? values.status : null
  const year = values.year && years.includes(values.year) ? values.year : null
  const query = values.q ?? ""
  const shown = tab === "requests" ? [] : sortTrips(inTab(tab).filter((trip) => (!status || trip.booking.status === status) && (!year || trip.booking.startDate.startsWith(year)) && tripMatches(trip, query, normalizeName)), sort)
  const filtered = Boolean(status || year || query)
  const n = (value: number) => formatNumber(locale, value)
  return (
    <>
      <PillTabs
        idPrefix="trips-tab"
        label={t("tabsLabel")}
        value={tab}
        onChange={(next) => set({ tab: next === "upcoming" ? null : next, status: null, year: null })}
        tabs={TABS.map((id) => ({ id, label: <span className="inline-flex items-center gap-1.5">{t(`tabs.${id}`)}<span className="account-count">{n(counts[id])}</span></span> }))}
        className="max-w-full overflow-x-auto"
      />
      <div id="trips-tab-panel" role="tabpanel" aria-labelledby={`trips-tab-${tab}`} className="grid grid-cols-1 gap-4" data-trips-tab={tab}>
        {tab !== "requests" ? (
          <div className="account-toolbar">
            <form role="search" className="account-find" onSubmit={(event) => event.preventDefault()}>
              <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <label htmlFor="trips-q" className="sr-only">
                {t("search.label")}
              </label>
              <input
                id="trips-q"
                type="search"
                value={values.q ?? ""}
                placeholder={t("search.placeholder")}
                autoComplete="off"
                onChange={(event) => set({ q: event.target.value || null }, "replace")}
                className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                data-trips-search=""
              />
              {values.q ? (
                <button type="button" aria-label={t("search.clear")} className="grid grid-cols-1 size-8 place-items-center rounded-full hover:bg-muted" onClick={() => set({ q: null })}>
                  <X aria-hidden="true" className="size-4" />
                </button>
              ) : null}
            </form>
            {statuses.length > 1 ? (
              <MiniSelect label={t("filters.status")} prefix={t("filters.statusPrefix")} value={(status ?? "all") as string} options={[{ id: "all", label: t("filters.all") }, ...statuses.map((id) => ({ id, label: t(`filters.statuses.${id}`) }))]} onChange={(id) => set({ status: id === "all" ? null : id })} className="w-full sm:w-56" />
            ) : null}
            {years.length > 1 ? (
              <MiniSelect label={t("filters.year")} prefix={t("filters.yearPrefix")} value={year ?? "all"} options={[{ id: "all", label: t("filters.allYears") }, ...years.map((id) => ({ id, label: formatYear(locale, Number(id)) }))]} onChange={(id) => set({ year: id === "all" ? null : id })} className="w-full sm:w-48" />
            ) : null}
            <MiniSelect label={t("sort.label")} prefix={t("sort.prefix")} value={sort} options={TRIP_SORTS.map((id) => ({ id, label: t(`sort.${id}`) }))} onChange={(id) => set({ sort: id === "soonest" ? null : id })} className="w-full sm:w-60 sm:ms-auto" />
          </div>
        ) : null}
        <p className="sr-only" aria-live="polite">
          {tab === "requests" ? t("countRequests", { count: rows.leads.length }) : t("countShown", { count: shown.length })}
        </p>
        {!catalog.data ? (
          <TripsSkeleton />
        ) : tab === "requests" ? (
          rows.leads.length === 0 ? (
            <section className="account-card">
              <EmptyState illustration="map-pin" name="requests" title={t("empty.requests.title")} body={t("empty.requests.body")} actions={<IntentLink href="/plan-a-trip" className={buttonVariants({ className: "h-11" })}>{t("empty.requests.action")}</IntentLink>} />
            </section>
          ) : (
            <div className="account-trips-grid">
              {rows.leads.map((lead) => (
                <RequestCard key={lead.id} lead={lead} />
              ))}
            </div>
          )
        ) : shown.length === 0 ? (
          <section className="account-card">
            {filtered ? (
              <EmptyState
                illustration="compass"
                name="no-match"
                title={t("empty.noMatch.title")}
                body={t("empty.noMatch.body")}
                actions={
                  <button type="button" className={buttonVariants({ variant: "outline", className: "h-11" })} onClick={() => set({ q: null, status: null, year: null })} data-clear-filters="">
                    {t("empty.noMatch.action")}
                  </button>
                }
              />
            ) : (
              <EmptyState illustration={tab === "upcoming" ? "suitcase" : tab === "past" ? "passport" : "boarding-pass"} name={tab} title={t(`empty.${tab}.title`)} body={t(`empty.${tab}.body`)} actions={<IntentLink href="/tours" className={buttonVariants({ className: "h-11" })}>{t("empty.explore")}</IntentLink>} />
            )}
          </section>
        ) : (
          <div className="account-trips-grid" data-count={shown.length}>
            {shown.map((trip) => (
              <TripCard key={trip.booking.id} trip={trip} today={today} />
            ))}
          </div>
        )}
      </div>
    </>
  )
}

/** §9.2, row 36: the traveler's trips by tab, with filters, sort and search that live in the address. */
export function TripsPage({ initial }: { initial: Initial }) {
  const t = useTranslations("account.trips")
  return (
    <div className="account-page" data-trips-page="">
      <AccountPageHead
        title={t("title")}
        lead={t("lead")}
        actions={
          <IntentLink href="/tours" className={cn(buttonVariants({ className: "h-11" }))}>
            <Plus aria-hidden="true" className="size-4" />
            {t("book")}
          </IntentLink>
        }
      />
      <AccountGate skeleton={<TripsSkeleton />}>{(rows) => <TripsBody rows={rows} initial={initial} />}</AccountGate>
    </div>
  )
}
