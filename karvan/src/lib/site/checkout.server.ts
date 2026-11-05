import "server-only"

import { bookingsApi } from "@/lib/api/bookings"
import { toursApi } from "@/lib/api/catalog"
import { marketingApi } from "@/lib/api/operations"
import { demoToday } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import { couponProblem, partyProblem, quote, singleRoomsFor } from "@/lib/pricing"
import { toTourCardData } from "@/lib/site/tour-card-data"
import { CHECKOUT_STEPS, clampRooms, isCheckoutStep, PARTY_LINK_MAX, type CheckoutCoupon, type CheckoutOffer, type CheckoutParty, type CheckoutState, type CheckoutTour, type CouponIssue } from "@/lib/site/checkout"
import type { BookingDocTour } from "@/lib/site/booking-docs"
import { parseBookingHref, type DepartureRow, type TourExtra } from "@/lib/site/tour-page"
import type { SeededSuccess } from "@/lib/site/checkout-success"

/**
 * What `/checkout` knows before any script runs: the tour, the date and the extras, read again from the book on every request, so a link can't set a price and a bad link gets a designed answer. The page never sends the book: one tour in one language, a few KB. Coupons in a link are checked here too.
 */

type Facts = NonNullable<Awaited<ReturnType<typeof toursApi.checkout>>>

const toRow = (view: Facts["upcoming"][number]): DepartureRow => ({ id: view.id, start: view.startDate, end: view.endDate, price: view.priceCents, sale: view.salePriceCents, status: view.status, seats: Math.max(0, view.seatsLeft), capacity: view.capacity })

const toTour = (facts: Facts, locale: Locale): CheckoutTour => ({
  id: facts.tour.id,
  slug: facts.tour.slug,
  title: facts.tour.title[locale],
  photoId: facts.tour.photoIds[0] as string,
  place: facts.place?.name[locale] ?? facts.tour.startCity[locale],
  startCity: facts.tour.startCity[locale],
  endCity: facts.tour.endCity[locale],
  days: facts.tour.durationDays,
  nights: Math.max(0, facts.tour.durationDays - 1),
  ageMin: facts.tour.ageMin,
  singleSupplement: facts.tour.singleSupplementCents,
  freeCancellation: facts.tour.freeCancellation,
})

const toExtra = (extra: Facts["extras"][number], locale: Locale): TourExtra => ({ id: extra.id, type: extra.type, name: extra.name[locale], description: extra.description[locale], price: extra.priceCents, unit: extra.unit, photoId: extra.photoId })

const numberOf = (query: URLSearchParams, name: string) => {
  const raw = query.get(name)
  if (raw === null) return null
  const value = Number(raw)
  return Number.isInteger(value) && value >= 0 ? value : Number.NaN
}

/** The party as far as it can be read, for a problem page's links. A number that makes no sense becomes the ordinary case. */
function looseParty(query: URLSearchParams, nights: number): CheckoutParty {
  const clean = (value: number | null, fallback: number) => (value === null || Number.isNaN(value) || value > PARTY_LINK_MAX ? fallback : value)
  const adults = Math.max(1, clean(numberOf(query, "adults"), 2))
  return { adults, children: clean(numberOf(query, "children"), 0), infants: clean(numberOf(query, "infants"), 0), rooms: clampRooms(clean(numberOf(query, "rooms"), 1), adults, nights) }
}

