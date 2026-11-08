import { ApiError } from "@/lib/api/errors"
import { collectionOf, updateOverlay } from "@/lib/api/overlay-store"
import { addMonths, demoToday, diffDays, monthOf, nowInstant, type ISODate } from "@/lib/clock"
import { chargedAmount, chargedUnits, RATES } from "@/lib/currency"
import { byId, type CollectionName, type Db, type RowOf } from "@/lib/mock/db"
import { SARA_ID } from "@/lib/mock/ids"
import { codeOf } from "@/lib/mock/rng"
import { amendSchedule, couponProblem, paymentSchedule, quote, refundPct, requote, roundPrice, type PaymentPlan, type Quote, type QuoteAdjustment, type QuoteExtra, type RequoteChange } from "@/lib/pricing"
import type { Blackout, Departure, Extra, TourCore } from "@/lib/schemas/catalog"
import type { Booking, BookingPricing, GiftCard, Invoice, Lead, Payment, PaymentMethod, Refund, Review, ScheduleItem } from "@/lib/schemas/commerce"
import type { DisplayCurrency } from "@/lib/schemas/common"
import type { AuditEvent, Notification, Thread } from "@/lib/schemas/content"
import type { Application, Customer, RewardEvent, SavedPaymentMethod, Traveler, TravelDocument, WishlistCollection } from "@/lib/schemas/people"
import { EARN_WAYS, POINT_CENTS, REDEEM_CATALOG } from "@/lib/account/programme"
import { judgeMove, type MoveFacts } from "@/lib/admin/booking-flow"
import { consoleAdjustments, pricingTouched, samePricing } from "@/lib/admin/console-price"
import { recurrenceDates, type RecurrenceRule } from "@/lib/admin/recurrence"
import { buildDeparture, departureId } from "@/lib/mock/gen/departures"
import { rewardLabels } from "@/lib/mock/content/phrases/ops"

import { bookingMoney, couponView, departureById, giftCardView, offeredExtraIds, seatsOf } from "./selectors/core"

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

const audit = (action: AuditEvent["action"], entityType: AuditEvent["entityType"], entityId: string, actorId = SYSTEM_ACTOR, detail?: AuditEvent["detail"]): AuditEvent => ({
  id: `aud-${freshId("v")}`,
  actorId,
  action,
  entityType,
  entityId,
  ip: "192.0.2.1",
  createdAt: nowInstant(),
  ...(detail ? { detail } : {}),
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
  /** "none" writes a payment that waits for the money (a transfer); "link" writes none: a payment link was sent instead (P7b). */
  pay: "deposit" | "full" | "none" | "link"
  method: PaymentMethod
  channel?: Booking["channel"]
  /** How it's split. Without one, `pay` decides: "full" is all at once, and anything else a deposit and a balance. */
  plan?: PaymentPlan
  /** The currency it's charged in. Without one, the customer's. */
  currency?: DisplayCurrency
  /** The checkout's draft: a second confirm of the same one returns the booking the first made. */
  draftId?: string
  /** What the payment row says. Without one, a demo reference. */
  reference?: string
  /** A gift card paying first, whatever else pays the rest (DECISIONS P5a). */
  giftCardCode?: string | null
  billing?: Invoice["billing"]
  /** A guest's record, written with the booking: the customer doesn't exist until now. */
  newCustomer?: Customer
  // The console's wizard (P7b). The price is still `quote`'s: these are its inputs, not a second sum.
  /** Staff's seat price instead of the departure's, audited with its reason. */
  unitPriceCents?: number
  adjustments?: readonly QuoteAdjustment[]
  agentId?: string | null
  assigneeId?: string
  /** Who made it, for the audit: the console's staff member. Without one, the checkout's system actor. */
  actorId?: string
  /** What the audit says beside "created": a reason for a price change, the booking it was duplicated from. */
  auditDetail?: AuditEvent["detail"]
  pricing?: Booking["pricing"]
  notes?: Booking["notes"]
}

/** A reference nobody else has: B17's alphabet, drawn until it's free. */
function freshRef(db: Db) {
  for (;;) {
    const ref = `TRV-${codeOf(6, nowInstant(), ++counter)}`
    if (!byId(db.bookings, ref)) return ref
  }
}

/** A code as someone typed it: any case, Persian digits, with or without the hyphens. */
const giftCardKey = (code: string) =>
  code
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")

export const findGiftCard = (db: Db, code: string) => {
  const key = giftCardKey(code)
  const card = key ? db.giftCards.find((item) => giftCardKey(item.code) === key) : undefined
  return card ? giftCardView(db, card) : null
}

export function createBooking(db: Db, input: NewBooking): Booking {
  const already = input.draftId ? db.bookings.find((item) => item.draftId === input.draftId) : undefined
  if (already) return already
  const departure = departureById(db, input.departureId)
  if (!departure) throw new ApiError("not_found", `departure ${input.departureId}`)
  const seats = input.adults + input.children + input.infants
  if (seats < 1 || input.adults < 1) throw new ApiError("invalid", "A booking needs at least one adult")
  if (departure.startDate <= db.today) throw new ApiError("invalid", "This departure has already left")
  if (departure.seatsLeft < seats) throw new ApiError("sold_out", `${departure.seatsLeft} seats left on ${departure.id}`)
  const customer = input.newCustomer ?? byId(db.customers, input.customerId)
  if (!customer) throw new ApiError("not_found", `customer ${input.customerId}`)
  const tour = byId(db.tours, departure.tourId) as TourCore
  const coupon = input.couponCode ? db.coupons.find((item) => item.code === input.couponCode?.toUpperCase()) : null
  if (input.couponCode && (!coupon || coupon.startsAt > db.today || coupon.endsAt < db.today)) throw new ApiError("invalid", "This code isn't valid")
  const extras: QuoteExtra[] = input.extraIds.map((id) => byId(db.extras, id) as Extra)
  const priced = quote({
    unitPriceCents: input.unitPriceCents ?? departure.effectivePriceCents,
    singleSupplementCents: tour.singleSupplementCents,
    adults: input.adults,
    children: input.children,
    infants: input.infants,
    singleRooms: input.singleRooms,
    extras,
    coupon,
    adjustments: input.adjustments,
  })
  const today = demoToday()
  const now = nowInstant()
  const total = priced.totalCents
  const schedule = paymentSchedule(total, today, departure.startDate, input.plan ?? (input.pay === "full" ? "full" : "deposit"))
  const first = schedule[0] as ScheduleItem
  const gift = input.giftCardCode ? findGiftCard(db, input.giftCardCode) : null
  if (input.giftCardCode && (!gift || gift.status !== "active")) throw new ApiError("invalid", "This gift card can't be used")
  // The card pays first. What it doesn't cover of today's part is what the method pays, now or when the money arrives.
  const giftCents = gift ? Math.min(first.amountCents, gift.balanceCents) : 0
  const restCents = first.amountCents - giftCents
  const paidNow = giftCents + (input.pay === "none" || input.pay === "link" ? 0 : restCents)
  const ref = freshRef(db)
  const status: Booking["status"] = paidNow >= total ? "fully_paid" : paidNow >= first.amountCents ? "deposit_paid" : "pending"
  const currency = input.currency ?? customer.currency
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
    agentId: input.agentId ?? null,
    assigneeId: input.assigneeId ?? SYSTEM_ACTOR,
    couponId: priced.discountCents > 0 && coupon ? coupon.id : null,
    currency,
    createdAt: now,
    cancelledAt: null,
    notes: input.notes ?? [],
    ...(input.draftId ? { draftId: input.draftId } : {}),
    ...(input.pricing ? { pricing: input.pricing } : {}),
  }
  updateOverlay((draft) => {
    if (input.newCustomer) collectionOf(draft, "customers").created[customer.id] = customer as unknown as Record<string, unknown> & { id: string }
    collectionOf(draft, "bookings").created[ref] = booking
    const invoiceId = `INV-${String(200000 + counter * 13 + Math.floor(Math.random() * 90000)).slice(0, 6)}`
    collectionOf(draft, "invoices").created[invoiceId] = {
      id: invoiceId,
      bookingId: ref,
      customerId: customer.id,
      lines: priced.lines,
      totalCents: total,
      issueDate: today,
      dueDate: first.dueDate,
      voided: false,
      ...(input.billing ? { billing: input.billing } : {}),
    }
    const addPayment = (payment: Payment) => {
      collectionOf(draft, "payments").created[payment.id] = payment
    }
    // A checkout charges to the cent, in the very steps the page printed. The rest of what it pays is what's left of today's part after the card.
    const exact = Boolean(input.draftId)
    const charged = (cents: number) => (exact ? chargedUnits(cents, currency) : chargedAmount(cents, currency))
    const giftCharged = exact ? chargedUnits(giftCents, currency) : chargedAmount(giftCents, currency)
    if (gift && giftCents > 0) addPayment({ ...makePayment(booking, giftCents, "gift_card", first.kind), reference: gift.code, giftCardId: gift.id, chargedAmount: giftCharged })
    if (restCents > 0 && input.pay !== "link") {
      const rest = makePayment(booking, restCents, input.method, first.kind)
      const chargedRest = gift && exact ? charged(first.amountCents) - giftCharged : charged(restCents)
      // A method that waits for the money writes a row that says so: nothing in the ledger, seats only held, until someone sees it arrive.
      const waitingReference = input.method === "bank_transfer" ? `TRF-${ref.slice(4)}` : input.method === "usdt" ? `TRC20-${ref.slice(4)}` : null
      addPayment({ ...rest, status: input.pay === "none" ? "pending" : "succeeded", chargedAmount: chargedRest, reference: input.reference ?? waitingReference ?? rest.reference })
    }
    const event = audit("booking.created", "booking", ref, input.actorId ?? SYSTEM_ACTOR, input.auditDetail)
    collectionOf(draft, "audit").created[event.id] = event
    const notice = notify(customer.id, "booking", { en: "Your booking is in", fa: "رزروتان ثبت شد" }, { en: `Reference ${ref}. We'll be in touch with the next steps.`, fa: `شماره رزرو ${ref}. برای قدم‌های بعدی با شما تماس می‌گیریم.` }, `/account/trips/${ref}`)
    collectionOf(draft, "notifications").created[notice.id] = notice
  })
  return booking
}

