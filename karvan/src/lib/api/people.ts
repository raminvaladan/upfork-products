import { DANIEL_ID, SARA_ID } from "@/lib/mock/ids"
import type { NewApplication } from "@/lib/mock/mutations"
import type { Customer, WishlistCollection } from "@/lib/schemas/people"

import { ApiError, paginate, service, withBook, type ListQuery } from "./client"

/** Customers and the company's people (§9, §10.9, §10.12, §10.17), and the traveler's own account. */

/** The signed-in demo traveler until P5b's role handling. */
export const DEMO_TRAVELER_ID = SARA_ID
/** The signed-in demo admin until then. */
export const DEMO_ADMIN_ID = DANIEL_ID

export const customersApi = service("customers", {
  list: (query?: ListQuery<Customer>) =>
    withBook("customers.list", (book) => {
      const db = book.live()
      const page = paginate(db.customers, { sort: { by: "createdAt", direction: "desc" }, ...query })
      return { ...page, items: page.items.map((customer) => book.core.customerView(db, customer)) }
    }),
  detail: (id: string) =>
    withBook("customers.detail", (book) => {
      const db = book.live()
      const customer = book.byId(db.customers, id)
      if (!customer) return null
      return {
        customer: book.core.customerView(db, customer),
        travelers: db.travelers.filter((traveler) => traveler.customerId === id),
        bookings: db.bookings.filter((booking) => booking.customerId === id).map((booking) => ({ ...booking, money: book.core.bookingMoney(db, booking) })),
        payments: db.payments.filter((payment) => payment.customerId === id),
        reviews: db.reviews.filter((review) => review.customerId === id),
        threads: db.threads.filter((thread) => thread.customerId === id),
      }
    }),
  /** Everyone on a booking that wasn't cancelled: the home page's "travelers" (§8.1), counted, not typed. */
  travelersCarried: () =>
    withBook("customers.travelersCarried", (book) =>
      book
        .live()
        .bookings.filter((booking) => booking.status !== "cancelled")
        .reduce((sum, booking) => sum + booking.adults + booking.children + booking.infants, 0),
    ),
  update: (id: string, patch: Partial<Customer>) => withBook("customers.update", (book) => book.mutations.updateRecord(book.live(), "customers", id, patch)),
})

export const partnersApi = service("partners", {
  staff: () => withBook("partners.staff", (book) => book.live().staff),
  /** An agency's or a job applicant's form. P7f lists these. */
  apply: (input: NewApplication) => withBook("partners.apply", (book) => book.mutations.createApplication(input)),
  applications: () => withBook("partners.applications", (book) => book.live().applications),
  roles: () => withBook("partners.roles", (book) => book.live().roles),
  guides: () =>
    withBook("partners.guides", (book) => {
      const db = book.live()
      return db.guides.map((guide) => ({ ...guide, rating: book.core.guideRating(db, guide.id), departures: db.departures.filter((departure) => departure.guideId === guide.id && departure.startDate > db.today).length }))
    }),
  agents: () =>
    withBook("partners.agents", (book) => {
      const db = book.live()
      return db.agents.map((agent) => ({ ...agent, stats: book.core.agentStats(db, agent.id) }))
    }),
  suppliers: () => withBook("partners.suppliers", (book) => book.live().suppliers),
  supplier: (id: string) =>
    withBook("partners.supplier", (book) => {
      const db = book.live()
      const supplier = book.byId(db.suppliers, id)
      if (!supplier) return null
      const stays = db.stays.filter((stay) => stay.supplierId === id)
      const tours = db.tours.filter((tour) => tour.destinationIds.includes(supplier.destinationId))
      return { supplier, stays, tours, payouts: db.payouts.filter((payout) => payout.payeeId === id) }
    }),
})

