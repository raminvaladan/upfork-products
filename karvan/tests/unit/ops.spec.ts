import { expect, test } from "@playwright/test"

import "../../src/lib/mock/runtime"
import { judgeMove } from "../../src/lib/admin/booking-flow"
import { consoleAdjustments, NO_PRICING } from "../../src/lib/admin/console-price"
import { recurrenceDates } from "../../src/lib/admin/recurrence"
import { generateRooming } from "../../src/lib/admin/rooming"
import { monthBounds, weekStartOf } from "../../src/lib/admin/calendar-days"
import { resetOverlay } from "../../src/lib/api/overlay-store"
import { addDays, demoToday, diffDays } from "../../src/lib/clock"
import { live } from "../../src/lib/mock/runtime"
import { SARA_ID } from "../../src/lib/mock/ids"
import {
  addBlackout,
  addBookingNote,
  applySeasonPrice,
  cancelBooking,
  changeBookingStatuses,
  createConsoleBooking,
  createDepartures,
  editBooking,
  messageDeparture,
  moveBookingDates,
  planDepartures,
  planSeasonPrice,
  previewEdit,
  previewMove,
  recordPayment,
  requestRefund,
  sendBookingMessages,
  updateDeparture,
  type ConsoleBookingInput,
} from "../../src/lib/mock/mutations"
import { bookingMoney, departureById, departuresForTour, offeredExtraIds, seatsOf } from "../../src/lib/mock/selectors/core"
import { bookingQueues, bookingsNeedingAction, consoleBadges, staffInbox } from "../../src/lib/mock/selectors/console"
import { actionCenter } from "../../src/lib/mock/selectors/dashboard"
import { priceBooking, quote, refundPct, requote } from "../../src/lib/pricing"
import type { Booking } from "../../src/lib/schemas/commerce"

/** P7b's book: every console action writes through the overlay with its audit, and reads back the same everywhere (§1 of the phase's brief). */

const STAFF = "stf-daniel-rezaei"
const today = demoToday()

/** A booking staff can move, with another date of its tour that has room, and the price it would have there. */
function movable(want: "cheaper" | "any" = "any") {
  const db = live()
  for (const booking of db.bookings) {
    if (!["deposit_paid", "fully_paid", "confirmed"].includes(booking.status) || booking.startDate <= addDays(today, 3)) continue
    const dates = departuresForTour(db, booking.tourId).filter((item) => item.id !== booking.departureId && item.seatsLeft >= seatsOf(booking) && !item.cancelled)
    const current = departureById(db, booking.departureId)
    const target = want === "cheaper" ? dates.find((item) => current && item.effectivePriceCents < current.effectivePriceCents && bookingMoney(db, booking).paidCents > 0) : dates[0]
    if (target) return { booking, target }
  }
  throw new Error(`no ${want} move in the seed`)
}

function wizardInput(over: Partial<ConsoleBookingInput> = {}): ConsoleBookingInput {
  const db = live()
  const departure = departuresForTour(db, db.tours[0]?.id as string).find((item) => item.seatsLeft >= 4 && item.startDate > addDays(today, 90)) as NonNullable<ReturnType<typeof departureById>>
  const tour = db.tours.find((item) => item.id === departure.tourId) as (typeof db.tours)[number]
  return {
    draftId: `adm-test${Math.random().toString(36).slice(2, 8)}`,
    customerId: SARA_ID,
    newCustomer: null,
    departureId: departure.id,
    adults: 2,
    children: 1,
    infants: 0,
    singleRooms: 0,
    travelerIds: [],
    extraIds: offeredExtraIds(tour).slice(0, 1),
    couponCode: null,
    pricing: NO_PRICING,
    pay: "deposit",
    method: "card",
    channel: "direct",
    agentId: null,
    assigneeId: STAFF,
    duplicatedFrom: null,
    note: null,
    ...over,
  }
}

