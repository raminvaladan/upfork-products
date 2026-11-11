import type { ISODate } from "@/lib/clock"
import { regions, travelStyles } from "@/lib/mock/content/catalog-misc"
import type { Blackout, DestinationBody, DestinationCore, Departure, TourBody, Extra, RegionRecord, Stay, TourCore, TourQuestion, TravelStyleRecord, WaitlistEntry } from "@/lib/schemas/catalog"
import type { Banner, Booking, Coupon, GiftCard, Invoice, Lead, MetricDay, Payment, Refund, Review } from "@/lib/schemas/commerce"
import type { AuditEvent, Notification, Thread } from "@/lib/schemas/content"
import type { Agent, Application, Customer, Guide, Payout, Referral, RewardEvent, RoleRecord, SavedPaymentMethod, Staff, Supplier, Traveler, TravelDocument, WishlistCollection } from "@/lib/schemas/people"

import { buildBlackouts } from "./gen/blackouts"
import { buildBookings } from "./gen/bookings"
import { buildCatalog } from "./gen/catalog"
import { buildAgents, buildCollections, buildCustomers, buildDocuments, buildGuides, buildReferrals, buildRoles, buildSavedMethods, buildStaff, buildSuppliers, buildTravelers } from "./gen/people"
import {
  buildAudit,
  buildBanners,
  buildCoupons,
  buildGiftCards,
  buildLeads,
  buildMetrics,
  buildNotifications,
  buildPayouts,
  buildReviews,
  buildRewards,
  buildThreads,
  buildWaitlist,
} from "./gen/relations"

/**
 * The book: one seeded database, a pure function of the day it's built for. Same day, same book, on any machine and in any
 * time zone. Another day, the same records with the same ids and their dates moved (DECISIONS B4, P2a.2).
 *
 * The body text of tours and destinations and the editorial content aren't here: they are the heavy part and load on their own
 * (bodies.ts, DECISIONS P2a.3).
 */
export type Db = {
  today: ISODate
  destinations: DestinationCore[]
  tours: TourCore[]
  travelStyles: TravelStyleRecord[]
  regions: RegionRecord[]
  stays: Stay[]
  extras: Extra[]
  departures: Departure[]
  /** Days no new departure goes on (P7b). */
  blackouts: Blackout[]
  /** A tour's or destination's page words as the console wrote them (P7c), by its id. None in the seed: the bodies are files (bodies.ts). */
  tourBodies: (TourBody & { id: string })[]
  destinationBodies: (DestinationBody & { id: string })[]
  waitlist: WaitlistEntry[]
  /** Questions visitors ask on a tour page: none in the seed, they live in the overlay (P4b). */
  tourQuestions: TourQuestion[]
  customers: Customer[]
  travelers: Traveler[]
  collections: WishlistCollection[]
  rewards: RewardEvent[]
  savedMethods: SavedPaymentMethod[]
  /** Friends a traveler invited, and the vault's documents (P6b). */
  referrals: Referral[]
  documents: TravelDocument[]
  staff: Staff[]
  roles: RoleRecord[]
  guides: Guide[]
  agents: Agent[]
  suppliers: Supplier[]
  payouts: Payout[]
  bookings: Booking[]
  payments: Payment[]
  refunds: Refund[]
  invoices: Invoice[]
  reviews: Review[]
  coupons: Coupon[]
  giftCards: GiftCard[]
  banners: Banner[]
  leads: Lead[]
  metrics: MetricDay[]
  threads: Thread[]
  applications: Application[]
  notifications: Notification[]
  audit: AuditEvent[]
}

/** The collections that hold records with an `id`, which the overlay can patch. */
export type CollectionName = {
  [K in keyof Db]: Db[K] extends readonly { id: string }[] ? K : never
}[keyof Db]

export type RowOf<K extends CollectionName> = Db[K] extends readonly (infer R)[] ? R : never

export function buildDb(today: ISODate): Db {
  const { destinations, tours, stays, extras } = buildCatalog()
  const customers = buildCustomers(today)
  const travelers = buildTravelers(today, customers)
  const staff = buildStaff(today)
  const agents = buildAgents(today)
  const suppliers = buildSuppliers(today)
  const coupons = buildCoupons(today)
  const giftCards = buildGiftCards(today, customers)
  const { bookings, payments, refunds, invoices, departures } = buildBookings({ today, tours, destinations, customers, travelers, staff, agents, extras, coupons, giftCards })

  // Someone can't have booked before they joined: their account dates from their first booking at the latest.
  const firstBooking = new Map<string, string>()
  for (const booking of bookings) {
    const seen = firstBooking.get(booking.customerId)
    if (!seen || booking.createdAt < seen) firstBooking.set(booking.customerId, booking.createdAt)
  }
  for (const customer of customers) {
    const first = firstBooking.get(customer.id)
    if (first && first < customer.createdAt) customer.createdAt = new Date(new Date(first).getTime() - 3 * 86_400_000).toISOString()
  }

  const stayOfDestination = new Map(stays.map((stay) => [stay.destinationId, stay]))
  const supplierOfTour = (tourId: string) => {
    const tour = tours.find((item) => item.id === tourId) as TourCore
    const local = stayOfDestination.get(tour.destinationIds[0] as string)
    return local?.supplierId ?? (suppliers[0] as Supplier).id
  }
  const costOf = (destinationId: string) => (destinations.find((item) => item.id === destinationId) as DestinationCore).costPerDayUsd

  const reviews = buildReviews(today, tours, bookings, customers, staff)
  const leads = buildLeads(today, tours, bookings, customers, staff, costOf)
  const threads = buildThreads(today, bookings, customers, staff)
  const rewards = buildRewards(today, bookings, reviews, customers)
  return {
    today,
    destinations,
    tours,
    travelStyles,
    regions,
    stays,
    extras,
    departures,
    blackouts: buildBlackouts(today),
    tourBodies: [],
    destinationBodies: [],
    waitlist: buildWaitlist(today, departures, bookings, customers),
    tourQuestions: [],
    customers,
    travelers,
    collections: buildCollections(today, customers, tours),
    rewards,
    savedMethods: buildSavedMethods(today, customers),
    referrals: buildReferrals(today, rewards),
    documents: buildDocuments(today),
    staff,
    roles: buildRoles(),
    guides: buildGuides(),
    agents,
    suppliers,
    payouts: buildPayouts(today, bookings, agents, supplierOfTour),
    bookings,
    payments,
    refunds,
    invoices,
    reviews,
    coupons,
    giftCards,
    banners: buildBanners(today),
    leads,
    metrics: buildMetrics(today),
    threads,
    applications: [],
    notifications: buildNotifications(today, bookings, staff),
    audit: buildAudit(today, bookings, payments, refunds, reviews, leads, threads, staff),
  }
}

let cached: Db | undefined

/** The day's book, built once. */
export function dbFor(today: ISODate): Db {
  if (cached?.today !== today) cached = buildDb(today)
  return cached
}

const indexes = new WeakMap<object, Map<string, unknown>>()

/** A record by id, through an index built the first time a collection is asked. */
export function byId<T extends { id: string }>(rows: readonly T[], id: string): T | undefined {
  let index = indexes.get(rows) as Map<string, T> | undefined
  if (!index) {
    index = new Map(rows.map((row) => [row.id, row]))
    indexes.set(rows, index)
  }
  return index.get(id)
}
