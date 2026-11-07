import { addDays, diffDays, instantOn, monthKeyOf, monthOf, weekdayOf, yearOf, type ISODate } from "@/lib/clock"
import { REFERRAL_POINTS } from "@/lib/account/programme"
import { bannerSeasons, couponContent, banners as bannerContent } from "@/lib/mock/content/marketing"
import { namePools } from "@/lib/mock/content/people"
import { giftMessages, leadRequests, rewardLabels } from "@/lib/mock/content/phrases/ops"
import { reviewPhrases } from "@/lib/mock/content/phrases/reviews"
import { notificationPhrases } from "@/lib/mock/content/phrases/notifications"
import { threadScripts } from "@/lib/mock/content/phrases/threads"
import type { SeasonWindow } from "@/lib/mock/content/types"
import { codeOf, createRng, hashOf, type Rng } from "@/lib/mock/rng"
import type { Departure, TourCore, WaitlistEntry } from "@/lib/schemas/catalog"
import { CHANNELS } from "@/lib/schemas/vocabulary"
import type { Banner, Booking, Coupon, GiftCard, Lead, MetricDay, Payment, Refund, Review } from "@/lib/schemas/commerce"
import type { AuditEvent, Notification, Thread } from "@/lib/schemas/content"
import type { Agent, Customer, Payout, RewardEvent, Staff } from "@/lib/schemas/people"

import { BOOK_DAYS } from "./bookings"
import { DANIEL_ID, SARA_ID } from "./people"

/** Everything that hangs off the bookings and customers: reviews, leads, threads, notifications, audit, traffic, rewards. */

export const REVIEW_COUNT = 900
export const COUPON_COUNT = 30
export const GIFT_CARD_COUNT = 40
export const LEAD_COUNT = 60
export const THREAD_COUNT = 80
export const NOTIFICATION_COUNT = 200
export const AUDIT_COUNT = 1000

const pad = (value: number, length = 3) => String(value).padStart(length, "0")

// ---- Marketing --------------------------------------------------------------------------------------------------

/**
 * A season's real dates around today: this year's window if we're in it or just past it, next year's once it's near. So a
 * seasonal code reads active in its season, recently ended or coming up otherwise, and never lies about the time of year.
 */
export function seasonDates(today: ISODate, season: SeasonWindow): { startsAt: ISODate; endsAt: ISODate } {
  const on = (year: number) => {
    const startsAt = `${year}-${String(season.from[0]).padStart(2, "0")}-${String(season.from[1]).padStart(2, "0")}`
    const wraps = season.to[0] < season.from[0]
    const endsAt = `${wraps ? year + 1 : year}-${String(season.to[0]).padStart(2, "0")}-${String(season.to[1]).padStart(2, "0")}`
    return { startsAt, endsAt }
  }
  const year = yearOf(today)
  const candidates = [on(year - 1), on(year), on(year + 1)]
  const current = candidates.find((window) => window.startsAt <= today && window.endsAt >= today)
  if (current) return current
  const next = candidates.find((window) => window.startsAt > today) as { startsAt: ISODate; endsAt: ISODate }
  // Within four months it's announced; further off, the last one is what the list shows, as ended.
  if (diffDays(today, next.startsAt) <= 120) return next
  return [...candidates].reverse().find((window) => window.endsAt < today) as { startsAt: ISODate; endsAt: ISODate }
}

export function buildCoupons(today: ISODate): Coupon[] {
  return couponContent.map(({ startsInDays, endsInDays, season, ...coupon }, index) => ({
    ...coupon,
    id: `cpn-${pad(index + 1)}`,
    ...(season ? seasonDates(today, season) : { startsAt: addDays(today, startsInDays), endsAt: addDays(today, endsInDays) }),
  }))
}

/** A banner that names a season runs on its real dates; the others all year. The bar shows the first running, seasons first. */
export function buildBanners(today: ISODate): Banner[] {
  const dated = bannerContent.map((banner) => {
    const season = bannerSeasons[banner.id]
    return { ...banner, ...(season ? seasonDates(today, season) : { startsAt: addDays(today, -30), endsAt: addDays(today, 365) }), active: true }
  })
  return dated.sort((a, b) => Number(Boolean(bannerSeasons[b.id])) - Number(Boolean(bannerSeasons[a.id])))
}

