"use client"

import { ArrowLeft, CircleSlash, Clock3, FileText, Luggage, MessageCircle, Puzzle, Settings2, Users, Wallet, type LucideIcon } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { lazy, Suspense, useMemo, useState, type ComponentType } from "react"

import { AccountGate, Bone, EmptyState, useAccountMoney } from "@/components/account/parts"
import { BoardingPass } from "@/components/site/checkout/boarding-pass"
import { IntentLink } from "@/components/site/intent-link"
import { PillTabs } from "@/components/site/pill-tabs"
import { Timeline } from "@/components/site/track/timeline"
import { buttonVariants } from "@/components/ui/button"
import type { AccountRows } from "@/lib/account/rows"
import { isTripTab, nextAction, timelineOf, TRIP_TABS, tripsOf, waitingOf, type Trip, type TripTab } from "@/lib/account/trips"
import { useTripCatalog, useTripResource } from "@/lib/account/use-account"
import { useToday } from "@/lib/clock-react"
import { formatDay } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { useUrlFilters } from "@/lib/site/use-url-filters"

import type { TripTabProps } from "./tab-props"

const ICONS: Record<TripTab, LucideIcon> = { itinerary: Clock3, documents: FileText, travelers: Users, payments: Wallet, addons: Puzzle, messages: MessageCircle, manage: Settings2 }

/** Each tab's code, fetched when someone reaches for the tab (hover, focus, a press, or an address that names it), never all at once. */
const LOADERS: Record<TripTab, () => Promise<{ default: ComponentType<TripTabProps> }>> = {
  itinerary: () => import("./tab-itinerary"),
  documents: () => import("./tab-documents"),
  travelers: () => import("./tab-travelers"),
  payments: () => import("./tab-payments"),
  addons: () => import("./tab-addons"),
  messages: () => import("./tab-messages"),
  manage: () => import("./tab-manage"),
}
const PANELS = Object.fromEntries(TRIP_TABS.map((id) => [id, lazy(LOADERS[id])])) as unknown as Record<TripTab, ComponentType<TripTabProps>>
const ReviewPrompt = lazy(() => import("./review-prompt").then((module) => ({ default: module.ReviewPrompt })))
const preload = (id: string) => {
  if (isTripTab(id)) void LOADERS[id]().catch(() => undefined)
}

/** One answer for a reference that isn't this traveler's and one that doesn't exist: the same words, the same layout, decided at the same moment (DECISIONS P6a.3). */
function TripMissing() {
  const t = useTranslations("account.trip.missing")
  return (
    <section className="account-card" data-trip-missing="">
      <EmptyState
        illustration="boarding-pass"
        name="trip-missing"
        heading="h1"
        title={t("title")}
        body={t("body")}
        actions={
          <>
            <IntentLink href="/account/trips" className={buttonVariants({ className: "h-11" })}>
              {t("trips")}
            </IntentLink>
            <IntentLink href="/track-booking" className={buttonVariants({ variant: "outline", className: "h-11" })}>
              {t("track")}
            </IntentLink>
          </>
        }
      />
    </section>
  )
}

/** A cancelled trip has no status line: it would be a lie to show it stuck at step two (P4c). What happened, and what's owed back. */
function CancelledPanel({ trip }: { trip: Trip }) {
  const t = useTranslations("account.trip.cancelled")
  const locale = useLocale() as Locale
  const { money } = useAccountMoney()
  const refund = trip.refunds[0] ?? null
  return (
    <section className="account-card account-cancelled" aria-labelledby="cancelled-title" data-cancelled-panel={refund?.status ?? "none"}>
      <span className="grid grid-cols-1 size-10 place-items-center rounded-full bg-destructive-soft text-destructive-text" aria-hidden="true">
        <CircleSlash className="size-5" />
      </span>
      <div className="min-w-0">
        <h2 id="cancelled-title" className="type-h4">
          {t("title", { date: trip.booking.cancelledAt ? formatDay(locale, trip.booking.cancelledAt.slice(0, 10)) : "" })}
        </h2>
        <p className="text-[0.875rem] text-muted-foreground">{refund ? t(`refund.${refund.status}`, { amount: money(refund.amountCents) }) : trip.money.paidCents > 0 ? t("refund.none") : t("refund.nothingPaid")}</p>
      </div>
    </section>
  )
}

function TripSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6">
      <Bone className="h-60 rounded-card" />
      <Bone className="h-12 w-full max-w-3xl rounded-full" />
      <Bone className="h-96 rounded-card" />
    </div>
  )
}

function TabFallback() {
  return (
    <div className="account-tab-wait" aria-busy="true">
      <Bone className="h-8 w-56" />
      <Bone className="h-40 rounded-card" />
      <Bone className="h-40 rounded-card" />
    </div>
  )
}

