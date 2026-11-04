import { ApiError } from "@/lib/api/errors"
import { collectionOf, updateOverlay } from "@/lib/api/overlay-store"
import { addDays, demoToday, diffDays, nowInstant } from "@/lib/clock"
import { chargedAmount, RATES } from "@/lib/currency"
import { byId, type CollectionName, type Db, type RowOf } from "@/lib/mock/db"
import { SARA_ID } from "@/lib/mock/ids"
import { codeOf } from "@/lib/mock/rng"
import { BALANCE_DUE_DAYS, DEPOSIT_PCT, quote, refundPct, type QuoteExtra } from "@/lib/pricing"
import type { Extra, TourCore } from "@/lib/schemas/catalog"
import type { Booking, Lead, Payment, PaymentMethod, Refund, Review, ScheduleItem } from "@/lib/schemas/commerce"
import type { AuditEvent, Notification, Thread } from "@/lib/schemas/content"
import type { Application } from "@/lib/schemas/people"

import { bookingMoney, departureById } from "./selectors/core"

/**
 * What a visitor can change. Each function checks against the live book, writes only to the overlay, and returns the new
 * record. Seats, totals and KPIs need no updating: selectors count them from the records, so a new booking shows up
 * everywhere at once (§4: booking → traveler area → admin).
 */

const SYSTEM_ACTOR = "stf-daniel-rezaei"

let counter = 0
/** A fresh id for a visitor's record: unique across reloads, because the clock is in it. */
const freshId = (prefix: string) => `${prefix}${codeOf(6, nowInstant(), ++counter).toLowerCase()}`

export function createRecord<K extends CollectionName>(name: K, row: RowOf<K>) {
  updateOverlay((draft) => {
    collectionOf(draft, name).created[(row as { id: string }).id] = row as Record<string, unknown> & { id: string }
  })
  return row
}

export function updateRecord<K extends CollectionName>(db: Db, name: K, id: string, patch: Partial<RowOf<K>>): RowOf<K> {
  const row = byId(db[name] as readonly { id: string }[], id)
  if (!row) throw new ApiError("not_found", `${name} ${id}`)
  updateOverlay((draft) => {
    const collection = collectionOf(draft, name)
    collection.patched[id] = { ...collection.patched[id], ...(patch as object) }
  })
  return { ...row, ...patch } as RowOf<K>
}

export function removeRecord<K extends CollectionName>(name: K, id: string) {
  updateOverlay((draft) => {
    const collection = collectionOf(draft, name)
    delete collection.created[id]
    delete collection.patched[id]
    if (!collection.removed.includes(id)) collection.removed.push(id)
  })
}

const audit = (action: AuditEvent["action"], entityType: AuditEvent["entityType"], entityId: string, actorId = SYSTEM_ACTOR): AuditEvent => ({
  id: `aud-${freshId("v")}`,
  actorId,
  action,
  entityType,
  entityId,
  ip: "192.0.2.1",
  createdAt: nowInstant(),
})

const notify = (recipientId: string, kind: Notification["kind"], title: Notification["title"], body: Notification["body"], href: string): Notification => ({
  id: `ntf-${freshId("v")}`,
  audience: "traveler",
  recipientId,
  kind,
  title,
  body,
  href,
  read: false,
  createdAt: nowInstant(),
})

// ---- Leads --------------------------------------------------------------------------------------------------------

export type NewLead = Pick<Lead, "email" | "phone" | "countryCode" | "destinationId" | "valueCents" | "travelers" | "preferredMonth" | "brief"> & { name: string; request: string }

/** A request from /plan-a-trip, in the shape of a seeded lead, so `/admin/leads` (P7f) can't tell them apart. It goes to whichever sales designer holds the fewest open leads. */
export function createLead(db: Db, input: NewLead): Lead {
  const sales = db.staff.filter((person) => person.role === "sales")
  const open = (id: string) => db.leads.filter((lead) => lead.ownerId === id && lead.stage !== "won" && lead.stage !== "lost").length
  const owner = [...sales].sort((a, b) => open(a.id) - open(b.id) || a.id.localeCompare(b.id))[0]
  const lead: Lead = {
    id: `led-${freshId("v")}`,
    name: { en: input.name, fa: input.name },
    email: input.email,
    phone: input.phone,
    countryCode: input.countryCode,
    destinationId: input.destinationId,
    stage: "new",
    valueCents: input.valueCents,
    travelers: input.travelers,
    preferredMonth: input.preferredMonth,
    request: { en: input.request, fa: input.request },
    ownerId: owner?.id ?? SYSTEM_ACTOR,
    source: "direct",
    bookingId: null,
    createdAt: nowInstant(),
    lastContactAt: null,
    brief: input.brief,
  }
  return createRecord("leads", lead)
}

// ---- Contact and applications ------------------------------------------------------------------------------------

