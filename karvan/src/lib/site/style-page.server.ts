import "server-only"

import { cache } from "react"

import { reviewsApi } from "@/lib/api/bookings"
import { departuresApi, destinationsApi, extrasApi, stylesApi, toursApi } from "@/lib/api/catalog"
import { partnersApi } from "@/lib/api/people"
import { photoAlt } from "@/lib/api/photos.server"
import { demoToday } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import { publicAuthor } from "@/lib/site/review-author"
import { priceBooking, singleRoomsFor } from "@/lib/pricing"
import type { TravelStyle } from "@/lib/schemas/common"
import { newestCodes, toTourCardData, type TourCardData } from "@/lib/site/tour-card-data"
import type { DestinationCardData } from "@/components/site/cards/destination-card"
import type { StyleModule } from "@/lib/mock/content/styles-editorial"

const CURATED = 6
const PLACES = 4
const WALL = 6

export type StyleReview = { id: string; author: string; seed: string; country: string; language: "en" | "fa"; rating: number; body: string; place: string; verified: boolean; createdAt: string; photo: string | null }

export type StyleModuleData =
  | { kind: "ladder"; rows: { slug: string; title: string; level: number; days: number; from: number }[] }
  | { kind: "guides"; rows: { id: string; name: string; bio: string; seed: string; languages: string[]; years: number }[] }
  | { kind: "seasons"; rows: { slug: string; name: string; months: number[] }[] }
  | { kind: "runs"; rows: { slug: string; name: string; months: number[] }[] }
  | { kind: "for-two"; rows: { slug: string; title: string; days: number; total: number; date: string }[] }
  | { kind: "ages"; rows: { slug: string; title: string; age: number; level: number; days: number }[] }
  | { kind: "rest" | "rooms"; rows: { id: string; name: string; type: string; stars: number; summary: string; place: string; photoId: string; alt: string }[] }

export type StylePageData = {
  slug: TravelStyle
  name: string
  tagline: string
  description: string
  photoId: string
  alt: string
  lede: string
  expect: { title: string; body: string }[]
  day: { when: string; what: string }[]
  forYou: string[]
  notForYou: string[]
  moduleTitle: string
  moduleLead: string
  module: StyleModuleData
  tours: TourCardData[]
  tourCount: number
  places: (DestinationCardData & { fit: number })[]
  reviews: StyleReview[]
  reviewCount: number
  faqs: { q: string; a: string }[]
  next: { slug: string; name: string; photoId: string }[]
}

/** Everything one style page shows. Each page's own evidence (`module`) is computed here from the book, so its claims can't drift from what's on sale. */
export const getStylePage = cache(async (slug: string, locale: Locale): Promise<StylePageData | null> => {
  const [detail, editorial, cards, destinations, reviews, styles] = await Promise.all([stylesApi.detail(slug), stylesApi.editorial(slug), toursApi.cards(), destinationsApi.cards(), reviewsApi.list({ pageSize: 0, filter: { status: "published" } }), stylesApi.list()])
  if (!detail || !editorial) return null
  const inStyle = detail.tours
  const newest = newestCodes(cards)
  const ranked = [...inStyle].filter((tour) => tour.nextDeparture !== null).sort((a, b) => Number(b.signature) - Number(a.signature) || b.rating - a.rating || b.reviewCount - a.reviewCount)
  const today = demoToday()
  const evidence = await buildModule(editorial.module, ranked, locale, today)

  const counts = new Map<string, number>()
  for (const tour of inStyle) for (const id of tour.destinationIds) counts.set(id, (counts.get(id) ?? 0) + 1)
  const places = destinations
    .filter((place) => counts.has(place.id))
    .sort((a, b) => (counts.get(b.id) as number) - (counts.get(a.id) as number) || b.reviewCount - a.reviewCount)
    .slice(0, PLACES)
    .map((place) => ({ slug: place.slug, name: place.name[locale], country: place.country[locale], countryCode: place.countryCode, tours: place.tourCount, from: place.fromPriceCents, bestMonths: place.bestMonths, fit: counts.get(place.id) as number }))

  // Only reviews of trips in this style, and on pages that are about one kind of traveler, theirs first. Each stays in the language it was written in.
  const tourIds = new Map(inStyle.map((tour) => [tour.id, tour]))
  const own = reviews.items.filter((review) => tourIds.has(review.tourId) && review.rating >= 4)
  const preferred = editorial.reviewers ?? []
  const score = (review: (typeof own)[number]) => (review.language === locale ? 4 : 0) + (preferred.includes(review.travelerType as never) ? 2 : 0) + (review.bookingId ? 1 : 0)
  const seen = new Set<string>()
  const wall = [...own]
    .sort((a, b) => score(b) - score(a) || b.helpful - a.helpful)
    .filter((review) => {
      // One per tour until each has had a turn, so a page isn't six people on the same trip.
      const key = `${review.tourId}`
      if (seen.has(key) && seen.size < inStyle.length) return false
      seen.add(key)
      return true
    })
    .slice(0, WALL)

  const position = styles.findIndex((item) => item.slug === slug)
  const next = [1, 2, 3].map((step) => styles[(position + step) % styles.length]).flatMap((item) => (item ? [{ slug: item.slug, name: item.name[locale], photoId: item.photoId }] : []))

  return {
    slug: detail.style.slug,
    name: detail.style.name[locale],
    tagline: detail.style.tagline[locale],
    description: detail.style.description[locale],
    photoId: detail.style.photoId,
    alt: photoAlt(detail.style.photoId, locale),
    lede: editorial.lede[locale],
    expect: editorial.expect.map((item) => ({ title: item.title[locale], body: item.body[locale] })),
    day: editorial.day.map((item) => ({ when: item.when[locale], what: item.what[locale] })),
    forYou: editorial.forYou.map((item) => item[locale]),
    notForYou: editorial.notForYou.map((item) => item[locale]),
    moduleTitle: editorial.moduleTitle[locale],
    moduleLead: editorial.moduleLead[locale],
    module: evidence,
    tours: ranked.slice(0, CURATED).map((tour) => toTourCardData(tour, locale, { newest })),
    tourCount: inStyle.length,
    places,
    reviews: wall.map((review) => {
      const tour = tourIds.get(review.tourId) as (typeof inStyle)[number]
      return { id: review.id, author: publicAuthor(review, locale).name, seed: publicAuthor(review, locale).seed, country: review.authorCountry, language: review.language, rating: review.rating, body: review.body, place: (tour.destinationNames[0] as { en: string; fa: string })[locale], verified: review.bookingId !== null, createdAt: review.createdAt, photo: review.photoIds[0] ?? null }
    }),
    reviewCount: own.length,
    faqs: editorial.faqs.map((item) => ({ q: item.q[locale], a: item.a[locale] })),
    next,
  }
})