export function buildGiftCards(today: ISODate, customers: readonly Customer[]): GiftCard[] {
  return Array.from({ length: GIFT_CARD_COUNT }, (_, index) => {
    const rng = createRng("gift-card", index)
    const id = `gft-${pad(index + 1)}`
    const issued = addDays(today, -rng.int(4, 620))
    const pool = rng.chance(0.4) ? namePools.persian : namePools.international
    const first = rng.pick(rng.chance(0.5) ? pool.female : pool.male)
    const last = rng.pick(pool.last)
    return {
      id,
      code: `KARVAN-${codeOf(4, id, 1)}-${codeOf(4, id, 2)}`,
      initialCents: rng.pick([100, 150, 200, 250, 300, 500, 750, 1000, 1500]) * 100,
      purchaserId: rng.chance(0.8) ? rng.pick(customers).id : null,
      recipientName: { en: `${first.en} ${last.en}`, fa: `${first.fa} ${last.fa}` },
      recipientEmail: `gift${index + 1}@example.com`,
      message: rng.chance(0.6) ? rng.pick(giftMessages) : null,
      issuedAt: issued,
      expiresAt: addDays(issued, 730),
    }
  })
}

// ---- Reviews (§11: computed everywhere else, written only here) --------------------------------------------------

function composeReview(rng: Rng, language: "en" | "fa", rating: number, scores: Review["scores"]) {
  const words = reviewPhrases[language]
  const band = rating === 5 ? "great" : rating === 4 ? "good" : rating === 3 ? "mixed" : "poor"
  const parts = [rng.pick(words.openers[band])]
  const topics = rng.shuffle(["guide", "accommodation", "value", "itinerary"] as const)
  const count = rng.int(1, 2)
  for (const topic of topics.slice(0, count)) {
    const tone = scores[topic] >= 4 ? "high" : "low"
    parts.push(rng.pick(words.details[topic][tone]))
  }
  if (rng.chance(0.5)) parts.push(rng.pick(words.closers[rating >= 4 ? "high" : "low"]))
  return parts.join(" ")
}

function scoresNear(rng: Rng, rating: number): Review["scores"] {
  const near = () => Math.min(5, Math.max(1, rating + rng.weighted([[0, 6], [-1, 2], [1, 2]] as const)))
  return { guide: near(), accommodation: near(), value: near(), itinerary: near() }
}

