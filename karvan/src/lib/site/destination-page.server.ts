import "server-only"

import { readingMinutes } from "@/lib/reading-time"

import { getTranslations } from "next-intl/server"
import { cache } from "react"

import { destinationsApi, toursApi } from "@/lib/api/catalog"
import { contentApi } from "@/lib/api/operations"
import { photoAlt } from "@/lib/api/photos.server"
import { demoToday } from "@/lib/clock"
import { bestMonthName } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { newestCodes, toTourCardData } from "@/lib/site/tour-card-data"
import { greatCircleKm, zoneOffsetMinutes } from "@/lib/site/visitor-cities"
import type { DestinationCardData } from "@/components/site/cards/destination-card"

import { crowdLevels, type DestinationIndexData, type DestinationPageData } from "./destination-page"

const RELATED = 6
const GALLERY_SLOTS = ["landmark", "street", "nature", "food", "aerial"] as const

/** A run of months as words: "Mar to May and Oct to Nov", in the visitor's month names. */
function monthRuns(locale: Locale, months: readonly number[]) {
  const sorted = [...months].sort((a, b) => a - b)
  const runs: number[][] = []
  for (const month of sorted) {
    const run = runs.at(-1)
    if (run && run.at(-1) === month - 1) run.push(month)
    else runs.push([month])
  }
  if (runs.length > 1 && runs[0]?.[0] === 1 && runs.at(-1)?.at(-1) === 12) runs[0] = [...(runs.pop() as number[]), ...(runs[0] as number[])]
  return runs.map((run) => (run.length === 1 ? bestMonthName(locale, run[0] as number) : `${bestMonthName(locale, run[0] as number)}–${bestMonthName(locale, run.at(-1) as number)}`)).join(locale === "fa" ? " و " : " and ")
}

/** Everything /destinations/[slug] shows, computed once per page. Null for an unknown slug. */
export const getDestinationPage = cache(async (slug: string, locale: Locale): Promise<DestinationPageData | null> => {
  const [detail, cards, allCards, regions, journal] = await Promise.all([destinationsApi.detail(slug), destinationsApi.cards(), toursApi.cards(), destinationsApi.regions(), contentApi.journal()])
  if (!detail) return null
  const t = await getTranslations({ locale, namespace: "destinations.faq" })
  const day = demoToday()
  const { destination, body, card } = detail
  const name = destination.name[locale]
  const newest = newestCodes(allCards)
  const here = allCards.filter((tour) => tour.destinationIds.includes(destination.id)).sort((a, b) => b.reviewCount - a.reviewCount)
  const extras = await Promise.all(here.map((tour) => toursApi.byId(tour.id)))
  const extraIds = new Set(extras.flatMap((tour) => tour?.extraIds ?? []))
  const activities = await destinationsApi.activities(destination.id)

  // Nearest in the same region first, then nearest anywhere: a page about Petra should send you to Cairo before Kyoto.
  const others = cards.filter((item) => item.id !== destination.id)
  const distance = (other: (typeof cards)[number]) => greatCircleKm(destination.coords, other.coords)
  const nearby = [...others.filter((item) => item.region === destination.region).sort((a, b) => distance(a) - distance(b)), ...others.filter((item) => item.region !== destination.region).sort((a, b) => distance(a) - distance(b))].slice(0, RELATED)

  const months = monthRuns(locale, destination.bestMonths)
  const lengths = here.map((tour) => tour.durationDays)
  const faqs = [
    { id: "best", q: t("bestQ", { name }), a: t("bestA", { name, months }) },
    { id: "visa", q: t("visaQ", { name }), a: body.visaNote[locale] },
    { id: "money", q: t("moneyQ", { name }), a: body.moneyNote[locale] },
    ...(lengths.length > 0 ? [{ id: "days", q: t("daysQ", { name }), a: t("daysA", { name, min: Math.min(...lengths), max: Math.max(...lengths), count: lengths.length }) }] : []),
  ].filter((item) => item.a.trim().length > 0)

  return {
    day,
    slug: destination.slug,
    name,
    country: destination.country[locale],
    countryCode: destination.countryCode,
    region: destination.region,
    regionName: regions.find((region) => region.id === destination.region)?.name[locale] ?? "",
    tagline: destination.tagline[locale],
    description: body.description[locale],
    lat: destination.coords.lat,
    lng: destination.coords.lng,
    currency: destination.currency,
    currencyName: new Intl.DisplayNames(locale, { type: "currency" }).of(destination.currency) ?? destination.currency,
    language: destination.language[locale],
    timezone: destination.timezone,
    offset: zoneOffsetMinutes(destination.timezone, day),
    visa: body.visaNote[locale],
    money: body.moneyNote[locale],
    climate: body.climate,
    bestMonths: destination.bestMonths,
    crowd: crowdLevels(destination.bestMonths),
    coverAlt: photoAlt(`dest-${slug}-cover`, locale),
    coverColor: null,
    gallery: GALLERY_SLOTS.map((slot, index) => {
      const id = `dest-${slug}-${slot}`
      return { id, alt: photoAlt(id, locale), caption: body.highlights[index]?.[locale] ?? null }
    }).filter((photo) => photo.alt.length > 0),
    highlights: body.highlights.map((item) => item[locale]),
    tours: here.map((tour) => ({ ...toTourCardData(tour, locale, { newest, summary: here.length === 1 }), styles: tour.styles })),
    from: card.fromPriceCents,
    rating: card.rating,
    reviews: card.reviewCount,
    experiences: activities
      .filter((extra) => extraIds.has(extra.id))
      .map((extra) => ({ id: extra.id, name: extra.name[locale], description: extra.description[locale], price: extra.priceCents, unit: extra.unit, photoId: extra.photoId, alt: photoAlt(extra.photoId, locale) })),
    stops: body.stops.map((stop) => ({ name: stop.name[locale], lat: stop.coords.lat, lng: stop.coords.lng, blurb: stop.blurb[locale] })),
    stories: journal
      .filter((post) => post.destinationIds.includes(destination.id))
      .slice(0, 3)
      .map((post) => ({ slug: post.slug, title: post.title[locale], excerpt: post.excerpt[locale], photoId: post.coverPhotoId, alt: photoAlt(post.coverPhotoId, locale), minutes: readingMinutes(post.blocks, locale), category: post.category })),
    faqs,
    related: nearby.map(
      (item): DestinationCardData => ({ slug: item.slug, name: item.name[locale], country: item.country[locale], countryCode: item.countryCode, tours: item.tourCount, from: item.fromPriceCents, bestMonths: item.bestMonths }),
    ),
  }
})

/** What the index adds to the shell's list. The rest of each card is already in the document (DECISIONS P3.2). */
export const getDestinationIndex = cache(async (locale: Locale): Promise<DestinationIndexData> => {
  const cards = await destinationsApi.cards()
  const bodies = await Promise.all(cards.map((item) => toursApi.destinationBody(item.id)))
  return {
    day: demoToday(),
    highs: Object.fromEntries(cards.map((item, index) => [item.slug, bodies[index]?.climate.high ?? []])),
    bestMonths: Object.fromEntries(cards.map((item) => [item.slug, item.bestMonths])),
    taglines: Object.fromEntries(cards.map((item) => [item.slug, item.tagline[locale]])),
  }
})