// ---- The checkout's door (P5a) ------------------------------------------------------------------------------------

export type CheckoutTraveler = {
  /** A saved traveler picked from the customer's own: the row is used again. */
  savedId: string | null
  kind: Traveler["kind"]
  givenName: string
  familyName: string
  gender: Traveler["gender"]
  dateOfBirth: string
  nationality: string
  /** Whole, as typed. It stops here: the book keeps the last four. */
  passportNumber: string
  passportExpiry: string
  dietary: Traveler["dietary"]
  accessibility: boolean
  /** "Save to my travelers", for someone with an account. */
  save: boolean
}

export type CheckoutInput = {
  draftId: string
  /** The signed-in customer, or null for a guest, whose record is made here. */
  customerId: string | null
  contact: { email: string; phone: string; country: string; locale: Customer["locale"] }
  travelers: CheckoutTraveler[]
  departureId: string
  adults: number
  children: number
  infants: number
  singleRooms: number
  extraIds: string[]
  couponCode: string | null
  giftCardCode: string | null
  plan: PaymentPlan
  method: PaymentMethod
  /** What the payment row says: "Visa •••• 4242", "Apple Pay". A card's number never comes this far. */
  reference: string | null
  currency: DisplayCurrency
  billing: NonNullable<Invoice["billing"]>
}

const fullName = (person: Pick<CheckoutTraveler, "givenName" | "familyName">) => `${person.givenName} ${person.familyName}`.trim()

/** The last four of a passport, as the book keeps every one (schemas/people.ts). */
const maskPassport = (number: string) => `•••• ${number.replace(/\s/g, "").slice(-4)}`

/** Who pays with what: a method that needs the money to arrive books on "none", and the booking waits as "pending". */
export const paysNow = (method: PaymentMethod) => method !== "bank_transfer" && method !== "usdt"

/**
 * Everything a confirmed checkout writes, once: a guest's customer record, the travelers, the booking, its payment and its invoice. The price isn't an argument: it's worked out again here from the book, the same way the page did.
 */
export function createCheckoutBooking(db: Db, input: CheckoutInput): Booking {
  const already = db.bookings.find((item) => item.draftId === input.draftId)
  if (already) return already
  const departure = departureById(db, input.departureId)
  if (!departure) throw new ApiError("not_found", `departure ${input.departureId}`)
  const tour = byId(db.tours, departure.tourId) as TourCore
  const offered = offeredExtraIds(tour)
  if (input.extraIds.some((id) => !offered.includes(id))) throw new ApiError("invalid", "An extra this tour doesn't offer")
  if (input.couponCode) {
    const known = db.coupons.find((item) => item.code === input.couponCode?.toUpperCase())
    if (!known) throw new ApiError("invalid", "This code isn't valid")
    const seats = quote({ unitPriceCents: departure.effectivePriceCents, singleSupplementCents: tour.singleSupplementCents, adults: input.adults, children: input.children, infants: input.infants, singleRooms: input.singleRooms, extras: input.extraIds.map((id) => byId(db.extras, id) as Extra) })
    if (couponProblem(couponView(db, known), seats.subtotalCents, db.today)) throw new ApiError("invalid", "This code can't be used")
  }
  const lead = input.travelers[0]
  const existing = input.customerId ? byId(db.customers, input.customerId) : db.customers.find((item) => item.id.startsWith("cus-v") && item.email === input.contact.email)
  const now = nowInstant()
  const id = existing?.id ?? `cus-${freshId("v")}`
  const leadName = lead ? fullName(lead) : input.billing.name
  const newCustomer: Customer | undefined = existing
    ? undefined
    : {
        id,
        name: { en: leadName, fa: leadName },
        email: input.contact.email,
        phone: input.contact.phone,
        countryCode: input.contact.country,
        city: { en: input.billing.city, fa: input.billing.city },
        locale: input.contact.locale,
        currency: input.currency,
        avatarSeed: id,
        tags: [],
        preferences: { styles: [], note: null },
        referredBy: null,
        source: "direct",
        createdAt: now,
        deactivated: false,
      }
  const travelerIds = input.travelers.map((person, index) => {
    const saved = person.savedId ? byId(db.travelers, person.savedId) : undefined
    const passport = { masked: maskPassport(person.passportNumber), expiry: person.passportExpiry }
    if (saved) {
      updateRecord(db, "travelers", saved.id, { passport, dietary: person.dietary, accessibilityFlag: person.accessibility })
      return saved.id
    }
    const row: Traveler = {
      id: `trv-${freshId("v")}`,
      customerId: id,
      name: { en: fullName(person), fa: fullName(person) },
      kind: person.kind,
      relationship: index === 0 ? "self" : person.kind === "adult" ? "friend" : "child",
      gender: person.gender,
      dateOfBirth: person.dateOfBirth,
      nationality: person.nationality,
      passport,
      dietary: person.dietary,
      medicalFlag: false,
      accessibilityFlag: person.accessibility,
      ...(person.save ? {} : { bookingOnly: true }),
    }
    createRecord("travelers", row)
    return row.id
  })
  return createBooking(db, {
    customerId: id,
    departureId: input.departureId,
    adults: input.adults,
    children: input.children,
    infants: input.infants,
    travelerIds,
    singleRooms: input.singleRooms,
    extraIds: input.extraIds,
    couponCode: input.couponCode,
    pay: paysNow(input.method) ? (input.plan === "full" ? "full" : "deposit") : "none",
    method: input.method,
    plan: input.plan,
    currency: input.currency,
    draftId: input.draftId,
    reference: input.reference ?? undefined,
    giftCardCode: input.giftCardCode,
    billing: input.billing,
    newCustomer,
  })
}

export type GiftPurchase = {
  draftId: string
  design: string
  amount: number
  currency: DisplayCurrency
  cents: number
  to: string
  toEmail: string
  from: string
  message: string
  deliverOn: string
  method: PaymentMethod
  reference: string
  customerId: string | null
  billing: { name: string; email: string; address: string; city: string; postal: string; country: string }
}

/** Valid for 24 months from the day it's issued, as the gift card page says. */
const GIFT_MONTHS = 24

/**
 * A gift card, paid for: a row in `giftCards`, and its code works at payment straight away. No row in `payments`: a card sold is money owed in trips, not revenue, so the ledger sees it when it's spent, as a `gift_card` payment on a booking (DECISIONS P5a).
 */