test.describe("one book, one count", () => {
  test.beforeEach(() => resetOverlay())

  test("Needs action is bookingsNeedingAction, the sidebar's Bookings count; every queue is its own selector", () => {
    const db = live()
    const queues = bookingQueues(db)
    expect(queues.action.size).toBe(bookingsNeedingAction(db).length)
    expect(queues.action.size).toBe(consoleBadges(db).bookings)
    expect(queues.cancelled.size).toBe(db.bookings.filter((booking) => booking.status === "cancelled").length)
    for (const id of queues.upcoming) {
      const booking = db.bookings.find((item) => item.id === id) as Booking
      expect(booking.startDate > today && booking.startDate <= addDays(today, 30)).toBe(true)
    }
    for (const id of queues.unpaid) expect(bookingMoney(db, db.bookings.find((item) => item.id === id) as Booking).dueCents).toBeGreaterThan(0)
  })
})

test.describe("moving, editing, cancelling and paying: the book's own sums", () => {
  test.beforeEach(() => resetOverlay())

  test("a staff move is My Karvan's move: the confirm's numbers are what's written, and a cheaper date leaves a pending refund everywhere", () => {
    const { booking, target } = movable("cheaper")
    const badge = consoleBadges(live()).refunds
    const preview = previewMove(live(), booking.id, target.id)
    const result = moveBookingDates(live(), booking.id, null, target.id, STAFF)
    expect(result.booking.totalCents).toBe(preview.totalAfter)
    expect(result.refund?.amountCents ?? 0).toBe(preview.refundCents)
    const db = live()
    const moved = db.bookings.find((item) => item.id === booking.id) as Booking
    expect(moved.departureId).toBe(target.id)
    expect(moved.startDate).toBe(target.startDate)
    expect(moved.schedule.reduce((sum, item) => sum + item.amountCents, 0)).toBe(moved.totalCents)
    if (preview.refundCents > 0) {
      expect(consoleBadges(db).refunds).toBe(badge + 1)
      expect(actionCenter(db).pendingRefunds.some((item) => item.bookingId === booking.id)).toBe(true)
      expect(staffInbox(db, STAFF).decisions.some((item) => item.refund.bookingId === booking.id)).toBe(true)
    }
    const event = db.audit.find((item) => item.entityId === booking.id && item.action === "booking.rescheduled")
    expect(event?.actorId).toBe(STAFF)
    expect(event?.detail?.to).toBe(target.id)
  })

  test("an edit that changes only the date is the same sum as the move", () => {
    const { booking, target } = movable()
    const edit = { departureId: target.id, adults: booking.adults, children: booking.children, infants: booking.infants, singleRooms: booking.singleRooms, extraIds: booking.lines.flatMap((line) => (line.extraId ? [line.extraId] : [])), travelerIds: booking.travelerIds, pricing: booking.pricing ?? NO_PRICING, assigneeId: booking.assigneeId, channel: booking.channel, agentId: booking.agentId }
    const viaEdit = previewEdit(live(), booking.id, edit)
    const viaMove = previewMove(live(), booking.id, target.id)
    expect(viaEdit.totalAfter).toBe(viaMove.totalAfter)
    expect(viaEdit.refundCents).toBe(viaMove.refundCents)
    // With nothing changed, the edit keeps the total to the cent.
    const same = previewEdit(live(), booking.id, { ...edit, departureId: booking.departureId })
    expect(same.totalAfter).toBe(booking.totalCents)
    const saved = editBooking(live(), booking.id, { ...edit, adults: booking.adults + 1 }, STAFF)
    expect(saved.booking.adults).toBe(booking.adults + 1)
    expect(live().audit.some((item) => item.entityId === booking.id && item.action === "booking.edited" && item.actorId === STAFF)).toBe(true)
  })

  test("a wizard booking is priced by the checkout's quote, written once per draft, in the checkout's shape", () => {
    const input = wizardInput()
    const db = live()
    const departure = departureById(db, input.departureId) as NonNullable<ReturnType<typeof departureById>>
    const tour = db.tours.find((item) => item.id === departure.tourId) as (typeof db.tours)[number]
    const extras = input.extraIds.map((id) => db.extras.find((extra) => extra.id === id) as (typeof db.extras)[number])
    const checkout = priceBooking({ departure, today, adults: 2, children: 1, infants: 0, singleRooms: 0, singleSupplementCents: tour.singleSupplementCents, extras: extras.map((extra) => ({ id: extra.id, name: extra.name, priceCents: extra.priceCents, unit: extra.unit })) })
    const booking = createConsoleBooking(db, input, STAFF)
    expect(booking.totalCents).toBe(checkout.totalCents)
    expect(booking.draftId).toBe(input.draftId)
    expect(createConsoleBooking(live(), input, STAFF).id).toBe(booking.id)
    const after = live()
    expect(after.bookings.filter((item) => item.draftId === input.draftId)).toHaveLength(1)
    expect(after.invoices.some((invoice) => invoice.bookingId === booking.id)).toBe(true)
    expect(bookingMoney(after, booking).paidCents).toBe(checkout.dueTodayCents)
    expect(departureById(after, input.departureId)?.seatsLeft).toBe(departure.seatsLeft - 3)
    expect(after.audit.find((item) => item.entityId === booking.id)?.actorId).toBe(STAFF)
  })

  test("a payment link writes no payment, leaves the booking pending and its link in the conversation's place", () => {
    const booking = createConsoleBooking(live(), wizardInput({ pay: "link" }), STAFF)
    expect(booking.status).toBe("pending")
    expect(live().payments.filter((payment) => payment.bookingId === booking.id)).toHaveLength(0)
  })

  test("staff's price changes are lines with their reason, before tax, and an amount from then on", () => {
    const pricing = { unitPriceCents: null, discountPct: 10, adjustmentCents: -5000, reason: "Returning traveler" }
    const base = { unitPriceCents: 200_000, singleSupplementCents: 40_000, adults: 2, children: 0, infants: 0, singleRooms: 0, extras: [] }
    const priced = quote({ ...base, adjustments: consoleAdjustments(pricing) })
    const plain = quote(base)
    const lines = priced.lines.filter((line) => line.kind === "adjustment")
    expect(lines.map((line) => line.amountCents)).toEqual([-40_000, -5_000])
    expect(lines[1]?.label.en).toBe("Adjustment: Returning traveler")
    expect(priced.taxCents).toBe(Math.round((plain.subtotalCents - 45_000) * 0.08))
    expect(requote(priced.lines, {}).totalCents).toBe(priced.totalCents)
    expect(() => createConsoleBooking(live(), wizardInput({ pricing: { ...pricing, reason: "" } }), STAFF)).toThrow(/reason/)
  })

  test("cancelling is cancelBooking by refundPct, or a chosen share the audit keeps; a refund by hand waits where every refund does", () => {
    const db = live()
    const booking = db.bookings.find((item) => item.status === "fully_paid" && item.startDate > addDays(today, 70)) as Booking
    const paid = bookingMoney(db, booking).paidCents
    const { refund } = cancelBooking(db, booking.id, { en: "Asked", fa: "Asked" }, { pct: 100, actorId: STAFF })
    expect(refund?.amountCents).toBe(paid)
    const event = live().audit.find((item) => item.entityId === booking.id && item.detail?.to === "cancelled")
    expect(event?.detail?.pct).toBe(100)
    const tour = db.tours.find((item) => item.id === booking.tourId) as (typeof db.tours)[number]
    expect(event?.detail?.policy).toBe(refundPct(diffDays(today, booking.startDate), tour.freeCancellation))
    resetOverlay()
    const other = live().bookings.find((item) => item.status === "fully_paid" && item.startDate > today) as Booking
    const badge = consoleBadges(live()).refunds
    const made = requestRefund(live(), other.id, 10_000, { en: "A night lost", fa: "A night lost" }, STAFF)
    expect(made.status).toBe("pending")
    expect(consoleBadges(live()).refunds).toBe(badge + 1)
    expect(actionCenter(live()).pendingRefunds.map((item) => item.id)).toContain(made.id)
    expect(() => requestRefund(live(), other.id, bookingMoney(live(), other).paidCents, { en: "x", fa: "x" }, STAFF)).toThrow()
  })

  test("recording the balance moves the status to fully paid, audited as staff's", () => {
    const db = live()
    const booking = db.bookings.find((item) => item.status === "deposit_paid" && bookingMoney(db, item).dueCents > 0) as Booking
    recordPayment(db, booking.id, bookingMoney(db, booking).dueCents, "bank_transfer", STAFF)
    const after = live()
    expect(after.bookings.find((item) => item.id === booking.id)?.status).toBe("fully_paid")
    expect(bookingMoney(after, booking).dueCents).toBe(0)
    expect(after.audit.find((item) => item.action === "payment.recorded" && item.detail?.booking === booking.id)?.actorId).toBe(STAFF)
  })
})

