import { addDays, diffDays, instantOn, type ISODate } from "@/lib/clock"
import { chargedAmount, RATES } from "@/lib/currency"
import { bookingNotes, cancelReasons, refundReasons } from "@/lib/mock/content/phrases/ops"
import { codeOf, createRng } from "@/lib/mock/rng"
import { BALANCE_DUE_DAYS, DEPOSIT_PCT, quote, refundPct, type QuoteCoupon, type QuoteExtra } from "@/lib/pricing"
import type { Departure, DestinationCore, Extra, TourCore } from "@/lib/schemas/catalog"
import type { Booking, BookingStatus, Coupon, GiftCard, Invoice, Payment, Refund, ScheduleItem } from "@/lib/schemas/commerce"
import type { Agent, Customer, Staff, Traveler } from "@/lib/schemas/people"

import { buildDeparture, departureId, effectivePrice, FLOATING_DEPARTURE, scheduledDates } from "./departures"
import { SARA_ID } from "./people"

/**
 * The 320 bookings, and all the money that follows from them.
 *
 * A booking is a **slot**: its reference, customer, tour, party, channel and status are fixed by its number and never change.
 * Only its dates move, as it's placed on the tour's departures around today. So the same bookings exist on every day with the
 * same ids, in the same state, the past window stays full and the upcoming one never runs dry (DECISIONS P2a.2).
 *
 * Nothing is typed in: seats come from these parties, totals from `quote`, payments from the schedule, refunds from the
 * policy. selectors/ count the rest. The invariant test fails if any of it drifts.
 */

export const BOOKING_COUNT = 320
export const PAYMENT_COUNT = 520
export const REFUND_COUNT = 30

/** How far back the book goes: the "past 18 months" of §11. */
export const BOOK_DAYS = 540
/** Upcoming departures run this far ahead: the "next 12 months" of §4. */
export const HORIZON_DAYS = 365

const STATUS_TARGETS: readonly (readonly [BookingStatus, number])[] = [
  ["completed", 144],
  ["fully_paid", 52],
  ["deposit_paid", 51],
  ["confirmed", 14],
  ["pending", 12],
  ["cancelled", 40],
]

/** Sara: six trips behind her and one in about 23 days (§11). Her references are stable and the registry's examples. */
const SARA_TRIPS: readonly { ref: string; tour: string; offset: number; status: BookingStatus; travelers: string[] }[] = [
  { ref: "TRV-K7M4QZ", tour: "tr-kyoto-autumn-colours", offset: -510, status: "completed", travelers: ["trv-sara", "trv-sara-kaveh"] },
  { ref: "TRV-B3XN8P", tour: "tr-aegean-and-amalfi", offset: -400, status: "completed", travelers: ["trv-sara", "trv-sara-kaveh"] },
  { ref: "TRV-H9RD2C", tour: "tr-nile-and-pharaohs", offset: -300, status: "completed", travelers: ["trv-sara", "trv-sara-kaveh", "trv-sara-nika"] },
  { ref: "TRV-Y5TW6F", tour: "tr-bali-slow-retreat", offset: -190, status: "completed", travelers: ["trv-sara"] },
  { ref: "TRV-M2GJ7V", tour: "tr-iceland-ring-road", offset: -115, status: "completed", travelers: ["trv-sara", "trv-sara-kaveh", "trv-sara-nika"] },
  { ref: "TRV-Q8LS3E", tour: "tr-mara-and-zanzibar", offset: -50, status: "completed", travelers: ["trv-sara", "trv-sara-kaveh"] },
  { ref: "TRV-W4CA9N", tour: "tr-istanbul-cappadocia", offset: 23, status: "deposit_paid", travelers: ["trv-sara", "trv-sara-kaveh", "trv-sara-nika"] },
]

type Party = { adults: number; children: number; infants: number; travelerIds: string[]; singleRooms: number }

type Slot = {
  index: number
  ref: string
  customer: Customer
  tour: TourCore
  status: BookingStatus
  channel: Booking["channel"]
  agentId: string | null
  group: boolean
  party: Party
  seats: number
  extraIds: string[]
  payInFull: boolean
  wantsCoupon: boolean
  leadDays: number
  /** Days before today it was booked, for trips still to come. */
  ageDays: number
  /** Which past moment it aims at, for trips already gone. */
  offset: number
  /** A cancelled trip: whether it had been paid and how its refund went. */
  refund: "none" | "completed" | "pending" | "rejected"
  cancelledUpcoming: boolean
}