export function buyGiftCard(db: Db, input: GiftPurchase): GiftCard {
  const already = db.giftCards.find((item) => item.purchase?.draftId === input.draftId)
  if (already) return already
  const today = demoToday()
  const code = codeOf(8, nowInstant(), ++counter)
  const card: GiftCard = {
    id: `gft-${freshId("v")}`,
    code: `KARVAN-${code.slice(0, 4)}-${code.slice(4)}`,
    initialCents: input.cents,
    purchaserId: input.customerId,
    recipientName: { en: input.to, fa: input.to },
    recipientEmail: input.toEmail,
    message: input.message ? { en: input.message, fa: input.message } : null,
    issuedAt: today,
    expiresAt: addMonths(today, GIFT_MONTHS),
    purchase: { draftId: input.draftId, design: input.design, fromName: input.from, amount: input.amount, currency: input.currency, deliverOn: input.deliverOn, method: input.method, reference: input.reference, billing: input.billing },
  }
  return createRecord("giftCards", card)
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

export function recordPayment(db: Db, bookingId: string, amountCents: number, method: PaymentMethod, actorId = SYSTEM_ACTOR, reference?: string): Payment {
  const booking = byId(db.bookings, bookingId)
  if (!booking) throw new ApiError("not_found", `booking ${bookingId}`)
  const money = bookingMoney(db, booking)
  if (booking.status === "cancelled") throw new ApiError("invalid", "This booking is cancelled")
  if (amountCents <= 0 || amountCents > money.dueCents) throw new ApiError("invalid", "The amount doesn't fit what's due")
  const kind: Payment["kind"] = amountCents === booking.totalCents ? "full" : money.paidCents === 0 ? "deposit" : "balance"
  const made = { ...makePayment(booking, amountCents, method, kind), ...(reference ? { reference } : {}) }
  // The last payment on a booking made at checkout closes it to the cent: what was shown as the total, less what has been charged.
  const closes = Boolean(booking.draftId) && amountCents === money.dueCents
  const chargedSoFar = db.payments.filter((item) => item.bookingId === bookingId && item.status === "succeeded").reduce((sum, item) => sum + item.chargedAmount, 0)
  const payment = closes ? { ...made, chargedAmount: Math.round((chargedUnits(booking.totalCents, booking.currency) - chargedSoFar) * 100) / 100 } : made
  updateOverlay((draft) => {
    collectionOf(draft, "payments").created[payment.id] = payment
    const bookings = collectionOf(draft, "bookings")
    const status: Booking["status"] = money.paidCents + amountCents >= booking.totalCents ? "fully_paid" : "deposit_paid"
    bookings.patched[bookingId] = { ...bookings.patched[bookingId], status }
    const event = audit("payment.recorded", "payment", payment.id, actorId, { booking: bookingId, amount: amountCents, method, from: booking.status, to: status })
    collectionOf(draft, "audit").created[event.id] = event
  })
  return payment
}

/** Cancels a booking: its seats go back at once, and the policy decides what's owed back. */
export function cancelBooking(db: Db, bookingId: string, reason: Refund["reason"], options: { pct?: number; actorId?: string } = {}): { booking: Booking; refund: Refund | null } {
  const booking = byId(db.bookings, bookingId)
  if (!booking) throw new ApiError("not_found", `booking ${bookingId}`)
  if (booking.status === "cancelled" || booking.status === "completed") throw new ApiError("invalid", "This booking can't be cancelled")
  const now = nowInstant()
  const money = bookingMoney(db, booking)
  const tour = byId(db.tours, booking.tourId) as TourCore
  // The policy's share (§8.3), unless staff choose another: the console shows both, and the audit keeps which.
  const policy = refundPct(diffDays(demoToday(), booking.startDate), tour.freeCancellation)
  const pct = options.pct === undefined ? policy : Math.max(0, Math.min(100, Math.round(options.pct)))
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
    const event = audit("booking.status_changed", "booking", bookingId, options.actorId ?? SYSTEM_ACTOR, { from: booking.status, to: "cancelled", pct, policy, refund: refund?.amountCents ?? 0 })
    collectionOf(draft, "audit").created[event.id] = event
  })
  return { booking: { ...booking, status: "cancelled", cancelledAt: now }, refund }
}

// ---- My Karvan (P6a): a traveler changing their own trip --------------------------------------------------------------------

/** A booking the session's customer may change: theirs, and neither cancelled nor over. Anyone else's reads as not found, as on the page. */
function ownChangeable(db: Db, bookingId: string, customerId: string) {
  const booking = byId(db.bookings, bookingId)
  if (!booking || booking.customerId !== customerId) throw new ApiError("not_found", `booking ${bookingId}`)
  if (booking.status === "cancelled" || booking.status === "completed") throw new ApiError("invalid", "This trip can't be changed")
  return booking
}

export const extraUnits = (db: Pick<Db, "extras">) => Object.fromEntries(db.extras.map((extra) => [extra.id, extra.unit])) as Record<string, Extra["unit"]>

/** What a new price does to a booking, written nowhere: the schedule by `amendSchedule`, the status by what's paid, and what comes back. The console's confirm shows this, and `applyPrice` writes exactly it. */
export function priceChange(db: Db, booking: Booking, priced: Quote) {
  const money = bookingMoney(db, booking)
  const { schedule, refundCents } = amendSchedule(booking.schedule, money.paidCents, priced.totalCents, demoToday())
  const paidUp = money.paidCents >= priced.totalCents
  const status: Booking["status"] = booking.status === "deposit_paid" || booking.status === "fully_paid" ? (paidUp ? "fully_paid" : "deposit_paid") : booking.status
  return { lines: priced.lines, schedule, refundCents, status, paidCents: money.paidCents, totalBefore: booking.totalCents, totalAfter: priced.totalCents, dueAfter: Math.max(0, priced.totalCents - money.paidCents) }
}
export type PriceChange = ReturnType<typeof priceChange>

/** A new price on a booking: the lines, the total, the schedule by `amendSchedule`, the status by what's paid, and a refund when what's paid is now more than the price. */
function applyPrice(db: Db, booking: Booking, priced: Quote, patch: Partial<Booking>, actorId = booking.customerId, action: AuditEvent["action"] = "booking.edited", detail?: AuditEvent["detail"]): { booking: Booking; refund: Refund | null } {
  const { schedule, refundCents, status } = priceChange(db, booking, priced)
  const paymentRow = db.payments.find((payment) => payment.bookingId === booking.id && payment.status === "succeeded")
  const refund: Refund | null =
    refundCents > 0 && paymentRow
      ? { id: `rfd-${freshId("v")}`, bookingId: booking.id, customerId: booking.customerId, paymentId: paymentRow.id, amountCents: refundCents, status: "pending", reason: { en: "The new dates cost less", fa: "تاریخ تازه ارزان‌تر است" }, requestedAt: nowInstant(), processedAt: null, processedBy: null }
      : null
  const next: Booking = { ...booking, ...patch, lines: priced.lines, totalCents: priced.totalCents, schedule, status }
  updateOverlay((draft) => {
    const bookings = collectionOf(draft, "bookings")
    bookings.patched[booking.id] = { ...bookings.patched[booking.id], ...patch, lines: priced.lines, totalCents: priced.totalCents, schedule, status }
    if (refund) collectionOf(draft, "refunds").created[refund.id] = refund
    const event = audit(action, "booking", booking.id, actorId, { ...detail, totalBefore: booking.totalCents, totalAfter: priced.totalCents, refund: refund?.amountCents ?? 0 })
    collectionOf(draft, "audit").created[event.id] = event
  })
  return { booking: next, refund }
}

/** An extra added from a trip's Add-ons tab, at the catalogue's price, through `requote`: the same sum the tab previewed. */
export function addBookingExtra(db: Db, bookingId: string, customerId: string, extraId: string) {
  const booking = ownChangeable(db, bookingId, customerId)
  const tour = byId(db.tours, booking.tourId) as TourCore
  const extra = byId(db.extras, extraId)
  if (!extra || !offeredExtraIds(tour).includes(extraId)) throw new ApiError("invalid", "This tour doesn't offer that")
  if (booking.lines.some((line) => line.extraId === extraId)) throw new ApiError("invalid", "Already on this trip")
  const added: QuoteExtra = { id: extra.id, name: extra.name, priceCents: extra.priceCents, unit: extra.unit }
  return applyPrice(db, booking, requote(booking.lines, extraUnits(db), { addExtras: [added] }), {})
}

export type TravelerInput = Pick<Traveler, "name" | "kind" | "relationship" | "gender" | "dateOfBirth" | "nationality" | "passport" | "dietary" | "medicalFlag" | "accessibilityFlag"> & { id?: string; save: boolean }

/**
 * A traveler saved from a trip's Travelers tab. An existing row of this customer is edited in place. A new one names a seat already paid
 * for, or, with every seat named, adds a seat at the fare of their age, re-priced by `requote`: the change the tab previewed.
 */
export function saveBookingTraveler(db: Db, bookingId: string, customerId: string, input: TravelerInput) {
  const booking = ownChangeable(db, bookingId, customerId)
  const { id, save, ...fields } = input
  if (id) {
    const row = byId(db.travelers, id)
    if (!row || row.customerId !== customerId || !booking.travelerIds.includes(id)) throw new ApiError("not_found", `traveler ${id}`)
    return { traveler: updateRecord(db, "travelers", id, fields), booking, refund: null }
  }
  const traveler: Traveler = { ...fields, id: `trv-${freshId("v")}`, customerId, ...(save ? {} : { bookingOnly: true }) }
  const seats = booking.adults + booking.children + booking.infants
  createRecord("travelers", traveler)
  const travelerIds = [...booking.travelerIds, traveler.id]
  if (booking.travelerIds.length < seats) {
    updateRecord(db, "bookings", booking.id, { travelerIds })
    return { traveler, booking: { ...booking, travelerIds }, refund: null }
  }
  const party = { adults: booking.adults + (fields.kind === "adult" ? 1 : 0), children: booking.children + (fields.kind === "child" ? 1 : 0), infants: booking.infants + (fields.kind === "infant" ? 1 : 0) }
  return { traveler, ...applyPrice(db, booking, requote(booking.lines, extraUnits(db), party), { travelerIds, ...party }) }
}

