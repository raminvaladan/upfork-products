import { setRequestLocale } from "next-intl/server"

import { DestinationCard } from "@/components/site/cards/destination-card"
import { TicketCoupon } from "@/components/site/cards/ticket-coupon"
import { TourCard } from "@/components/site/cards/tour-card"
import { destinationsApi, toursApi } from "@/lib/api/catalog"
import { marketingApi } from "@/lib/api/operations"
import type { Locale } from "@/lib/i18n/locales"
import { newestCodes, toTourCardData } from "@/lib/site/tour-card-data"

/** Every card variant, with the longest Persian title in the book and in a narrow column, for the tests and the sheets. Not in the production build. */
export default async function CardsFixture({ params }: PageProps<"/[locale]">) {
  const { locale: raw } = await params
  const locale = raw as Locale
  setRequestLocale(locale)
  const [cards, destinations, coupons] = await Promise.all([toursApi.cards(), destinationsApi.cards(), marketingApi.featuredCoupons()])
  const newest = newestCodes(cards)
  const longest = [...cards].sort((a, b) => b.title.fa.length - a.title.fa.length)[0]!
  const signature = cards.find((card) => card.signature)!
  const plain = cards.find((card) => !card.signature && !card.bestSeller && card.wasPriceCents === null) ?? cards[1]!
  const list = [longest, signature, plain].map((card) => toTourCardData(card, locale, { newest, summary: true }))
  const place = destinations[0]!
  return (
    <div className="container-marketing flex flex-col gap-10 py-28">
        <section data-fixture="grid" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {list.map((tour) => (
            <TourCard key={tour.id} tour={tour} />
          ))}
        </section>
        <section data-fixture="narrow" className="grid w-[17.5rem] grid-cols-1 gap-4">
          <TourCard tour={list[0]!} />
        </section>
        <section data-fixture="list" className="flex flex-col gap-4">
          {list.map((tour) => (
            <TourCard key={tour.id} tour={tour} variant="list" />
          ))}
        </section>
        <section data-fixture="compact" className="flex max-w-sm flex-col gap-1">
          {list.map((tour) => (
            <TourCard key={tour.id} tour={tour} variant="compact" />
          ))}
        </section>
        <section data-fixture="destination" className="grid w-72 grid-cols-1">
          <DestinationCard destination={{ slug: place.slug, name: place.name[locale], country: place.country[locale], countryCode: place.countryCode, tours: place.tourCount, from: place.fromPriceCents, bestMonths: place.bestMonths }} sizes="288px" />
        </section>
        <section data-fixture="coupon" className="grid max-w-xl grid-cols-1 gap-4">
          <TicketCoupon coupon={{ code: coupons[0]!.code, kind: coupons[0]!.kind, value: coupons[0]!.value, minSpend: coupons[0]!.minSpendCents, endsAt: coupons[0]!.endsAt, firstBookingOnly: coupons[0]!.firstBookingOnly }} />
        </section>
    </div>
  )
}
