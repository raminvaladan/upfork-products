import { getMessages, setRequestLocale } from "next-intl/server"

import { DestinationPageView } from "@/components/site/destinations/destination-page-view"
import { LazyIntl } from "@/components/site/lazy"
import type { Locale } from "@/lib/i18n/locales"
import { getDestinationPage } from "@/lib/site/destination-page.server"

import "@/styles/sections.css"
import "@/styles/tours.css"
import "@/styles/discover.css"

/** A destination with nothing to its name: the book has none today, and the page must still be right the day it does. The real page with a real place, its tours, stories, extras, FAQs and related places taken away. */
export default async function DestinationEmptyFixture({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  const locale = raw as Locale
  setRequestLocale(locale)
  const [data, messages] = await Promise.all([getDestinationPage("petra", locale), getMessages()])
  if (!data) return null
  const bare = { ...data, tours: [], from: null, rating: 0, reviews: 0, stories: [], experiences: [], faqs: [], related: [], gallery: [], highlights: [] }
  return (
    <LazyIntl messages={{ destinations: { ui: { facts: messages.destinations.ui.facts, when: messages.destinations.ui.when, map: messages.destinations.ui.map, tours: messages.destinations.ui.tours, gallery: messages.destinations.ui.gallery } }, tour: { gallery: messages.tour.gallery } }}>
      <DestinationPageView data={bare} locale={locale} />
    </LazyIntl>
  )
}