export type BookingWorld = {
  today: ISODate
  tours: readonly TourCore[]
  destinations: readonly DestinationCore[]
  customers: readonly Customer[]
  travelers: readonly Traveler[]
  staff: readonly Staff[]
  agents: readonly Agent[]
  extras: readonly Extra[]
  coupons: readonly Coupon[]
  giftCards: readonly GiftCard[]
}

export type BookingBook = {
  bookings: Booking[]
  payments: Payment[]
  refunds: Refund[]
  invoices: Invoice[]
  /** Every departure that exists today: all upcoming ones and the past ones a booking used. */
  departures: Departure[]
}

function partyOf(customer: Customer, travelers: readonly Traveler[], group: boolean, index: number): Party {
  const rng = createRng("party", index)
  const own = travelers.filter((traveler) => traveler.customerId === customer.id)
  const self = own.find((traveler) => traveler.relationship === "self") as Traveler
  const others = own.filter((traveler) => traveler !== self)
  const going = [self, ...rng.sample(others, rng.int(Math.min(1, others.length), Math.min(3, others.length)))]
  const count = (kind: Traveler["kind"]) => going.filter((traveler) => traveler.kind === kind).length
  const named = { adults: count("adult"), children: count("child"), infants: count("infant"), travelerIds: going.map((traveler) => traveler.id) }
  // An agent's group holds its seats first and sends the names nearer the date.
  // Eight at most: the smallest departure holds eight.
  if (group) return { ...named, adults: Math.max(named.adults, rng.int(5, 8) - named.children - named.infants), singleRooms: 0 }
  return { ...named, singleRooms: going.length === 1 && rng.chance(0.5) ? 1 : 0 }
}

const seatsOf = (party: Pick<Party, "adults" | "children" | "infants">) => party.adults + party.children + party.infants

function buildSlots(world: BookingWorld): Slot[] {
  const statusRng = createRng("slot-status")
  const statuses = statusRng.shuffle(STATUS_TARGETS.flatMap(([status, count]) => Array.from({ length: count }, () => status)))
  const refunds: Slot["refund"][] = [
    ...Array.from({ length: 5 }, () => "pending" as const),
    ...Array.from({ length: 3 }, () => "rejected" as const),
    ...Array.from({ length: REFUND_COUNT - 8 }, () => "completed" as const),
    ...Array.from({ length: 40 - REFUND_COUNT }, () => "none" as const),
  ]
  const tourWeights = world.tours.map((tour) => [tour, tour.kind === "flagship" ? 3.2 : 1] as const)
  const sara = world.customers[0] as Customer
  const taken = new Set(SARA_TRIPS.map((trip) => trip.ref))
  let cancelled = 0

  const slots: Slot[] = SARA_TRIPS.map((trip, index) => {
    const rng = createRng("slot", index)
    const adults = trip.travelers.filter((id) => id !== "trv-sara-nika").length
    const children = trip.travelers.length - adults
    return {
      index,
      ref: trip.ref,
      customer: sara,
      tour: world.tours.find((tour) => tour.id === trip.tour) as TourCore,
      status: trip.status,
      channel: "direct" as const,
      agentId: null,
      group: false,
      party: { adults, children, infants: 0, travelerIds: trip.travelers, singleRooms: trip.travelers.length === 1 ? 1 : 0 },
      seats: trip.travelers.length,
      extraIds: rng.chance(0.5) ? ["ext-insurance-plus"] : ["ext-insurance-basic"],
      payInFull: false,
      wantsCoupon: false,
      leadDays: rng.int(60, 120),
      ageDays: 84,
      offset: trip.offset,
      refund: "none" as const,
      cancelledUpcoming: false,
    }
  })

  for (let index = SARA_TRIPS.length; index < BOOKING_COUNT; index++) {
    const rng = createRng("slot", index)
    const status = statuses[index - SARA_TRIPS.length] as BookingStatus
    // Reference first and alone, so a change to anything below can't move it.
    let ref = `TRV-${codeOf(6, "booking", index)}`
    for (let attempt = 1; taken.has(ref); attempt++) ref = `TRV-${codeOf(6, "booking", index, attempt)}`
    taken.add(ref)
    // Repeat customers are real: a few people book many times, some not at all.
    const customer = world.customers[1 + Math.floor(rng.next() ** 1.5 * (world.customers.length - 1))] as Customer
    const tour = rng.weighted(tourWeights)
    const channel = rng.weighted([["direct", 30], ["organic", 25], ["paid", 15], ["agents", 20], ["referrals", 10]] as const)
    // An agent's group fills a real part of a departure. A private tour has no room for one.
    const group = channel === "agents" && tour.groupType !== "private" && rng.chance(0.42)
    const party = partyOf(customer, world.travelers, group, index)
    const extraPool = tour.extraIds
    const extraIds = rng.sample(extraPool, rng.weighted([[0, 4], [1, 4], [2, 2]] as const))
    const refund: Slot["refund"] = status === "cancelled" ? (refunds[cancelled] as Slot["refund"]) : "none"
    // The refunds still pending, and seven others, belong to trips that haven't left yet.
    const cancelledUpcoming = status === "cancelled" && cancelled < 12 && refund !== "rejected"
    if (status === "cancelled") cancelled += 1
    slots.push({
      index,
      ref,
      customer,
      tour,
      status,
      channel,
      agentId: channel === "agents" ? rng.pick(world.agents).id : null,
      group,
      party,
      seats: seatsOf(party),
      extraIds,
      payInFull: rng.chance(0.2),
      wantsCoupon: rng.chance(0.16),
      leadDays: rng.int(21, 140),
      ageDays: rng.weighted([
        [rng.int(0, 60), 6],
        [rng.int(61, 150), 3],
        [rng.int(151, 280), 1],
      ] as const),
      offset: -rng.int(14, BOOK_DAYS - 10),
      refund,
      cancelledUpcoming,
    })
  }
  return slots
}