export function buildReviews(today: ISODate, tours: readonly TourCore[], bookings: readonly Booking[], customers: readonly Customer[], staff: readonly Staff[]): Review[] {
  const reviews: Review[] = []
  const customerById = new Map(customers.map((item) => [item.id, item]))
  const support = staff.filter((person) => person.role === "support" || person.role === "manager")
  const reply = (rng: Rng, language: "en" | "fa", rating: number, after: ISODate) =>
    rng.chance(0.25)
      ? { staffId: rng.pick(support).id, body: rng.pick(reviewPhrases[language].replies[rating >= 4 ? "high" : "low"]), createdAt: instantOn(addDays(after, rng.int(1, 6)), rng.int(7, 19), rng.int(0, 59)) }
      : null
  const ratingOf = (rng: Rng) => rng.weighted([[5, 62], [4, 27], [3, 7], [2, 3], [1, 1]] as const)

  // From trips in the book: whoever came back and wrote. A few still wait for moderation.
  const completed = bookings.filter((booking) => booking.status === "completed")
  completed.forEach((booking, position) => {
    const rng = createRng("review-booking", booking.id)
    const isSara = booking.customerId === SARA_ID
    // Sara has reviewed four of her six trips, so her account has both a to-review list and published ones.
    if (isSara ? position % 3 === 2 : !rng.chance(0.62)) return
    const customer = customerById.get(booking.customerId) as Customer
    const language = customer.locale
    const rating = ratingOf(rng)
    const scores = scoresNear(rng, rating)
    const written = addDays(booking.endDate, rng.int(3, 30))
    const on = written > today ? today : written
    const tour = tours.find((item) => item.id === booking.tourId) as TourCore
    const firstName = language === "fa" ? customer.name.fa : `${customer.name.en.split(" ")[0]} ${customer.name.en.split(" ").at(-1)?.[0] ?? ""}.`
    reviews.push({
      id: `rev-b${booking.id.slice(4).toLowerCase()}`,
      tourId: booking.tourId,
      bookingId: booking.id,
      customerId: customer.id,
      authorName: firstName,
      authorCountry: customer.countryCode,
      language,
      rating,
      scores,
      travelerType: booking.adults + booking.children + booking.infants === 1 ? "solo" : booking.children > 0 ? "family" : booking.adults === 2 ? "couple" : "friends",
      body: composeReview(rng, language, rating, scores),
      photoIds: rng.chance(0.25) ? rng.sample(tour.photoIds, rng.int(1, 3)) : [],
      helpful: rng.int(0, 24),
      status: !isSara && rng.chance(0.14) ? "pending" : "published",
      reply: reply(rng, language, rating, on),
      createdAt: instantOn(on, rng.int(6, 22), rng.int(0, 59)),
    })
  })

  // From earlier seasons, older than the book's 18 months: no booking left to point at. Flagship tours have more of them.
  // Every tour first gets its share, so no card reads "3.2 (1 review)"; then the flagships pull ahead.
  const weights = tours.map((tour) => [tour, tour.kind === "flagship" ? 6 : 1] as const)
  const FLOOR = 6
  for (let index = 0; reviews.length < REVIEW_COUNT; index++) {
    const rng = createRng("review", index)
    const tour = index < tours.length * FLOOR ? (tours[index % tours.length] as TourCore) : rng.weighted(weights)
    const language = rng.chance(0.3) ? ("fa" as const) : ("en" as const)
    const pool = language === "fa" ? namePools.persian : namePools.international
    const first = rng.pick(rng.chance(0.55) ? pool.female : pool.male)
    const last = rng.pick(pool.last)
    const country = language === "fa" ? rng.pick(namePools.persianCities).code : rng.pick(namePools.international.countries).code
    const rating = ratingOf(rng)
    const scores = scoresNear(rng, rating)
    const on = addDays(today, -rng.int(BOOK_DAYS + 5, 1900))
    reviews.push({
      id: `rev-${pad(index, 4)}`,
      tourId: tour.id,
      bookingId: null,
      customerId: null,
      authorName: language === "fa" ? `${first.fa} ${last.fa}` : `${first.en} ${last.en[0]}.`,
      authorCountry: country,
      language,
      rating,
      scores,
      travelerType: rng.pick(["solo", "couple", "family", "friends"] as const),
      body: composeReview(rng, language, rating, scores),
      photoIds: rng.chance(0.14) ? rng.sample(tour.photoIds, rng.int(1, 3)) : [],
      helpful: rng.int(0, 60),
      status: rng.chance(0.012) ? "hidden" : "published",
      reply: reply(rng, language, rating, on),
      createdAt: instantOn(on, rng.int(6, 22), rng.int(0, 59)),
    })
  }
  return reviews
}

// ---- Rewards and payouts ------------------------------------------------------------------------------------------

export function buildRewards(today: ISODate, bookings: readonly Booking[], reviews: readonly Review[], customers: readonly Customer[]): RewardEvent[] {
  const events: RewardEvent[] = []
  for (const booking of bookings) {
    if (booking.status !== "completed") continue
    events.push({
      id: `rwd-t${booking.id.slice(4).toLowerCase()}`,
      customerId: booking.customerId,
      kind: "trip",
      // One point per ten dollars.
      points: Math.floor(booking.totalCents / 1000),
      bookingId: booking.id,
      label: rewardLabels.trip,
      createdAt: booking.endDate,
    })
  }
  for (const review of reviews) {
    if (!review.bookingId || !review.customerId || review.status !== "published") continue
    events.push({ id: `rwd-${review.id}`, customerId: review.customerId, kind: "review", points: 150, bookingId: review.bookingId, label: rewardLabels.review, createdAt: review.createdAt.slice(0, 10) })
  }
  customers.forEach((customer, index) => {
    const rng = createRng("reward-extra", customer.id)
    if (customer.id === SARA_ID || rng.chance(0.08)) {
      events.push({ id: `rwd-r${pad(index)}`, customerId: customer.id, kind: "referral", points: REFERRAL_POINTS, bookingId: null, label: rewardLabels.referral, createdAt: addDays(today, -rng.int(20, 300)) })
    }
    if (customer.id === SARA_ID) {
      events.push({ id: `rwd-x${pad(index)}`, customerId: customer.id, kind: "redeemed", points: -400, bookingId: null, label: rewardLabels.redeemed, createdAt: addDays(today, -rng.int(10, 90)) })
    }
  })
  return events
}

