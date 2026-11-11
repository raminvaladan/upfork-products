import "server-only"

import { bookingsApi } from "@/lib/api/bookings"
import { toursApi } from "@/lib/api/catalog"
import type { Locale } from "@/lib/i18n/locales"
import { toTourCardData } from "@/lib/site/tour-card-data"
import type { BookingDocTour } from "@/lib/site/booking-docs"
import type { SeededSuccess } from "@/lib/site/checkout-success"

export { getCheckoutState } from "@/lib/site/checkout-state"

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
