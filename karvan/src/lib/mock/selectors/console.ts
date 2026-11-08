import { addDays } from "@/lib/clock"
import { byId, type Db } from "@/lib/mock/db"
import type { Booking } from "@/lib/schemas/commerce"
import type { SearchEntry } from "@/lib/admin/search"
import { foldText } from "@/lib/site/text-search"

import { bookingMoney, invoiceView } from "./core"
import { actionCenter } from "./dashboard"

/**
 * What the console's shell shows on every page (§10.1): the sidebar's counts, ⌘K's index and the staff member's inbox. Every count is the
 * length of a list another selector already makes, so the sidebar, the action center and the queues can't disagree.
 */

/** A booking needs someone when it's still awaiting confirmation, or a balance falls due within seven days (the action center's list). */
export function bookingsNeedingAction(db: Db): Booking[] {
  const due = new Set(actionCenter(db).unpaidBalances.map((booking) => booking.id))
  return db.bookings.filter((booking) => booking.status === "pending" || due.has(booking.id))
}

/**
 * The bookings list's saved views (§10.4, P7b), each a selector: Needs action is the sidebar's count; Upcoming departures leave within 30 days;
 * Unpaid balance still owes money and isn't cancelled or over; Cancelled is cancelled. A tab's count is its list's length.
 */
export function bookingQueues(db: Db) {
  const action = new Set(bookingsNeedingAction(db).map((booking) => booking.id))
  const soon = addDays(db.today, 30)
  const open = (booking: Booking) => booking.status !== "cancelled" && booking.status !== "completed"
  const upcoming = new Set(db.bookings.filter((booking) => open(booking) && booking.startDate > db.today && booking.startDate <= soon).map((booking) => booking.id))
  const unpaid = new Set(db.bookings.filter((booking) => open(booking) && bookingMoney(db, booking).dueCents > 0).map((booking) => booking.id))
  const cancelled = new Set(db.bookings.filter((booking) => booking.status === "cancelled").map((booking) => booking.id))
  return { action, upcoming, unpaid, cancelled }
}
export type BookingQueue = keyof ReturnType<typeof bookingQueues>

/** The sidebar's badges. `refunds` is the action center's `pendingRefunds.length`, by construction. */
export function consoleBadges(db: Db) {
  const actions = actionCenter(db)
  return {
    refunds: actions.pendingRefunds.length,
    reviews: actions.reviewsAwaiting.length,
    leads: actions.silentLeads.length,
    support: db.threads.filter((thread) => thread.status !== "resolved" && thread.unreadByStaff).length,
    bookings: bookingsNeedingAction(db).length,
  }
}
export type ConsoleBadges = ReturnType<typeof consoleBadges>

// ---- ⌘K (§10.1): bookings, customers, tours and invoices, findable in both languages ------------------------------------------------

export function searchIndex(db: Db): SearchEntry[] {
  const out: SearchEntry[] = []
  for (const booking of db.bookings) {
    const customer = byId(db.customers, booking.customerId)
    const tour = byId(db.tours, booking.tourId)
    const name = customer?.name ?? { en: "", fa: "" }
    const title = tour?.title ?? { en: "", fa: "" }
    out.push({
      kind: "booking",
      id: booking.id,
      title: { en: name.en, fa: name.fa },
      detail: { en: title.en, fa: title.fa },
      meta: booking.status,
      picture: null,
      text: foldText(`${booking.id} ${booking.id.replace("-", "")} ${name.en} ${name.fa} ${title.en} ${title.fa}`),
    })
  }
  for (const customer of db.customers) {
    if (customer.deactivated) continue
    out.push({
      kind: "customer",
      id: customer.id,
      title: { en: customer.name.en, fa: customer.name.fa },
      detail: { en: customer.city.en, fa: customer.city.fa },
      meta: customer.countryCode,
      picture: customer.avatarSeed,
      // The e-mail finds the person, as staff search by it, but it is never shown here nor put in an address: the row opens by id.
      text: foldText(`${customer.name.en} ${customer.name.fa} ${customer.city.en} ${customer.city.fa} ${customer.email}`),
    })
  }
  for (const tour of db.tours) {
    out.push({
      kind: "tour",
      id: tour.id,
      title: { en: tour.title.en, fa: tour.title.fa },
      detail: { en: tour.slug, fa: tour.slug },
      meta: String(tour.durationDays),
      picture: tour.photoIds[0] ?? null,
      text: foldText(`${tour.title.en} ${tour.title.fa} ${tour.slug}`),
    })
  }
  for (const invoice of db.invoices) {
    const view = invoiceView(db, invoice)
    const customer = byId(db.customers, invoice.customerId)
    out.push({
      kind: "invoice",
      id: invoice.id,
      title: { en: customer?.name.en ?? "", fa: customer?.name.fa ?? "" },
      detail: { en: invoice.bookingId, fa: invoice.bookingId },
      meta: `${view.status}:${invoice.totalCents}`,
      picture: null,
      text: foldText(`${invoice.id} ${invoice.id.replace("-", "")} ${invoice.bookingId} ${customer?.name.en ?? ""} ${customer?.name.fa ?? ""}`),
    })
  }
  return out
}

// ---- The staff member's inbox (§10.1): All, Mentions, System, and what waits on a decision --------------------------------------------

export function staffInbox(db: Db, staffId: string) {
  const me = byId(db.staff, staffId)
  const items = db.notifications.filter((item) => item.recipientId === staffId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  // A refund request waits on a decision: it is the refunds row itself, so approving it here is approving it in the queue (P7e) and in the
  // traveler's tracker (P6b). The newest request first.
  const decisions = actionCenter(db)
    .pendingRefunds.map((refund) => {
      const booking = byId(db.bookings, refund.bookingId)
      const customer = booking ? byId(db.customers, booking.customerId) : undefined
      return { refund, booking: booking ?? null, customerName: customer?.name ?? null, paidCents: booking ? bookingMoney(db, booking).paidCents : 0 }
    })
    .sort((a, b) => b.refund.requestedAt.localeCompare(a.refund.requestedAt))
  // A mention is a colleague's note on a booking that names this person as @First. The seed writes none: P7b's notes add them.
  const handle = me ? `@${me.name.en.split(" ")[0]?.toLowerCase()}` : null
  const mentions = handle
    ? db.bookings.flatMap((booking) =>
        booking.notes
          .filter((note) => note.staffId !== staffId && `${note.body.en} ${note.body.fa}`.toLowerCase().includes(handle))
          .map((note) => ({ bookingId: booking.id, note, author: byId(db.staff, note.staffId) ?? null })),
      )
    : []
  const since = addDays(db.today, -1)
  return { items, decisions, mentions, unread: items.filter((item) => !item.read).length, newToday: items.filter((item) => item.createdAt.slice(0, 10) >= since).length }
}
export type StaffInbox = ReturnType<typeof staffInbox>