/** The share of a booking a supplier is paid: the cost side of the margin reports. */
export const SUPPLIER_COST_PCT = 45

/**
 * What goes out, a row per payee per month: agents' commissions on their completed trips, and the suppliers' share. A
 * month that has ended is paid, the current one is scheduled.
 */
export function buildPayouts(today: ISODate, bookings: readonly Booking[], agents: readonly Agent[], supplierOfTour: (tourId: string) => string): Payout[] {
  const totals = new Map<string, { type: Payout["payeeType"]; id: string; period: string; amount: number }>()
  const add = (type: Payout["payeeType"], id: string, period: string, amount: number) => {
    const key = `${type}|${id}|${period}`
    const entry = totals.get(key)
    if (entry) entry.amount += amount
    else totals.set(key, { type, id, period, amount })
  }
  const agentById = new Map(agents.map((agent) => [agent.id, agent]))
  for (const booking of bookings) {
    if (booking.status !== "completed") continue
    const period = monthKeyOf(booking.endDate)
    if (booking.agentId) add("agent", booking.agentId, period, commissionOf(booking, agentById.get(booking.agentId) as Agent))
    add("supplier", supplierOfTour(booking.tourId), period, Math.round((booking.totalCents * SUPPLIER_COST_PCT) / 100))
  }
  const thisMonth = monthKeyOf(today)
  return [...totals.values()]
    .sort((a, b) => a.period.localeCompare(b.period) || a.id.localeCompare(b.id))
    .map((entry) => {
      const due = `${entry.period}-28`
      const paid = entry.period < thisMonth
      return {
        id: `po-${entry.id}-${entry.period}`,
        payeeType: entry.type,
        payeeId: entry.id,
        amountCents: entry.amount,
        status: paid ? ("paid" as const) : ("scheduled" as const),
        period: entry.period,
        dueDate: due,
        paidAt: paid ? due : null,
      }
    })
}

export const commissionOf = (booking: Pick<Booking, "totalCents">, agent: Pick<Agent, "commissionPct">) => Math.round((booking.totalCents * agent.commissionPct) / 100)

// ---- Waitlist -----------------------------------------------------------------------------------------------------

export function buildWaitlist(today: ISODate, departures: readonly Departure[], bookings: readonly Booking[], customers: readonly Customer[]): WaitlistEntry[] {
  const seats = new Map<string, number>()
  for (const booking of bookings) {
    if (booking.status === "cancelled") continue
    seats.set(booking.departureId, (seats.get(booking.departureId) ?? 0) + booking.adults + booking.children + booking.infants)
  }
  const entries: WaitlistEntry[] = []
  for (const departure of departures) {
    if (departure.startDate <= today || (seats.get(departure.id) ?? 0) < departure.capacity) continue
    const rng = createRng("waitlist", departure.id)
    for (let index = 0, count = rng.int(1, 4); index < count; index++) {
      entries.push({
        id: `wl-${departure.id}-${index}`,
        departureId: departure.id,
        customerId: rng.pick(customers).id,
        seats: rng.int(1, 3),
        createdAt: addDays(today, -rng.int(0, 30)),
      })
    }
  }
  return entries
}

// ---- Leads --------------------------------------------------------------------------------------------------------

