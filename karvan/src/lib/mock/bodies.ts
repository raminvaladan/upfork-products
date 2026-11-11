import type { GeneratedTourRow } from "@/lib/mock/content/types"
import { destinationPhotoId } from "@/lib/mock/photos"
import { byId, type Db } from "@/lib/mock/db"
import type { DestinationBody, DestinationCore, ItineraryDay, Stop, TourBody, TourCore } from "@/lib/schemas/catalog"
import { DESTINATION_PHOTO_SLOTS } from "@/lib/schemas/vocabulary"
import { generatedMeals } from "@/lib/mock/gen/catalog"

/**
 * The heavy words: itineraries and destination pages. Each region's and each flagship tour's file is its own chunk, loaded only
 * when something asks for it (DECISIONS P2a.3). The server reads them to render the pages; a browser almost never does.
 */

const REGION_BODIES = {
  iran: () => import("@/lib/mock/content/destinations/body/iran").then((m) => m.iranBodies),
  asia: () => import("@/lib/mock/content/destinations/body/asia").then((m) => m.asiaBodies),
  europe: () => import("@/lib/mock/content/destinations/body/europe").then((m) => m.europeBodies),
  mena: () => import("@/lib/mock/content/destinations/body/mena").then((m) => m.menaBodies),
  africa: () => import("@/lib/mock/content/destinations/body/africa").then((m) => m.africaBodies),
  americas: () => import("@/lib/mock/content/destinations/body/americas").then((m) => m.americasBodies),
  oceania: () => import("@/lib/mock/content/destinations/body/oceania").then((m) => m.oceaniaBodies),
} as const

const IRAN = new Set(["dst-isfahan", "dst-shiraz", "dst-yazd"])

export async function destinationBody(db: Db, destinationId: string): Promise<DestinationBody | null> {
  const destination = byId(db.destinations, destinationId)
  if (!destination) return null
  // The console's words first (P7c): in the browser that wrote them, the overlay holds the whole body.
  const edited = byId(db.destinationBodies, destinationId)
  if (edited) return edited
  const file = IRAN.has(destinationId) ? REGION_BODIES.iran : REGION_BODIES[destination.region]
  return (await file())[destinationId] ?? null
}

const FLAGSHIP_BODIES: Record<string, () => Promise<TourBody>> = {
  "tr-kyoto-autumn-colours": () => import("@/lib/mock/content/tours/body/kyoto-autumn-colours").then((m) => m.kyotoAutumnColoursBody),
  "tr-persian-heartland": () => import("@/lib/mock/content/tours/body/persian-heartland").then((m) => m.persianHeartlandBody),
  "tr-istanbul-cappadocia": () => import("@/lib/mock/content/tours/body/istanbul-cappadocia").then((m) => m.istanbulCappadociaBody),
  "tr-nile-and-pharaohs": () => import("@/lib/mock/content/tours/body/nile-and-pharaohs").then((m) => m.nileAndPharaohsBody),
  "tr-mara-and-zanzibar": () => import("@/lib/mock/content/tours/body/mara-and-zanzibar").then((m) => m.maraAndZanzibarBody),
  "tr-bali-slow-retreat": () => import("@/lib/mock/content/tours/body/bali-slow-retreat").then((m) => m.baliSlowRetreatBody),
  "tr-dubai-maldives-escape": () => import("@/lib/mock/content/tours/body/dubai-maldives-escape").then((m) => m.dubaiMaldivesEscapeBody),
  "tr-aegean-and-amalfi": () => import("@/lib/mock/content/tours/body/aegean-and-amalfi").then((m) => m.aegeanAndAmalfiBody),
  "tr-swiss-alps-family": () => import("@/lib/mock/content/tours/body/swiss-alps-family").then((m) => m.swissAlpsFamilyBody),
  "tr-iceland-ring-road": () => import("@/lib/mock/content/tours/body/iceland-ring-road").then((m) => m.icelandRingRoadBody),
  "tr-patagonia-w-trek": () => import("@/lib/mock/content/tours/body/patagonia-w-trek").then((m) => m.patagoniaWTrekBody),
  "tr-sacred-valley-machu-picchu": () => import("@/lib/mock/content/tours/body/sacred-valley-machu-picchu").then((m) => m.sacredValleyMachuPicchuBody),
}