const isUpcomingSlot = (slot: Slot) =>
  slot.status === "fully_paid" || slot.status === "deposit_paid" || slot.status === "confirmed" || slot.status === "pending" || slot.cancelledUpcoming

const holdsSeats = (status: BookingStatus) => status !== "cancelled"

/** Places each slot on one of its tour's departures for this day. */
function placeSlots(slots: Slot[], world: BookingWorld) {
  const { today, destinations } = world
  const placed = new Map<number, Departure>()
  const departures = new Map<string, Departure>()
  const seatsOn = new Map<string, number>()
  const addSeats = (departure: Departure, seats: number) => seatsOn.set(departure.id, (seatsOn.get(departure.id) ?? 0) + seats)
  const free = (departure: Departure) => departure.capacity - (seatsOn.get(departure.id) ?? 0)
  const ensure = (tour: TourCore, startDate: ISODate, id = departureId(tour, startDate)) => {
    const existing = departures.get(id)
    if (existing) return existing
    const made = buildDeparture(tour, startDate, destinations, id)
    departures.set(id, made)
    return made
  }

  // Every upcoming departure exists, booked or not.
  const upcomingByTour = new Map<string, Departure[]>()
  for (const tour of world.tours) {
    const dates = scheduledDates(tour, addDays(today, 1), addDays(today, HORIZON_DAYS))
    upcomingByTour.set(tour.id, dates.map((date) => ensure(tour, date)))
  }
  // Sara's trip floats, always 23 days out.
  const saraTour = world.tours.find((tour) => tour.id === "tr-istanbul-cappadocia") as TourCore
  const floating = ensure(saraTour, addDays(today, 23), FLOATING_DEPARTURE)
  const withFloating = [...(upcomingByTour.get(saraTour.id) ?? []), floating].sort((a, b) => a.startDate.localeCompare(b.startDate))
  upcomingByTour.set(saraTour.id, withFloating)

  // Trips already gone, oldest first. Each tour runs a few well-filled departures rather than many thin ones.
  const past = slots.filter((slot) => !isUpcomingSlot(slot))
  const anchorsOf = new Map<string, number[]>()
  const saraTrips: Departure[] = []
  for (const slot of past) {
    let anchors = anchorsOf.get(slot.tour.id)
    if (!anchors) {
      const rng = createRng("anchors", slot.tour.code)
      const size = past.filter((other) => other.tour.id === slot.tour.id).length
      anchors = Array.from({ length: Math.max(1, Math.ceil(size / 3.2)) }, () => -rng.int(16, BOOK_DAYS - 12))
      anchorsOf.set(slot.tour.id, anchors)
    }
    const target = slot.customer.id === SARA_ID ? slot.offset : anchors.reduce((best, item) => (Math.abs(item - slot.offset) < Math.abs(best - slot.offset) ? item : best))
    const lastEnd = addDays(today, target)
    // A cancelled trip needs room before it in the book's window, or its dates would squeeze out the refund it earned.
    const earliest = addDays(today, -(BOOK_DAYS - (slot.status === "cancelled" ? 60 : 5)))
    const dates = scheduledDates(slot.tour, earliest, addDays(today, -slot.tour.durationDays - 1))
    // The nearest date at or before the aim; with no date in that window, the nearest one of all.
    const candidates = [...dates.filter((date) => date <= lastEnd).reverse(), ...dates.filter((date) => date > lastEnd)]
    let chosen: Departure | undefined
    for (const date of candidates) {
      const departure = ensure(slot.tour, date)
      // Sara's account is read closely: a person can't be on two trips at once.
      const isSara = slot.customer.id === SARA_ID
      if (isSara && saraTrips.some((trip) => departure.startDate <= trip.endDate && departure.endDate >= trip.startDate)) continue
      if (!holdsSeats(slot.status) || free(departure) >= slot.seats) {
        chosen = departure
        if (isSara) saraTrips.push(departure)
        break
      }
    }
    chosen ??= ensure(slot.tour, candidates[0] as ISODate)
    if (holdsSeats(slot.status)) addSeats(chosen, slot.seats)
    placed.set(slot.index, chosen)
  }

  // Trips to come: the most paid on the nearest dates, filling each less than the one before. That's how a real calendar looks.
  const STATUS_ORDER: Record<string, number> = { fully_paid: 0, deposit_paid: 1, confirmed: 2, pending: 3, cancelled: 4 }
  const upcoming = slots.filter(isUpcomingSlot).sort((a, b) => (STATUS_ORDER[a.status] as number) - (STATUS_ORDER[b.status] as number) || a.index - b.index)
  const fillTarget = [1, 0.6, 0.4, 0.3, 0.25, 0.2]
  for (const slot of upcoming) {
    const list = upcomingByTour.get(slot.tour.id) as Departure[]
    if (slot.ref === "TRV-W4CA9N") {
      addSeats(floating, slot.seats)
      placed.set(slot.index, floating)
      continue
    }
    if (slot.status === "cancelled") {
      const later = list.find((departure) => diffDays(today, departure.startDate) >= 40) ?? (list[list.length - 1] as Departure)
      placed.set(slot.index, later)
      continue
    }
    const fits = list.find((departure, position) => {
      const target = Math.ceil(departure.capacity * (fillTarget[position] ?? 0.15))
      return (seatsOn.get(departure.id) ?? 0) + slot.seats <= target
    })
    const chosen = fits ?? list.find((departure) => free(departure) >= slot.seats) ?? (list[list.length - 1] as Departure)
    addSeats(chosen, slot.seats)
    placed.set(slot.index, chosen)
  }

  // A flagship's next departure with enough people on it is sold out: capacity meets them, within the 8 to 24 of §11.
  for (const tour of world.tours) {
    if (tour.kind !== "flagship" || tour.code % 2 !== 0) continue
    const next = (upcomingByTour.get(tour.id) as Departure[])[0]
    if (!next) continue
    const taken = seatsOn.get(next.id) ?? 0
    if (taken >= 8) departures.set(next.id, { ...next, capacity: Math.min(24, taken) })
  }

  // Past departures nobody booked don't exist: only the ones in use, and every upcoming one.
  const inUse = new Set([...placed.values()].map((departure) => departure.id))
  const all = [...departures.values()].filter((departure) => departure.startDate > today || inUse.has(departure.id))
  all.sort((a, b) => a.startDate.localeCompare(b.startDate) || a.id.localeCompare(b.id))
  const current = new Map(all.map((departure) => [departure.id, departure]))
  const finalPlacement = new Map([...placed].map(([index, departure]) => [index, current.get(departure.id) as Departure]))
  return { placed: finalPlacement, departures: all }
}

