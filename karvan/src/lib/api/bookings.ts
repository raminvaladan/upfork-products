import type { NewBooking, NewReview } from "@/lib/mock/mutations"
import type { BookingMoney } from "@/lib/mock/selectors/core"
import type { Booking, Payment, PaymentMethod, Refund, Review } from "@/lib/schemas/commerce"
import type { LocalizedText } from "@/lib/schemas/common"
import type { Invoice } from "@/lib/schemas/commerce"

import { paginate, service, withBook, type ListQuery, type Page } from "./client"

/** Bookings, their money, and reviews (§8.15, §9.2, §10.4, §10.10, §10.14). */

export type BookingView = Booking & { money: BookingMoney; seats: number }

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
  /** §8.9: a reference and an e-mail must both match. */
  track: (ref: string, email: string) =>
    withBook("bookings.track", (book) => {
      const db = book.live()
      const booking = book.byId(db.bookings, ref.trim().toUpperCase())
      if (!booking) return null
      const customer = book.byId(db.customers, booking.customerId)
      if (customer?.email.toLowerCase() !== email.trim().toLowerCase()) return null
      return { booking, money: book.core.bookingMoney(db, booking), tour: book.byId(db.tours, booking.tourId) ?? null }
    }),
  create: (input: NewBooking) => withBook("bookings.create", (book) => book.mutations.createBooking(book.live(), input)),
  setStatus: (ref: string, status: Booking["status"]) => withBook("bookings.setStatus", (book) => book.mutations.setBookingStatus(book.live(), ref, status)),
  cancel: (ref: string, reason: LocalizedText) => withBook("bookings.cancel", (book) => book.mutations.cancelBooking(book.live(), ref, reason)),
  addNote: (ref: string, staffId: string, body: LocalizedText) => withBook("bookings.addNote", (book) => book.mutations.addBookingNote(book.live(), ref, staffId, body)),
  recordPayment: (ref: string, amountCents: number, method: PaymentMethod) =>
    withBook("bookings.recordPayment", (book) => book.mutations.recordPayment(book.live(), ref, amountCents, method)),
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
