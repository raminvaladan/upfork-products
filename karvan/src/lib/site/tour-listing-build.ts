import { diffDays } from "@/lib/clock"
import { departuresApi, toursApi } from "@/lib/api/catalog"
import type { Locale } from "@/lib/i18n/locales"
import type { LocalizedText } from "@/lib/schemas/common"
import { newestCodes, toTourCardData } from "@/lib/site/tour-card-data"
import type { ListingData, ListingTour } from "@/lib/site/tour-listing"
import { filterTours, type TourCard } from "@/lib/tour-cards"

/** Every tour as /tours needs it, for one language and day. No `server-only`, so a unit test can check it against the book; a page takes it through `tour-listing.server.ts`. */
export async function buildListing(locale: Locale, day: string): Promise<ListingData> {
  const cards = await toursApi.cards()
  const other: Locale = locale === "fa" ? "en" : "fa"
  const newest = newestCodes(cards)
  const rank = new Map(filterTours(cards, { sort: "recommended" }).map((card, index) => [card.id, index]))
  const popular = new Map(filterTours(cards, { sort: "popular" }).map((card, index) => [card.id, index]))
  const toRow = async (card: TourCard): Promise<ListingTour> => {
    const departures = await departuresApi.forTour(card.id)
    return {
      ...toTourCardData(card, locale, { newest, summary: true }),
      code: card.code,
      alt: [
        card.title[other],
        ...card.destinationNames.map((name: LocalizedText) => name[other]),
        ...card.destinationNames.slice(1).map((name: LocalizedText) => name[locale]),
      ].join(" "),
      dest: card.destinationIds.map((id) => id.replace(/^dst-/, "")),
      regions: card.regions,
      styles: card.styles,
      level: card.activityLevel,
      stay: card.accommodation,
      langs: card.guideLanguages,
      flights: card.includesFlights,
      meals: card.mealsIncluded > 0,
      guide: card.includesGuide,
      instant: card.instantConfirmation,
      rank: rank.get(card.id) as number,
      popular: popular.get(card.id) as number,
      lat: card.coords.lat,
      lng: card.coords.lng,
      deps: departures
        .filter((departure) => departure.seatsLeft > 0)
        .map((departure) => diffDays(day, departure.startDate)),
    }
  }
  const tours = await Promise.all(cards.map(toRow))
  const prices = tours.map((tour) => tour.from / 100)
  const days = tours.map((tour) => tour.days)
  return {
    tours,
    day,
    price: { min: Math.floor(Math.min(...prices) / 50) * 50, max: Math.ceil(Math.max(...prices) / 50) * 50 },
    days: { min: Math.min(...days), max: Math.max(...days) },
    langs: [...new Set(tours.flatMap((tour) => tour.langs))].sort(),
  }
}