/** A generated tour's days: real stops, each with its own hand-written sentence. Nothing is slotted into Persian grammar. */
async function generatedBody(db: Db, tour: TourCore, row: GeneratedTourRow): Promise<TourBody> {
  const { genericTourWords: words } = await import("@/lib/mock/content/tours/generated-words")
  const bodies = await Promise.all(tour.destinationIds.map((id) => destinationBody(db, id)))
  const stopInfo = new Map<string, { stop: Stop; destinationId: string }>()
  tour.destinationIds.forEach((id, index) => {
    for (const stop of bodies[index]?.stops ?? []) stopInfo.set(stop.id, { stop, destinationId: id })
  })
  const destinationOf = (id: string) => byId(db.destinations, id) as DestinationCore
  const stayIn = (id: string) => db.stays.find((stay) => stay.destinationId === id)?.id ?? null
  const slugs = tour.destinationIds.map((id) => destinationOf(id).slug)

  const stops = row.stopIds.map((id) => stopInfo.get(id)).filter((item) => item !== undefined)
  const days: ItineraryDay[] = []
  const total = tour.durationDays
  const short = total <= 2
  const first = destinationOf(tour.destinationIds[0] as string)
  const last = destinationOf(tour.destinationIds.at(-1) as string)
  const push = (day: Omit<ItineraryDay, "day" | "meals" | "optionalExtraIds">) => {
    const number = days.length + 1
    days.push({ ...day, day: number, meals: generatedMeals(number, total), optionalExtraIds: [] })
  }
  if (!short) {
    push({
      title: { en: `Arrive in ${first.name.en}`, fa: `رسیدن به ${first.name.fa}` },
      body: words.arrivalBody,
      stops: [{ name: first.name, coords: first.coords }],
      stayId: stayIn(first.id),
      photoId: destinationPhotoId(first.slug, "street"),
    })
  }
  const lastDay = short ? total : total - 1
  let cursor = 0
  let here = first.id
  while (days.length < lastDay) {
    const next = stops[cursor]
    const spare = lastDay - days.length - (stops.length - cursor)
    if (next && next.destinationId !== here && spare > 0) {
      const to = destinationOf(next.destinationId)
      push({ title: words.travelDayTitle, body: words.travelDayBody, stops: [{ name: to.name, coords: to.coords }], stayId: stayIn(to.id), photoId: destinationPhotoId(to.slug, "aerial") })
      here = next.destinationId
      continue
    }
    if (!next) {
      const place = destinationOf(here)
      push({ title: words.freeDayTitle, body: words.freeDayBody, stops: [{ name: place.name, coords: place.coords }], stayId: stayIn(place.id), photoId: destinationPhotoId(place.slug, "nature") })
      continue
    }
    here = next.destinationId
    const slug = destinationOf(here).slug
    // A day at a named sight shows the place, never its food: a plate of beans under "Uçhisar Castle" reads as a mistake, and the last day already has the food.
    const slot = (["landmark", "nature", "aerial", "street"] as const)[cursor % 4] as (typeof DESTINATION_PHOTO_SLOTS)[number]
    push({ title: next.stop.name, body: next.stop.blurb, stops: [{ name: next.stop.name, coords: next.stop.coords }], stayId: days.length + 1 === total ? null : stayIn(here), photoId: destinationPhotoId(slug, slot) })
    cursor += 1
  }
  if (!short) {
    push({
      title: { en: `Goodbye to ${last.name.en}`, fa: `خداحافظی با ${last.name.fa}` },
      body: words.departureBody,
      stops: [{ name: last.name, coords: last.coords }],
      stayId: null,
      photoId: destinationPhotoId(last.slug, "food"),
    })
  }

  const region = first.region
  const packingKey = tour.styles.includes("adventure") ? "adventure" : tour.styles.includes("beach") ? "beach" : "default"
  return {
    highlights: bodies.flatMap((body, index) =>
      (body?.highlights ?? []).slice(0, 3).map((text, position) => ({ text, photoId: destinationPhotoId(slugs[index] as string, DESTINATION_PHOTO_SLOTS[position] as (typeof DESTINATION_PHOTO_SLOTS)[number]) })),
    ),
    designerNote: row.note,
    itinerary: days,
    inclusions: [...words.inclusions.base, words.inclusions.guide, ...(tour.includesFlights ? [words.inclusions.flights] : [])],
    exclusions: words.exclusions,
    questions: words.questions,
    know: { health: words.health[region] as TourBody["know"]["health"], packing: words.packing[packingKey], customs: words.customs, connectivity: words.connectivity },
    seo: { title: tour.title, description: tour.summary },
  }
}

/** A tour's whole page: hand-written for a flagship, composed for the rest. */
export async function tourBody(db: Db, tourId: string): Promise<TourBody | null> {
  const tour = byId(db.tours, tourId)
  if (!tour) return null
  const edited = byId(db.tourBodies, tourId)
  if (edited) return edited
  const flagship = FLAGSHIP_BODIES[tourId]
  if (flagship) return flagship()
  const { generatedTours } = await import("@/lib/mock/content/tours/generated")
  const row = generatedTours.find((item) => item.code === tour.code)
  return row ? generatedBody(db, tour, row) : null
}