type Card = Awaited<ReturnType<typeof toursApi.cards>>[number]

async function buildModule(kind: StyleModule, tours: readonly Card[], locale: Locale, today: string): Promise<StyleModuleData> {
  const name = (tour: Card) => tour.title[locale]
  switch (kind) {
    case "ladder":
      return { kind, rows: [...tours].sort((a, b) => a.activityLevel - b.activityLevel || a.durationDays - b.durationDays).map((tour) => ({ slug: tour.slug, title: name(tour), level: tour.activityLevel, days: tour.durationDays, from: tour.fromPriceCents })) }
    case "guides": {
      const guides = await partnersApi.guides()
      return { kind, rows: guides.filter((guide) => guide.skills.includes("history") || guide.skills.includes("food")).sort((a, b) => b.yearsOfExperience - a.yearsOfExperience).slice(0, 6).map((guide) => ({ id: guide.id, name: guide.name[locale], bio: guide.bio[locale], seed: guide.avatarSeed, languages: guide.languages, years: guide.yearsOfExperience })) }
    }
    case "seasons": {
      const destinations = await destinationsApi.cards()
      const ids = new Set(tours.flatMap((tour) => tour.destinationIds))
      return { kind, rows: destinations.filter((place) => ids.has(place.id)).map((place) => ({ slug: place.slug, name: place.name[locale], months: place.bestMonths })) }
    }
    case "runs":
      return { kind, rows: tours.map((tour) => ({ slug: tour.slug, name: name(tour), months: tour.seasonMonths })) }
    case "for-two": {
      const rows = await Promise.all(
        tours.map(async (tour) => {
          const departures = await departuresApi.forTour(tour.id)
          const open = departures.find((view) => view.seatsLeft >= 2)
          if (!open) return []
          const price = priceBooking({ departure: { startDate: open.startDate, priceCents: open.priceCents, salePriceCents: open.salePriceCents }, today, singleSupplementCents: 0, adults: 2, children: 0, infants: 0, singleRooms: singleRoomsFor(2, 1), extras: [], coupon: null })
          return [{ slug: tour.slug, title: name(tour), days: tour.durationDays, total: price.totalCents, date: open.startDate }]
        }),
      )
      return { kind, rows: rows.flat().sort((a, b) => a.total - b.total) }
    }
    case "ages":
      return { kind, rows: [...tours].sort((a, b) => a.ageMin - b.ageMin || a.activityLevel - b.activityLevel).map((tour) => ({ slug: tour.slug, title: name(tour), age: tour.ageMin, level: tour.activityLevel, days: tour.durationDays })) }
    case "rest":
    case "rooms": {
      const stays = await extrasApi.stays()
      const places = new Set(tours.flatMap((tour) => tour.destinationIds))
      const destinations = await destinationsApi.cards()
      const fits = kind === "rest" ? (stay: (typeof stays)[number]) => stay.amenities.includes("spa") || stay.amenities.includes("hot_spring") : (stay: (typeof stays)[number]) => stay.stars >= 4
      const chosen = stays
        .filter((stay) => places.has(stay.destinationId) && fits(stay))
        .sort((a, b) => b.stars - a.stars)
        .slice(0, 4)
      return { kind, rows: chosen.map((stay) => ({ id: stay.id, name: stay.name[locale], type: stay.type, stars: stay.stars, summary: stay.summary[locale], place: destinations.find((place) => place.id === stay.destinationId)?.name[locale] ?? "", photoId: stay.photoIds[0] as string, alt: photoAlt(stay.photoIds[0] as string, locale) })) }
    }
  }
}