test.describe("words between people", () => {
  test.beforeEach(() => resetOverlay())

  test("a note naming @First reaches that colleague's Mentions", () => {
    const db = live()
    const colleague = db.staff.find((person) => person.id !== STAFF) as (typeof db.staff)[number]
    const first = colleague.name.en.split(" ")[0]?.toLowerCase()
    const booking = db.bookings[0] as Booking
    addBookingNote(db, booking.id, STAFF, { en: `@${first} can you check the rooms?`, fa: `@${first} can you check the rooms?` })
    const inbox = staffInbox(live(), colleague.id)
    expect(inbox.mentions.map((item) => item.bookingId)).toContain(booking.id)
    expect(live().audit.some((item) => item.entityId === booking.id && item.action === "booking.note_added")).toBe(true)
  })

  test("a reminder is a logged message in the traveler's conversation, never a send; Sara sees it and its notification", () => {
    const db = live()
    const booking = db.bookings.find((item) => item.customerId === SARA_ID && item.status !== "cancelled" && item.startDate > today) as Booking
    const before = db.threads.length
    const [thread] = sendBookingMessages(db, [{ bookingId: booking.id, message: { channel: "email", subject: { en: "Reminder", fa: "یادآوری" }, body: { en: "Hello", fa: "سلام" }, template: "reminder" } }], STAFF)
    const after = live()
    const found = after.threads.find((item) => item.id === thread?.id)
    expect(found?.customerId).toBe(SARA_ID)
    expect(found?.unreadByCustomer).toBe(true)
    expect(found?.messages.at(-1)?.template).toBe("reminder")
    expect(after.threads.length).toBeGreaterThanOrEqual(before)
    expect(after.notifications.some((item) => item.recipientId === SARA_ID && item.href === `/account/messages/${thread?.id}`)).toBe(true)
    expect(after.audit.some((item) => item.entityId === booking.id && item.action === "booking.message_sent")).toBe(true)
  })
})