/** The traveler's side of the book (§9). Everything is scoped to one customer, so it can't leak another's. */
export const accountApi = service("account", {
  overview: (customerId = DEMO_TRAVELER_ID) =>
    withBook("account.overview", (book) => {
      const db = book.live()
      const customer = book.byId(db.customers, customerId)
      if (!customer) throw new ApiError("not_found", `customer ${customerId}`)
      const view = book.core.customerView(db, customer)
      const trips = db.bookings.filter((booking) => booking.customerId === customerId)
      const completed = trips.filter((booking) => booking.status === "completed")
      const countries = new Set(completed.flatMap((booking) => book.byId(db.tours, booking.tourId)?.destinationIds.map((id) => book.byId(db.destinations, id)?.countryCode) ?? []))
      const nights = completed.reduce((sum, booking) => sum + (book.byId(db.tours, booking.tourId)?.durationDays ?? 1) - 1, 0)
      return {
        customer: view,
        nextTrip: view.nextTrip
          ? { booking: view.nextTrip, tour: book.byId(db.tours, view.nextTrip.tourId) ?? null, money: book.core.bookingMoney(db, view.nextTrip), departure: book.core.departureById(db, view.nextTrip.departureId) ?? null }
          : null,
        stats: { trips: completed.length, countries: countries.size, nights, points: view.points },
        unreadThreads: db.threads.filter((thread) => thread.customerId === customerId && thread.unreadByCustomer).length,
        unreadNotifications: db.notifications.filter((item) => item.recipientId === customerId && !item.read).length,
      }
    }),
  trips: (customerId = DEMO_TRAVELER_ID) =>
    withBook("account.trips", (book) => {
      const db = book.live()
      return db.bookings
        .filter((booking) => booking.customerId === customerId)
        .sort((a, b) => b.startDate.localeCompare(a.startDate))
        .map((booking) => ({ booking, tour: book.byId(db.tours, booking.tourId) ?? null, money: book.core.bookingMoney(db, booking) }))
    }),
  travelers: (customerId = DEMO_TRAVELER_ID) => withBook("account.travelers", (book) => book.live().travelers.filter((item) => item.customerId === customerId && !item.bookingOnly)),
  collections: (customerId = DEMO_TRAVELER_ID) =>
    withBook("account.collections", (book) => {
      const db = book.live()
      return db.collections.filter((item) => item.customerId === customerId).map((collection) => ({ ...collection, cards: collection.items.flatMap((item) => {
        const tour = book.byId(db.tours, item.tourId)
        return tour ? [book.catalog.tourCard(db, tour)] : []
      }) }))
    }),
  saveCollection: (collection: WishlistCollection) => withBook("account.saveCollection", (book) => book.mutations.createRecord("collections", collection)),
  rewards: (customerId = DEMO_TRAVELER_ID) =>
    withBook("account.rewards", (book) => {
      const db = book.live()
      const customer = book.byId(db.customers, customerId)
      if (!customer) throw new ApiError("not_found", `customer ${customerId}`)
      const view = book.core.customerView(db, customer)
      const tiers = book.core.REWARD_TIERS
      return {
        points: view.points,
        lifetimePoints: view.lifetimePoints,
        tier: view.tier,
        tiers,
        history: db.rewards.filter((event) => event.customerId === customerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      }
    }),
  payments: (customerId = DEMO_TRAVELER_ID) =>
    withBook("account.payments", (book) => {
      const db = book.live()
      return {
        methods: db.savedMethods.filter((item) => item.customerId === customerId),
        payments: db.payments.filter((item) => item.customerId === customerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        refunds: db.refunds.filter((item) => item.customerId === customerId),
        invoices: db.invoices.filter((item) => item.customerId === customerId).map((invoice) => book.core.invoiceView(db, invoice)),
        giftCards: db.giftCards.filter((item) => item.purchaserId === customerId).map((card) => book.core.giftCardView(db, card)),
      }
    }),
  reviews: (customerId = DEMO_TRAVELER_ID) =>
    withBook("account.reviews", (book) => {
      const db = book.live()
      const reviewed = new Set(db.reviews.filter((review) => review.customerId === customerId).map((review) => review.bookingId))
      return {
        published: db.reviews.filter((review) => review.customerId === customerId),
        toReview: db.bookings.filter((booking) => booking.customerId === customerId && booking.status === "completed" && !reviewed.has(booking.id)).map((booking) => ({ booking, tour: book.byId(db.tours, booking.tourId) ?? null })),
      }
    }),
})
