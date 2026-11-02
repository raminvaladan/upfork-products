import { addDays, dayOfInstant, diffDays, monthOf, weekdayOf } from "../../src/lib/clock"
import { byId, type Db } from "../../src/lib/mock/db"
import { FLOATING_DEPARTURE } from "../../src/lib/mock/gen/departures"
import { commissionOf } from "../../src/lib/mock/gen/relations"
import { allDepartures, bookingMoney, couponView, customerView, departureById, giftCardView, grossBookingsValue, ledger, netRevenue, seatsOf, summarizeRatings, tourStats, upcomingDepartures } from "../../src/lib/mock/selectors/core"
import { actionCenter, channelPerformance, funnel, kpis, rangeOfLastDays, revenueByMonth } from "../../src/lib/mock/selectors/dashboard"
import { refundPct, sumLines } from "../../src/lib/pricing"

/**
 * "Every number agrees": the whole book checked against itself. Each rule recomputes from raw records, independently of the
 * selectors where it can, so a generator that drifts, or a selector that does, fails here. An empty list is healthy.
 */
export function checkInvariants(db: Db): string[] {
  const problems: string[] = []
  const fail = (message: string) => problems.push(message)
  const { today } = db
  const views = allDepartures(db)

  // ---- References resolve ------------------------------------------------------------------------------------------
  const must = (exists: unknown, what: string) => {
    if (!exists) fail(`dangling reference: ${what}`)
  }
  for (const stay of db.stays) {
    must(byId(db.destinations, stay.destinationId), `${stay.id} → ${stay.destinationId}`)
    must(byId(db.suppliers, stay.supplierId), `${stay.id} → ${stay.supplierId}`)
  }
  for (const tour of db.tours) {
    for (const id of tour.destinationIds) must(byId(db.destinations, id), `${tour.id} → ${id}`)
    for (const id of tour.extraIds) must(byId(db.extras, id), `${tour.id} → ${id}`)
    must(byId(db.staff, tour.designerId), `${tour.id} → ${tour.designerId}`)
  }
  for (const departure of db.departures) {
    must(byId(db.tours, departure.tourId), `${departure.id} → ${departure.tourId}`)
    must(byId(db.guides, departure.guideId), `${departure.id} → ${departure.guideId}`)
  }
  for (const traveler of db.travelers) must(byId(db.customers, traveler.customerId), `${traveler.id} → ${traveler.customerId}`)

  // ---- A booking's total is its lines; its schedule adds up; its dates are its departure's -------------------------------
  const nowEnd = addDays(today, 1)
  for (const booking of db.bookings) {
    if (booking.totalCents !== sumLines(booking.lines)) fail(`${booking.id}: total ${booking.totalCents} ≠ lines ${sumLines(booking.lines)}`)
    for (const line of booking.lines) {
      if (line.amountCents !== line.quantity * line.unitCents) fail(`${booking.id}: line ${line.kind} ${line.amountCents} ≠ ${line.quantity} × ${line.unitCents}`)
    }
    const scheduled = booking.schedule.reduce((sum, item) => sum + item.amountCents, 0)
    if (scheduled !== booking.totalCents) fail(`${booking.id}: schedule ${scheduled} ≠ total ${booking.totalCents}`)
    const departure = byId(db.departures, booking.departureId)
    if (!departure) {
      fail(`${booking.id}: no departure ${booking.departureId}`)
      continue
    }
    if (departure.startDate !== booking.startDate || departure.endDate !== booking.endDate) fail(`${booking.id}: dates differ from ${departure.id}`)
    if (departure.tourId !== booking.tourId) fail(`${booking.id}: tour differs from its departure`)
    must(byId(db.customers, booking.customerId), `${booking.id} → ${booking.customerId}`)
    for (const id of booking.travelerIds) {
      const traveler = byId(db.travelers, id)
      if (traveler?.customerId !== booking.customerId) fail(`${booking.id}: traveler ${id} isn't its customer's`)
    }
    if (booking.travelerIds.length > seatsOf(booking)) fail(`${booking.id}: more names than seats`)
    if (booking.agentId && !byId(db.agents, booking.agentId)) fail(`${booking.id}: agent ${booking.agentId}`)
    if ((booking.channel === "agents") !== (booking.agentId !== null)) fail(`${booking.id}: agent and channel disagree`)

    const created = dayOfInstant(booking.createdAt)
    if (created > nowEnd) fail(`${booking.id}: booked in the future (${created})`)
    if (created >= booking.startDate) fail(`${booking.id}: booked on or after its own start`)
    if (diffDays(created, today) > 541) fail(`${booking.id}: booked over 18 months ago (${created})`)
    if (booking.status === "completed" && booking.endDate >= today) fail(`${booking.id}: completed but not over`)
    if ((booking.status === "fully_paid" || booking.status === "deposit_paid" || booking.status === "pending" || booking.status === "confirmed") && booking.startDate <= today) {
      fail(`${booking.id}: ${booking.status} but already left`)
    }
    for (const item of booking.schedule) {
      if (item.dueDate > booking.startDate) fail(`${booking.id}: ${item.kind} due after the start`)
    }

    // ---- Status and money agree.
    const money = bookingMoney(db, booking)
    const rawPaid = db.payments.filter((row) => row.bookingId === booking.id && row.status === "succeeded").reduce((sum, row) => sum + row.amountCents, 0)
    if (money.paidCents !== rawPaid) fail(`${booking.id}: ledger paid ${money.paidCents} ≠ payments ${rawPaid}`)
    if ((booking.status === "completed" || booking.status === "fully_paid") && rawPaid !== booking.totalCents) fail(`${booking.id}: ${booking.status}, paid ${rawPaid} of ${booking.totalCents}`)
    if (booking.status === "deposit_paid" && !(rawPaid > 0 && rawPaid < booking.totalCents)) fail(`${booking.id}: deposit_paid, paid ${rawPaid} of ${booking.totalCents}`)
    if ((booking.status === "pending" || booking.status === "confirmed") && rawPaid !== 0) fail(`${booking.id}: ${booking.status}, paid ${rawPaid}`)
    if (booking.status === "cancelled" && !booking.cancelledAt) fail(`${booking.id}: cancelled with no date`)
    if (booking.status !== "cancelled" && booking.cancelledAt) fail(`${booking.id}: a cancel date but ${booking.status}`)
    if (booking.cancelledAt && dayOfInstant(booking.cancelledAt) < created) fail(`${booking.id}: cancelled before it was booked`)
  }

  // ---- Invoices copy their bookings ---------------------------------------------------------------------------------------
  const invoicesByBooking = new Map(db.invoices.map((invoice) => [invoice.bookingId, invoice]))
  for (const booking of db.bookings) {
    const invoice = invoicesByBooking.get(booking.id)
    if (!invoice) {
      fail(`${booking.id}: no invoice`)
      continue
    }
    if (invoice.totalCents !== booking.totalCents) fail(`${invoice.id}: total ≠ ${booking.id}`)
    if (sumLines(invoice.lines) !== invoice.totalCents) fail(`${invoice.id}: lines don't add up`)
  }

  // ---- A departure's seats are its bookings -----------------------------------------------------------------------------------
  for (const view of views) {
    const own = db.bookings.filter((booking) => booking.departureId === view.id)
    const sold = own.filter((booking) => booking.status !== "pending" && booking.status !== "cancelled").reduce((sum, booking) => sum + seatsOf(booking), 0)
    const held = own.filter((booking) => booking.status === "pending").reduce((sum, booking) => sum + seatsOf(booking), 0)
    if (view.sold !== sold) fail(`${view.id}: sold ${view.sold} ≠ bookings ${sold}`)
    if (view.held !== held) fail(`${view.id}: held ${view.held} ≠ bookings ${held}`)
    if (view.sold + view.held > view.capacity) fail(`${view.id}: ${view.sold + view.held} seats on a capacity of ${view.capacity}`)
    if (view.seatsLeft !== view.capacity - view.sold - view.held) fail(`${view.id}: seats left`)
    if (view.capacity < 8 || view.capacity > 24) fail(`${view.id}: capacity ${view.capacity} outside 8 to 24`)
    const waitlisted = db.waitlist.filter((entry) => entry.departureId === view.id).reduce((sum, entry) => sum + entry.seats, 0)
    if (view.waitlisted !== waitlisted) fail(`${view.id}: waitlist`)
    const tour = byId(db.tours, view.tourId)
    if (!tour) continue
    if (diffDays(view.startDate, view.endDate) !== tour.durationDays - 1) fail(`${view.id}: its length isn't its tour's`)
    if (view.id !== FLOATING_DEPARTURE) {
      if (!tour.seasonMonths.includes(monthOf(view.startDate))) fail(`${view.id}: leaves out of season (month ${monthOf(view.startDate)})`)
      if (weekdayOf(view.startDate) !== tour.departureWeekday) fail(`${view.id}: leaves on the wrong day of the week`)
    }
    if (view.salePriceCents !== null && view.salePriceCents >= view.priceCents) fail(`${view.id}: a deal that isn't cheaper`)
  }
  const horizon = addDays(today, 365)
  for (const view of upcomingDepartures(db)) {
    if (view.startDate > horizon) fail(`${view.id}: beyond 12 months`)
  }

  // ---- A tour's rating is its reviews ----------------------------------------------------------------------------------------
  let publishedTotal = 0
  for (const tour of db.tours) {
    const own = db.reviews.filter((review) => review.tourId === tour.id && review.status === "published")
    publishedTotal += own.length
    const stats = tourStats(db, tour.id).rating
    const average = own.length === 0 ? 0 : Math.round((own.reduce((sum, review) => sum + review.rating, 0) / own.length) * 10) / 10
    if (stats.count !== own.length) fail(`${tour.id}: review count ${stats.count} ≠ ${own.length}`)
    if (stats.average !== average) fail(`${tour.id}: rating ${stats.average} ≠ ${average}`)
    if (stats.distribution.reduce((sum, count) => sum + count, 0) !== own.length) fail(`${tour.id}: distribution`)
    if (own.length < 3) fail(`${tour.id}: only ${own.length} published reviews`)
  }
  if (publishedTotal !== summarizeRatings(db.reviews).count) fail("published reviews don't add up across tours")

  for (const review of db.reviews) {
    if (review.bookingId) {
      const booking = byId(db.bookings, review.bookingId)
      if (!booking) {
        fail(`${review.id}: no booking`)
        continue
      }
      if (booking.status !== "completed") fail(`${review.id}: reviews a trip that isn't over`)
      if (booking.tourId !== review.tourId) fail(`${review.id}: reviews another tour`)
      if (booking.customerId !== review.customerId) fail(`${review.id}: by someone else`)
      if (dayOfInstant(review.createdAt) < booking.endDate) fail(`${review.id}: written before the trip ended`)
    } else if (diffDays(dayOfInstant(review.createdAt), today) < 540 && review.id.startsWith("rev-0")) {
      fail(`${review.id}: no booking, though the book reaches that far back`)
    }
    if (dayOfInstant(review.createdAt) > nowEnd) fail(`${review.id}: from the future`)
  }

  // ---- Revenue, anywhere, is the ledger ---------------------------------------------------------------------------------------
  const paidIn = db.payments.filter((row) => row.status === "succeeded").reduce((sum, row) => sum + row.amountCents, 0)
  const paidOut = db.refunds.filter((row) => row.status === "completed").reduce((sum, row) => sum + row.amountCents, 0)
  const net = paidIn - paidOut
  const ledgerTotal = ledger(db).reduce((sum, entry) => sum + entry.amountCents, 0)
  if (ledgerTotal !== net) fail(`ledger ${ledgerTotal} ≠ payments − refunds ${net}`)
  const byTour = db.tours.reduce((sum, tour) => sum + tourStats(db, tour.id).revenueCents, 0)
  if (byTour !== net) fail(`revenue by tour ${byTour} ≠ ledger ${net}`)
  const byCustomer = db.customers.reduce((sum, customer) => sum + customerView(db, customer).ltvCents, 0)
  if (byCustomer !== net) fail(`LTV of all customers ${byCustomer} ≠ ledger ${net}`)
  const byMonth = revenueByMonth(db).reduce((sum, row) => sum + row.revenueCents, 0)
  if (byMonth !== net) fail(`revenue by month ${byMonth} ≠ ledger ${net}`)
  const earliest = ledger(db)[0]?.date ?? today
  const whole = { from: earliest, to: addDays(today, 1) }
  if (netRevenue(db, whole) !== net) fail(`net revenue over the whole book ${netRevenue(db, whole)} ≠ ledger ${net}`)

  // ---- Refunds follow the policy --------------------------------------------------------------------------------------------
  for (const refund of db.refunds) {
    const booking = byId(db.bookings, refund.bookingId)
    if (!booking) {
      fail(`${refund.id}: no booking`)
      continue
    }
    if (booking.status !== "cancelled") fail(`${refund.id}: its booking isn't cancelled`)
    const paid = db.payments.filter((row) => row.bookingId === booking.id && row.status === "succeeded").reduce((sum, row) => sum + row.amountCents, 0)
    if (refund.amountCents > paid) fail(`${refund.id}: refunds more than was paid`)
    const tour = byId(db.tours, booking.tourId)
    if (!tour || !booking.cancelledAt) continue
    const pct = refundPct(diffDays(dayOfInstant(booking.cancelledAt), booking.startDate), tour.freeCancellation)
    // A day either way: a request stamped late in the operator's evening falls on the next date.
    const near = [pct, refundPct(diffDays(dayOfInstant(booking.cancelledAt), booking.startDate) + 1, tour.freeCancellation), refundPct(diffDays(dayOfInstant(booking.cancelledAt), booking.startDate) - 1, tour.freeCancellation)]
    if (!near.some((value) => Math.abs(refund.amountCents - Math.round((paid * value) / 100)) <= 1)) fail(`${refund.id}: ${refund.amountCents} isn't the policy's share of ${paid}`)
    if (refund.amountCents === 0) fail(`${refund.id}: refund of nothing`)
  }

  // ---- Coupons, gift cards, agents, payouts, points --------------------------------------------------------------------------
  for (const coupon of db.coupons) {
    const view = couponView(db, coupon)
    const uses = db.bookings.filter((booking) => booking.couponId === coupon.id).length
    if (view.uses !== uses) fail(`${coupon.id}: uses`)
    if (uses > coupon.usageLimit) fail(`${coupon.id}: used ${uses} of ${coupon.usageLimit}`)
  }
  for (const booking of db.bookings) {
    const discount = booking.lines.find((line) => line.kind === "discount")
    if (Boolean(discount) !== Boolean(booking.couponId)) fail(`${booking.id}: coupon and discount line disagree`)
  }
  for (const card of db.giftCards) {
    if (giftCardView(db, card).balanceCents < 0) fail(`${card.id}: spent more than it holds`)
  }
  for (const agent of db.agents) {
    const earned = db.bookings.filter((booking) => booking.agentId === agent.id && booking.status === "completed").reduce((sum, booking) => sum + commissionOf(booking, agent), 0)
    const payouts = db.payouts.filter((row) => row.payeeId === agent.id).reduce((sum, row) => sum + row.amountCents, 0)
    if (earned !== payouts) fail(`${agent.id}: earned ${earned} ≠ payouts ${payouts}`)
  }
  for (const customer of db.customers) {
    const events = db.rewards.filter((event) => event.customerId === customer.id)
    const view = customerView(db, customer)
    if (view.points !== events.reduce((sum, event) => sum + event.points, 0)) fail(`${customer.id}: points`)
    if (view.points < 0) fail(`${customer.id}: negative points`)
    const first = db.bookings.filter((booking) => booking.customerId === customer.id).map((booking) => booking.createdAt).sort()[0]
    if (first && first < customer.createdAt) fail(`${customer.id}: booked before joining`)
  }

  // ---- The funnel only ever goes down, on any range; the KPI row agrees ---------------------------------------------------------
  for (const days of [7, 30, 90, 365, 540]) {
    const range = rangeOfLastDays(today, days)
    const steps = funnel(db, range)
    steps.forEach((step, position) => {
      const before = steps[position - 1]
      if (before && step.count > before.count) fail(`funnel over ${days} days: ${step.id} ${step.count} > ${before.id} ${before.count}`)
      if (step.count < 0) fail(`funnel over ${days} days: ${step.id} is negative`)
    })
    const row = kpis(db, range)
    const pick = (id: string) => row.find((kpi) => kpi.id === id)?.value ?? Number.NaN
    if (pick("netRevenue") !== netRevenue(db, range)) fail(`KPI net revenue over ${days} days`)
    if (pick("grossBookings") !== grossBookingsValue(db, range)) fail(`KPI gross bookings over ${days} days`)
    const channelTotal = channelPerformance(db, range).reduce((sum, channel) => sum + channel.revenueCents, 0)
    if (channelTotal !== netRevenue(db, range)) fail(`channels over ${days} days ${channelTotal} ≠ ${netRevenue(db, range)}`)
  }

  // ---- The demo has something to show, every day ---------------------------------------------------------------------------------
  const actions = actionCenter(db)
  for (const [name, items] of Object.entries(actions)) {
    if (items.length === 0) fail(`action center: nothing in ${name}`)
  }
  for (const status of ["pending", "confirmed", "deposit_paid", "fully_paid", "completed", "cancelled"]) {
    if (!db.bookings.some((booking) => booking.status === status)) fail(`no booking is ${status}`)
  }
  const statuses = new Set(upcomingDepartures(db).map((view) => view.status))
  for (const status of ["available", "guaranteed", "few_seats", "sold_out", "waitlist"]) {
    if (status === "sold_out") continue
    if (!statuses.has(status as never)) fail(`no upcoming departure is ${status}`)
  }
  if (![...statuses].some((status) => status === "waitlist" || status === "sold_out")) fail("nothing is sold out")
  if (!upcomingDepartures(db).some((view) => view.atRisk)) fail("no departure is at risk")
  const months = new Set(db.bookings.map((booking) => dayOfInstant(booking.createdAt).slice(0, 7)))
  for (let back = 0; back < 18; back++) {
    const month = addDays(today, -back * 30).slice(0, 7)
    if (!months.has(month)) fail(`no booking made in ${month}`)
  }

  // ---- Marketing never lies about the time of year, and always has something running.
  const running = db.coupons.filter((coupon) => couponView(db, coupon).status === "active")
  if (running.length < 8) fail(`only ${running.length} coupons running`)
  if (db.coupons.filter((coupon) => coupon.featured).length !== 4) fail("four coupons should be featured")
  for (const coupon of db.coupons.filter((item) => item.featured)) {
    if (couponView(db, coupon).status !== "active") fail(`featured ${coupon.code} isn't running`)
  }
  const inMonth = (months: number[]) => months.includes(monthOf(today))
  const SEASONS: Record<string, number[]> = { AUTUMN20: [9, 10, 11], NOWRUZ14: [3, 4], NOWRUZ18: [2, 3], SUMMER15: [6, 7, 8], YALDA15: [12] }
  for (const coupon of db.coupons) {
    const months = SEASONS[coupon.code]
    if (months && couponView(db, coupon).status === "active" && !inMonth(months)) fail(`${coupon.code} is on offer in month ${monthOf(today)}`)
  }
  if (!db.banners.some((banner) => banner.active && banner.startsAt <= today && banner.endsAt >= today)) fail("the announcement bar has nothing to say")

  // ---- The two demo people (§11) ---------------------------------------------------------------------------------------------------
  const sara = db.bookings.filter((booking) => booking.customerId === "cus-sara-ahmadi").sort((a, b) => a.startDate.localeCompare(b.startDate))
  const past = sara.filter((booking) => booking.status === "completed")
  const coming = sara.filter((booking) => booking.startDate > today)
  if (past.length !== 6) fail(`Sara has ${past.length} past trips`)
  if (coming.length !== 1 || diffDays(today, coming[0]?.startDate ?? today) !== 23) fail(`Sara's next trip is ${coming[0]?.startDate}`)
  if (departureById(db, FLOATING_DEPARTURE)?.startDate !== addDays(today, 23)) fail("Sara's departure doesn't float")
  sara.forEach((trip, position) => {
    const next = sara[position + 1]
    if (next && next.startDate <= trip.endDate) fail(`Sara's trips ${trip.id} and ${next.id} overlap`)
  })
  const daniel = byId(db.staff, "stf-daniel-rezaei")
  if (!daniel?.isOwner || daniel.role !== "admin") fail("Daniel Rezaei isn't the owner")

  return problems
}