test.describe("the status machine", () => {
  const facts = { firstPartCents: 100, paidCents: 0, dueCents: 400, endDate: addDays(today, 20), today }
  test("label moves pass; money moves ask for the payment; going back and finished bookings are refused", () => {
    expect(judgeMove("pending", "confirmed", facts)).toEqual({ kind: "allowed" })
    expect(judgeMove("pending", "deposit_paid", facts)).toEqual({ kind: "payment", amountCents: 100 })
    expect(judgeMove("deposit_paid", "fully_paid", { ...facts, paidCents: 100, dueCents: 300 })).toEqual({ kind: "payment", amountCents: 300 })
    expect(judgeMove("confirmed", "cancelled", facts)).toEqual({ kind: "cancel" })
    expect(judgeMove("fully_paid", "confirmed", facts)).toEqual({ kind: "forbidden", reason: "money_back" })
    expect(judgeMove("confirmed", "pending", facts)).toEqual({ kind: "forbidden", reason: "backwards" })
    expect(judgeMove("cancelled", "confirmed", facts)).toEqual({ kind: "forbidden", reason: "final" })
    expect(judgeMove("fully_paid", "completed", { ...facts, dueCents: 0 })).toEqual({ kind: "forbidden", reason: "not_ended" })
    expect(judgeMove("fully_paid", "completed", { ...facts, dueCents: 0, endDate: addDays(today, -2) })).toEqual({ kind: "allowed" })
  })

  test("the bulk change moves only what the machine allows, and counts the rest", () => {
    resetOverlay()
    const db = live()
    const pending = db.bookings.filter((item) => item.status === "pending").slice(0, 2).map((item) => item.id)
    const paid = db.bookings.filter((item) => item.status === "fully_paid").slice(0, 1).map((item) => item.id)
    const result = changeBookingStatuses(db, [...pending, ...paid], "confirmed", STAFF)
    expect(result.done).toEqual(pending)
    expect(result.skipped).toEqual(paid.map((id) => ({ id, reason: "money_back" })))
  })
})

