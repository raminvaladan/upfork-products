import type { CheckoutInput, NewBooking, NewReview, TravelerInput } from "@/lib/mock/mutations"
import type { BookingMoney } from "@/lib/mock/selectors/core"
import type { Booking, Payment, PaymentMethod, Refund, Review } from "@/lib/schemas/commerce"
import type { LocalizedText } from "@/lib/schemas/common"
import type { Thread } from "@/lib/schemas/content"
import type { Invoice } from "@/lib/schemas/commerce"
import { READY_DAYS, BRIEFING_DAYS, whoMatches, type TrackSample, type TrackView } from "@/lib/site/track"
import { addDays } from "@/lib/clock"

import { paginate, service, withBook, type ListQuery, type Page } from "./client"

/** Bookings, their money, and reviews (§8.15, §9.2, §10.4, §10.10, §10.14). */

export type BookingView = Booking & { money: BookingMoney; seats: number }

/** When the next part falls due: a balance, or whichever installment hasn't been covered yet. My Karvan reads the same (P6a). */
export const nextDueOf = (schedule: Booking["schedule"], paidCents: number) => {
  let covered = 0
  for (const item of schedule) {
    covered += item.amountCents
    if (covered > paidCents && item.kind !== "deposit" && item.kind !== "full") return item.dueDate
  }
  return null
}

/** A method still waiting for the money to arrive, so a page can say which. */
export const pendingOf = (payments: readonly Payment[]) => {
  const waiting = payments.find((payment) => payment.status === "pending")
  return waiting?.method === "bank_transfer" || waiting?.method === "usdt" ? { method: waiting.method, cents: waiting.amountCents } : null
}

