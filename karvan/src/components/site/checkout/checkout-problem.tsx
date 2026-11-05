"use client"

import { CalendarDays, Users } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { ArrowNext } from "@/components/icons/directional"
import { KarvanImage } from "@/components/media/karvan-image"
import { Illustration } from "@/components/media/illustrations"
import { IntentLink } from "@/components/site/intent-link"
import { useMoney } from "@/components/site/use-money"
import { Button } from "@/components/ui/button"
import { formatDay, formatDayRange, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { CheckoutProblem } from "@/lib/site/checkout"
import { bookingHref } from "@/lib/site/tour-page"

/**
 * Every link that can't be booked, answered: what's wrong in a sentence, the tour it was about if there is one, and the next thing to do. Open dates are links that keep the party, so nothing has to be chosen again. None of these is an error page, because none is the visitor's fault or a broken site.
 */
export function CheckoutProblemView({ problem }: { problem: CheckoutProblem }) {
  const t = useTranslations("checkout.problem")
  const locale = useLocale() as Locale
  const money = useMoney()
  const code = problem.kind === "party" ? problem.code : problem.kind
  const tour = "tour" in problem ? problem.tour : null
  const departure = "departure" in problem ? problem.departure : null
  const dates = "dates" in problem ? problem.dates : []
  const party = "party" in problem ? problem.party : null
  const values = {
    title: tour?.title ?? "",
    date: departure ? formatDay(locale, departure.start, "long") : "",
    seats: problem.kind === "seats" ? problem.seats : 0,
    seatsText: problem.kind === "seats" ? formatNumber(locale, problem.seats) : "",
    age: tour ? formatNumber(locale, tour.ageMin) : "",
  }
  const canTrim = problem.kind === "seats" && party !== null && departure !== null && problem.seats >= 1
  return (
    <div className="checkout-problem" data-checkout-problem={code}>
      {tour ? (
        <KarvanImage id={tour.photoId} alt="" sizes="(min-width: 1024px) 28rem, 100vw" ratio="16 / 10" priority className="checkout-problem-photo" />
      ) : (
        <Illustration name="tent" className="size-28" />
      )}
      <div className="min-w-0">
        {tour ? <p className="type-overline text-primary-text">{tour.title}</p> : null}
        <h1 className="type-h2 mt-1">{t(`${code}.title`, values)}</h1>
        <p className="type-body mt-2 max-w-[56ch] text-muted-foreground">{t(`${code}.body`, values)}</p>

        {dates.length > 0 && party ? (
          <section className="mt-6" aria-labelledby="problem-dates" data-problem-dates="">
            <h2 id="problem-dates" className="flex items-center gap-2 text-sm font-medium">
              <CalendarDays aria-hidden="true" className="size-4 text-primary-text" />
              {t("otherDates")}
            </h2>
            <ul className="mt-2 flex flex-col gap-2">
              {dates.map((row) => (
                <li key={row.id}>
                  <IntentLink
                    href={bookingHref({ slug: (tour as NonNullable<typeof tour>).slug, departureId: row.id, adults: party.adults, children: party.children, infants: party.infants, rooms: party.rooms, extraIds: [], coupon: null }) as never}
                    className="checkout-date-row"
                    data-problem-date={row.id}
                  >
                    <span className="min-w-0 truncate text-sm font-medium">{formatDayRange(locale, row.start, row.end)}</span>
                    <span className="shrink-0 text-sm text-muted-foreground">{money(row.sale ?? row.price)}</span>
                  </IntentLink>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-2">
          {canTrim && party && departure && tour ? (
            <Button
              className="h-11 gap-2"
              nativeButton={false}
              data-problem-trim=""
              render={
                <IntentLink
                  href={
                    bookingHref({
                      slug: tour.slug,
                      departureId: departure.id,
                      adults: Math.min(party.adults, problem.seats),
                      children: Math.max(0, Math.min(party.children, problem.seats - party.adults)),
                      infants: Math.max(0, Math.min(party.infants, problem.seats - party.adults - party.children)),
                      rooms: Math.ceil(Math.min(party.adults, problem.seats) / 2),
                      extraIds: [],
                      coupon: null,
                    }) as never
                  }
                />
              }
            >
              <Users aria-hidden="true" className="size-4" />
              {t("trim", { seats: values.seatsText })}
            </Button>
          ) : null}
          {tour ? (
            <Button variant={canTrim ? "outline" : "default"} className="h-11 gap-2" nativeButton={false} render={<IntentLink href={`/tours/${tour.slug}` as never} />} data-problem-tour="">
              {t("backToTour")}
              <ArrowNext aria-hidden="true" className="size-4" />
            </Button>
          ) : (
            <Button className="h-11 gap-2" nativeButton={false} render={<IntentLink href="/tours" />} data-problem-tours="">
              {t("seeTours")}
              <ArrowNext aria-hidden="true" className="size-4" />
            </Button>
          )}
          {code === "too_big" ? (
            <Button variant="outline" className="h-11" nativeButton={false} render={<IntentLink href="/plan-a-trip" />}>
              {t("planForGroup")}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