/** A booking staff may change (the console, P7b): any customer's, neither cancelled nor over. */
function changeable(db: Db, bookingId: string) {
  const booking = byId(db.bookings, bookingId)
  if (!booking) throw new ApiError("not_found", `booking ${bookingId}`)
  if (booking.status === "cancelled" || booking.status === "completed") throw new ApiError("invalid", "This booking can't be changed")
  return booking
}

/** The new price and dates of a move, before anything is written: My Karvan's Manage tab and the console's confirm both run this. */
function moveQuote(db: Db, booking: Booking, departureId: string) {
  const departure = departureById(db, departureId)
  const seats = booking.adults + booking.children + booking.infants
  if (!departure || departure.tourId !== booking.tourId || departure.cancelled || departure.startDate <= demoToday() || departure.id === booking.departureId) throw new ApiError("invalid", "That date can't be booked")
  if (departure.seatsLeft < seats) throw new ApiError("invalid", "Not enough seats on that date")
  const change: RequoteChange = { unitPriceCents: departure.salePriceCents ?? departure.priceCents }
  return { departure, priced: requote(booking.lines, extraUnits(db), change) }
}

/** What a move would do (the calendar's confirm, P7b): the same `requote` and `amendSchedule` the move itself runs, written nowhere. */
export function previewMove(db: Db, bookingId: string, departureId: string) {
  const booking = changeable(db, bookingId)
  const { departure, priced } = moveQuote(db, booking, departureId)
  return { ...priceChange(db, booking, priced), departure: { id: departure.id, startDate: departure.startDate, endDate: departure.endDate, seatsLeft: departure.seatsLeft } }
}

/**
 * Another date of the same tour, at its own price, re-priced by `requote`: the fare difference the Manage tab showed. A traveler moves their
 * own (`customerId`); staff move anyone's (`customerId` null, P7b) by the same sum, audited as theirs.
 */
export function moveBookingDates(db: Db, bookingId: string, customerId: string | null, departureId: string, actorId?: string) {
  const booking = customerId === null ? changeable(db, bookingId) : ownChangeable(db, bookingId, customerId)
  const { departure, priced } = moveQuote(db, booking, departureId)
  const detail = { from: booking.departureId, to: departure.id, fromDate: booking.startDate, toDate: departure.startDate }
  return applyPrice(db, booking, priced, { departureId: departure.id, startDate: departure.startDate, endDate: departure.endDate }, actorId ?? booking.customerId, customerId === null ? "booking.rescheduled" : "booking.edited", detail)
}

/** The first message about a trip: a thread with the trip's own coordinator, in the reader's language. Later ones go through `sendThreadMessage`. */
export function startBookingThread(db: Db, bookingId: string, customerId: string, input: { subject: string; body: string; language: "en" | "fa"; topic: Thread["topic"] }): Thread {
  const booking = byId(db.bookings, bookingId)
  if (!booking || booking.customerId !== customerId) throw new ApiError("not_found", `booking ${bookingId}`)
  const highest = db.threads.reduce((top, thread) => Math.max(top, Number(thread.id.slice(4))), 0)
  const thread: Thread = {
    id: `TCK-${String(highest + 1).padStart(4, "0")}`,
    customerId,
    bookingId,
    language: input.language,
    subject: input.subject,
    topic: input.topic,
    priority: "normal",
    status: "open",
    assigneeId: booking.assigneeId,
    satisfaction: null,
    unreadByStaff: true,
    unreadByCustomer: false,
    messages: [{ id: `msg-${freshId("v")}`, from: "customer", staffId: null, body: input.body, createdAt: nowInstant() }],
  }
  return createRecord("threads", thread)
}

/** Cancelling and paying from My Karvan: the console's own rules, after checking the trip is the session's. */
export function cancelOwnBooking(db: Db, bookingId: string, customerId: string, reason: Refund["reason"]) {
  ownChangeable(db, bookingId, customerId)
  return cancelBooking(db, bookingId, reason)
}

export function payOwnBooking(db: Db, bookingId: string, customerId: string, amountCents: number, method: PaymentMethod) {
  ownChangeable(db, bookingId, customerId)
  return recordPayment(db, bookingId, amountCents, method)
}

/** A reply in a trip's own thread, only if the thread is the session's. */
export function replyOwnThread(db: Db, threadId: string, customerId: string, body: string) {
  const thread = byId(db.threads, threadId)
  if (!thread || thread.customerId !== customerId) throw new ApiError("not_found", `thread ${threadId}`)
  return sendThreadMessage(db, threadId, "customer", body)
}

export function setBookingStatus(db: Db, bookingId: string, status: Booking["status"], actorId = SYSTEM_ACTOR) {
  const before = byId(db.bookings, bookingId)
  const updated = updateRecord(db, "bookings", bookingId, { status })
  createRecord("audit", audit("booking.status_changed", "booking", bookingId, actorId, { from: before?.status ?? null, to: status }))
  return updated
}

