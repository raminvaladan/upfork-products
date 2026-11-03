import "server-only"

import { cache } from "react"

import { reviewsApi } from "@/lib/api/bookings"
import { toursApi } from "@/lib/api/catalog"
import { photoAlt, photoCredit, resolvePhotoServer } from "@/lib/api/photos.server"
import { partnersApi } from "@/lib/api/people"
import { dayOfInstant, demoToday } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import type { Review } from "@/lib/schemas/commerce"
import { newestCodes, toTourCardData } from "@/lib/site/tour-card-data"
import type { PhotoExtra, ReviewCard, ReviewChip, StayCard, TourDay, TourPageData } from "@/lib/site/tour-page"

const FIRST_REVIEWS = 4

/** What the reviews talk about, in both languages. Counting words is all this is, and the page says so: a chip is never more than "n reviews mention the guide". */
const TOPICS: { id: string; words: RegExp }[] = [
  { id: "guide", words: /\bguide|\bguiding|راهنما|لیدر/i },
  { id: "food", words: /\bfood|\bmeal|\bdinner|\bbreakfast|\blunch|\bdish|غذا|ناهار|شام|صبحانه/i },
  { id: "stays", words: /\bhotel|\broom|\bstay|\blodge|\bcamp|\briad|هتل|اتاق|اقامت|اقامتگاه/i },
  { id: "pace", words: /\bpace|\bunhurried|\brushed|\bslow|ریتم|عجله|آرام/i },
  { id: "group", words: /\bgroup|\bfellow|\bcompan|گروه|همسفر/i },
  { id: "value", words: /\bvalue|\bprice|\bworth|\bmoney|قیمت|ارزش|هزینه/i },
  { id: "planning", words: /\bplanned|\borganis|\borganiz|\bsmooth|\blogistic|برنامه|هماهنگ/i },
  { id: "views", words: /\bview|\bsunrise|\bsunset|\blandscape|منظره|طلوع|غروب/i },
]

export function reviewChips(reviews: readonly Review[]): ReviewChip[] {
  return TOPICS.map(({ id, words }) => {
    const mentioning = reviews.filter((review) => words.test(review.body))
    const sum = mentioning.reduce((total, review) => total + review.rating, 0)
    return {
      id,
      mentions: mentioning.length,
      average: mentioning.length ? Math.round((sum / mentioning.length) * 10) / 10 : 0,
    }
  })
    .filter((chip) => chip.mentions >= 2)
    .sort((a, b) => b.mentions - a.mentions)
    .slice(0, 5)
}

const toReviewCard = (review: Review, staff: Map<string, string>): ReviewCard => ({
  id: review.id,
  author: review.authorName,
  country: review.authorCountry,
  language: review.language,
  rating: review.rating,
  type: review.travelerType,
  body: review.body,
  photos: review.photoIds,
  helpful: review.helpful,
  date: dayOfInstant(review.createdAt),
  verified: review.bookingId !== null,
  reply: review.reply ? { by: staff.get(review.reply.staffId) ?? "", body: review.reply.body } : null,
})

const ORDER = (locale: Locale) => (a: Review, b: Review) =>
  Number(b.language === locale) - Number(a.language === locale) ||
  b.helpful - a.helpful ||
  b.createdAt.localeCompare(a.createdAt)

/** Every published review, most useful first, this page's language leading. The first few are in the document and the rest in `reviewsResource`, on intent. */
async function reviewsOf(tourId: string, locale: Locale) {
  const { summary, page } = await reviewsApi.forTour(tourId, { pageSize: 0 })
  const staffList = await partnersApi.staff()
  const staff = new Map(staffList.map((person) => [person.id, person.name[locale] ?? ""]))
  const sorted = [...page.items].sort(ORDER(locale))
  const byType = { solo: 0, couple: 0, family: 0, friends: 0 }
  for (const review of sorted) byType[review.travelerType] += 1
  return { summary: { ...summary, byType }, cards: sorted.map((review) => toReviewCard(review, staff)), raw: sorted }
}

export const reviewsResource = async (slug: string, locale: Locale) => {
  const tour = await toursApi.bySlug(slug)
  return tour ? (await reviewsOf(tour.id, locale)).cards : null
}

/** Every photo's words: alt and credit, for the lightbox. The page itself carries only the first five. */
export const photosResource = async (slug: string, locale: Locale): Promise<PhotoExtra[] | null> => {
  const tour = await toursApi.bySlug(slug)
  if (!tour) return null
  return tour.photoIds.map((id) => {
    const credit = photoCredit(id)
    return { id, alt: photoAlt(id, locale), credit: credit ? `${credit.author}, ${credit.licence}` : null }
  })
}

