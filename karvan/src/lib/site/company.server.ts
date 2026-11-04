import "server-only"

import { reviewsApi } from "@/lib/api/bookings"
import { destinationsApi, toursApi } from "@/lib/api/catalog"
import { customersApi, partnersApi } from "@/lib/api/people"
import { aboutContent } from "@/lib/content/about"
import { partnerContent } from "@/lib/content/partners"
import type { PartnerTierId } from "@/lib/content/types"
import { yearOf, demoToday } from "@/lib/clock"
import { siteConfig } from "@/config/site"
import { intlTag, type Locale } from "@/lib/i18n/locales"

/** About's and partners' numbers, from the book and never typed: the same services the home's stats and the footer's rating read, so the four can't disagree. */

const languageNames = (locale: Locale) => {
  const names = new Intl.DisplayNames([intlTag(locale)], { type: "language" })
  return (code: string) => names.of(code) ?? code
}

export async function getCompanyNumbers() {
  const [travelers, guides, summary, destinations] = await Promise.all([customersApi.travelersCarried(), partnersApi.guides(), reviewsApi.summary(), destinationsApi.cards()])
  return {
    travelers,
    guides: guides.length,
    rating: summary.average,
    reviews: summary.count,
    destinations: destinations.length,
    countries: new Set(destinations.map((place) => place.countryCode)).size,
  }
}

export async function getAboutData(locale: Locale) {
  const [numbers, staff, tours, guides, suppliers, destinations] = await Promise.all([getCompanyNumbers(), partnersApi.staff(), toursApi.coreList(), partnersApi.guides(), partnersApi.suppliers(), destinationsApi.cards()])
  const language = languageNames(locale)
  const thisYear = yearOf(demoToday())

  // The designers are whoever the book says designs tours, in the order of how many they design.
  const designers = Object.keys(aboutContent.designerNotes).flatMap((id) => {
    const person = staff.find((item) => item.id === id)
    if (!person) return []
    const own = tours.filter((tour) => tour.designerId === id)
    const count = new Map<string, number>()
    for (const tour of own) for (const place of tour.destinationIds) count.set(place, (count.get(place) ?? 0) + 1)
    const places = [...count.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .flatMap(([placeId]) => destinations.filter((item) => item.id === placeId).map((item) => item.name[locale]))
    return [
      {
        id,
        name: person.name[locale],
        title: person.title[locale],
        seed: person.avatarSeed,
        note: (aboutContent.designerNotes[id] as { en: string; fa: string })[locale],
        languages: person.languages.map(language),
        places,
        tours: own.length,
      },
    ]
  })

  // Every place where the company has someone it pays directly: the book's suppliers and guides, counted per place.
  const partners = destinations
    .map((place) => ({
      id: place.id,
      name: place.name[locale],
      country: place.country[locale],
      lat: place.coords.lat,
      lng: place.coords.lng,
      suppliers: suppliers.filter((item) => item.destinationId === place.id).map((item) => item.name[locale]),
      guides: guides.filter((item) => item.destinationIds.includes(place.id)).map((item) => item.name[locale]),
    }))
    .filter((place) => place.suppliers.length > 0 || place.guides.length > 0)

  return { numbers, thisYear, designers, partners, founded: thisYear - siteConfig.company.foundedYearsAgo }
}

/**
 * The partners table's commission row: the range the book's own agents are on, per tier, so the public number and the console's can't drift. A tier no agent is on says so with `null` rather than inventing one.
 */
export async function getPartnerTiers(locale: Locale) {
  const agents = await partnersApi.agents()
  return partnerContent.tiers.map((tier) => {
    const own = agents.filter((agent) => agent.tier === (tier.id as PartnerTierId)).map((agent) => agent.commissionPct)
    return {
      id: tier.id,
      name: tier.name[locale],
      reach: tier.reach[locale],
      commission: own.length > 0 ? { low: Math.min(...own), high: Math.max(...own) } : null,
      cells: tier.cells.map((cell) => (typeof cell === "boolean" ? cell : cell[locale])),
    }
  })
}