const METHOD_WEIGHTS: Record<"en" | "fa", readonly (readonly [Payment["method"], number])[]> = {
  en: [["card", 62], ["paypal", 16], ["bank_transfer", 16], ["usdt", 6]],
  // Iranian cards can't reach a foreign payment page, so transfers and USDT carry most Persian-speaking customers.
  fa: [["card", 24], ["paypal", 6], ["bank_transfer", 38], ["usdt", 32]],
}

function referenceFor(method: Payment["method"], id: string) {
  const code = codeOf(8, "reference", id)
  if (method === "card") return `•••• ${String(createRng("last4", id).int(1000, 9999))}`
  if (method === "paypal") return `PP-${code}`
  if (method === "bank_transfer") return `TRF-${code}`
  if (method === "usdt") return `TRX…${code}`
  return `GC-${code}`
}

function makePayment(
  id: string,
  slot: Slot,
  kind: Payment["kind"],
  amountCents: number,
  method: Payment["method"],
  status: Payment["status"],
  day: ISODate,
  giftCardId: string | null = null,
): Payment {
  const rng = createRng("payment-time", id)
  return {
    id,
    bookingId: slot.ref,
    customerId: slot.customer.id,
    kind,
    amountCents,
    method,
    status,
    currency: slot.customer.currency,
    chargedAmount: chargedAmount(amountCents, slot.customer.currency),
    fxRate: RATES[slot.customer.currency],
    reference: referenceFor(method, id),
    giftCardId,
    createdAt: instantOn(day, rng.int(6, 20), rng.int(0, 59)),
  }
}

