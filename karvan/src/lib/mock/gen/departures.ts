import { addDays, diffDays, monthOf, toUtcMs, type ISODate } from "@/lib/clock"
import { createRng } from "@/lib/mock/rng"
import { roundPrice, seatPrice } from "@/lib/pricing"
import type { Departure, DestinationCore, TourCore } from "@/lib/schemas/catalog"

import { guidesFor } from "./catalog"

/**
 * Departures keep a real calendar (DECISIONS P2a.2): a tour leaves on its weekday, in its season, and a departure's id holds
 * its date, so it never moves. Yesterday's departure is simply past today. Seats are not here: selectors count them from
 * the bookings.
 */

/** A Monday, far enough back that week numbers stay positive. */
const EPOCH: ISODate = "2020-01-06"

const BAND_FACTOR = { low: 0.9, shoulder: 1, high: 1.12 } as const

const compactDate = (day: ISODate) => day.replaceAll("-", "")
const pad2 = (value: number) => String(value).padStart(2, "0")

export const departureId = (tour: Pick<TourCore, "code">, startDate: ISODate) => `dep_${pad2(tour.code)}_${compactDate(startDate)}`

/** Sara's next trip stays about 23 days away every day (brief §11), so this one departure floats with today. */
export const FLOATING_DEPARTURE = "dep_03_sara"

/** Rough weeks between departures, so that each tour leaves about 13 times a year, whatever its season's length. */
const intervalWeeks = (tour: TourCore) => Math.max(1, Math.round(tour.seasonMonths.length * 0.3476))

/** The scheduled start dates of a tour between two days, both ends included. */
export function scheduledDates(tour: TourCore, from: ISODate, to: ISODate): ISODate[] {
  const interval = intervalWeeks(tour)
  const dates: ISODate[] = []
  // First matching weekday on or after `from`.
  const offset = ((tour.departureWeekday - new Date(toUtcMs(from)).getUTCDay()) % 7 + 7) % 7
  for (let day = addDays(from, offset); day <= to; day = addDays(day, 7)) {
    const week = Math.floor(diffDays(EPOCH, day) / 7)
    if ((week + tour.code) % interval === 0 && tour.seasonMonths.includes(monthOf(day))) dates.push(day)
  }
  return dates
}

function priceBand(tour: TourCore, destinations: readonly DestinationCore[], month: number): Departure["band"] {
  const home = destinations.find((item) => item.id === tour.destinationIds[0]) as DestinationCore
  if (home.bestMonths.includes(month)) return "high"
  const near = home.bestMonths.includes((month % 12) + 1) || home.bestMonths.includes(((month + 10) % 12) + 1)
  return near ? "shoulder" : "low"
}

/** A departure from its tour and date alone, so any id can be rebuilt on any day. */
export const bandOf = priceBand

export function buildDeparture(tour: TourCore, startDate: ISODate, destinations: readonly DestinationCore[], id = departureId(tour, startDate)): Departure {
  const rng = createRng("departure", id)
  const band = priceBand(tour, destinations, monthOf(startDate))
  // A tour the console has priced reads its own rules (P7c.2); the seed’s keep the factors they were made with, to the cent.
  const priceCents = tour.pricing ? seatPrice(tour.basePriceCents, tour.pricing, startDate, band) : roundPrice(tour.basePriceCents * BAND_FACTOR[band])
  // About one departure in eight is on offer, whatever the day. A rule on the id, so it doesn't flicker.
  const dealPct = rng.chance(0.13) ? rng.pick([10, 15, 20]) : 0
  const capacity = Math.min(24, Math.max(8, rng.int(Math.max(8, tour.maxGroup - 4), tour.maxGroup)))
  return {
    id,
    tourId: tour.id,
    startDate,
    endDate: addDays(startDate, tour.durationDays - 1),
    capacity,
    priceCents,
    salePriceCents: dealPct ? roundPrice((priceCents * (100 - dealPct)) / 100) : null,
    band,
    guideId: rng.pick(guidesFor(tour, destinations)).id,
    cancelled: false,
  }
}

/** The price a seat sells at. */
export const effectivePrice = (departure: Pick<Departure, "priceCents" | "salePriceCents">) => departure.salePriceCents ?? departure.priceCents
