import "server-only"

import { reviewsApi } from "@/lib/api/bookings"
import { destinationsApi, departuresApi, toursApi } from "@/lib/api/catalog"
import { contentApi, marketingApi } from "@/lib/api/operations"
import { customersApi, DEMO_TRAVELER_ID, partnersApi } from "@/lib/api/people"
import { photoAlt } from "@/lib/api/photos.server"
import { addDays, demoToday, diffDays } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import type { TicketCouponData } from "@/components/site/cards/ticket-coupon"
import type { TourCard } from "@/lib/tour-cards"

import { newestCodes, toTourCardData, type TourCardData } from "./tour-card-data"

/**
 * Everything the home page shows from the book, for one language, once, on the server (§8.1). Nothing is typed: the rating agrees with the footer because it's the same reviews. A section
 * takes only what it draws, since every prop that reaches a client component lands in the document. Measured in docs/PROGRESS.md, P4a.
 */

/**
 * The hero's five, opening on hero-1 (Ramin's call, 2026-11-03). hero-5 is the spare: soft, and a mast in frame (B12). Isfahan is the bridge at night, not hero-4: with the console over the lit arcades, what was left of hero-4 at
 * the top of the box was the scaffolding on the dome, large and in the middle (docs/PROGRESS.md, P4a). Change it here.
 */
const HERO_SLIDES = [
  { id: "hero-1", place: "cappadocia" },
  { id: "hero-2", place: "santorini" },
  { id: "hero-3", place: "machu-picchu" },
  { id: "dest-isfahan-landmark", place: "isfahan" },
  { id: "hero-6", place: "maasai-mara" },
] as const

const SIGNATURE = { slug: "persian-heartland", photoId: "dest-shiraz-cover" }
const RAIL_LENGTH = 8
const LAST_MINUTE_DAYS = 21
const EARLY_BIRD_DAYS = 120
const WEEKEND_DAYS = 5
const WALL_SIZE = 12
const WALL_OWN_LANGUAGE = 10
const FAQ_TOPICS_ON_HOME = ["booking", "payments", "visas", "changes", "travel"] as const
const FAQ_PER_TOPIC = 4

export type DealTile = { id: "lastMinute" | "earlyBird" | "weekend" | "honeymoon"; photoId: string; alt: string; count: number; discount: number; from: number; endsOn: string; href: string }

function tile(id: DealTile["id"], photoId: string, cards: readonly TourCard[], href: string, locale: Locale): DealTile | null {
  const inside = cards.filter((card) => card.wasPriceCents !== null && card.nextDeparture !== null)
  const cheapest = [...inside].sort((a, b) => a.fromPriceCents - b.fromPriceCents)[0]
  if (!cheapest) return null
  return {
    id,
    photoId,
    alt: photoAlt(photoId, locale),
    count: inside.length,
    // The seal belongs with the price beside it: the same tour's saving. The best of each set is 20% in all four, which reads as made up.
    discount: Math.round((1 - cheapest.fromPriceCents / (cheapest.wasPriceCents as number)) * 100),
    from: cheapest.fromPriceCents,
    // A sale price belongs to a departure, so the offer ends when that departure leaves. The soonest is what the chip counts down to.
    endsOn: inside.map((card) => card.nextDeparture as string).sort()[0] as string,
    href,
  }
}