export type NewContact = {
  name: string
  email: string
  phone: string | null
  topic: Thread["topic"]
  bookingRef: string | null
  subject: string
  body: string
  language: Thread["language"]
  callAt?: string
}

/** A message from the contact page: a real ticket in the support inbox, from someone who may have no account. A reference that matches a booking links it, and one that doesn't stays on `guest` as typed. */
export function createContactThread(db: Db, input: NewContact): Thread {
  const support = db.staff.filter((person) => person.role === "support")
  const open = (id: string) => db.threads.filter((thread) => thread.assigneeId === id && thread.status !== "resolved").length
  const assignee = [...support].sort((a, b) => open(a.id) - open(b.id) || a.id.localeCompare(b.id))[0]
  const highest = db.threads.reduce((top, thread) => Math.max(top, Number(thread.id.slice(4))), 0)
  const booking = input.bookingRef ? db.bookings.find((item) => item.id === input.bookingRef) : undefined
  const createdAt = nowInstant()
  const thread: Thread = {
    id: `TCK-${String(highest + 1).padStart(4, "0")}`,
    customerId: booking?.customerId ?? "",
    guest: { name: input.name, email: input.email, phone: input.phone, bookingRef: input.bookingRef },
    ...(input.callAt ? { callAt: input.callAt } : {}),
    bookingId: booking?.id ?? null,
    language: input.language,
    subject: input.subject,
    topic: input.topic,
    priority: "normal",
    status: "open",
    assigneeId: assignee?.id ?? SYSTEM_ACTOR,
    satisfaction: null,
    unreadByStaff: true,
    unreadByCustomer: false,
    messages: [{ id: `msg-${freshId("v")}`, from: "customer", staffId: null, body: input.body, createdAt }],
  }
  return createRecord("threads", thread)
}

export type NewApplication = Omit<Application, "id" | "status" | "createdAt">

export function createApplication(input: NewApplication): Application {
  return createRecord("applications", { ...input, id: `app-${freshId("v")}`, status: "new", createdAt: nowInstant() })
}

// ---- Bookings -----------------------------------------------------------------------------------------------------

export type NewBooking = {
  customerId: string
  departureId: string
  adults: number
  children: number
  infants: number
  travelerIds: string[]
  singleRooms: number
  extraIds: string[]
  couponCode?: string | null
  pay: "deposit" | "full" | "none"
  method: PaymentMethod
  channel?: Booking["channel"]
}

/** A reference nobody else has: B17's alphabet, drawn until it's free. */
function freshRef(db: Db) {
  for (;;) {
    const ref = `TRV-${codeOf(6, nowInstant(), ++counter)}`
    if (!byId(db.bookings, ref)) return ref
  }
}

