"use client"

import { ArrowDownRight, BadgePercent, CalendarCheck, CreditCard, Gift, MessageCircle, RotateCcw, Sparkles, Star } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import type { ReactNode } from "react"

import { useAccountMoney } from "@/components/account/parts"
import { Stamp } from "@/components/brand/stamp"
import { TourMiniList } from "@/components/site/recently-viewed-rail"
import { IntentLink } from "@/components/site/intent-link"
import { useTourIndex } from "@/components/site/tour-index"
import { buttonVariants } from "@/components/ui/button"
import type { AccountRows } from "@/lib/account/rows"
import { statsOf, type Trip } from "@/lib/account/trips"
import { useTripCatalog } from "@/lib/account/use-account"
import { pickTours, readPreferences } from "@/lib/auth/picks"
import { useNow } from "@/lib/clock-react"
import { formatDay, formatNumber, formatTimeAgo } from "@/lib/format"
import { formatList } from "@/lib/i18n/format"
import type { Locale } from "@/lib/i18n/locales"
import type { TravelStyle } from "@/lib/schemas/common"
import type { TourIndexItem } from "@/lib/site/shell-data"
import { useWishlistStore } from "@/stores/shell"

import { TravelMap } from "./travel-map"

const TONES = ["primary", "accent", "lapis", "highlight"] as const
const TILTS = [-4, 5, -2, 7, -6, 3, -3, 6]

/** A passport stamp per completed trip (§9.1), in the brand's own stamp (brief §2): ink, slightly crooked, the place big and the dates round it. */
function Stamps({ trips }: { trips: Trip[] }) {
  const t = useTranslations("account.overview.stamps")
  const locale = useLocale() as Locale
  return (
    <ul className="account-stamps" aria-label={t("label")}>
      {trips.map((trip, index) => (
        <li key={trip.booking.id} className="grid grid-cols-1 place-items-center" data-stamp={trip.booking.id}>
          <Stamp
            ring={t("ring", { city: trip.tour?.startCity ?? "", date: formatDay(locale, trip.booking.startDate, "monthYear") })}
            label={trip.tour?.place ?? trip.booking.id}
            shape={index % 3 === 2 ? "rect" : "round"}
            tone={TONES[index % TONES.length]}
            rotate={TILTS[index % TILTS.length]}
          />
        </li>
      ))}
    </ul>
  )
}

function Card({ title, icon, children, action, name }: { title: string; icon: ReactNode; children: ReactNode; action: ReactNode; name: string }) {
  return (
    <section className="account-card account-side-card" aria-label={title} data-card={name}>
      <h2 className="flex items-center gap-2 text-[0.9375rem] font-semibold">
        <span aria-hidden="true" className="grid grid-cols-1 size-8 place-items-center rounded-full bg-muted text-primary-text">
          {icon}
        </span>
        {title}
      </h2>
      <div className="min-h-0 flex-1">{children}</div>
      <div className="mt-auto pt-3">{action}</div>
    </section>
  )
}

/** Tours saved, newest first: the heart on any card, and the boards in the wishlist (P6b's collections). */
function savedTourIds(rows: AccountRows, hearts: readonly string[]) {
  const boards = rows.collections.flatMap((board) => board.items).sort((a, b) => b.addedAt.localeCompare(a.addedAt))
  return [...new Set([...hearts, ...boards.map((item) => item.tourId)])]
}

