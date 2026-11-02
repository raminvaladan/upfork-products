import { destinationCores } from "@/lib/mock/content/destinations/core"
import { extras } from "@/lib/mock/content/extras"
import { guideContent, supplierContent } from "@/lib/mock/content/people"
import { stays as stayContent } from "@/lib/mock/content/stays"
import { flagshipCores } from "@/lib/mock/content/tours/core"
import { generatedTours } from "@/lib/mock/content/tours/generated"
import type { GeneratedTourRow } from "@/lib/mock/content/types"
import { destinationPhotoId } from "@/lib/mock/photos"
import { createRng } from "@/lib/mock/rng"
import { roundPrice } from "@/lib/pricing"
import type { DestinationCore, Extra, Stay, TourCore } from "@/lib/schemas/catalog"
import { DESTINATION_PHOTO_SLOTS } from "@/lib/schemas/vocabulary"

/** The shop's shelves. Nothing here depends on today, so these rows are the same on every day (DECISIONS P2a.2). */

const STAY_PHOTOS: Record<Stay["type"], number> = { ryokan: 2, riad: 2, lodge: 3, camp: 2, resort: 3, cruise: 3, boutique: 4, hotel: 3, guesthouse: 2 }

/** Meals of a generated day: the same rule the tour's total counts, so the two can't disagree. */
export function generatedMeals(day: number, days: number): ("breakfast" | "lunch" | "dinner")[] {
  if (days <= 2) return day === 1 ? ["lunch"] : ["breakfast", "lunch"]
  if (day === 1) return ["dinner"]
  if (day === days) return ["breakfast"]
  return day % 2 === 0 ? ["breakfast", "lunch"] : ["breakfast"]
}

const LEVEL_FACTOR = { comfort: 0.9, superior: 1.05, luxury: 1.6 } as const

function generatedCore(row: GeneratedTourRow, destinationById: Map<string, DestinationCore>): TourCore {
  const rng = createRng("tour", row.code)
  const destinations = row.destinationIds.map((id) => destinationById.get(id) as DestinationCore)
  const dailyCost = destinations.reduce((sum, item) => sum + item.costPerDayUsd, 0) / destinations.length
  const privateFactor = row.groupType === "private" ? 1.25 : 1
  // Short trips carry their arrival costs on fewer days; long ones spread them.
  const durationFactor = row.durationDays <= 2 ? 1.35 : row.durationDays >= 12 ? 0.94 : 1
  const basePriceCents = roundPrice(dailyCost * row.durationDays * LEVEL_FACTOR[row.accommodation] * privateFactor * durationFactor * 100)
  const first = destinations[0] as DestinationCore
  const last = destinations[destinations.length - 1] as DestinationCore
  let mealsIncluded = 0
  for (let day = 1; day <= row.durationDays; day++) mealsIncluded += generatedMeals(day, row.durationDays).length
  return {
    id: `tr-${row.slug}`,
    slug: row.slug,
    code: row.code,
    kind: "generated",
    title: row.title,
    summary: row.summary,
    destinationIds: row.destinationIds,
    startCity: first.name,
    endCity: last.name,
    styles: row.styles,
    durationDays: row.durationDays,
    groupType: row.groupType,
    minGroup: row.groupType === "private" ? 2 : 4,
    maxGroup: row.groupType === "private" ? rng.int(8, 10) : row.groupType === "family" ? rng.int(16, 24) : rng.int(12, 18),
    ageMin: row.groupType === "family" ? 0 : row.activityLevel >= 4 ? 14 : 8,
    activityLevel: row.activityLevel,
    accommodation: row.accommodation,
    guideLanguages: row.guideLanguages,
    includesFlights: row.durationDays >= 10 && destinations.length >= 2,
    includesGuide: true,
    mealsIncluded,
    instantConfirmation: rng.chance(0.6),
    freeCancellation: rng.chance(0.5),
    signature: row.signature,
    basePriceCents,
    singleSupplementCents: roundPrice(basePriceCents * 0.18),
    seasonMonths: row.seasonMonths,
    departureWeekday: row.departureWeekday,
    photoIds: destinations.flatMap((item) => DESTINATION_PHOTO_SLOTS.map((slot) => destinationPhotoId(item.slug, slot))),
    extraIds: ["ext-insurance-basic", "ext-insurance-plus", "ext-transfer-airport-private", ...row.extraIds],
    designerId: row.designerId,
  }
}

export function buildCatalog() {
  const destinations = destinationCores
  const destinationById = new Map(destinations.map((item) => [item.id, item]))
  const tours = [...flagshipCores, ...generatedTours.map((row) => generatedCore(row, destinationById))].sort((a, b) => a.code - b.code)

  const suppliersOfHotels = supplierContent.filter((item) => item.type === "hotel")
  const stays: Stay[] = stayContent.map((item) => {
    const rng = createRng("stay", item.id)
    const local = suppliersOfHotels.find((supplier) => supplier.destinationId === item.destinationId)
    const pool = STAY_PHOTOS[item.type]
    const firstPhoto = rng.int(1, pool)
    const photoIds = [`stay-${item.type}-${firstPhoto}`]
    if (pool > 1) photoIds.push(`stay-${item.type}-${(firstPhoto % pool) + 1}`)
    return { ...item, supplierId: local?.id ?? rng.pick(suppliersOfHotels).id, photoIds }
  })

  return { destinations, tours, stays, extras: extras as Extra[] }
}

/** Who can lead this tour: someone who knows its places, then someone from its region, then anyone. */
export function guidesFor(tour: TourCore, destinations: readonly DestinationCore[]) {
  const here = guideContent.filter((guide) => guide.destinationIds.some((id) => tour.destinationIds.includes(id)))
  if (here.length > 0) return here
  const regions = new Set(destinations.filter((item) => tour.destinationIds.includes(item.id)).map((item) => item.region))
  const nearby = guideContent.filter((guide) =>
    guide.destinationIds.some((id) => regions.has((destinations.find((item) => item.id === id) as DestinationCore).region)),
  )
  return nearby.length > 0 ? nearby : guideContent
}
