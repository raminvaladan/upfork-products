import { getMessages, setRequestLocale } from "next-intl/server"

import { LazyIntl } from "@/components/site/lazy"
import { TourPageView } from "@/components/site/tours/detail/tour-page-view"
import type { Locale } from "@/lib/i18n/locales"
import { getTourPage } from "@/lib/site/tour-page.server"

import "@/styles/tours.css"

/** A tour with every date full: the book has none today, and the page must still be right the day it does. The real page with the real tour, only its seats taken. */
export default async function TourSoldOutFixture({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  const locale = raw as Locale
  setRequestLocale(locale)
  const [data, messages] = await Promise.all([getTourPage("kyoto-autumn-colours", locale), getMessages()])
  if (!data) return null
  const full = { ...data, departures: data.departures.map((departure, index) => ({ ...departure, seats: 0, status: index % 3 === 0 ? ("waitlist" as const) : ("sold_out" as const) })) }
  return (
    <LazyIntl messages={{ tour: messages.tour, tours: { map: messages.tours.map, filters: { groups: messages.tours.filters.groups } } }}>
      <TourPageView data={full} locale={locale} />
    </LazyIntl>
  )
}