function Recommendations({ rows, trips, index, saved }: { rows: AccountRows; trips: Trip[]; index: TourIndexItem[]; saved: string[] }) {
  const t = useTranslations("account.overview.picks")
  const booked = new Set(trips.map((trip) => trip.booking.tourId))
  const anchor = saved.map((id) => index.find((tour) => tour.id === id)).find((tour) => tour !== undefined) ?? null
  const prefs = rows.customer ? readPreferences(rows.customer.id) : null
  const styles = [...new Set([...(anchor?.styles ?? []), ...(prefs?.styles ?? [])])] as TravelStyle[]
  const pool = index.filter((tour) => !booked.has(tour.id) && !saved.includes(tour.id))
  const picked = pickTours(pool, { styles, budget: prefs?.budget, pace: prefs?.pace }, 10).tours
  const title = anchor ? t("because", { title: anchor.title }) : prefs ? t("forYou") : t("popular")
  return (
    <section className="account-picks" aria-labelledby="picks-title" data-picks={anchor ? "saved" : prefs ? "preferences" : "popular"}>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="picks-title" className="type-h3">
            {title}
          </h2>
          <p className="text-[0.8125rem] text-muted-foreground">{anchor ? t("becauseLead") : t("lead")}</p>
        </div>
        <IntentLink href="/tours" className="link-arrow text-sm font-medium">
          {t("all")}
        </IntentLink>
      </div>
      <TourMiniList tours={picked} label={title} />
    </section>
  )
}

