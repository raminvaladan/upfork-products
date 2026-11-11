import "server-only"

import { getTranslations } from "next-intl/server"
import { cache } from "react"

import { toursApi } from "@/lib/api/catalog"
import { photoAlt, photoCredit } from "@/lib/api/photos.server"
import { formatDays, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { ItineraryPdfStrings } from "@/lib/pdf/itinerary"
import type { CompareTour } from "@/lib/site/compare"
import { FIRST_REVIEWS, loadTourPage, reviewChips, reviewsOf } from "@/lib/site/tour-page-data"
import type { PhotoExtra, TourPageData } from "@/lib/site/tour-page"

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
  data: Pick<TourPageData, "slug" | "title" | "summary"> & { coverPhotoId: string; facts: { label: string; value: string }[]; days: TourPageData["itinerary"]; inclusions: string[]; exclusions: string[]; freeCancellation: boolean; depositPct: number }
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
      depositPct: page.booking.rules.depositPct,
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

const serverPhotos = { alt: photoAlt }

export const getTourPage = cache(async (slug: string, locale: Locale): Promise<TourPageData | null> => loadTourPage(await toursApi.detail(slug), locale, serverPhotos))

export { FIRST_REVIEWS, reviewChips }