export const bookingsApi = service("bookings", {
  list: (query?: ListQuery<Booking>): Promise<Page<BookingView>> =>
    withBook("bookings.list", (book) => {
      const db = book.live()
      const page = paginate(db.bookings, { sort: { by: "createdAt", direction: "desc" }, ...query })
      return { ...page, items: page.items.map((booking) => ({ ...booking, money: book.core.bookingMoney(db, booking), seats: book.core.seatsOf(booking) })) }
    }),
  /** One booking and everything around it. Null for an unknown reference. */
  detail: (ref: string) =>
    withBook("bookings.detail", (book) => {
      const db = book.live()
      const booking = book.byId(db.bookings, ref)
      if (!booking) return null
      return {
        booking,
        money: book.core.bookingMoney(db, booking),
        tour: book.byId(db.tours, booking.tourId) ?? null,
        departure: book.core.departureById(db, booking.departureId) ?? null,
        customer: book.byId(db.customers, booking.customerId) ?? null,
        travelers: booking.travelerIds.flatMap((id) => book.byId(db.travelers, id) ?? []),
        payments: db.payments.filter((payment) => payment.bookingId === ref),
        refunds: db.refunds.filter((refund) => refund.bookingId === ref),
        invoice: db.invoices.find((invoice) => invoice.bookingId === ref) ?? null,
        threads: db.threads.filter((thread) => thread.bookingId === ref),
        activity: db.audit.filter((event) => event.entityId === ref),
        agent: booking.agentId ? (book.byId(db.agents, booking.agentId) ?? null) : null,
        assignee: book.byId(db.staff, booking.assigneeId) ?? null,
      }
    }),
  /** §8.9: a reference, and a last name or e-mail, must both match. One answer for anything else, whichever half was wrong, so this can't be used to find out which references exist. */
  track: (ref: string, who: string): Promise<TrackView | null> =>
    withBook("bookings.track", (book) => {
      const db = book.live()
      const booking = book.byId(db.bookings, ref)
      const customer = booking ? book.byId(db.customers, booking.customerId) : undefined
      if (!booking || !customer || !whoMatches(who, customer)) return null
      const tour = book.byId(db.tours, booking.tourId)
      const place = tour ? book.byId(db.destinations, tour.destinationIds[0] as string) : undefined
      const money = book.core.bookingMoney(db, booking)
      const refund = db.refunds.find((item) => item.bookingId === booking.id) ?? null
      const coordinator = book.byId(db.staff, booking.assigneeId)
      const paid = db.payments.filter((payment) => payment.bookingId === booking.id && payment.status === "succeeded").sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      const first = (name: string) => name.split(" ")[0] ?? name
      return {
        ref: booking.id,
        status: booking.status,
        firstName: { en: first(customer.name.en), fa: first(customer.name.fa) },
        tour: tour ? { slug: tour.slug, title: tour.title, photoId: tour.photoIds[0] as string, startCity: tour.startCity, endCity: tour.endCity, days: tour.durationDays } : null,
        place: place?.name ?? null,
        startDate: booking.startDate,
        endDate: booking.endDate,
        adults: booking.adults,
        children: booking.children,
        infants: booking.infants,
        totalCents: booking.totalCents,
        paidCents: money.paidCents,
        dueCents: money.dueCents,
        balanceDue: nextDueOf(booking.schedule, money.paidCents),
        pending: booking.status === "pending" ? pendingOf(db.payments.filter((payment) => payment.bookingId === booking.id)) : null,
        createdOn: booking.createdAt.slice(0, 10),
        paidOn: paid.map((payment) => payment.createdAt.slice(0, 10)),
        cancelledOn: booking.cancelledAt?.slice(0, 10) ?? null,
        refund: refund ? { status: refund.status, amountCents: refund.amountCents, on: (refund.processedAt ?? refund.requestedAt).slice(0, 10) } : null,
        coordinator: coordinator ? { name: coordinator.name, title: coordinator.title, email: coordinator.email, seed: coordinator.avatarSeed, languages: coordinator.languages } : null,
      }
    }),
  /** One seeded booking per state a traveler can see, for the page's sample list. Behind `sampleSwitch`. A list of nothing where the book has no such booking today. */
  trackSamples: (): Promise<TrackSample[]> =>
    withBook("bookings.trackSamples", (book) => {
      const db = book.live()
      const lastName = (customerId: string) => book.byId(db.customers, customerId)?.name.en.split(" ").at(-1) ?? ""
      const refundOf = (id: string) => db.refunds.find((item) => item.bookingId === id)?.status ?? null
      const upcoming = db.bookings.filter((booking) => booking.startDate > db.today).sort((a, b) => a.startDate.localeCompare(b.startDate))
      const paid = upcoming.filter((booking) => booking.status === "fully_paid")
      const picks: [string, (typeof db.bookings)[number] | undefined, TrackSample["phase"]][] = [
        ["pending", upcoming.find((booking) => booking.status === "pending"), null],
        ["confirmed", upcoming.find((booking) => booking.status === "confirmed"), null],
        ["deposit_paid", upcoming.find((booking) => booking.status === "deposit_paid"), null],
        ["fully_paid", paid.find((booking) => addDays(booking.startDate, -BRIEFING_DAYS) > db.today), "far"],
        ["briefing", paid.find((booking) => addDays(booking.startDate, -BRIEFING_DAYS) <= db.today && addDays(booking.startDate, -READY_DAYS) > db.today), "briefing"],
        ["ready", paid.find((booking) => addDays(booking.startDate, -READY_DAYS) <= db.today), "ready"],
        ["completed", db.bookings.find((booking) => booking.status === "completed"), null],
        ["cancelled_pending", db.bookings.find((booking) => booking.status === "cancelled" && refundOf(booking.id) === "pending"), null],
        ["cancelled_completed", db.bookings.find((booking) => booking.status === "cancelled" && refundOf(booking.id) === "completed"), null],
        ["cancelled_rejected", db.bookings.find((booking) => booking.status === "cancelled" && refundOf(booking.id) === "rejected"), null],
        ["cancelled_none", db.bookings.find((booking) => booking.status === "cancelled" && refundOf(booking.id) === null), null],
      ]
      return picks.flatMap(([id, booking, phase]) => (booking ? [{ id, ref: booking.id, lastName: lastName(booking.customerId), status: booking.status, refund: booking.status === "cancelled" ? (refundOf(booking.id) ?? "none") : null, phase }] : []))
    }),
  create: (input: NewBooking) => withBook("bookings.create", (book) => book.mutations.createBooking(book.live(), input)),
  /** A confirmed checkout (§8.15): once per draft, however many times it's asked. */
  checkout: (input: CheckoutInput) => withBook("bookings.checkout", (book) => book.mutations.createCheckoutBooking(book.live(), input)),
  setStatus: (ref: string, status: Booking["status"]) => withBook("bookings.setStatus", (book) => book.mutations.setBookingStatus(book.live(), ref, status)),
  cancel: (ref: string, reason: LocalizedText) => withBook("bookings.cancel", (book) => book.mutations.cancelBooking(book.live(), ref, reason)),
  addNote: (ref: string, staffId: string, body: LocalizedText) => withBook("bookings.addNote", (book) => book.mutations.addBookingNote(book.live(), ref, staffId, body)),
  recordPayment: (ref: string, amountCents: number, method: PaymentMethod) =>
    withBook("bookings.recordPayment", (book) => book.mutations.recordPayment(book.live(), ref, amountCents, method)),
  // A traveler's own trip, from My Karvan (P6a). Each takes the session's customer and refuses a booking that isn't theirs as not found.
  addExtra: (ref: string, customerId: string, extraId: string) => withBook("bookings.addExtra", (book) => book.mutations.addBookingExtra(book.live(), ref, customerId, extraId)),
  saveTraveler: (ref: string, customerId: string, input: TravelerInput) => withBook("bookings.saveTraveler", (book) => book.mutations.saveBookingTraveler(book.live(), ref, customerId, input)),
  changeDates: (ref: string, customerId: string, departureId: string) => withBook("bookings.changeDates", (book) => book.mutations.moveBookingDates(book.live(), ref, customerId, departureId)),
  cancelOwn: (ref: string, customerId: string, reason: LocalizedText) => withBook("bookings.cancelOwn", (book) => book.mutations.cancelOwnBooking(book.live(), ref, customerId, reason)),
  payOwn: (ref: string, customerId: string, amountCents: number, method: PaymentMethod) => withBook("bookings.payOwn", (book) => book.mutations.payOwnBooking(book.live(), ref, customerId, amountCents, method)),
  message: (ref: string, customerId: string, input: { subject: string; body: string; language: "en" | "fa"; topic: Thread["topic"] }) => withBook("bookings.message", (book) => book.mutations.startBookingThread(book.live(), ref, customerId, input)),
  reply: (threadId: string, customerId: string, body: string) => withBook("bookings.reply", (book) => book.mutations.replyOwnThread(book.live(), threadId, customerId, body)),
})