/** A saved tour whose best price today is under its regular price: two real prices from the tour index, compared. */
function PriceDrops({ index, saved }: { index: TourIndexItem[]; saved: string[] }) {
  const t = useTranslations("account.overview.drops")
  const { money } = useAccountMoney()
  const drops = saved.flatMap((id) => {
    const tour = index.find((item) => item.id === id)
    return tour && tour.was !== null && tour.was > tour.from ? [tour] : []
  })
  return (
    <Card name="drops" title={t("title")} icon={<BadgePercent className="size-4" />} action={<IntentLink href={"/account/wishlist" as never} className={buttonVariants({ variant: "outline", className: "h-10 w-full" })}>{t("action")}</IntentLink>}>
      {drops.length === 0 ? (
        <p className="text-[0.8125rem] text-muted-foreground" data-drops="none">
          {saved.length === 0 ? t("nothingSaved") : t("none", { count: saved.length })}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-2" data-drops={drops.length}>
          {drops.slice(0, 3).map((tour) => (
            <li key={tour.id}>
              <IntentLink href={`/tours/${tour.slug}`} className="account-row-link" data-drop={tour.slug}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{tour.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {t("was", { was: money(tour.was as number) })} <span className="font-semibold text-success-text">{t("now", { now: money(tour.from) })}</span>
                  </span>
                </span>
                <ArrowDownRight aria-hidden="true" className="size-4 shrink-0 text-success-text" />
              </IntentLink>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

type Event = { id: string; at: string; Icon: typeof Star; text: string; href: string }

/** What happened on the account, newest first, from the rows themselves: bookings, payments, refunds, reviews, points and replies. */
function Activity({ rows, trips }: { rows: AccountRows; trips: Trip[] }) {
  const t = useTranslations("account.overview.activity")
  const locale = useLocale() as Locale
  const now = useNow()
  const { money } = useAccountMoney()
  const titleOf = (bookingId: string | null) => trips.find((trip) => trip.booking.id === bookingId)?.tour?.title ?? bookingId ?? ""
  const tripHref = (bookingId: string | null, tab?: string) => (bookingId && trips.some((trip) => trip.booking.id === bookingId) ? `/account/trips/${bookingId}${tab ? `?tab=${tab}` : ""}` : "/account/trips")
  const events: Event[] = [
    ...rows.bookings.map((booking) => ({ id: `b-${booking.id}`, at: booking.createdAt, Icon: CalendarCheck, text: t("booked", { title: titleOf(booking.id) }), href: tripHref(booking.id) })),
    ...rows.payments.filter((payment) => payment.status === "succeeded").map((payment) => ({ id: payment.id, at: payment.createdAt, Icon: CreditCard, text: t("paid", { amount: money(payment.amountCents), title: titleOf(payment.bookingId) }), href: tripHref(payment.bookingId, "payments") })),
    ...rows.refunds.map((refund) => ({ id: refund.id, at: refund.processedAt ?? refund.requestedAt, Icon: RotateCcw, text: t(`refund.${refund.status}`, { amount: money(refund.amountCents), title: titleOf(refund.bookingId) }), href: tripHref(refund.bookingId, "payments") })),
    ...rows.reviews.map((review) => ({ id: review.id, at: review.createdAt, Icon: Star, text: t("reviewed", { title: titleOf(review.bookingId) }), href: tripHref(review.bookingId) })),
    ...rows.rewards.filter((event) => event.points > 0).map((event) => ({ id: event.id, at: `${event.createdAt}T12:00:00.000Z`, Icon: Sparkles, text: t("points", { points: formatNumber(locale, event.points), label: event.label[locale] }), href: "/account/rewards" })),
    ...rows.threads.flatMap((thread) => thread.messages.filter((message) => message.from === "staff").slice(-1).map((message) => ({ id: message.id, at: message.createdAt, Icon: MessageCircle, text: t("reply", { title: titleOf(thread.bookingId) }), href: tripHref(thread.bookingId, "messages") }))),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5)
  return (
    <Card name="activity" title={t("title")} icon={<CalendarCheck className="size-4" />} action={<IntentLink href={"/account/notifications" as never} className={buttonVariants({ variant: "outline", className: "h-10 w-full" })}>{t("action")}</IntentLink>}>
      {events.length === 0 ? (
        <p className="text-[0.8125rem] text-muted-foreground">{t("none")}</p>
      ) : (
        <ol className="account-feed">
          {events.map((event) => (
            <li key={event.id} data-activity={event.id}>
              <IntentLink href={event.href as never} className="account-feed-item">
                <event.Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.8125rem] leading-snug">{event.text}</span>
                  <span className="block text-xs text-muted-foreground">{now === null ? formatDay(locale, event.at.slice(0, 10)) : formatTimeAgo(locale, event.at, now)}</span>
                </span>
              </IntentLink>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

function Referral() {
  const t = useTranslations("account.overview.referral")
  return (
    <Card name="referral" title={t("title")} icon={<Gift className="size-4" />} action={<IntentLink href={"/account/rewards" as never} className={buttonVariants({ className: "h-10 w-full" })} data-referral-card="">{t("action")}</IntentLink>}>
      <p className="account-referral-figure">{t("figure")}</p>
      <p className="text-[0.8125rem] text-muted-foreground">{t("body")}</p>
    </Card>
  )
}

/** The overview below the fold: stamps and the map, recommendations, price drops, activity and the referral card. */
export function OverviewMore({ rows, trips }: { rows: AccountRows; trips: Trip[] }) {
  const t = useTranslations("account.overview")
  const locale = useLocale() as Locale
  const catalog = useTripCatalog()
  const index = useTourIndex({ enabled: true })
  const hearts = useWishlistStore((state) => state.ids)
  const stats = statsOf(trips, rows)
  const ahead = [...new Set(trips.filter((trip) => trip.phase === "upcoming").flatMap((trip) => trip.tour?.countries ?? []))].filter((code) => !stats.visited.includes(code))
  const placeIds = new Set(stats.completed.flatMap((trip) => trip.tour?.destinationIds ?? []))
  const places = catalog.data?.destinations.filter((place) => placeIds.has(place.id)) ?? []
  const saved = savedTourIds(rows, hearts)
  return (
    <>
      {stats.completed.length > 0 ? (
        <section className="account-card account-travels" aria-labelledby="travels-title">
          <div className="account-travels-head">
            <h2 id="travels-title" className="type-h3">
              {t("travels.title")}
            </h2>
            <p className="text-[0.8125rem] text-muted-foreground">{t("travels.lead", { countries: formatNumber(locale, stats.countries), count: stats.countries })}</p>
          </div>
          <div className="account-travels-body">
            <TravelMap visited={stats.visited} ahead={ahead} places={places} label={t("travels.mapLabel", { list: formatList(locale, places.map((place) => place.name)) })} />
            <Stamps trips={[...stats.completed].reverse()} />
          </div>
        </section>
      ) : null}
      {index.data ? <Recommendations rows={rows} trips={trips} index={index.data.tours} saved={saved} /> : <div className="account-picks min-h-72" aria-hidden="true" />}
      <div className="account-side-cards">
        <PriceDrops index={index.data?.tours ?? []} saved={saved} />
        <Activity rows={rows} trips={trips} />
        <Referral />
      </div>
    </>
  )
}