export async function getCheckoutState(query: URLSearchParams, locale: Locale): Promise<CheckoutState> {
  const stepParam = query.get("step")
  const step = isCheckoutStep(stepParam) ? stepParam : CHECKOUT_STEPS[0]
  if (query.get("gift") === "draft") return { kind: "gift", step }
  const slug = query.get("tour")
  const departureId = query.get("departure")
  if (!slug && !departureId) return { kind: "problem", problem: { kind: "nothing" } }
  const facts = slug ? await toursApi.checkout(slug, departureId) : null
  if (!facts) return { kind: "problem", problem: { kind: "tour" } }

  const tour = toTour(facts, locale)
  const dates = facts.upcoming.map(toRow).filter((row) => row.seats > 0).slice(0, 4)
  const loose = looseParty(query, tour.nights)
  if (!departureId) return { kind: "problem", problem: { kind: "no_date", tour, dates, party: loose } }
  if (!facts.departure || facts.departure.tourId !== facts.tour.id) return { kind: "problem", problem: { kind: "other_tour", tour, dates, party: loose } }
  const departure = toRow(facts.departure)
  // `closesAt` for a departure is its first moment, on the operator's clock: the day it leaves is too late.
  if (facts.departure.cancelled || facts.departure.startDate <= demoToday()) return { kind: "problem", problem: { kind: "departed", tour, departure, dates, party: loose } }

  const adults = numberOf(query, "adults")
  const children = numberOf(query, "children") ?? 0
  const infants = numberOf(query, "infants") ?? 0
  if (adults === null || Number.isNaN(adults) || Number.isNaN(children) || Number.isNaN(infants)) return { kind: "problem", problem: { kind: "party", tour, departure, code: "bad_numbers", dates, party: loose } }
  if (adults === 0) return { kind: "problem", problem: { kind: "party", tour, departure, code: "no_adult", dates, party: loose } }
  if (adults + children + infants > PARTY_LINK_MAX) return { kind: "problem", problem: { kind: "party", tour, departure, code: "too_big", dates, party: loose } }
  if (departure.seats === 0) return { kind: "problem", problem: { kind: "sold_out", tour, departure, dates, party: loose } }
  const party = partyProblem({ adults, children, infants }, departure.seats, tour.ageMin)
  if (party === "not_enough_seats") return { kind: "problem", problem: { kind: "seats", tour, departure, seats: departure.seats, dates, party: loose } }
  if (party) return { kind: "problem", problem: { kind: "party", tour, departure, code: party, dates, party: loose } }

  const selection = parseBookingHref(query)
  const offeredIds = new Set(facts.extras.map((extra) => extra.id))
  const asked = [...new Set(selection?.extraIds ?? [])]
  // One insurance at a time: they're tiers of one thing.
  const insurance = facts.extras.filter((extra) => extra.type === "insurance").map((extra) => extra.id)
  const firstInsurance = asked.find((id) => insurance.includes(id))
  const extraIds = asked.filter((id) => offeredIds.has(id) && (!insurance.includes(id) || id === firstInsurance))
  const rooms = clampRooms(numberOf(query, "rooms") ?? Math.ceil(adults / 2), adults, tour.nights)

  let coupon: CheckoutCoupon | null = null
  let couponIssue: CouponIssue | null = null
  const couponCode = query.get("coupon")
  if (couponCode) {
    const known = await marketingApi.lookupCoupon(couponCode)
    if (!known) couponIssue = "unknown"
    else {
      const subtotal = quote({
        unitPriceCents: departure.sale ?? departure.price,
        singleSupplementCents: tour.singleSupplement,
        adults,
        children,
        infants,
        singleRooms: singleRoomsFor(adults, rooms),
        extras: facts.extras.filter((extra) => extraIds.includes(extra.id)),
      }).subtotalCents
      couponIssue = couponProblem(known, subtotal, demoToday())
      if (!couponIssue || couponIssue === "min_spend") coupon = { code: known.code, kind: known.kind, value: known.value, minSpendCents: known.minSpendCents, startsAt: known.startsAt, endsAt: known.endsAt, status: known.status }
    }
  }

  const offer: CheckoutOffer = {
    tour,
    departure,
    party: { adults, children, infants, rooms },
    extras: facts.extras.map((extra) => toExtra(extra, locale)),
    extraIds,
    droppedExtras: asked.length - extraIds.length,
    coupon,
    couponCode: couponCode ? couponCode.toUpperCase() : null,
    couponIssue,
    otherDates: dates.filter((row) => row.id !== departure.id),
    step,
    stepWasUnknown: stepParam !== null && !isCheckoutStep(stepParam),
  }
  return { kind: "offer", offer }
}

/** A booking in the seed, for `/checkout/success/<ref>`. One made in a browser isn't in the seed: the page finds that one in the browser's own overlay. */
export async function getSeededSuccess(ref: string, locale: Locale): Promise<SeededSuccess | null> {
  const detail = await bookingsApi.detail(ref)
  if (!detail || !detail.tour) return null
  return {
    booking: detail.booking,
    payments: detail.payments,
    leadName: detail.travelers[0]?.name[locale] ?? detail.customer?.name[locale] ?? "",
    tour: await afterTour(detail.tour.id, locale),
  }
}

/** What the success page needs of a tour besides the booking, and the rail under it. A file per tour per language, so a booking made in the browser can read it without the book. */
export async function afterTour(tourId: string, locale: Locale): Promise<BookingDocTour | null> {
  const facts = await toursApi.afterBooking(tourId)
  if (!facts) return null
  return {
    id: facts.tour.id,
    slug: facts.tour.slug,
    title: facts.tour.title[locale],
    photoId: facts.tour.photoIds[0] as string,
    startCity: facts.tour.startCity[locale],
    endCity: facts.tour.endCity[locale],
    place: facts.place?.name[locale] ?? "",
    days: facts.tour.durationDays,
    freeCancellation: facts.tour.freeCancellation,
    rail: facts.next.map((item) => toTourCardData(item, locale)),
    railReason: facts.reason,
    railPlace: facts.reasonPlace?.[locale] ?? "",
  }
}