export const financeApi = service("finance", {
  /** The ledger: payments that succeeded and refunds that went out. */
  ledger: () => withBook("finance.ledger", (book) => book.core.ledger(book.live())),
  payments: (query?: ListQuery<Payment>) => withBook("finance.payments", (book) => paginate(book.live().payments, { sort: { by: "createdAt", direction: "desc" }, ...query })),
  refunds: (query?: ListQuery<Refund>) => withBook("finance.refunds", (book) => paginate(book.live().refunds, { sort: { by: "requestedAt", direction: "desc" }, ...query })),
  decideRefund: (id: string, decision: "completed" | "rejected", staffId: string) => withBook("finance.decideRefund", (book) => book.mutations.decideRefund(book.live(), id, decision, staffId)),
  invoices: (query?: ListQuery<Invoice>) =>
    withBook("finance.invoices", (book) => {
      const db = book.live()
      const page = paginate(db.invoices, { sort: { by: "issueDate", direction: "desc" }, ...query })
      return { ...page, items: page.items.map((invoice) => book.core.invoiceView(db, invoice)) }
    }),
  invoice: (id: string) =>
    withBook("finance.invoice", (book) => {
      const db = book.live()
      const invoice = book.byId(db.invoices, id)
      if (!invoice) return null
      return { invoice: book.core.invoiceView(db, invoice), booking: book.byId(db.bookings, invoice.bookingId) ?? null, customer: book.byId(db.customers, invoice.customerId) ?? null }
    }),
  payouts: () => withBook("finance.payouts", (book) => book.live().payouts),
  revenueByMonth: () => withBook("finance.revenueByMonth", (book) => book.dashboard.revenueByMonth(book.live())),
})

export const reviewsApi = service("reviews", {
  /** A tour's reviews with its summary. Filters and sort are the page's own (§8.3). */
  forTour: (tourId: string, query?: ListQuery<Review>) =>
    withBook("reviews.forTour", (book) => {
      const db = book.live()
      const published = book.core.reviewsOfTour(db, tourId).filter((review) => review.status === "published")
      return { summary: book.core.summarizeRatings(published), page: paginate(published, { sort: { by: "createdAt", direction: "desc" }, pageSize: 10, ...query }) }
    }),
  /** The whole book's rating, for the home page (§8.1): the same 4.5 from 880 as the footer. */
  summary: () => withBook("reviews.summary", (book) => book.core.summarizeRatings(book.live().reviews)),
  /** Every review, whatever its state, for moderation (§10.10). */
  list: (query?: ListQuery<Review>) => withBook("reviews.list", (book) => paginate(book.live().reviews, { sort: { by: "createdAt", direction: "desc" }, ...query })),
  submit: (input: NewReview) => withBook("reviews.submit", (book) => book.mutations.submitReview(input)),
  voteHelpful: (id: string) => withBook("reviews.voteHelpful", (book) => book.mutations.voteHelpful(book.live(), id)),
  setStatus: (id: string, status: Review["status"]) => withBook("reviews.setStatus", (book) => book.mutations.updateRecord(book.live(), "reviews", id, { status })),
  reply: (id: string, reply: NonNullable<Review["reply"]>) => withBook("reviews.reply", (book) => book.mutations.updateRecord(book.live(), "reviews", id, { reply })),
})