export async function getHomeData(locale: Locale) {
  const today = demoToday()
  const [cards, deals, trending, lastMinute, destinations, coupons, summary, journal, faqs, staff, wall, sara] = await Promise.all([
    toursApi.cards(),
    toursApi.deals(),
    toursApi.trending(RAIL_LENGTH),
    toursApi.lastMinute(RAIL_LENGTH),
    destinationsApi.cards(),
    marketingApi.featuredCoupons(),
    reviewsApi.summary(),
    contentApi.journal(),
    contentApi.faqs(),
    partnersApi.staff(),
    reviewsApi.list({ filter: { status: "published" }, sort: { by: "helpful", direction: "desc" }, pageSize: 0 }),
    departuresApi.byId("dep_03_sara"),
  ])
  const placeNames = new Map(destinations.map((place) => [place.slug, place.name[locale]]))
  const newest = newestCodes(cards)
  const card = (tour: TourCard) => toTourCardData(tour, locale, { newest })

  // ---- Rails: four lists of ids over one set of cards, so a tab switches with no fetch and a tour in two tabs is in the document once.
  const lists = {
    trending: trending,
    bestSellers: cards.filter((tour) => tour.bestSeller).sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount),
    newest: [...cards].sort((a, b) => b.code - a.code).slice(0, RAIL_LENGTH),
    lastMinute: lastMinute.map((entry) => entry.tour),
  }
  const railTours: Record<string, TourCardData> = {}
  for (const list of Object.values(lists)) for (const tour of list) railTours[tour.id] ??= card(tour)

  // ---- Deals.
  const soon = addDays(today, LAST_MINUTE_DAYS)
  const far = addDays(today, EARLY_BIRD_DAYS)
  const dealTiles = [
    tile("earlyBird", "deal-5", deals.filter((tour) => (tour.nextDeparture ?? "") >= far), "/deals?kind=early-bird", locale),
    tile("lastMinute", "deal-1", deals.filter((tour) => (tour.nextDeparture ?? "9") <= soon), "/deals?kind=last-minute", locale),
    tile("honeymoon", "deal-2", deals.filter((tour) => tour.styles.includes("honeymoon")), "/deals?kind=honeymoon", locale),
    tile("weekend", "deal-4", deals.filter((tour) => tour.durationDays <= WEEKEND_DAYS), "/deals?kind=weekend", locale),
  ].filter((item) => item !== null)
  const lastMinuteCount = cards.filter((tour) => tour.nextDeparture !== null && tour.nextDeparture <= soon).length

  // ---- Numbers.
  const [travelers, guides] = await Promise.all([customersApi.travelersCarried(), partnersApi.guides()])

  // ---- The signature: chosen for the picture it gets to show at full bleed, then whichever signature has seats if that one ever doesn't.
  const featured = (cards.find((tour) => tour.slug === SIGNATURE.slug && tour.nextDeparture !== null) ?? [...cards].filter((tour) => tour.signature && tour.nextDeparture !== null).sort((a, b) => b.reviewCount - a.reviewCount)[0]) as TourCard
  const signaturePhoto = featured.photoIds.includes(SIGNATURE.photoId) ? SIGNATURE.photoId : (featured.photoIds[0] as string)
  const detail = await toursApi.detail(featured.slug)
  const days = detail?.body.itinerary ?? []
  const picked = [days[0], days[Math.round(days.length / 3)], days[Math.round((days.length * 2) / 3)], days.at(-1)].filter((day) => day !== undefined)

  // ---- Reviews: mostly in the page's language, a few in the other, each in the language it was written in and marked so (§8.3).
  const tourById = new Map(cards.map((tour) => [tour.id, tour]))
  const liked = wall.items.filter((review) => review.rating >= 4 && tourById.get(review.tourId)?.kind === "flagship")
  const own = liked.filter((review) => review.language === locale)
  const other = liked.filter((review) => review.language !== locale)
  const seen = new Set<string>()
  const spread = (list: typeof liked, limit: number, withPhotos: number) => {
    const out: typeof liked = []
    // The photo reviews first, then whatever is most helpful. One per tour until each has had a turn, so a filter chip always has something.
    for (const review of [...list.filter((item) => item.photoIds.length > 0).slice(0, withPhotos), ...list]) {
      if (out.length >= limit) break
      const key = `${review.tourId}-${out.filter((item) => item.tourId === review.tourId).length}`
      if (out.includes(review) || (seen.has(key) && out.length < limit - 2)) continue
      seen.add(key)
      out.push(review)
    }
    return out
  }
  // Two without a picture, then one with, so the wall isn't all pictures on top. Reviews in the other language come in later, never first: the page opens in its own language.
  const ownPicked = spread(own, WALL_OWN_LANGUAGE, 5)
  const plain = ownPicked.filter((review) => review.photoIds.length === 0)
  const pictured = ownPicked.filter((review) => review.photoIds.length > 0)
  const reviews: typeof liked = []
  while (plain.length > 0 || pictured.length > 0) reviews.push(...plain.splice(0, 2), ...pictured.splice(0, 1))
  for (const [index, review] of spread(other, WALL_SIZE - WALL_OWN_LANGUAGE, 1).entries()) reviews.splice(Math.min(reviews.length, 4 + index * 4), 0, review)
  let pictures = 0
  const wallCards = reviews.map((review) => {
    const tour = tourById.get(review.tourId) as TourCard
    return {
      id: review.id,
      author: review.authorName,
      avatarSeed: review.customerId ?? review.authorName,
      country: review.authorCountry,
      language: review.language,
      rating: review.rating,
      body: review.body,
      verified: review.bookingId !== null,
      createdAt: review.createdAt,
      photos: review.photoIds.slice(0, 3),
      // Every other review with three photographs is told as a story: the book has photographs and no video files (DECISIONS P4a.6).
      story: review.photoIds.length >= 3 && pictures++ % 2 === 0,
      place: (tour.destinationNames[0] as { en: string; fa: string })[locale],
      placeSlug: tour.destinationIds[0]?.replace(/^dst-/, "") ?? "",
      tourTitle: tour.title[locale],
    }
  })
  const wallPlaces = [...new Map(wallCards.map((item) => [item.placeSlug, item.place])).entries()]
    .map(([slug, name]) => ({ slug, name, count: wallCards.filter((item) => item.placeSlug === slug).length }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)

  // ---- FAQ.
  const faqGroups = FAQ_TOPICS_ON_HOME.map((topic) => ({
    topic,
    items: faqs
      .filter((faq) => faq.topic === topic)
      .sort((a, b) => a.order - b.order)
      .slice(0, FAQ_PER_TOPIC)
      .map((faq) => ({ id: faq.id, question: faq.question[locale], answer: faq.answer[locale] })),
  }))

  // ---- Journal.
  const people = new Map(staff.map((person) => [person.id, person]))
  const stories = journal.slice(0, 4).map((post) => {
    const author = people.get(post.authorId)
    return {
      slug: post.slug,
      category: post.category,
      title: post.title[locale],
      excerpt: post.excerpt[locale],
      photoId: post.coverPhotoId,
      alt: photoAlt(post.coverPhotoId, locale),
      minutes: post.readMinutes,
      author: author?.name[locale] ?? "",
      avatarSeed: author?.avatarSeed ?? post.authorId,
      publishedOn: post.publishedOn,
    }
  })

  // ---- The app's screens show a real trip: Sara's, always 23 days out (§11).
  const saraTour = sara ? await toursApi.byId(sara.tourId) : null
  const saraBody = saraTour ? await toursApi.body(saraTour.id) : null
  const traveler = await customersApi.detail(DEMO_TRAVELER_ID)

  return {
    today,
    hero: HERO_SLIDES.map((slide) => ({ id: slide.id, alt: photoAlt(slide.id, locale), label: placeNames.get(slide.place) ?? slide.place })),
    discovery: {
      under1000: cards.filter((tour) => tour.fromPriceCents < 100_000).length,
      lastMinute: lastMinuteCount,
      smallGroup: cards.filter((tour) => tour.groupType === "small_group").length,
    },
    dealTiles,
    bestMonths: Object.fromEntries(destinations.map((place) => [place.slug, place.bestMonths])),
    rail: {
      tours: railTours,
      tabs: {
        trending: lists.trending.map((tour) => tour.id),
        bestSellers: lists.bestSellers.slice(0, RAIL_LENGTH).map((tour) => tour.id),
        newest: lists.newest.map((tour) => tour.id),
        lastMinute: lists.lastMinute.map((tour) => tour.id),
      },
    },
    why: { travelers, guides: guides.length, rating: summary.average, reviews: summary.count, countries: new Set(destinations.map((place) => place.countryCode)).size },
    sample: toTourCardData(featured, locale),
    signature: {
      slug: featured.slug,
      title: featured.title[locale],
      summary: featured.summary[locale],
      photoId: signaturePhoto,
      alt: photoAlt(signaturePhoto, locale),
      place: (featured.destinationNames[0] as { en: string; fa: string })[locale],
      days: featured.durationDays,
      from: featured.fromPriceCents,
      was: featured.wasPriceCents,
      next: featured.nextDeparture as string,
      seats: featured.nextSeatsLeft,
      rating: featured.rating,
      reviews: featured.reviewCount,
      highlights: picked.map((day) => ({ day: day.day, title: day.title[locale] })),
    },
    coupons: coupons.map((coupon): TicketCouponData => ({ code: coupon.code, kind: coupon.kind, value: coupon.value, minSpend: coupon.minSpendCents, endsAt: coupon.endsAt, firstBookingOnly: coupon.firstBookingOnly })),
    reviews: { summary: { average: summary.average, count: summary.count, distribution: summary.distribution }, cards: wallCards, places: wallPlaces },
    stories,
    faq: faqGroups,
    app: {
      traveler: traveler?.customer.name[locale].split(" ")[0] ?? "",
      trip: saraTour?.title[locale] ?? featured.title[locale],
      place: saraTour ? (destinations.find((place) => place.id === saraTour.destinationIds[0])?.name[locale] ?? "") : "",
      daysOut: sara ? diffDays(today, sara.startDate) : 0,
      start: sara?.startDate ?? today,
      photoId: saraTour?.photoIds[0] ?? (featured.photoIds[0] as string),
      days: (saraBody?.itinerary ?? []).slice(0, 4).map((day) => ({ day: day.day, title: day.title[locale] })),
    },
  }
}

export type HomeData = Awaited<ReturnType<typeof getHomeData>>