function TripBody({ rows, customerId, reference, initialTab }: { rows: AccountRows; customerId: string; reference: string; initialTab: string | null }) {
  const t = useTranslations("account.trip")
  const locale = useLocale() as Locale
  const today = useToday()
  const catalog = useTripCatalog()
  const [values, set] = useUrlFilters(["tab", "review"] as const, { tab: initialTab, review: null })
  const trip = useMemo(() => (catalog.data ? (tripsOf(rows, catalog.data, today).find((item) => item.booking.id === reference) ?? null) : undefined), [rows, catalog.data, today, reference])
  const resource = useTripResource(trip?.tour?.slug ?? null)
  // Set by the prompt before its review is saved, so its thanks stays once the trip has a review (LESSONS P5b.11).
  const [reviewing, setReviewing] = useState(false)
  if (trip === undefined) return <TripSkeleton />
  if (trip === null) return <TripMissing />
  const tab: TripTab = isTripTab(values.tab) ? values.tab : "itinerary"
  const Panel = PANELS[tab]
  const steps = timelineOf(trip, today)
  const action = nextAction(trip, today)
  const tour = trip.tour
  const lead = trip.travelers[0]?.name.en ?? rows.customer?.name.en ?? ""
  return (
    <div className="grid grid-cols-1 gap-6" data-trip-page={trip.booking.id} data-phase={trip.phase}>
      <h1 className="sr-only">{t("h1", { title: tour?.title ?? trip.booking.id, ref: trip.booking.id })}</h1>
      <div className="grid grid-cols-1 gap-4">
        {tour ? <BoardingPass data={{ booking: trip.booking, leadName: lead }} tour={tour} /> : null}
        {trip.phase === "cancelled" ? (
          <CancelledPanel trip={trip} />
        ) : (
          <section className="account-card account-trip-steps" aria-labelledby="trip-steps-title" data-trip-timeline="">
            <h2 id="trip-steps-title" className="type-h4">
              {t("steps")}
            </h2>
            <Timeline steps={steps} waitingForMoney={waitingOf(trip) !== null} />
          </section>
        )}
      </div>
      {trip.phase === "past" && (!trip.review || reviewing) ? (
        <Suspense fallback={<Bone className="h-48 rounded-card" />}>
          <ReviewPrompt trip={trip} customerId={customerId} customer={rows.customer} focus={values.review === "1"} onLeaving={setReviewing} />
        </Suspense>
      ) : null}
      <div className="grid grid-cols-1 gap-4">
        <div className="account-trip-tabs" onPointerOver={(event) => preload(((event.target as HTMLElement).closest("[role=tab]")?.id ?? "").replace("trip-tab-", ""))} onFocusCapture={(event) => preload(((event.target as HTMLElement).id ?? "").replace("trip-tab-", ""))}>
          <PillTabs
            idPrefix="trip-tab"
            label={t("tabsLabel")}
            value={tab}
            onChange={(next) => set({ tab: next === "itinerary" ? null : next })}
            tabs={TRIP_TABS.map((id) => {
              const Icon = ICONS[id]
              return {
                id,
                label: (
                  <span className="inline-flex items-center gap-1.5" data-trip-tab={id}>
                    <Icon aria-hidden="true" className="size-4" />
                    {t(`tabs.${id}`)}
                    {action.tab === id && trip.phase !== "past" ? (
                      <span className="account-tab-dot" data-tab-needs="">
                        <span className="sr-only">{`, ${t("tabNeedsYou")}`}</span>
                      </span>
                    ) : null}
                  </span>
                ),
              }
            })}
            className="max-w-full overflow-x-auto"
          />
        </div>
        <div id="trip-tab-panel" role="tabpanel" aria-labelledby={`trip-tab-${tab}`} tabIndex={0} className="account-tab-panel outline-hidden" data-tab-panel={tab}>
          <Suspense fallback={<TabFallback />}>
            <Panel trip={trip} rows={rows} customerId={customerId} today={today} resource={resource.data ?? null} resourceFailed={resource.isError} locale={locale} />
          </Suspense>
        </div>
      </div>
    </div>
  )
}

/** §9.3, row 37: one trip, the traveler's own. */
export function TripPage({ reference, initialTab }: { reference: string; initialTab: string | null }) {
  const t = useTranslations("account.trip")
  return (
    <div className="account-page" data-trip-ref={reference}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <IntentLink href="/account/trips" className="inline-flex min-h-11 items-center gap-2 rounded-control px-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft aria-hidden="true" className="size-4 rtl:-scale-x-100" />
          {t("back")}
        </IntentLink>
        <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <Luggage aria-hidden="true" className="size-4" />
          {t("eyebrow")}
        </span>
      </div>
      <AccountGate skeleton={<TripSkeleton />}>{(rows, customerId) => <TripBody rows={rows} customerId={customerId} reference={reference} initialTab={initialTab} />}</AccountGate>
    </div>
  )
}