export function buildLeads(today: ISODate, tours: readonly TourCore[], bookings: readonly Booking[], customers: readonly Customer[], staff: readonly Staff[], costOf: (destinationId: string) => number): Lead[] {
  const stages = [...Array<Lead["stage"]>(14).fill("new"), ...Array<Lead["stage"]>(13).fill("contacted"), ...Array<Lead["stage"]>(11).fill("proposal"), ...Array<Lead["stage"]>(7).fill("negotiation"), ...Array<Lead["stage"]>(8).fill("won"), ...Array<Lead["stage"]>(7).fill("lost")]
  const sales = staff.filter((person) => person.role === "sales")
  const customerById = new Map(customers.map((item) => [item.id, item]))
  const recent = bookings.filter((booking) => booking.status !== "cancelled" && booking.customerId !== SARA_ID)
  return stages.map((stage, index) => {
    const rng = createRng("lead", index)
    // A won lead became a booking, and it's the same person.
    const booking = stage === "won" ? (recent[hashOf("lead-booking", index) % recent.length] as Booking) : null
    const customer = booking ? (customerById.get(booking.customerId) as Customer) : null
    const pool = rng.chance(0.35) ? namePools.persian : namePools.international
    const first = rng.pick(rng.chance(0.5) ? pool.female : pool.male)
    const last = rng.pick(pool.last)
    const tour = booking ? (tours.find((item) => item.id === booking.tourId) as TourCore) : rng.pick(tours)
    const destinationId = tour.destinationIds[0] as string
    const travelers = rng.int(2, 8)
    const days = rng.int(7, 14)
    const age = stage === "new" ? rng.int(0, 5) : rng.int(3, 90)
    const createdDay = addDays(today, -age)
    const untouched = stage === "new" && rng.chance(0.7)
    return {
      id: `led-${pad(index + 1)}`,
      name: customer?.name ?? { en: `${first.en} ${last.en}`, fa: `${first.fa} ${last.fa}` },
      email: customer?.email ?? `${first.en.toLowerCase().replace(/[^a-z]/g, "")}.lead${index + 1}@example.com`,
      phone: `+1 555 01${String((index + 30) % 100).padStart(2, "0")}`,
      countryCode: customer?.countryCode ?? "de",
      destinationId,
      stage,
      valueCents: booking ? booking.totalCents : Math.round(travelers * days * costOf(destinationId) * 100),
      travelers,
      preferredMonth: rng.int(1, 12),
      request: rng.pick(leadRequests),
      ownerId: rng.pick(sales).id,
      source: rng.pick(CHANNELS),
      bookingId: booking?.id ?? null,
      createdAt: instantOn(createdDay, rng.int(6, 21), rng.int(0, 59)),
      lastContactAt: untouched ? null : instantOn(addDays(createdDay, Math.min(age, rng.int(0, 3))), rng.int(6, 21), rng.int(0, 59)),
    }
  })
}

// ---- Support threads ----------------------------------------------------------------------------------------------

export function buildThreads(today: ISODate, bookings: readonly Booking[], customers: readonly Customer[], staff: readonly Staff[]): Thread[] {
  const support = staff.filter((person) => person.role === "support" || person.role === "sales")
  const scriptsByLanguage = { en: createRng("scripts-en").shuffle(threadScripts), fa: createRng("scripts-fa").shuffle(threadScripts) }
  const nextScript = { en: 0, fa: 0 }
  return Array.from({ length: THREAD_COUNT }, (_, index) => {
    const rng = createRng("thread", index)
    // The first four are Sara's: her inbox has to have something in it.
    const customer = index < 4 ? (customers[0] as Customer) : (customers[1 + Math.floor(rng.next() * (customers.length - 1))] as Customer)
    const language = customer.locale
    const script = scriptsByLanguage[language][nextScript[language]++ % threadScripts.length] as (typeof threadScripts)[number]
    const words = script[language]
    const own = bookings.filter((booking) => booking.customerId === customer.id)
    const booking = script.topic !== "general" && own.length > 0 ? rng.pick(own) : null
    const assignee = rng.pick(support)
    const started = addDays(today, -(index < 2 ? index + 1 : rng.int(0, 120)))
    let clock = 8 * 60 + rng.int(0, 240)
    const messages = words.messages.map((message, position) => {
      clock += rng.int(20, 300)
      return {
        id: `msg-${index}-${position}`,
        from: message.from,
        staffId: message.from === "staff" ? assignee.id : null,
        body: message.body,
        createdAt: instantOn(addDays(started, Math.floor(clock / 1440)), Math.floor(clock / 60) % 24, clock % 60),
      }
    })
    const last = messages[messages.length - 1] as Thread["messages"][number]
    const status: Thread["status"] = last.from === "customer" ? "open" : rng.weighted([["resolved", 6], ["waiting", 3]] as const)
    return {
      id: `TCK-${1001 + index}`,
      customerId: customer.id,
      bookingId: booking?.id ?? null,
      language,
      subject: words.subject,
      topic: script.topic,
      priority: script.priority,
      status,
      assigneeId: assignee.id,
      satisfaction: status === "resolved" && rng.chance(0.6) ? rng.weighted([[5, 6], [4, 3], [3, 1]] as const) : null,
      unreadByStaff: last.from === "customer",
      unreadByCustomer: last.from === "staff" && status !== "resolved",
      messages,
    }
  })
}

