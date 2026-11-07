import type { Db } from "@/lib/mock/db"
import { byId } from "@/lib/mock/db"
import type { Locale } from "@/lib/i18n/locales"

import type { TripCatalog } from "./catalog"
import type { AccountSlice } from "./rows"

/**
 * The two files My Karvan reads, built from a book: one customer's own rows (what `/api/account/me` serves for the demo traveler), and
 * the public facts trips are drawn with. Pure, so the routes and the unit tests build them the same way.
 */
export function sliceFor(db: Db, customerId: string): AccountSlice {
  const customer = byId(db.customers, customerId) ?? null
  const mine = <T extends { customerId: string | null }>(rows: readonly T[]) => rows.filter((row) => row.customerId === customerId)
  const email = customer?.email.toLowerCase()
  return {
    customer,
    travelers: mine(db.travelers),
    bookings: mine(db.bookings),
    payments: mine(db.payments),
    refunds: mine(db.refunds),
    invoices: mine(db.invoices),
    threads: mine(db.threads),
    reviews: mine(db.reviews),
    rewards: mine(db.rewards),
    collections: mine(db.collections),
    notifications: db.notifications.filter((row) => row.audience === "traveler" && row.recipientId === customerId),
    savedMethods: mine(db.savedMethods),
    referrals: mine(db.referrals),
    documents: mine(db.documents),
    giftCards: db.giftCards.filter((card) => card.purchaserId === customerId || (email !== undefined && card.recipientEmail.toLowerCase() === email)),
    leads: email ? db.leads.filter((row) => row.email.toLowerCase() === email) : [],
  }
}

export function catalogFor(db: Db, locale: Locale): TripCatalog {
  const place = (id: string) => byId(db.destinations, id)
  return {
    day: db.today,
    tours: db.tours.map((tour) => ({
      id: tour.id,
      slug: tour.slug,
      title: tour.title[locale],
      photoId: tour.photoIds[0] as string,
      place: place(tour.destinationIds[0] as string)?.name[locale] ?? "",
      countries: [...new Set(tour.destinationIds.map((id) => place(id)?.countryCode).filter((code): code is string => Boolean(code)))],
      destinationIds: tour.destinationIds,
      startCity: tour.startCity[locale],
      endCity: tour.endCity[locale],
      days: tour.durationDays,
      freeCancellation: tour.freeCancellation,
      ageMin: tour.ageMin,
      styles: tour.styles,
      singleSupplement: tour.singleSupplementCents,
    })),
    destinations: db.destinations.map((item) => ({ id: item.id, slug: item.slug, name: item.name[locale], country: item.country[locale], countryCode: item.countryCode, lat: item.coords.lat, lng: item.coords.lng })),
    staff: db.staff.map((person) => ({ id: person.id, name: person.name[locale], title: person.title[locale], seed: person.avatarSeed, email: person.email, languages: person.languages })),
  }
}