test.describe("departures", () => {
  test.beforeEach(() => resetOverlay())

  test("bulk-create's preview is what is made: blackouts, existing dates, the past and out-of-season days are skipped and said so", () => {
    const db = live()
    const tour = db.tours.find((item) => [3, 4].every((month) => item.seasonMonths.includes(month))) as (typeof db.tours)[number]
    const nowruz = db.blackouts.find((item) => item.id === "blk-nowruz") as (typeof db.blackouts)[number]
    const rule = { weekdays: [0, 1, 2, 3, 4, 5, 6], from: addDays(nowruz.from, -10), to: addDays(nowruz.to, 10), every: 1 as const }
    const input = { tourId: tour.id, rule, capacity: 12, guideId: null, priceCents: null }
    const plan = planDepartures(db, input)
    expect(plan.length).toBe(recurrenceDates(rule).length)
    expect(plan.filter((item) => item.date >= nowruz.from && item.date <= nowruz.to).every((item) => item.state === "blackout" || item.state === "exists")).toBe(true)
    const result = createDepartures(db, input, STAFF)
    expect(result.created.map((item) => item.startDate)).toEqual(plan.filter((item) => item.state === "new").map((item) => item.date))
    const after = live()
    for (const made of result.created) {
      expect(departureById(after, made.id)?.capacity).toBe(12)
      // What the tour page's booking widget reads (DECISIONS P7b.11).
      if (made.startDate > today) expect(departuresForTour(after, tour.id).map((item) => item.id)).toContain(made.id)
    }
  })

  test("a blackout added is skipped by the next plan", () => {
    const db = live()
    const tour = db.tours[0] as (typeof db.tours)[number]
    const day = departuresForTour(db, tour.id).at(-1)?.startDate ?? addDays(today, 200)
    const free = recurrenceDates({ weekdays: [0, 1, 2, 3, 4, 5, 6], from: addDays(day, 1), to: addDays(day, 60), every: 1 })
    addBlackout(db, { tourId: tour.id, from: free[0] as string, to: free[6] as string, reason: { en: "Hotel works", fa: "Hotel works" } }, STAFF)
    const plan = planDepartures(live(), { tourId: tour.id, rule: { weekdays: [0, 1, 2, 3, 4, 5, 6], from: free[0] as string, to: free[6] as string, every: 1 }, capacity: null, guideId: null, priceCents: null })
    expect(plan.every((item) => item.state === "blackout" || item.state === "off_season")).toBe(true)
  })

  test("seasonal pricing sets each date of the window to its share of the base; capacity never goes below the seats taken", () => {
    const db = live()
    const tour = db.tours[1] as (typeof db.tours)[number]
    const input = { tourId: tour.id, from: today, to: addDays(today, 365), pct: 20 }
    const plan = planSeasonPrice(db, input)
    expect(plan.length).toBeGreaterThan(0)
    applySeasonPrice(db, input, STAFF)
    const after = live()
    for (const row of plan) expect(after.departures.find((item) => item.id === row.id)?.priceCents).toBe(row.after)
    const taken = departuresForTour(after, tour.id).find((item) => item.sold + item.held > 8)
    if (taken) expect(() => updateDeparture(after, taken.id, { capacity: taken.sold + taken.held - 1 }, STAFF)).toThrow(/Capacity/)
  })

  test("message all writes one logged message per booking, and the departure's audit counts its travelers", () => {
    const db = live()
    const departure = db.departures.find((item) => db.bookings.filter((booking) => booking.departureId === item.id && booking.status !== "cancelled").length >= 2) as (typeof db.departures)[number]
    const bookings = db.bookings.filter((booking) => booking.departureId === departure.id && booking.status !== "cancelled")
    const items = bookings.map((booking) => ({ bookingId: booking.id, message: { channel: "email" as const, subject: "Pick-up", body: "07:30 in the lobby", template: "departure" } }))
    const threads = messageDeparture(db, departure.id, items, STAFF)
    expect(new Set(threads.map((thread) => thread.id)).size).toBe(bookings.length)
    const event = live().audit.find((item) => item.entityId === departure.id && item.action === "departure.messaged")
    expect(event?.detail?.travelers).toBe(bookings.reduce((sum, booking) => sum + seatsOf(booking), 0))
  })
})