export function createBooking(db: Db, input: NewBooking): Booking {
  const departure = departureById(db, input.departureId)
  if (!departure) throw new ApiError("not_found", `departure ${input.departureId}`)
  const seats = input.adults + input.children + input.infants
  if (seats < 1 || input.adults < 1) throw new ApiError("invalid", "A booking needs at least one adult")
  if (departure.startDate <= db.today) throw new ApiError("invalid", "This departure has already left")
  if (departure.seatsLeft < seats) throw new ApiError("sold_out", `${departure.seatsLeft} seats left on ${departure.id}`)
  const customer = byId(db.customers, input.customerId)
  if (!customer) throw new ApiError("not_found", `customer ${input.customerId}`)
  const tour = byId(db.tours, departure.tourId) as TourCore
  const coupon = input.couponCode ? db.coupons.find((item) => item.code === input.couponCode?.toUpperCase()) : null
  if (input.couponCode && (!coupon || coupon.startsAt > db.today || coupon.endsAt < db.today)) throw new ApiError("invalid", "This code isn't valid")
  const extras: QuoteExtra[] = input.extraIds.map((id) => byId(db.extras, id) as Extra)
  const priced = quote({
    unitPriceCents: departure.effectivePriceCents,
    singleSupplementCents: tour.singleSupplementCents,
    adults: input.adults,
    children: input.children,
    infants: input.infants,
    singleRooms: input.singleRooms,
    extras,
    coupon,
  })
  const today = demoToday()
  const now = nowInstant()
  const total = priced.totalCents
  const deposit = Math.round((total * DEPOSIT_PCT) / 100)
  const near = diffDays(today, departure.startDate) <= BALANCE_DUE_DAYS
  const schedule: ScheduleItem[] = near || input.pay === "full"
    ? [{ kind: "full", dueDate: today, amountCents: total }]
    : [
        { kind: "deposit", dueDate: today, amountCents: deposit },
        { kind: "balance", dueDate: addDays(departure.startDate, -BALANCE_DUE_DAYS), amountCents: total - deposit },
      ]
  const paidNow = input.pay === "none" ? 0 : (schedule[0] as ScheduleItem).amountCents
  const ref = freshRef(db)
  const status: Booking["status"] = input.pay === "none" ? "pending" : paidNow >= total ? "fully_paid" : "deposit_paid"
  const booking: Booking = {
    id: ref,
    customerId: customer.id,
    tourId: tour.id,
    departureId: departure.id,
    startDate: departure.startDate,
    endDate: departure.endDate,
    adults: input.adults,
    children: input.children,
    infants: input.infants,
    travelerIds: input.travelerIds,
    singleRooms: input.singleRooms,
    lines: priced.lines,
    totalCents: total,
    schedule,
    status,
    channel: input.channel ?? "direct",
    agentId: null,
    assigneeId: SYSTEM_ACTOR,
    couponId: priced.discountCents > 0 && coupon ? coupon.id : null,
    currency: customer.currency,
    createdAt: now,
    cancelledAt: null,
    notes: [],
  }
  updateOverlay((draft) => {
    collectionOf(draft, "bookings").created[ref] = booking
    const invoiceId = `INV-${String(200000 + counter * 13 + Math.floor(Math.random() * 90000)).slice(0, 6)}`
    collectionOf(draft, "invoices").created[invoiceId] = {
      id: invoiceId,
      bookingId: ref,
      customerId: customer.id,
      lines: priced.lines,
      totalCents: total,
      issueDate: today,
      dueDate: (schedule[0] as ScheduleItem).dueDate,
      voided: false,
    }
    if (paidNow > 0) {
      const payment = makePayment(booking, paidNow, input.method, (schedule[0] as ScheduleItem).kind)
      collectionOf(draft, "payments").created[payment.id] = payment
    }
    const event = audit("booking.created", "booking", ref)
    collectionOf(draft, "audit").created[event.id] = event
    const notice = notify(customer.id, "booking", { en: "Your booking is in", fa: "رزروتان ثبت شد" }, { en: `Reference ${ref}. We'll be in touch with the next steps.`, fa: `شماره رزرو ${ref}. برای قدم‌های بعدی با شما تماس می‌گیریم.` }, `/account/trips/${ref}`)
    collectionOf(draft, "notifications").created[notice.id] = notice
  })
  return booking
}

function makePayment(booking: Pick<Booking, "id" | "customerId" | "currency">, amountCents: number, method: PaymentMethod, kind: Payment["kind"]): Payment {
  return {
    id: `pay-${freshId("v")}`,
    bookingId: booking.id,
    customerId: booking.customerId,
    kind,
    amountCents,
    method,
    status: "succeeded",
    currency: booking.currency,
    chargedAmount: chargedAmount(amountCents, booking.currency),
    fxRate: RATES[booking.currency],
    reference: `DEMO-${codeOf(8, nowInstant(), ++counter)}`,
    giftCardId: null,
    createdAt: nowInstant(),
  }
}

export function recordPayment(db: Db, bookingId: string, amountCents: number, method: PaymentMethod): Payment {
  const booking = byId(db.bookings, bookingId)
  if (!booking) throw new ApiError("not_found", `booking ${bookingId}`)
  const money = bookingMoney(db, booking)
  if (booking.status === "cancelled") throw new ApiError("invalid", "This booking is cancelled")
  if (amountCents <= 0 || amountCents > money.dueCents) throw new ApiError("invalid", "The amount doesn't fit what's due")
  const kind: Payment["kind"] = amountCents === booking.totalCents ? "full" : money.paidCents === 0 ? "deposit" : "balance"
  const payment = makePayment(booking, amountCents, method, kind)
  updateOverlay((draft) => {
    collectionOf(draft, "payments").created[payment.id] = payment
    const bookings = collectionOf(draft, "bookings")
    const status: Booking["status"] = money.paidCents + amountCents >= booking.totalCents ? "fully_paid" : "deposit_paid"
    bookings.patched[bookingId] = { ...bookings.patched[bookingId], status }
    const event = audit("payment.recorded", "payment", payment.id)
    collectionOf(draft, "audit").created[event.id] = event
  })
  return payment
}