export function addBookingNote(db: Db, bookingId: string, staffId: string, body: Booking["notes"][number]["body"]) {
  const booking = byId(db.bookings, bookingId)
  if (!booking) throw new ApiError("not_found", `booking ${bookingId}`)
  if (!body.en.trim()) throw new ApiError("invalid", "A note needs words")
  const updated = updateRecord(db, "bookings", bookingId, { notes: [...booking.notes, { staffId, body, createdAt: nowInstant() }] })
  createRecord("audit", audit("booking.note_added", "booking", bookingId, staffId))
  return updated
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

export type NewReview = Pick<Review, "tourId" | "bookingId" | "customerId" | "authorName" | "authorCountry" | "language" | "rating" | "scores" | "travelerType" | "body" | "photoIds"> & { anonymous?: boolean }

const REVIEW_POINTS = EARN_WAYS.find((way) => way.id === "review")?.points ?? 150

export function submitReview(input: NewReview): Review {
  const review: Review = { ...input, id: `rev-${freshId("v")}`, helpful: 0, status: "published", reply: null, createdAt: nowInstant() }
  createRecord("reviews", review)
  // A trip's review earns its points once (P6b): the reward row's id is the booking's, as the seed's are, so writing again after a delete earns nothing more.
  if (review.bookingId && review.customerId) {
    createRecord("rewards", { id: `rwd-rev-b${review.bookingId.slice(4).toLowerCase()}`, customerId: review.customerId, kind: "review", points: REVIEW_POINTS, bookingId: review.bookingId, label: rewardLabels.review, createdAt: demoToday() })
  }
  return review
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

// ---- My Karvan II: a traveler's own rows (P6b) ------------------------------------------------------------------------
// Each finds the row in the live book and refuses one that isn't the session customer's with the same "not found" as one that doesn't
// exist (DECISIONS P6a.3): a page can't learn another customer's ids by trying them.

type Owned = "collections" | "savedMethods" | "reviews" | "travelers" | "documents" | "threads"
function ownRow<K extends Owned>(db: Db, name: K, id: string, customerId: string): RowOf<K> {
  const row = byId(db[name] as unknown as readonly { id: string; customerId: string | null }[], id)
  if (!row || row.customerId !== customerId) throw new ApiError("not_found", `${name} ${id}`)
  return row as unknown as RowOf<K>
}
const typed = (text: string) => ({ en: text, fa: text })
const cleanName = (text: string) => text.trim().replace(/\s+/g, " ").slice(0, 60)

/** A new board, empty or with a first tour. */
export function createOwnCollection(db: Db, customerId: string, name: string, tourId?: string): WishlistCollection {
  const title = cleanName(name)
  if (!title) throw new ApiError("invalid", "A collection needs a name")
  if (tourId && !byId(db.tours, tourId)) throw new ApiError("not_found", `tour ${tourId}`)
  const today = demoToday()
  return createRecord("collections", { id: `col-${freshId("v")}`, customerId, name: typed(title), createdAt: today, items: tourId ? [{ tourId, addedAt: today, note: null, priceAlert: false }] : [] })
}

export function renameOwnCollection(db: Db, id: string, customerId: string, name: string) {
  ownRow(db, "collections", id, customerId)
  const title = cleanName(name)
  if (!title) throw new ApiError("invalid", "A collection needs a name")
  return updateRecord(db, "collections", id, { name: typed(title) })
}

export function removeOwnCollection(db: Db, id: string, customerId: string) {
  ownRow(db, "collections", id, customerId)
  removeRecord("collections", id)
}

type ItemChange = { note?: string | null; priceAlert?: boolean }
/** A note or the price-drop alert on one saved tour; `null` takes the tour off the board. */
export function setCollectionItem(db: Db, id: string, customerId: string, tourId: string, change: ItemChange | null) {
  const board = ownRow(db, "collections", id, customerId)
  if (!board.items.some((item) => item.tourId === tourId)) throw new ApiError("not_found", `item ${tourId}`)
  const edit = (item: WishlistCollection["items"][number]) => {
    if (item.tourId !== tourId || change === null) return item
    const note = change.note === undefined ? item.note : change.note && change.note.trim() ? typed(change.note.trim().slice(0, 280)) : null
    return { ...item, note, priceAlert: change.priceAlert ?? item.priceAlert }
  }
  const items = change === null ? board.items.filter((item) => item.tourId !== tourId) : board.items.map(edit)
  return updateRecord(db, "collections", id, { items })
}

/** Into a board, from another board (`from`) or from the hearts on this device (`from` null). It keeps its note, alert and date. */
export function moveToCollection(db: Db, customerId: string, tourId: string, from: string | null, to: string) {
  const target = ownRow(db, "collections", to, customerId)
  if (!byId(db.tours, tourId)) throw new ApiError("not_found", `tour ${tourId}`)
  const source = from ? ownRow(db, "collections", from, customerId) : null
  if (from === to) return target
  const carried = source?.items.find((item) => item.tourId === tourId) ?? { tourId, addedAt: demoToday(), note: null, priceAlert: false }
  if (source) updateRecord(db, "collections", source.id, { items: source.items.filter((item) => item.tourId !== tourId) })
  const items = target.items.some((item) => item.tourId === tourId) ? target.items : [carried, ...target.items]
  return updateRecord(db, "collections", to, { items })
}

// Saved cards: a brand, four digits and an expiry, never more (§9.5). The type has no room for a number.
export type NewSavedCard = Pick<SavedPaymentMethod, "brand" | "last4" | "expiryMonth" | "expiryYear">

export function addOwnMethod(db: Db, customerId: string, card: NewSavedCard, makeDefault: boolean): SavedPaymentMethod {
  if (!/^\d{4}$/.test(card.last4) || !["visa", "mastercard", "amex"].includes(card.brand)) throw new ApiError("invalid", "Not a card we keep")
  const today = demoToday()
  const [year, month] = [Number(today.slice(0, 4)), Number(today.slice(5, 7))]
  if (card.expiryMonth < 1 || card.expiryMonth > 12 || card.expiryYear < year || (card.expiryYear === year && card.expiryMonth < month)) throw new ApiError("invalid", "This card has expired")
  const mine = db.savedMethods.filter((item) => item.customerId === customerId)
  const row: SavedPaymentMethod = { id: `pm-${freshId("v")}`, customerId, brand: card.brand, last4: card.last4, expiryMonth: card.expiryMonth, expiryYear: card.expiryYear, isDefault: mine.length === 0 || makeDefault }
  updateOverlay((draft) => {
    const methods = collectionOf(draft, "savedMethods")
    if (row.isDefault) {
      for (const item of mine) {
        if (item.id in methods.created) (methods.created[item.id] as Record<string, unknown>).isDefault = false
        else methods.patched[item.id] = { ...methods.patched[item.id], isDefault: false }
      }
    }
    methods.created[row.id] = row
  })
  return row
}

export function setDefaultMethod(db: Db, customerId: string, id: string) {
  ownRow(db, "savedMethods", id, customerId)
  updateOverlay((draft) => {
    const methods = collectionOf(draft, "savedMethods")
    for (const item of db.savedMethods) {
      if (item.customerId !== customerId) continue
      const isDefault = item.id === id
      if (item.id in methods.created) (methods.created[item.id] as Record<string, unknown>).isDefault = isDefault
      else methods.patched[item.id] = { ...methods.patched[item.id], isDefault }
    }
  })
}

/** Removing the default makes the newest other card the default, so there's always one while any are left. */
export function removeOwnMethod(db: Db, customerId: string, id: string) {
  const row = ownRow(db, "savedMethods", id, customerId)
  removeRecord("savedMethods", id)
  const left = db.savedMethods.filter((item) => item.customerId === customerId && item.id !== id)
  const next = left.at(-1)
  if (row.isDefault && next) setDefaultMethod({ ...db, savedMethods: left }, customerId, next.id)
}

/**
 * Points spent on one item of the catalog (§9.6). `requestId` is made once per press by the page: a second call with it (a double
 * click, a retry) finds the row already there and spends nothing more. The balance is the reward rows' sum and never goes below zero.
 */
export function redeemReward(db: Db, customerId: string, itemId: string, requestId: string): RewardEvent {
  const item = REDEEM_CATALOG.find((entry) => entry.id === itemId)
  if (!item) throw new ApiError("not_found", `reward ${itemId}`)
  if (!/^[a-z0-9]{6,24}$/.test(requestId)) throw new ApiError("invalid", "A bad request id")
  const id = `rwd-x${requestId}`
  const done = byId(db.rewards, id)
  if (done) {
    if (done.customerId !== customerId) throw new ApiError("not_found", `reward ${id}`)
    return done
  }
  const balance = db.rewards.filter((row) => row.customerId === customerId).reduce((sum, row) => sum + row.points, 0)
  if (balance < item.points) throw new ApiError("invalid", "Not enough points")
  const customer = byId(db.customers, customerId)
  if (!customer) throw new ApiError("not_found", `customer ${customerId}`)
  const today = demoToday()
  const raw = codeOf(8, nowInstant(), ++counter)
  const code = `${item.kind === "credit" ? "KARVAN" : "KRV"}-${raw.slice(0, 4)}-${raw.slice(4)}`
  let giftCardId: string | null = null
  if (item.kind === "credit") {
    // A travel credit is a gift card in the traveler's own name: the checkout's gift card field already takes those.
    const card: GiftCard = { id: `gft-${freshId("v")}`, code, initialCents: item.valueCents, purchaserId: customerId, recipientName: customer.name, recipientEmail: customer.email, message: rewardLabels.credit, issuedAt: today, expiresAt: addMonths(today, 12) }
    createRecord("giftCards", card)
    giftCardId = card.id
  }
  return createRecord("rewards", { id, customerId, kind: "redeemed", points: -item.points, bookingId: null, label: rewardLabels.redeemed, createdAt: today, redemption: { itemId, code, giftCardId } })
}
export const pointsValueCents = (points: number) => points * POINT_CENTS

/** A review's words, stars and name choice, edited by its author; the operator's reply stays. */
export function updateOwnReview(db: Db, reviewId: string, customerId: string, patch: Partial<Pick<Review, "rating" | "scores" | "body" | "travelerType" | "anonymous">>) {
  ownRow(db, "reviews", reviewId, customerId)
  if (patch.body !== undefined && patch.body.trim().length < 20) throw new ApiError("invalid", "A review needs a few words")
  return updateRecord(db, "reviews", reviewId, { ...patch, ...(patch.body === undefined ? {} : { body: patch.body.trim() }) })
}

/** Taken down by its author. The points it earned stay: they were for writing it, and writing it again earns nothing more. */
export function removeOwnReview(db: Db, reviewId: string, customerId: string) {
  ownRow(db, "reviews", reviewId, customerId)
  removeRecord("reviews", reviewId)
}

/** A saved co-traveler (§9.8), not tied to a trip: edited in place, or new. */
export function saveOwnTraveler(db: Db, customerId: string, input: Omit<TravelerInput, "save">): Traveler {
  const { id, ...fields } = input
  if (id) {
    ownRow(db, "travelers", id, customerId)
    return updateRecord(db, "travelers", id, { ...fields, bookingOnly: false })
  }
  return createRecord("travelers", { ...fields, id: `trv-${freshId("v")}`, customerId })
}

/** Off the saved list. Someone named on a booking keeps their row for that booking (`bookingOnly`), so no trip loses a traveler. */
export function removeOwnTraveler(db: Db, customerId: string, id: string) {
  ownRow(db, "travelers", id, customerId)
  if (db.bookings.some((booking) => booking.travelerIds.includes(id))) return updateRecord(db, "travelers", id, { bookingOnly: true })
  removeRecord("travelers", id)
  return null
}

export type NewDocument = Pick<TravelDocument, "travelerId" | "kind" | "country" | "label" | "expiry" | "file"> & { id?: string }
export function saveOwnDocument(db: Db, customerId: string, input: NewDocument): TravelDocument {
  const traveler = byId(db.travelers, input.travelerId)
  if (!traveler || traveler.customerId !== customerId) throw new ApiError("not_found", `traveler ${input.travelerId}`)
  const { id, ...fields } = input
  if (id) {
    ownRow(db, "documents", id, customerId)
    return updateRecord(db, "documents", id, fields)
  }
  return createRecord("documents", { ...fields, id: `doc-${freshId("v")}`, customerId, addedAt: demoToday() })
}
export function removeOwnDocument(db: Db, customerId: string, id: string) {
  ownRow(db, "documents", id, customerId)
  removeRecord("documents", id)
}

/** A general conversation from the inbox (§9.9), with the support desk: its first lead on duty, or its first lead. */
export function startOwnThread(db: Db, customerId: string, input: { subject: string; body: string; language: "en" | "fa"; topic: Thread["topic"]; bookingId: string | null }): Thread {
  if (input.bookingId) return startBookingThread(db, input.bookingId, customerId, input)
  const desk = db.staff.find((person) => person.role === "support" && person.onDuty) ?? db.staff.find((person) => person.role === "support") ?? (db.staff[0] as Db["staff"][number])
  const highest = db.threads.reduce((top, thread) => Math.max(top, Number(thread.id.slice(4))), 0)
  return createRecord("threads", {
    id: `TCK-${String(highest + 1).padStart(4, "0")}`,
    customerId,
    bookingId: null,
    language: input.language,
    subject: input.subject.trim().slice(0, 120),
    topic: input.topic,
    priority: "normal",
    status: "open",
    assigneeId: desk.id,
    satisfaction: null,
    unreadByStaff: true,
    unreadByCustomer: false,
    messages: [{ id: `msg-${freshId("v")}`, from: "customer", staffId: null, body: input.body.trim(), createdAt: nowInstant() }],
  })
}

/** Opened by its traveler: their unread mark goes, the operator's stays. */
export function readOwnThread(db: Db, threadId: string, customerId: string) {
  const thread = ownRow(db, "threads", threadId, customerId)
  return thread.unreadByCustomer ? updateRecord(db, "threads", threadId, { unreadByCustomer: false }) : thread
}

/** One to five stars on a resolved conversation (§9.9); a second rating replaces the first. */
export function rateOwnThread(db: Db, threadId: string, customerId: string, score: number) {
  const thread = ownRow(db, "threads", threadId, customerId)
  if (thread.status !== "resolved") throw new ApiError("invalid", "Only a resolved conversation can be rated")
  if (!Number.isInteger(score) || score < 1 || score > 5) throw new ApiError("invalid", "One to five")
  return updateRecord(db, "threads", threadId, { satisfaction: score })
}


// ---- The console (P7b): staff's changes to bookings and departures ------------------------------------------------------------
// Each writes through the overlay with its audit event and reuses the book's own sums: `quote` for a new booking (the checkout's), `requote`
// and `amendSchedule` for a changed one (My Karvan's), `refundPct` for a cancellation. A second way to price, schedule or cancel would be a bug.

/** The next free ticket number; `offset` keeps a batch of new threads from sharing one, since the batch reads one snapshot of the book. */
const nextTicket = (db: Db, offset = 0) => `TCK-${String(db.threads.reduce((top, thread) => Math.max(top, Number(thread.id.slice(4)) || 0), 0) + 1 + offset).padStart(4, "0")}`

type Words = { en: string; fa: string }

export type StaffMessage = {
  channel: "email" | "whatsapp"
  /** In both languages when it's a template's; what staff typed when not. The traveler's language picks. */
  subject: Words | string
  body: Words | string
  template: string | null
}
const inLanguage = (text: Words | string, language: "en" | "fa") => (typeof text === "string" ? text : text[language])

/**
 * A message about a booking, written into its conversation with the traveler and logged on the booking: the console sends nothing (P7b). Sara
 * sees it on her messages page and as a notification, as she would a real one.
 */
function writeBookingMessage(db: Db, booking: Booking, message: StaffMessage, staffId: string, offset: number): Thread {
  const customer = byId(db.customers, booking.customerId)
  const language: "en" | "fa" = customer?.locale === "fa" ? "fa" : "en"
  const subject = inLanguage(message.subject, language).trim().slice(0, 120)
  const body = inLanguage(message.body, language).trim()
  if (!body) throw new ApiError("invalid", "A message needs words")
  const entry = { id: `msg-${freshId("v")}`, from: "staff" as const, staffId, body, createdAt: nowInstant(), channel: message.channel, ...(message.template ? { template: message.template } : {}) }
  const existing = db.threads
    .filter((thread) => thread.bookingId === booking.id && thread.customerId === booking.customerId)
    .sort((a, b) => (b.messages.at(-1)?.createdAt ?? "").localeCompare(a.messages.at(-1)?.createdAt ?? ""))[0]
  const thread = existing
    ? updateRecord(db, "threads", existing.id, { messages: [...existing.messages, entry], status: "waiting", unreadByCustomer: true, unreadByStaff: false })
    : createRecord("threads", {
        id: nextTicket(db, offset),
        customerId: booking.customerId,
        bookingId: booking.id,
        language,
        subject: subject || booking.id,
        topic: "booking",
        priority: "normal",
        status: "waiting",
        assigneeId: booking.assigneeId,
        satisfaction: null,
        unreadByStaff: false,
        unreadByCustomer: true,
        messages: [entry],
      } satisfies Thread)
  createRecord("notifications", notify(booking.customerId, "booking", { en: "A message about your trip", fa: "پیامی دربارهٔ سفرتان" }, { en: subject, fa: subject }, `/account/messages/${thread.id}`))
  createRecord("audit", audit("booking.message_sent", "booking", booking.id, staffId, { channel: message.channel, template: message.template, thread: thread.id }))
  return thread
}

/** One or many bookings' messages (the composer, Send confirmation, the bulk reminder, a departure's "message all"), each its own logged row. */
export function sendBookingMessages(db: Db, items: readonly { bookingId: string; message: StaffMessage }[], staffId: string): Thread[] {
  let fresh = 0
  return items.map((item) => {
    const booking = byId(db.bookings, item.bookingId)
    if (!booking) throw new ApiError("not_found", `booking ${item.bookingId}`)
    const hasThread = db.threads.some((thread) => thread.bookingId === booking.id && thread.customerId === booking.customerId)
    return writeBookingMessage(db, booking, item.message, staffId, hasThread ? 0 : fresh++)
  })
}

export function assignBookings(db: Db, bookingIds: readonly string[], assigneeId: string, staffId: string) {
  if (!byId(db.staff, assigneeId)) throw new ApiError("not_found", `staff ${assigneeId}`)
  return bookingIds.map((id) => {
    const before = byId(db.bookings, id)
    if (!before) throw new ApiError("not_found", `booking ${id}`)
    const row = updateRecord(db, "bookings", id, { assigneeId })
    createRecord("audit", audit("booking.assigned", "booking", id, staffId, { from: before.assigneeId, to: assigneeId }))
    return row
  })
}

/** What the status machine needs to know about a booking (`lib/admin/booking-flow.ts`). */
export function moveFactsOf(db: Db, booking: Booking): MoveFacts {
  const money = bookingMoney(db, booking)
  return { firstPartCents: booking.schedule[0]?.amountCents ?? booking.totalCents, paidCents: money.paidCents, dueCents: money.dueCents, endDate: booking.endDate, today: demoToday() }
}

/** A status change by hand (the board, the detail page): only the moves `judgeMove` allows. Money and cancellations have their own doors. */
export function moveBookingStatus(db: Db, bookingId: string, to: Booking["status"], staffId: string) {
  const booking = byId(db.bookings, bookingId)
  if (!booking) throw new ApiError("not_found", `booking ${bookingId}`)
  const verdict = judgeMove(booking.status, to, moveFactsOf(db, booking))
  if (verdict.kind !== "allowed") throw new ApiError("invalid", `Not a move by hand: ${verdict.kind === "forbidden" ? verdict.reason : verdict.kind}`)
  return setBookingStatus(db, bookingId, to, staffId)
}

/** The bulk bar's "Change status": each booking the machine allows moves; the others stay, each with its reason, for the page to say. */
export function changeBookingStatuses(db: Db, bookingIds: readonly string[], to: Booking["status"], staffId: string) {
  const done: string[] = []
  const skipped: { id: string; reason: string }[] = []
  for (const id of bookingIds) {
    const booking = byId(db.bookings, id)
    if (!booking) {
      skipped.push({ id, reason: "missing" })
      continue
    }
    const verdict = judgeMove(booking.status, to, moveFactsOf(db, booking))
    if (verdict.kind === "allowed") {
      setBookingStatus(db, id, to, staffId)
      done.push(id)
    } else skipped.push({ id, reason: verdict.kind === "forbidden" ? verdict.reason : verdict.kind })
  }
  return { done, skipped }
}

/** What can still go back to the traveler: what's been paid, less refunds out and refunds already waiting. */
export function refundRoom(db: Db, booking: Booking) {
  const money = bookingMoney(db, booking)
  const waiting = db.refunds.filter((refund) => refund.bookingId === booking.id && refund.status === "pending").reduce((sum, refund) => sum + refund.amountCents, 0)
  return Math.max(0, money.paidCents - money.refundedCents - waiting)
}

/** A refund from the booking's page: a `refunds` row waiting for its decision, where the action center, the badge and the inbox see it at once. */
export function requestRefund(db: Db, bookingId: string, amountCents: number, reason: Words, staffId: string): Refund {
  const booking = byId(db.bookings, bookingId)
  if (!booking) throw new ApiError("not_found", `booking ${bookingId}`)
  if (!Number.isInteger(amountCents) || amountCents <= 0 || amountCents > refundRoom(db, booking)) throw new ApiError("invalid", "The amount doesn't fit what's been paid")
  if (!reason.en.trim()) throw new ApiError("invalid", "A refund needs its reason")
  const paymentRow = db.payments.find((payment) => payment.bookingId === bookingId && payment.status === "succeeded")
  if (!paymentRow) throw new ApiError("invalid", "Nothing has been paid")
  const refund: Refund = { id: `rfd-${freshId("v")}`, bookingId, customerId: booking.customerId, paymentId: paymentRow.id, amountCents, status: "pending", reason, requestedAt: nowInstant(), processedAt: null, processedBy: null }
  createRecord("refunds", refund)
  createRecord("audit", audit("refund.requested", "refund", refund.id, staffId, { booking: bookingId, amount: amountCents }))
  return refund
}

export type ConsoleBookingInput = {
  /** Made once per wizard: a second press of Create finds the booking the first made (the checkout's rule, P5a). */
  draftId: string
  customerId: string | null
  newCustomer: { name: string; email: string; phone: string; countryCode: string; locale: "en" | "fa" } | null
  departureId: string
  adults: number
  children: number
  infants: number
  singleRooms: number
  travelerIds: string[]
  extraIds: string[]
  couponCode: string | null
  pricing: BookingPricing
  pay: "deposit" | "full" | "link" | "none"
  method: PaymentMethod
  channel: Booking["channel"]
  agentId: string | null
  assigneeId: string
  duplicatedFrom: string | null
  note: string | null
}

/** A booking made in the console's wizard (§10.4): the checkout's shape, its own `draftId`, priced by the same `quote` with staff's inputs. */
export function createConsoleBooking(db: Db, input: ConsoleBookingInput, staffId: string): Booking {
  const already = db.bookings.find((item) => item.draftId === input.draftId)
  if (already) return already
  if (pricingTouched(input.pricing) && !(input.pricing.reason ?? "").trim()) throw new ApiError("invalid", "A price changed by hand needs its reason")
  const departure = departureById(db, input.departureId)
  if (!departure) throw new ApiError("not_found", `departure ${input.departureId}`)
  const tour = byId(db.tours, departure.tourId) as TourCore
  const offered = offeredExtraIds(tour)
  if (input.extraIds.some((id) => !offered.includes(id))) throw new ApiError("invalid", "An extra this tour doesn't offer")
  if (input.agentId && !byId(db.agents, input.agentId)) throw new ApiError("not_found", `agent ${input.agentId}`)
  if (!byId(db.staff, input.assigneeId)) throw new ApiError("not_found", `staff ${input.assigneeId}`)
  let newCustomer: Customer | undefined
  if (!input.customerId) {
    const fresh = input.newCustomer
    if (!fresh || !fresh.name.trim() || !fresh.email.includes("@")) throw new ApiError("invalid", "A new customer needs a name and an e-mail")
    const id = `cus-${freshId("v")}`
    newCustomer = {
      id,
      name: { en: fresh.name.trim(), fa: fresh.name.trim() },
      email: fresh.email.trim(),
      phone: fresh.phone.trim(),
      countryCode: fresh.countryCode,
      city: { en: "", fa: "" },
      locale: fresh.locale,
      currency: "USD",
      avatarSeed: id,
      tags: [],
      preferences: { styles: [], note: null },
      referredBy: null,
      source: input.channel === "agents" ? "agents" : "direct",
      createdAt: nowInstant(),
      deactivated: false,
    } as Customer
  } else if (!byId(db.customers, input.customerId)) throw new ApiError("not_found", `customer ${input.customerId}`)
  const pricing: BookingPricing = { ...input.pricing, reason: (input.pricing.reason ?? "").trim() || null }
  const note = input.note?.trim()
  return createBooking(db, {
    customerId: input.customerId ?? (newCustomer as Customer).id,
    departureId: input.departureId,
    adults: input.adults,
    children: input.children,
    infants: input.infants,
    travelerIds: input.travelerIds,
    singleRooms: input.singleRooms,
    extraIds: input.extraIds,
    couponCode: input.couponCode,
    pay: input.pay,
    method: input.method,
    channel: input.channel,
    currency: "USD",
    draftId: input.draftId,
    newCustomer,
    unitPriceCents: pricing.unitPriceCents ?? undefined,
    adjustments: consoleAdjustments(pricing),
    agentId: input.agentId,
    assigneeId: input.assigneeId,
    actorId: staffId,
    auditDetail: { duplicatedFrom: input.duplicatedFrom, reason: pricing.reason, pay: input.pay },
    pricing: pricingTouched(pricing) ? pricing : undefined,
    notes: note ? [{ staffId, body: { en: note, fa: note }, createdAt: nowInstant() }] : [],
  })
}

export type BookingEdit = {
  departureId: string
  adults: number
  children: number
  infants: number
  singleRooms: number
  extraIds: string[]
  travelerIds: string[]
  pricing: BookingPricing
  assigneeId: string
  channel: Booking["channel"]
  agentId: string | null
}

/** An edit's new price and fields, written nowhere: `requote` from the booking's own lines with what changed (P6a's way), never a new sum. */
function planEdit(db: Db, booking: Booking, edit: BookingEdit) {
  const tour = byId(db.tours, booking.tourId) as TourCore
  const departure = departureById(db, edit.departureId)
  if (!departure || departure.tourId !== booking.tourId || departure.cancelled) throw new ApiError("invalid", "That date can't be booked")
  const moved = departure.id !== booking.departureId
  if (moved && departure.startDate <= demoToday()) throw new ApiError("invalid", "That date has left")
  const seats = edit.adults + edit.children + edit.infants
  const room = departure.seatsLeft + (moved ? 0 : booking.adults + booking.children + booking.infants)
  if (edit.adults < 1) throw new ApiError("invalid", "A booking needs at least one adult")
  if (seats > room) throw new ApiError("invalid", "Not enough seats on that date")
  const offered = offeredExtraIds(tour)
  if (edit.extraIds.some((id) => !offered.includes(id))) throw new ApiError("invalid", "An extra this tour doesn't offer")
  if (pricingTouched(edit.pricing) && !(edit.pricing.reason ?? "").trim()) throw new ApiError("invalid", "A price changed by hand needs its reason")
  // An extra already on the booking keeps the price it was booked at; a new one is at the catalogue's.
  const extras: QuoteExtra[] = edit.extraIds.map((id) => {
    const booked = booking.lines.find((line) => line.kind === "extra" && line.extraId === id)
    const extra = byId(db.extras, id) as Extra
    return { id, name: booked?.label ?? extra.name, priceCents: booked?.unitCents ?? extra.priceCents, unit: extra.unit }
  })
  const unchanged = samePricing(booking.pricing, edit.pricing)
  // The seat price: staff's own when given; the new date's on a move, or when an earlier override is taken away; otherwise as booked.
  const dateUnit = departure.salePriceCents ?? departure.priceCents
  const unitPriceCents = edit.pricing.unitPriceCents ?? (moved || (booking.pricing?.unitPriceCents ?? null) !== null ? dateUnit : undefined)
  const priced = requote(booking.lines, extraUnits(db), {
    unitPriceCents,
    adults: edit.adults,
    children: edit.children,
    infants: edit.infants,
    singleRooms: edit.singleRooms,
    extras,
    // Untouched, the booking's adjustments stay the amounts they were, as a coupon does; touched, they're worked out again.
    adjustments: unchanged ? undefined : consoleAdjustments(edit.pricing),
    singleSupplementCents: tour.singleSupplementCents,
  })
  const pricing = pricingTouched(edit.pricing) ? { ...edit.pricing, reason: (edit.pricing.reason ?? "").trim() || null } : undefined
  const patch: Partial<Booking> = {
    departureId: departure.id,
    startDate: departure.startDate,
    endDate: departure.endDate,
    adults: edit.adults,
    children: edit.children,
    infants: edit.infants,
    singleRooms: edit.singleRooms,
    travelerIds: edit.travelerIds,
    assigneeId: edit.assigneeId,
    channel: edit.channel,
    agentId: edit.agentId,
    pricing,
  }
  return { priced, patch, moved, departure }
}

export function previewEdit(db: Db, bookingId: string, edit: BookingEdit) {
  const booking = changeable(db, bookingId)
  return priceChange(db, booking, planEdit(db, booking, edit).priced)
}

/** The console's edit (row 51), saved after its diff review: one re-pricing, one schedule, one audit event with the reason. */
export function editBooking(db: Db, bookingId: string, edit: BookingEdit, staffId: string) {
  const booking = changeable(db, bookingId)
  const { priced, patch, moved, departure } = planEdit(db, booking, edit)
  const detail = { reason: edit.pricing.reason?.trim() || null, ...(moved ? { from: booking.departureId, to: departure.id, fromDate: booking.startDate, toDate: departure.startDate } : {}) }
  return applyPrice(db, booking, priced, patch, staffId, "booking.edited", detail)
}

// ---- Departures (§10.5) ---------------------------------------------------------------------------------------------------------

export type DeparturePlanInput = { tourId: string; rule: RecurrenceRule; capacity: number | null; guideId: string | null; priceCents: number | null }
export type PlannedDeparture = { date: ISODate; id: string; state: "new" | "exists" | "blackout" | "past" | "off_season"; blackout: Blackout | null }

/** Bulk-create's preview, and the list the mutation makes: the same function, so what the dialog shows is what is made. */
export function planDepartures(db: Db, input: DeparturePlanInput): PlannedDeparture[] {
  const tour = byId(db.tours, input.tourId)
  if (!tour) throw new ApiError("not_found", `tour ${input.tourId}`)
  return recurrenceDates(input.rule).map((date) => {
    const id = departureId(tour, date)
    const blackout = db.blackouts.find((item) => (item.tourId === null || item.tourId === tour.id) && date >= item.from && date <= item.to) ?? null
    const existing = byId(db.departures, id)
    const state: PlannedDeparture["state"] = date <= db.today ? "past" : existing && !existing.cancelled ? "exists" : blackout ? "blackout" : !tour.seasonMonths.includes(monthOf(date)) ? "off_season" : "new"
    return { date, id, state, blackout }
  })
}

export function createDepartures(db: Db, input: DeparturePlanInput, staffId: string) {
  const tour = byId(db.tours, input.tourId) as TourCore
  if (input.guideId && !byId(db.guides, input.guideId)) throw new ApiError("not_found", `guide ${input.guideId}`)
  if (input.capacity !== null && (input.capacity < 8 || input.capacity > 24)) throw new ApiError("invalid", "Capacity runs from 8 to 24")
  const plan = planDepartures(db, input)
  const created: Departure[] = []
  for (const item of plan) {
    if (item.state !== "new") continue
    const built = buildDeparture(tour, item.date, db.destinations, item.id)
    const row: Departure = { ...built, capacity: input.capacity ?? built.capacity, guideId: input.guideId ?? built.guideId, priceCents: input.priceCents ?? built.priceCents, salePriceCents: input.priceCents ? null : built.salePriceCents, cancelled: false }
    createRecord("departures", row)
    createRecord("audit", audit("departure.created", "departure", row.id, staffId, { date: item.date, capacity: row.capacity, price: row.priceCents }))
    created.push(row)
  }
  return { created, skipped: plan.filter((item) => item.state !== "new") }
}

export type DeparturePatch = Partial<Pick<Departure, "capacity" | "guideId" | "priceCents" | "salePriceCents" | "transport" | "cancelled">>

/** A departure's own settings from the manifest: capacity never below the seats taken, a guide from the roster, no cancelling a date with travelers on it. */
export function updateDeparture(db: Db, id: string, patch: DeparturePatch, staffId: string): Departure {
  const view = departureById(db, id)
  if (!view) throw new ApiError("not_found", `departure ${id}`)
  if (patch.capacity !== undefined && (!Number.isInteger(patch.capacity) || patch.capacity < Math.max(8, view.sold + view.held) || patch.capacity > 24)) throw new ApiError("invalid", "Capacity can't go below the seats taken, or outside 8 to 24")
  if (patch.guideId && !byId(db.guides, patch.guideId)) throw new ApiError("not_found", `guide ${patch.guideId}`)
  if (patch.cancelled && view.sold + view.held > 0) throw new ApiError("invalid", "Move or cancel its bookings first")
  if (patch.priceCents !== undefined && patch.priceCents < 1000) throw new ApiError("invalid", "Not a price")
  const row = updateRecord(db, "departures", id, patch)
  const keys = Object.keys(patch)
  const action: AuditEvent["action"] = keys.length === 1 && patch.capacity !== undefined ? "departure.capacity_changed" : keys.length === 1 && patch.guideId ? "departure.guide_assigned" : "departure.edited"
  const detail: NonNullable<AuditEvent["detail"]> = {}
  if (patch.capacity !== undefined) Object.assign(detail, { capacityBefore: view.capacity, capacityAfter: patch.capacity })
  if (patch.guideId) Object.assign(detail, { guideBefore: view.guideId, guideAfter: patch.guideId })
  if (patch.priceCents !== undefined) Object.assign(detail, { priceBefore: view.priceCents, priceAfter: patch.priceCents })
  if (patch.transport) Object.assign(detail, { transport: patch.transport.kind })
  createRecord("audit", audit(action, "departure", id, staffId, detail))
  return row
}

export type SeasonPriceInput = { tourId: string; from: ISODate; to: ISODate; pct: number }

/** Seasonal pricing (§10.5): every upcoming date of a tour in the window priced at its base plus the season's share; a deal keeps its share off. */
export function planSeasonPrice(db: Db, input: SeasonPriceInput) {
  const tour = byId(db.tours, input.tourId)
  if (!tour) throw new ApiError("not_found", `tour ${input.tourId}`)
  if (!Number.isFinite(input.pct) || input.pct < -30 || input.pct > 50) throw new ApiError("invalid", "A season's share runs from -30% to +50%")
  const priceCents = roundPrice((tour.basePriceCents * (100 + input.pct)) / 100)
  return db.departures
    .filter((item) => item.tourId === tour.id && !item.cancelled && item.startDate > db.today && item.startDate >= input.from && item.startDate <= input.to)
    .map((item) => ({ id: item.id, startDate: item.startDate, before: item.priceCents, after: priceCents, saleBefore: item.salePriceCents, saleAfter: item.salePriceCents === null ? null : roundPrice((priceCents * item.salePriceCents) / item.priceCents) }))
}

export function applySeasonPrice(db: Db, input: SeasonPriceInput, staffId: string) {
  const plan = planSeasonPrice(db, input)
  for (const item of plan) {
    if (item.before === item.after) continue
    updateRecord(db, "departures", item.id, { priceCents: item.after, salePriceCents: item.saleAfter })
    createRecord("audit", audit("departure.edited", "departure", item.id, staffId, { priceBefore: item.before, priceAfter: item.after, season: input.pct }))
  }
  return plan
}

export function addBlackout(db: Db, input: Omit<Blackout, "id">, staffId: string): Blackout {
  if (input.to < input.from) throw new ApiError("invalid", "A blackout ends after it starts")
  if (input.tourId && !byId(db.tours, input.tourId)) throw new ApiError("not_found", `tour ${input.tourId}`)
  if (!input.reason.en.trim()) throw new ApiError("invalid", "A blackout needs its reason")
  const row = createRecord("blackouts", { ...input, id: `blk-${freshId("v")}` })
  createRecord("audit", audit("departure.blackout_added", "departure", row.id, staffId, { from: row.from, to: row.to, tour: row.tourId }))
  return row
}

export function removeBlackout(db: Db, id: string, staffId: string) {
  const row = byId(db.blackouts, id)
  if (!row) throw new ApiError("not_found", `blackout ${id}`)
  removeRecord("blackouts", id)
  createRecord("audit", audit("departure.blackout_removed", "departure", id, staffId, { from: row.from, to: row.to }))
}

/** "Message all travelers" (§10.5): one logged message in each booking's conversation, to the traveler who booked for the others. */
export function messageDeparture(db: Db, departureId: string, items: readonly { bookingId: string; message: StaffMessage }[], staffId: string) {
  const onIt = new Set(db.bookings.filter((booking) => booking.departureId === departureId && booking.status !== "cancelled").map((booking) => booking.id))
  if (items.some((item) => !onIt.has(item.bookingId))) throw new ApiError("invalid", "A booking that isn't on this departure")
  const threads = sendBookingMessages(db, items, staffId)
  const travelers = items.reduce((sum, item) => sum + seatsOf(byId(db.bookings, item.bookingId) as Booking), 0)
  createRecord("audit", audit("departure.messaged", "departure", departureId, staffId, { bookings: items.length, travelers }))
  return threads
}