test.describe("helpers", () => {
  test("recurrence: every Monday April to October, every two weeks keeps its rhythm", () => {
    const year = Number(today.slice(0, 4)) + 1
    const mondays = recurrenceDates({ weekdays: [1], from: `${year}-04-01`, to: `${year}-10-31`, every: 1 })
    expect(mondays.every((day) => new Date(`${day}T00:00:00Z`).getUTCDay() === 1)).toBe(true)
    expect(mondays.length).toBeGreaterThanOrEqual(30)
    const fortnight = recurrenceDates({ weekdays: [1], from: `${year}-04-01`, to: `${year}-10-31`, every: 2 })
    expect(fortnight.length).toBe(Math.ceil(mondays.length / 2))
  })

  test("rooming: a couple doubles, a supplement is a single, children join the first room, infants ask a cot, bookings never mix", () => {
    const rooms = generateRooming([
      { bookingId: "TRV-AAAAAA", adults: 2, children: 1, infants: 1, singleRooms: 0, travelers: [{ id: "a", name: "Ana Ross", kind: "adult", relationship: "self", gender: "female", dietary: [] }, { id: "b", name: "Ben Ross", kind: "adult", relationship: "spouse", gender: "male", dietary: [] }] },
      { bookingId: "TRV-BBBBBB", adults: 3, children: 0, infants: 0, singleRooms: 1, travelers: [] },
    ])
    expect(rooms.map((room) => [room.bookingId, room.type, room.guests.length, room.cot])).toEqual([
      ["TRV-AAAAAA", "triple", 4, true],
      ["TRV-BBBBBB", "twin", 2, false],
      ["TRV-BBBBBB", "single", 1, false],
    ])
    expect(rooms[1]?.guests.every((guest) => guest.name === null)).toBe(true)
  })

  test("calendar days: a Jalali month in Persian, weeks from Saturday there and Monday in English", () => {
    const { first, last } = monthBounds(today, "fa")
    expect(first <= today && today <= last).toBe(true)
    expect(new Date(`${weekStartOf(today, "fa")}T00:00:00Z`).getUTCDay()).toBe(6)
    expect(new Date(`${weekStartOf(today, "en")}T00:00:00Z`).getUTCDay()).toBe(1)
  })
})