/** One render asks twice, the metadata and the page: `cache` keeps it one computation. */
export const getTourPage = cache(async (slug: string, locale: Locale): Promise<TourPageData | null> => {
  const detail = await toursApi.detail(slug)
  if (!detail) return null
  const { tour, body, card, departures, destinations, stays, extras, designer, similar } = detail
  const day = demoToday()
  const { summary, cards: reviews, raw } = await reviewsOf(tour.id, locale)
  const cards = await toursApi.cards()
  const newest = newestCodes(cards)
  const home = destinations[0] as (typeof destinations)[number]
  const homeBody = (await toursApi.destinationBody(home.id)) as NonNullable<
    Awaited<ReturnType<typeof toursApi.destinationBody>>
  >
  const alsoBooked = await toursApi.alsoBooked(
    tour.id,
    similar.map((item) => item.id),
  )

  const stayName = (id: string | null) => (id ? (stays.find((stay) => stay.id === id)?.name[locale] ?? null) : null)
  const itinerary: TourDay[] = body.itinerary.map((item) => ({
    day: item.day,
    title: item.title[locale],
    body: item.body[locale],
    stops: item.stops.map((stop) => ({ name: stop.name[locale], lat: stop.coords.lat, lng: stop.coords.lng })),
    meals: item.meals,
    stay: stayName(item.stayId),
    photoId: item.photoId,
    extraIds: item.optionalExtraIds,
  }))

  // Consecutive nights in one place make one card, and a place you come back to makes two.
  const nightly: StayCard[] = []
  for (const item of body.itinerary) {
    if (!item.stayId) continue
    const last = nightly[nightly.length - 1]
    if (last?.id === item.stayId && last.toDay === item.day - 1) {
      last.toDay = item.day
      continue
    }
    const stay = stays.find((record) => record.id === item.stayId)
    if (!stay) continue
    nightly.push({
      id: stay.id,
      name: stay.name[locale],
      type: stay.type,
      stars: stay.stars,
      summary: stay.summary[locale],
      place: destinations.find((place) => place.id === stay.destinationId)?.name[locale] ?? "",
      rooms: stay.roomTypes.map((room) => room.name[locale]),
      amenities: stay.amenities,
      photos: stay.photoIds.slice(0, 3),
      alt: photoAlt(stay.photoIds[0] as string, locale),
      fromDay: item.day,
      toDay: item.day,
    })
  }

  return {
    day,
    booking: {
      tourId: tour.id,
      slug: tour.slug,
      title: tour.title[locale],
      ageMin: tour.ageMin,
      nights: tour.durationDays - 1,
      singleSupplement: tour.singleSupplementCents,
      freeCancellation: tour.freeCancellation,
      instant: tour.instantConfirmation,
    },
    id: tour.id,
    slug: tour.slug,
    code: tour.code,
    kind: tour.kind,
    title: tour.title[locale],
    summary: tour.summary[locale],
    place: home.name[locale],
    country: home.country[locale],
    countryCode: home.countryCode,
    places: destinations.map((place) => place.name[locale]),
    startCity: tour.startCity[locale],
    endCity: tour.endCity[locale],
    days: tour.durationDays,
    groupType: tour.groupType,
    minGroup: tour.minGroup,
    maxGroup: tour.maxGroup,
    ageMin: tour.ageMin,
    level: tour.activityLevel,
    accommodation: tour.accommodation,
    languages: tour.guideLanguages,
    flights: tour.includesFlights,
    guide: tour.includesGuide,
    meals: tour.mealsIncluded,
    signature: tour.signature,
    bestSeller: card.bestSeller,
    styles: tour.styles,
    from: card.fromPriceCents,
    was: card.wasPriceCents,
    photos: tour.photoIds,
    coverSrc: resolvePhotoServer(tour.photoIds[0] as string).src,
    photoAlts: tour.photoIds.slice(0, 5).map((id) => photoAlt(id, locale)),
    highlights: body.highlights.map((item) => ({
      text: item.text[locale],
      photoId: item.photoId,
      alt: photoAlt(item.photoId, locale),
    })),
    designer: designer
      ? {
          name: designer.name[locale] ?? "",
          role: designer.title[locale] ?? "",
          seed: designer.avatarSeed,
          note: body.designerNote[locale],
        }
      : null,
    itinerary,
    departures: departures.map((view) => ({
      id: view.id,
      start: view.startDate,
      end: view.endDate,
      price: view.priceCents,
      sale: view.salePriceCents,
      status: view.status,
      seats: Math.max(0, view.seatsLeft),
      capacity: view.capacity,
    })),
    stays: nightly,
    inclusions: body.inclusions.map((item) => item[locale]),
    exclusions: body.exclusions.map((item) => item[locale]),
    extras: extras.map((extra) => ({
      id: extra.id,
      type: extra.type,
      name: extra.name[locale],
      description: extra.description[locale],
      price: extra.priceCents,
      unit: extra.unit,
      photoId: extra.photoId,
    })),
    summaryReviews: summary,
    reviews: reviews.slice(0, FIRST_REVIEWS),
    chips: reviewChips(raw),
    questions: body.questions.map((item) => ({ q: item.q[locale], a: item.a[locale] })),
    know: {
      visa: homeBody.visaNote[locale],
      health: body.know.health[locale],
      money: homeBody.moneyNote[locale],
      currency: home.currency,
      language: home.language[locale],
      timezone: home.timezone,
      packing: body.know.packing.map((item) => item[locale]),
      customs: body.know.customs.map((item) => item[locale]),
      connectivity: body.know.connectivity[locale],
      climate: homeBody.climate,
      climatePlace: home.name[locale],
      bestMonths: home.bestMonths,
    },
    similar: similar.slice(0, 6).map((item) => toTourCardData(item, locale, { newest })),
    alsoBooked: alsoBooked.map((item) => toTourCardData(item, locale, { newest })),
    seo: { title: body.seo.title[locale], description: body.seo.description[locale] },
  }
})