/** Builds the bookings and all their money for this day. */
export function buildBookings(world: BookingWorld): BookingBook {
  const { today } = world
  const slots = buildSlots(world)
  const { placed, departures } = placeSlots(slots, world)
  const extrasById = new Map(world.extras.map((extra) => [extra.id, extra]))
  const sales = world.staff.filter((person) => person.role === "sales" || person.role === "manager")
  const finance = world.staff.filter((person) => person.role === "finance")
  const couponUses = new Map<string, number>()
  const giftLeft = new Map(world.giftCards.map((card) => [card.id, card.initialCents]))
  const bookingsOfCustomer = new Map<string, number>()
  for (const slot of slots) bookingsOfCustomer.set(slot.customer.id, (bookingsOfCustomer.get(slot.customer.id) ?? 0) + 1)

  const bookings: Booking[] = []
  const payments: Payment[] = []
  const refunds: Refund[] = []
  const invoices: Invoice[] = []

  for (const slot of slots) {
    const rng = createRng("booking", slot.index)
    const departure = placed.get(slot.index) as Departure
    const start = departure.startDate
    const upcoming = start > today

    // ---- When it was booked, and when it was cancelled.
    let cancelDay: ISODate | null = null
    let bookedOn: ISODate
    if (slot.status === "cancelled") {
      if (slot.cancelledUpcoming) {
        const within = slot.refund === "pending" ? rng.int(0, 6) : rng.int(8, 60)
        cancelDay = addDays(today, -within)
      } else {
        const before = slot.tour.freeCancellation ? rng.int(8, 60) : rng.int(30, 90)
        cancelDay = addDays(start, -before)
      }
      // The policy decides the refund, so a trip with a refund was cancelled early enough to earn one.
      const floor = slot.tour.freeCancellation ? 7 : 30
      if (slot.refund !== "none" && diffDays(cancelDay, start) < floor) cancelDay = addDays(start, -floor)
      bookedOn = addDays(cancelDay, -rng.int(6, 40))
    } else if (upcoming) {
      bookedOn = addDays(today, -slot.ageDays)
    } else {
      bookedOn = addDays(start, -slot.leadDays)
    }
    const earliestBook = addDays(today, -BOOK_DAYS)
    if (bookedOn < earliestBook) bookedOn = addDays(earliestBook, rng.int(0, 6))
    // The window's first days can be later than a trip that left right after them.
    if (bookedOn >= start) bookedOn = addDays(start, -1)
    if (cancelDay && cancelDay <= bookedOn) cancelDay = addDays(bookedOn, 2)

    // ---- The price.
    const extras: QuoteExtra[] = slot.extraIds.map((id) => extrasById.get(id) as Extra)
    let coupon: Coupon | null = null
    if (slot.wantsCoupon) {
      const open = world.coupons.filter(
        (item) =>
          item.startsAt <= bookedOn &&
          item.endsAt >= bookedOn &&
          (couponUses.get(item.id) ?? 0) < item.usageLimit &&
          (!item.firstBookingOnly || bookingsOfCustomer.get(slot.customer.id) === 1),
      )
      coupon = open.length > 0 ? rng.pick(open) : null
    }
    const priced = quote({
      unitPriceCents: effectivePrice(departure),
      singleSupplementCents: slot.tour.singleSupplementCents,
      adults: slot.party.adults,
      children: slot.party.children,
      infants: slot.party.infants,
      singleRooms: slot.party.singleRooms,
      extras,
      coupon: coupon as QuoteCoupon | null,
    })
    if (priced.discountCents === 0) coupon = null
    if (coupon) couponUses.set(coupon.id, (couponUses.get(coupon.id) ?? 0) + 1)
    const total = priced.totalCents

    // ---- What's due and when. The two-part or whole-at-once choice belongs to the slot, so the rows below never come and go.
    const deposit = Math.round((total * DEPOSIT_PCT) / 100)
    let balanceDue = addDays(start, -BALANCE_DUE_DAYS)
    if (balanceDue <= bookedOn) balanceDue = addDays(bookedOn, 1)
    const stillOwes = slot.status === "deposit_paid" || slot.status === "confirmed" || slot.status === "pending"
    if (stillOwes && balanceDue < addDays(today, -5)) balanceDue = addDays(today, rng.int(3, 45))
    if (slot.ref === "TRV-W4CA9N") balanceDue = addDays(today, 10)
    if (balanceDue >= start) balanceDue = addDays(start, -1)
    // Someone on a deposit is by definition paying in two parts.
    const payInFull = slot.payInFull && slot.status !== "deposit_paid"
    const schedule: ScheduleItem[] = payInFull
      ? [{ kind: "full", dueDate: bookedOn, amountCents: total }]
      : [
          { kind: "deposit", dueDate: bookedOn, amountCents: deposit },
          { kind: "balance", dueDate: balanceDue, amountCents: total - deposit },
        ]

    // ---- The money.
    // A stream of its own: draws above depend on today (which coupons are open), and these must not move with it.
    const moneyRng = createRng("booking-money", slot.index)
    const method = moneyRng.weighted(METHOD_WEIGHTS[slot.customer.locale])
    const triesGiftCard = moneyRng.chance(0.08)
    const transferOnItsWay = moneyRng.chance(0.5)
    const key = String(slot.index).padStart(3, "0")
    const rows: Payment[] = []
    const lastPayable = (day: ISODate) => (day > today ? today : day)
    if (slot.status === "completed" || slot.status === "fully_paid") {
      if (payInFull) {
        rows.push(makePayment(`pay-${key}a`, slot, "full", total, method, "succeeded", bookedOn))
      } else {
        rows.push(makePayment(`pay-${key}a`, slot, "deposit", deposit, method, "succeeded", bookedOn))
        // Paid in time, or early when the trip is still a while off.
        const paidOn = lastPayable(balanceDue)
        rows.push(makePayment(`pay-${key}b`, slot, "balance", total - deposit, method, "succeeded", paidOn < bookedOn ? bookedOn : paidOn))
      }
    } else if (slot.status === "deposit_paid") {
      // A gift card pays a deposit it can cover; that's how its balance goes down.
      const card = triesGiftCard ? world.giftCards.find((item) => (giftLeft.get(item.id) ?? 0) >= deposit && item.issuedAt <= bookedOn && item.expiresAt >= bookedOn) : undefined
      if (card) giftLeft.set(card.id, (giftLeft.get(card.id) ?? 0) - deposit)
      rows.push(makePayment(`pay-${key}a`, slot, "deposit", deposit, card ? "gift_card" : method, "succeeded", bookedOn, card?.id ?? null))
    } else if (slot.status === "confirmed" && transferOnItsWay) {
      // A bank transfer on its way: nothing counts until it lands.
      rows.push(makePayment(`pay-${key}a`, slot, payInFull ? "full" : "deposit", payInFull ? total : deposit, "bank_transfer", "pending", addDays(today, -rng.int(0, 4))))
    } else if (slot.status === "cancelled" && slot.refund !== "none") {
      const paid = payInFull ? total : deposit
      const payment = makePayment(`pay-${key}a`, slot, payInFull ? "full" : "deposit", paid, method, "succeeded", bookedOn)
      rows.push(payment)
      const daysBefore = diffDays(cancelDay as ISODate, start)
      const pct = refundPct(daysBefore, slot.tour.freeCancellation)
      const requestedOn = cancelDay as ISODate
      const processedOn = addDays(requestedOn, rng.int(2, 9))
      const processed = slot.refund === "pending" ? null : processedOn > today ? today : processedOn
      refunds.push({
        id: `rfd-${key}`,
        bookingId: slot.ref,
        customerId: slot.customer.id,
        paymentId: payment.id,
        amountCents: Math.round((paid * pct) / 100),
        status: slot.refund,
        reason: rng.pick(refundReasons),
        requestedAt: instantOn(requestedOn, rng.int(7, 19), rng.int(0, 59)),
        processedAt: processed ? instantOn(processed, rng.int(7, 19), rng.int(0, 59)) : null,
        processedBy: processed ? rng.pick(finance).id : null,
      })
    }
    payments.push(...rows)

    bookings.push({
      id: slot.ref,
      customerId: slot.customer.id,
      tourId: slot.tour.id,
      departureId: departure.id,
      startDate: start,
      endDate: departure.endDate,
      adults: slot.party.adults,
      children: slot.party.children,
      infants: slot.party.infants,
      travelerIds: slot.party.travelerIds,
      singleRooms: slot.party.singleRooms,
      lines: priced.lines,
      totalCents: total,
      schedule,
      status: slot.status,
      channel: slot.channel,
      agentId: slot.agentId,
      assigneeId: rng.pick(sales).id,
      couponId: coupon?.id ?? null,
      currency: slot.customer.currency,
      createdAt: instantOn(bookedOn, rng.int(6, 21), rng.int(0, 59)),
      cancelledAt: cancelDay ? instantOn(cancelDay, rng.int(7, 20), rng.int(0, 59)) : null,
      notes:
        slot.status === "cancelled"
          ? [{ staffId: rng.pick(sales).id, body: rng.pick(cancelReasons), createdAt: instantOn(cancelDay as ISODate, 21, 0) }]
          : rng.chance(0.3)
            ? [{ staffId: rng.pick(sales).id, body: rng.pick(bookingNotes), createdAt: instantOn(bookedOn, 22, 0) }]
            : [],
    })

    invoices.push({
      id: `INV-${104000 + slot.index * 7 + 3}`,
      bookingId: slot.ref,
      customerId: slot.customer.id,
      lines: priced.lines,
      totalCents: total,
      issueDate: bookedOn,
      dueDate: (schedule[0] as ScheduleItem).dueDate,
      voided: slot.status === "cancelled" && slot.refund === "none",
    })
  }

  // ---- Failed attempts, up to the 520 rows of §11. They move no money: a declined card, tried again.
  const fillable = slots.filter((slot) => slot.status !== "cancelled" && slot.status !== "confirmed")
  const rankOf = new Map(createRng("failed-order").shuffle(fillable).map((slot, position) => [slot.index, position]))
  const ordered = [...fillable].sort((a, b) => (rankOf.get(a.index) as number) - (rankOf.get(b.index) as number))
  const missing = PAYMENT_COUNT - payments.length
  for (let position = 0; position < missing; position++) {
    const slot = ordered[position % ordered.length] as Slot
    const booking = bookings[slot.index] as Booking
    const first = payments.find((row) => row.bookingId === slot.ref)
    const round = Math.floor(position / ordered.length)
    const id = `pay-${String(slot.index).padStart(3, "0")}f${round}`
    const day = first ? first.createdAt.slice(0, 10) : booking.createdAt.slice(0, 10)
    const amount = first?.amountCents ?? (booking.schedule[0] as ScheduleItem).amountCents
    const row = makePayment(id, slot, first?.kind ?? (booking.schedule[0] as ScheduleItem).kind, amount, "card", "failed", day)
    payments.push(row)
  }
  payments.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))

  return { bookings, payments, refunds, invoices, departures }
}