/** Cancels a booking: its seats go back at once, and the policy decides what's owed back. */
export function cancelBooking(db: Db, bookingId: string, reason: Refund["reason"]): { booking: Booking; refund: Refund | null } {
  const booking = byId(db.bookings, bookingId)
  if (!booking) throw new ApiError("not_found", `booking ${bookingId}`)
  if (booking.status === "cancelled" || booking.status === "completed") throw new ApiError("invalid", "This booking can't be cancelled")
  const now = nowInstant()
  const money = bookingMoney(db, booking)
  const tour = byId(db.tours, booking.tourId) as TourCore
  const pct = refundPct(diffDays(demoToday(), booking.startDate), tour.freeCancellation)
  const paymentRow = db.payments.find((payment) => payment.bookingId === bookingId && payment.status === "succeeded")
  const refund: Refund | null =
    paymentRow && money.paidCents > 0 && pct > 0
      ? {
          id: `rfd-${freshId("v")}`,
          bookingId,
          customerId: booking.customerId,
          paymentId: paymentRow.id,
          amountCents: Math.round((money.paidCents * pct) / 100),
          status: "pending",
          reason,
          requestedAt: now,
          processedAt: null,
          processedBy: null,
        }
      : null
  updateOverlay((draft) => {
    const bookings = collectionOf(draft, "bookings")
    bookings.patched[bookingId] = { ...bookings.patched[bookingId], status: "cancelled", cancelledAt: now }
    if (refund) collectionOf(draft, "refunds").created[refund.id] = refund
    const event = audit("booking.status_changed", "booking", bookingId)
    collectionOf(draft, "audit").created[event.id] = event
  })
  return { booking: { ...booking, status: "cancelled", cancelledAt: now }, refund }
}

export function setBookingStatus(db: Db, bookingId: string, status: Booking["status"]) {
  const updated = updateRecord(db, "bookings", bookingId, { status })
  const event = audit("booking.status_changed", "booking", bookingId)
  createRecord("audit", event)
  return updated
}

export function addBookingNote(db: Db, bookingId: string, staffId: string, body: Booking["notes"][number]["body"]) {
  const booking = byId(db.bookings, bookingId)
  if (!booking) throw new ApiError("not_found", `booking ${bookingId}`)
  return updateRecord(db, "bookings", bookingId, { notes: [...booking.notes, { staffId, body, createdAt: nowInstant() }] })
}

export function decideRefund(db: Db, refundId: string, decision: "completed" | "rejected", staffId: string) {
  const refund = byId(db.refunds, refundId)
  if (!refund) throw new ApiError("not_found", `refund ${refundId}`)
  if (refund.status !== "pending") throw new ApiError("invalid", "This refund has been decided")
  const updated = updateRecord(db, "refunds", refundId, { status: decision, processedAt: nowInstant(), processedBy: staffId })
  createRecord("audit", audit(decision === "completed" ? "refund.approved" : "refund.rejected", "refund", refundId, staffId))
  return updated
}

// ---- Reviews ----------------------------------------------------------------------------------------------------------

export type NewReview = Pick<Review, "tourId" | "bookingId" | "customerId" | "authorName" | "authorCountry" | "language" | "rating" | "scores" | "travelerType" | "body" | "photoIds">

export function submitReview(input: NewReview): Review {
  const review: Review = { ...input, id: `rev-${freshId("v")}`, helpful: 0, status: "published", reply: null, createdAt: nowInstant() }
  return createRecord("reviews", review)
}

export function askQuestion(input: { tourId: string; name: string; question: string }) {
  return createRecord("tourQuestions", { id: `tq-${freshId("v")}`, tourId: input.tourId, name: input.name, question: input.question, createdAt: demoToday() })
}

export function joinWaitlist(db: Db, departureId: string, seats: number, customerId: string = SARA_ID) {
  const departure = departureById(db, departureId)
  if (!departure) throw new ApiError("not_found", `departure ${departureId}`)
  return createRecord("waitlist", { id: `wl-${freshId("v")}`, departureId, customerId, seats, createdAt: demoToday() })
}

export function voteHelpful(db: Db, reviewId: string) {
  const review = byId(db.reviews, reviewId)
  if (!review) throw new ApiError("not_found", `review ${reviewId}`)
  return updateRecord(db, "reviews", reviewId, { helpful: review.helpful + 1 })
}

// ---- Support and notifications --------------------------------------------------------------------------------------------

export function sendThreadMessage(db: Db, threadId: string, from: "customer" | "staff", body: string, staffId: string | null = null): Thread {
  const thread = byId(db.threads, threadId)
  if (!thread) throw new ApiError("not_found", `thread ${threadId}`)
  const message = { id: `msg-${freshId("v")}`, from, staffId, body, createdAt: nowInstant() }
  return updateRecord(db, "threads", threadId, {
    messages: [...thread.messages, message],
    status: from === "customer" ? "open" : "waiting",
    unreadByStaff: from === "customer",
    unreadByCustomer: from === "staff",
  })
}

export function markNotificationsRead(db: Db, recipientId: string, ids?: string[]) {
  const unread = db.notifications.filter((item) => item.recipientId === recipientId && !item.read && (!ids || ids.includes(item.id)))
  updateOverlay((draft) => {
    const collection = collectionOf(draft, "notifications")
    for (const item of unread) {
      if (item.id in collection.created) (collection.created[item.id] as Record<string, unknown>).read = true
      else collection.patched[item.id] = { ...collection.patched[item.id], read: true }
    }
  })
  return unread.length
}