// ---- Notifications ------------------------------------------------------------------------------------------------

export function buildNotifications(today: ISODate, bookings: readonly Booking[], staff: readonly Staff[]): Notification[] {
  const saraTrips = bookings.filter((booking) => booking.customerId === SARA_ID)
  const nextTrip = saraTrips.find((booking) => booking.status === "deposit_paid") ?? (saraTrips[0] as Booking)
  const travelerPhrases = notificationPhrases.filter((item) => item.audience === "traveler")
  const staffPhrases = notificationPhrases.filter((item) => item.audience === "staff")
  const hrefOf = (target: (typeof notificationPhrases)[number]["target"], ref: string) => {
    switch (target) {
      case "trip": return `/account/trips/${ref}`
      case "payments": return "/account/payments"
      case "deals": return "/deals"
      case "tour": return "/tours"
      case "settings": return "/account/settings/preferences"
      case "admin_booking": return `/admin/bookings/${ref}`
      case "admin_refunds": return "/admin/refunds"
      case "admin_reviews": return "/admin/reviews"
      case "admin_leads": return "/admin/leads"
      case "admin_support": return "/admin/support"
      default: return "/admin/departures"
    }
  }
  return Array.from({ length: NOTIFICATION_COUNT }, (_, index) => {
    const rng = createRng("notification", index)
    const forSara = index < 70
    const phrase = rng.pick(forSara ? travelerPhrases : staffPhrases)
    const booking = forSara ? nextTrip : rng.pick(bookings)
    const age = rng.int(0, 90)
    const recipientId = forSara ? SARA_ID : index < 120 ? DANIEL_ID : rng.pick(staff).id
    const fill = (text: string) => text.replaceAll("{ref}", booking.id)
    return {
      id: `ntf-${pad(index, 3)}`,
      audience: forSara ? ("traveler" as const) : ("staff" as const),
      recipientId,
      kind: phrase.kind,
      title: { en: fill(phrase.title.en), fa: fill(phrase.title.fa) },
      body: { en: fill(phrase.body.en), fa: fill(phrase.body.fa) },
      href: hrefOf(phrase.target, booking.id),
      read: age > 6 || rng.chance(0.3),
      createdAt: instantOn(addDays(today, -age), rng.int(6, 22), rng.int(0, 59)),
    }
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

// ---- Audit trail: every booking, payment and refund really has its line ------------------------------------------------

const ipOf = (rng: Rng) => `${rng.pick(["203.0.113", "198.51.100", "192.0.2"])}.${rng.int(1, 254)}`

export function buildAudit(today: ISODate, bookings: readonly Booking[], payments: readonly Payment[], refunds: readonly Refund[], reviews: readonly Review[], leads: readonly Lead[], threads: readonly Thread[], staff: readonly Staff[]): AuditEvent[] {
  const events: AuditEvent[] = []
  const finance = staff.filter((person) => person.role === "finance")
  const assignee = new Map(bookings.map((booking) => [booking.id, booking.assigneeId]))
  for (const booking of bookings) {
    const rng = createRng("audit-booking", booking.id)
    events.push({ id: `aud-b${booking.id.slice(4).toLowerCase()}`, actorId: booking.assigneeId, action: "booking.created", entityType: "booking", entityId: booking.id, ip: ipOf(rng), createdAt: booking.createdAt })
  }
  for (const payment of payments) {
    const rng = createRng("audit-payment", payment.id)
    events.push({
      id: `aud-${payment.id.replace(/-/g, "")}`,
      actorId: assignee.get(payment.bookingId) as string,
      action: payment.status === "failed" ? "payment.failed" : "payment.recorded",
      entityType: "payment",
      entityId: payment.id,
      ip: ipOf(rng),
      createdAt: payment.createdAt,
    })
  }
  for (const refund of refunds) {
    const rng = createRng("audit-refund", refund.id)
    events.push({
      id: `aud-${refund.id.replace(/-/g, "")}`,
      actorId: refund.processedBy ?? rng.pick(finance).id,
      action: refund.status === "pending" ? "refund.requested" : refund.status === "rejected" ? "refund.rejected" : "refund.approved",
      entityType: "refund",
      entityId: refund.id,
      ip: ipOf(rng),
      createdAt: refund.processedAt ?? refund.requestedAt,
    })
  }
  // The rest of a working day: moderation, leads, support, sign-ins.
  for (let index = 0; events.length < AUDIT_COUNT; index++) {
    const rng = createRng("audit", index)
    const actor = rng.pick(staff)
    const at = instantOn(addDays(today, -rng.int(0, 60)), rng.int(6, 21), rng.int(0, 59))
    const kind = rng.weighted([["signin", 4], ["review", 3], ["lead", 3], ["ticket", 3], ["settings", 1]] as const)
    const base = { id: `aud-x${pad(index, 3)}`, actorId: actor.id, ip: ipOf(rng), createdAt: at }
    if (kind === "signin") events.push({ ...base, action: "user.signed_in", entityType: "session", entityId: actor.id })
    else if (kind === "review") events.push({ ...base, action: rng.pick(["review.approved", "review.replied"] as const), entityType: "review", entityId: rng.pick(reviews).id })
    else if (kind === "lead") events.push({ ...base, action: rng.pick(["lead.stage_changed", "lead.assigned"] as const), entityType: "lead", entityId: rng.pick(leads).id })
    else if (kind === "ticket") events.push({ ...base, action: rng.pick(["ticket.assigned", "ticket.resolved"] as const), entityType: "ticket", entityId: rng.pick(threads).id })
    else events.push({ ...base, action: "settings.changed", entityType: "settings", entityId: "general" })
  }
  return events.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id))
}

// ---- Traffic (DECISIONS B5) -----------------------------------------------------------------------------------------

const CHANNEL_SHARE = { direct: 0.28, organic: 0.34, paid: 0.2, agents: 0.04, referrals: 0.14 } as const

/** Sessions by channel. Booked sessions aren't here: the funnel adds them, so it always decreases and a new booking moves it. */
export function buildMetrics(today: ISODate): MetricDay[] {
  const days: MetricDay[] = []
  for (let age = BOOK_DAYS; age >= 0; age--) {
    const date = addDays(today, -age)
    const month = monthOf(date)
    const seasonal = 1 + 0.25 * Math.sin(((month - 1) / 12) * 2 * Math.PI + 0.6)
    const weekend = weekdayOf(date) === 0 || weekdayOf(date) === 6 ? 1.18 : 1
    const growth = 0.8 + (0.42 * (BOOK_DAYS - age)) / BOOK_DAYS
    const rng = createRng("metrics", date)
    const sessions = 230 * seasonal * weekend * growth * (0.86 + rng.next() * 0.28)
    const channels = {} as MetricDay["channels"]
    for (const channel of CHANNELS) {
      const total = Math.round(sessions * CHANNEL_SHARE[channel])
      const views = Math.round(total * (0.28 + rng.next() * 0.1))
      const abandoned = Math.max(0, Math.round(views * (0.06 + rng.next() * 0.05)))
      channels[channel] = { visits: total - views - abandoned, views, abandoned }
    }
    days.push({ date, channels })
  }
  return days
}
