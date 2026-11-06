import "server-only"

import { departuresApi, destinationsApi, stylesApi, toursApi } from "@/lib/api/catalog"
import { contentApi, marketingApi } from "@/lib/api/operations"
import { accountApi, customersApi, DEMO_ADMIN_ID, DEMO_TRAVELER_ID, partnersApi } from "@/lib/api/people"
import { addDays, demoToday } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import { tourFacets, type TourCard } from "@/lib/tour-cards"

import type { BudgetBucket, GroupBucket, LengthBucket, ShellData, ShellTour, TourIndex } from "./shell-data"

const LENGTHS: Omit<LengthBucket, "count" | "photoId">[] = [
  { id: "weekend", min: 1, max: 2 },
  { id: "week", min: 3, max: 9 },
  { id: "long", min: 10, max: 99 },
]
const BUDGETS: Omit<BudgetBucket, "count">[] = [
  { id: "under1500", min: 0, max: 150_000 },
  { id: "to3000", min: 150_000, max: 300_000 },
  { id: "to6000", min: 300_000, max: 600_000 },
  { id: "over6000", min: 600_000, max: 100_000_000 },
]
const GROUPS: GroupBucket["id"][] = ["small_group", "private", "family"]

function shellTour(card: TourCard, locale: Locale): ShellTour {
  return {
    slug: card.slug,
    title: card.title[locale],
    days: card.durationDays,
    from: card.fromPriceCents,
    was: card.wasPriceCents,
    rating: card.rating,
    reviews: card.reviewCount,
    photoId: card.photoIds[0] as string,
    place: (card.destinationNames[0] as { en: string; fa: string })[locale],
    next: card.nextDeparture,
    seats: card.nextSeatsLeft,
  }
}

const best = (cards: readonly TourCard[]) => [...cards].sort((a, b) => Number(b.signature) - Number(a.signature) || b.reviewCount - a.reviewCount)[0] as TourCard

/** Everything the header, the mega menus, the footer and the console read. Pure data, computed from the same services as the pages. */
export async function getShellData(locale: Locale): Promise<ShellData> {
  const [cards, destinations, regions, styles, lastMinute, banners] = await Promise.all([
    toursApi.cards(),
    destinationsApi.cards(),
    destinationsApi.regions(),
    stylesApi.list(),
    toursApi.lastMinute(4),
    marketingApi.banners(),
  ])
  const [traveler, rewards, staff] = await Promise.all([customersApi.detail(DEMO_TRAVELER_ID), accountApi.rewards(), partnersApi.staff()])
  const admin = staff.find((person) => person.id === DEMO_ADMIN_ID)
  const tier = rewards.tiers.find((item) => item.id === rewards.tier)
  const today = demoToday()
  const facets = tourFacets(cards)
  const reviews = cards.reduce((sum, card) => sum + card.reviewCount, 0)
  const weighted = cards.reduce((sum, card) => sum + card.rating * card.reviewCount, 0)

  // One digit per day for a year: what the date picker's dots read. A year of departures costs 365 characters, not the book.
  const starts = new Map<string, number>()
  const perTour = await Promise.all(cards.map((card) => departuresApi.forTour(card.id)))
  for (const view of perTour.flat()) {
    if (view.seatsLeft > 0 && !view.cancelled) starts.set(view.startDate, (starts.get(view.startDate) ?? 0) + 1)
  }
  let availability = ""
  for (let day = 0; day < 365; day++) {
    const count = starts.get(addDays(today, day)) ?? 0
    availability += count === 0 ? "0" : count === 1 ? "1" : count < 4 ? "2" : "3"
  }

  return {
    regions: regions.map((region) => ({ id: region.id, name: region.name[locale] })),
    destinations: destinations.map((card) => ({
      slug: card.slug,
      name: card.name[locale],
      country: card.country[locale],
      countryCode: card.countryCode,
      region: card.region,
      from: card.fromPriceCents,
      tours: card.tourCount,
      // A tenth of a degree is 11 km: more than a 240 px map can show, and half the characters.
      lat: Math.round(card.coords.lat * 10) / 10,
      lng: Math.round(card.coords.lng * 10) / 10,
    })),
    trending: [...destinations]
      .sort((a, b) => b.reviewCount - a.reviewCount)
      .slice(0, 5)
      .map((card) => card.slug),
    styles: styles.map((style) => ({
      slug: style.slug,
      name: style.name[locale],
      tagline: style.tagline[locale],
      tours: facets.styles[style.slug] ?? 0,
      photoId: style.photoId,
    })),
    tours: {
      total: cards.length,
      byLength: LENGTHS.map((bucket) => {
        const inside = cards.filter((card) => card.durationDays >= bucket.min && card.durationDays <= bucket.max)
        return { ...bucket, count: inside.length, photoId: best(inside).photoIds[0] as string }
      }),
      byBudget: BUDGETS.map((bucket) => ({ ...bucket, count: cards.filter((card) => card.fromPriceCents >= bucket.min && card.fromPriceCents < bucket.max).length })),
      byGroup: GROUPS.map((id) => ({ id, count: facets.groupTypes[id] ?? 0 })),
      featured: shellTour(best(cards), locale),
      lastMinute: lastMinute.map((entry) => ({ ...shellTour(entry.tour, locale), next: entry.departure.startDate, seats: entry.departure.seatsLeft })),
    },
    search: { histogram: facets.price.histogram.map((bucket) => bucket.count), min: facets.price.min, max: facets.price.max, availability, from: today },
    totals: {
      tours: cards.length,
      destinations: destinations.length,
      countries: new Set(destinations.map((card) => card.countryCode)).size,
      reviews,
      rating: reviews === 0 ? 0 : Math.round((weighted / reviews) * 10) / 10,
    },
    announcements: banners
      .filter((banner) => banner.active && banner.startsAt <= today && banner.endsAt >= today)
      .map((banner) => ({ id: banner.id, text: banner.text[locale], href: banner.href, endsAt: banner.endsAt })),
    people: {
      traveler: { name: traveler?.customer.name[locale] ?? "", seed: traveler?.customer.avatarSeed ?? "traveler", tier: tier?.name[locale] ?? "" },
      admin: { name: admin?.name[locale] ?? "", seed: admin?.avatarSeed ?? "admin" },
    },
  }
}

/** The on-intent index behind `/api/shell/<locale>/index`: the palette and the wishlist need names and prices, not the book (DECISIONS P3.2). */
export async function getTourIndex(locale: Locale): Promise<TourIndex> {
  const other: Locale = locale === "fa" ? "en" : "fa"
  const [cards, help, journal] = await Promise.all([toursApi.cards(), contentApi.help(), contentApi.journal()])
  return {
    tours: cards.map((card) => ({
      id: card.id,
      slug: card.slug,
      title: card.title[locale],
      alt: card.title[other],
      place: (card.destinationNames[0] as { en: string; fa: string })[locale],
      days: card.durationDays,
      from: card.fromPriceCents,
      was: card.wasPriceCents,
      rating: card.rating,
      reviews: card.reviewCount,
      photoId: card.photoIds[0] as string,
      styles: card.styles,
      level: card.activityLevel,
    })),
    help: help.articles.map((article) => ({ category: article.category, slug: article.slug, title: article.title[locale] })),
    journal: journal.map((post) => ({ slug: post.slug, title: post.title[locale] })),
  }
}
