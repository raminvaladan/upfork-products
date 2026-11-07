import "server-only"

import { getTranslations } from "next-intl/server"
import { cache } from "react"

import { reviewsApi } from "@/lib/api/bookings"
import { toursApi } from "@/lib/api/catalog"
import { photoAlt, photoCredit, resolvePhotoServer } from "@/lib/api/photos.server"
import { partnersApi } from "@/lib/api/people"
import { dayOfInstant, demoToday } from "@/lib/clock"
import { formatDays, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { publicAuthor } from "@/lib/site/review-author"
import type { ItineraryPdfStrings } from "@/lib/pdf/itinerary"
import type { CompareTour } from "@/lib/site/compare"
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

const toReviewCard = (review: Review, staff: Map<string, string>, locale: Locale): ReviewCard => ({
  id: review.id,
  author: publicAuthor(review, locale).name,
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
  return { summary: { ...summary, byType }, cards: sorted.map((review) => toReviewCard(review, staff, locale)), raw: sorted }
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

/** What `downloadItinerary` needs, as a file: /track-booking has neither the tour's page nor its strings. The three strings that take a number stay templates, for the browser to fill with its own digits. */
export type ItineraryResource = {
  data: Pick<TourPageData, "slug" | "title" | "summary"> & { coverPhotoId: string; facts: { label: string; value: string }[]; days: TourPageData["itinerary"]; inclusions: string[]; exclusions: string[]; freeCancellation: boolean }
  strings: Omit<ItineraryPdfStrings, "dayLabel" | "refundFrom" | "refundNone"> & { dayLabel: string; refundFrom: string; refundNone: string }
}

export const pdfResource = async (slug: string, locale: Locale): Promise<ItineraryResource | null> => {
  const page = await getTourPage(slug, locale)
  if (!page) return null
  const t = await getTranslations({ locale, namespace: "tour" })
  const f = await getTranslations({ locale, namespace: "tours.filters" })
  return {
    data: {
      slug: page.slug,
      title: page.title,
      summary: page.summary,
      coverPhotoId: page.photos[0] as string,
      facts: [
        { label: t("facts.duration"), value: formatDays(locale, page.days) },
        { label: t("facts.group"), value: t("facts.groupValue", { min: formatNumber(locale, page.minGroup), max: formatNumber(locale, page.maxGroup) }) },
        { label: t("facts.route"), value: `${page.startCity} – ${page.endCity}` },
        { label: t("facts.activity"), value: f(`levels.${page.level as 1}`) },
      ],
      days: page.itinerary,
      inclusions: page.inclusions,
      exclusions: page.exclusions,
      freeCancellation: page.booking.freeCancellation,
    },
    strings: {
      brandLine: t("itinerary.doc.brandLine"),
      subtitle: t("itinerary.doc.subtitle"),
      route: t("itinerary.doc.route"),
      dayByDay: t("itinerary.doc.dayByDay"),
      dayLabel: t.raw("itinerary.doc.day") as string,
      overnight: t("itinerary.doc.overnight"),
      noStay: t("itinerary.noStay"),
      meals: t("itinerary.doc.mealsLabel"),
      noMeals: t("itinerary.doc.noMeals"),
      mealNames: { breakfast: t("itinerary.meals.breakfast"), lunch: t("itinerary.meals.lunch"), dinner: t("itinerary.meals.dinner") },
      included: t("itinerary.doc.included"),
      excluded: t("itinerary.doc.excluded"),
      terms: t("itinerary.doc.terms"),
      deposit: t("itinerary.doc.deposit", { pct: "{pct}" }),
      balance: t("itinerary.doc.balance", { days: "{days}" }),
      refundFrom: t.raw("itinerary.doc.refundFrom") as string,
      refundNone: t.raw("itinerary.doc.refundNone") as string,
      contact: t("itinerary.doc.contact"),
      footer: t("itinerary.doc.footer"),
    },
  }
}

/** What a booked trip's page needs of its tour (§9.3, P6a): the days, the stays, the dates it could move to, the extras, and the facts a traveler packs by. The same public data as the tour page, on intent. */
export type TripResource = Pick<TourPageData, "id" | "slug" | "title" | "place" | "country" | "countryCode" | "startCity" | "endCity" | "days" | "ageMin" | "photos" | "itinerary" | "stays" | "departures" | "extras" | "booking"> & {
  know: Pick<TourPageData["know"], "visa" | "packing" | "climate" | "climatePlace" | "timezone" | "health">
}

export const tripResource = async (slug: string, locale: Locale): Promise<TripResource | null> => {
  const page = await getTourPage(slug, locale)
  if (!page) return null
  const { id, title, place, country, countryCode, startCity, endCity, days, ageMin, itinerary, stays, departures, extras, booking, know } = page
  return { id, slug: page.slug, title, place, country, countryCode, startCity, endCity, days, ageMin, photos: page.photos.slice(0, 4), itinerary, stays, departures, extras, booking, know: { visa: know.visa, packing: know.packing, climate: know.climate, climatePlace: know.climatePlace, timezone: know.timezone, health: know.health } }
}

/** One row of /compare. */
export const compareResource = async (slug: string, locale: Locale): Promise<CompareTour | null> => {
  const detail = await toursApi.detail(slug)
  if (!detail) return null
  const { tour, card, body, departures } = detail
  return {
    id: tour.id,
    slug: tour.slug,
    title: tour.title[locale],
    place: (card.destinationNames[0] as { en: string; fa: string })[locale],
    countryCode: card.countryCode,
    photoId: tour.photoIds[0] as string,
    alt: photoAlt(tour.photoIds[0] as string, locale),
    days: tour.durationDays,
    from: card.fromPriceCents,
    was: card.wasPriceCents,
    rating: card.rating,
    reviews: card.reviewCount,
    groupType: tour.groupType,
    minGroup: tour.minGroup,
    maxGroup: tour.maxGroup,
    ageMin: tour.ageMin,
    level: tour.activityLevel,
    stay: tour.accommodation,
    languages: tour.guideLanguages,
    flights: tour.includesFlights,
    guide: tour.includesGuide,
    meals: tour.mealsIncluded,
    instant: tour.instantConfirmation,
    freeCancellation: tour.freeCancellation,
    highlights: body.highlights.slice(0, 3).map((item) => item.text[locale]),
    departures: departures
      .filter((view) => view.seatsLeft > 0)
      .slice(0, 4)
      .map((view) => ({ id: view.id, start: view.startDate, price: view.priceCents, sale: view.salePriceCents, seats: view.seatsLeft })),
  }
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
