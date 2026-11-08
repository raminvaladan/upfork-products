import { diffDays, type ISODate } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import type { BookingEdit, ConsoleBookingInput, DeparturePatch, DeparturePlanInput, SeasonPriceInput, StaffMessage } from "@/lib/mock/mutations"
import type { Booking, PaymentMethod } from "@/lib/schemas/commerce"
import type { Blackout } from "@/lib/schemas/catalog"
import type { TemplateId } from "@/lib/admin/templates"

import { service, withBook, type Book } from "./client"

/**
 * The console's bookings and departures (P7b, §10.4, §10.5). Reads compute from the live book (seed + overlay); writes are the book's own
 * mutations, each with its audit event, so the list, the calendar, the board, a booking's page, the dashboard, the sidebar's badges and the
 * traveler's own pages all read the same rows a moment later.
 */

type Db = ReturnType<Book["live"]>

/** The departure-date ranges the list's "Departure" facet offers: codes, so the address holds no date. */
export type DepartureBucket = "past" | "week" | "month" | "quarter" | "later"
export const bucketOf = (today: ISODate, start: ISODate): DepartureBucket => {
  const days = diffDays(today, start)
  if (days <= 0) return "past"
  if (days <= 7) return "week"
  if (days <= 30) return "month"
  if (days <= 90) return "quarter"
  return "later"
}

const firstName = (name: string) => name.split(" ")[0] ?? name

/** The template's facts for one booking, in each language. */
function factsOf(book: Book, db: Db, booking: Booking, staffId: string, amountCents?: number) {
  const customer = book.byId(db.customers, booking.customerId)
  const tour = book.byId(db.tours, booking.tourId)
  const staff = book.byId(db.staff, staffId)
  const money = book.core.bookingMoney(db, booking)
  const covered = (() => {
    let sum = 0
    for (const item of booking.schedule) {
      sum += item.amountCents
      if (sum > money.paidCents) return item.dueDate
    }
    return null
  })()
  const of = (locale: Locale) => ({
    firstName: firstName(customer?.name[locale] ?? ""),
    ref: booking.id,
    tour: tour?.title[locale] ?? "",
    startDate: booking.startDate,
    amountCents: amountCents ?? money.dueCents,
    dueDate: covered,
    agent: firstName(staff?.name[locale] ?? ""),
  })
  return { en: of("en"), fa: of("fa") }
}

async function templated(book: Book, db: Db, booking: Booking, template: TemplateId, staffId: string, channel: StaffMessage["channel"], amountCents?: number): Promise<StaffMessage> {
  const { fillBoth } = await import("@/lib/admin/templates")
  const filled = fillBoth(template, factsOf(book, db, booking, staffId, amountCents))
  return { channel, subject: filled.subject, body: filled.body, template }
}

export const opsApi = service("ops", {
  // ---- Reads ----------------------------------------------------------------------------------------------------------------
  /** A booking with everything its page shows (row 52). Null for a reference no booking has. */
  booking: (ref: string) =>
    withBook("ops.booking", (book) => {
      const db = book.live()
      const booking = book.byId(db.bookings, ref)
      if (!booking) return null
      const tour = book.byId(db.tours, booking.tourId) ?? null
      const departure = book.core.departureById(db, booking.departureId) ?? null
      const staffIds = new Set<string>([booking.assigneeId, ...booking.notes.map((note) => note.staffId)])
      const activity = db.audit
        .filter((event) => event.entityId === ref || (typeof event.detail?.booking === "string" && event.detail.booking === ref) || db.payments.some((payment) => payment.id === event.entityId && payment.bookingId === ref) || db.refunds.some((refund) => refund.id === event.entityId && refund.bookingId === ref))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      for (const event of activity) staffIds.add(event.actorId)
      const threads = db.threads.filter((thread) => thread.bookingId === ref)
      for (const thread of threads) for (const message of thread.messages) if (message.staffId) staffIds.add(message.staffId)
      type Person = { name: { en: string; fa: string }; avatarSeed: string; kind: "staff" | "customer" }
      const people: Record<string, Person> = {}
      for (const id of staffIds) {
        const staff = book.byId(db.staff, id)
        const customer = staff ? undefined : book.byId(db.customers, id)
        if (staff) people[id] = { name: staff.name, avatarSeed: staff.avatarSeed, kind: "staff" }
        else if (customer) people[id] = { name: customer.name, avatarSeed: customer.avatarSeed, kind: "customer" }
      }
      return {
        booking,
        money: book.core.bookingMoney(db, booking),
        tour: tour ? { id: tour.id, slug: tour.slug, title: tour.title, styles: tour.styles, durationDays: tour.durationDays, freeCancellation: tour.freeCancellation, photoId: tour.photoIds[0] ?? null, startCity: tour.startCity, endCity: tour.endCity } : null,
        departure,
        customer: book.byId(db.customers, booking.customerId) ?? null,
        travelers: booking.travelerIds.flatMap((id) => book.byId(db.travelers, id) ?? []),
        payments: db.payments.filter((payment) => payment.bookingId === ref).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
        refunds: db.refunds.filter((refund) => refund.bookingId === ref),
        refundRoom: book.mutations.refundRoom(db, booking),
        invoice: db.invoices.find((invoice) => invoice.bookingId === ref) ?? null,
        threads,
        activity,
        people,
        agent: booking.agentId ? (book.byId(db.agents, booking.agentId) ?? null) : null,
        assignee: book.byId(db.staff, booking.assigneeId) ?? null,
        moveFacts: book.mutations.moveFactsOf(db, booking),
        /** Other dates of the same tour it could move to: the calendar's drop targets and the keyboard's list. */
        dates: book.core.departuresForTour(db, booking.tourId).filter((view) => view.id !== booking.departureId && !view.cancelled && view.seatsLeft >= book.core.seatsOf(booking)).map((view) => ({ id: view.id, startDate: view.startDate, endDate: view.endDate, seatsLeft: view.seatsLeft, priceCents: view.effectivePriceCents })),
      }
    }),
  /** The calendar's and the board's other half: every upcoming date of every tour, with its seats, and each tour's style. */
  schedule: () =>
    withBook("ops.schedule", (book) => {
      const db = book.live()
      return {
        departures: book.core.upcomingDepartures(db).map((view) => ({ id: view.id, tourId: view.tourId, startDate: view.startDate, endDate: view.endDate, seatsLeft: view.seatsLeft, capacity: view.capacity, sold: view.sold, held: view.held, priceCents: view.effectivePriceCents, status: view.status })),
        tours: db.tours.map((tour) => ({ id: tour.id, title: tour.title, style: tour.styles[0] ?? "cultural", styles: tour.styles, durationDays: tour.durationDays, code: tour.code })),
        today: db.today,
      }
    }),
  /** The wizard's lists (row 51): customers to search, tours, extras, the team and the agents. Never an e-mail on screen: it only finds people. */
  wizardBase: () =>
    withBook("ops.wizardBase", (book) => {
      const db = book.live()
      return {
        customers: db.customers.filter((customer) => !customer.deactivated).map((customer) => ({ id: customer.id, name: customer.name, city: customer.city, countryCode: customer.countryCode, avatarSeed: customer.avatarSeed, locale: customer.locale, search: `${customer.name.en} ${customer.name.fa} ${customer.email} ${customer.city.en}`.toLowerCase() })),
        tours: db.tours.map((tour) => ({ id: tour.id, title: tour.title, styles: tour.styles, durationDays: tour.durationDays, singleSupplementCents: tour.singleSupplementCents, ageMin: tour.ageMin, minGroup: tour.minGroup, extraIds: book.core.offeredExtraIds(tour), photoId: tour.photoIds[0] ?? null })),
        extras: db.extras.map((extra) => ({ id: extra.id, name: extra.name, priceCents: extra.priceCents, unit: extra.unit, type: extra.type })),
        staff: db.staff.filter((person) => person.role === "sales" || person.role === "operations" || person.role === "admin" || person.role === "manager").map((person) => ({ id: person.id, name: person.name, avatarSeed: person.avatarSeed, role: person.role })),
        agents: db.agents.map((agent) => ({ id: agent.id, company: agent.company, commissionPct: agent.commissionPct })),
        guides: db.guides.map((guide) => ({ id: guide.id, name: guide.name, avatarSeed: guide.avatarSeed, languages: guide.languages })),
        /** Who booked most recently, newest first: the first step's picks before anyone types. */
        recent: [...new Set([...db.bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((booking) => booking.customerId))].slice(0, 6),
        today: db.today,
      }
    }),
  /** A tour's dates for the wizard, with what each has left. */
  tourDates: (tourId: string) => withBook("ops.tourDates", (book) => book.core.departuresForTour(book.live(), tourId).filter((view) => !view.cancelled)),
  /** A customer's saved travelers, to name the seats. */
  customerTravelers: (customerId: string) => withBook("ops.customerTravelers", (book) => book.live().travelers.filter((traveler) => traveler.customerId === customerId && !traveler.bookingOnly)),
  /** A known coupon by code, with its status: the checkout's lookup. */
  coupon: (code: string) =>
    withBook("ops.coupon", (book) => {
      const db = book.live()
      const coupon = db.coupons.find((item) => item.code === code.trim().toUpperCase())
      return coupon ? book.core.couponView(db, coupon) : null
    }),
  previewMove: (ref: string, departureId: string) => withBook("ops.previewMove", (book) => book.mutations.previewMove(book.live(), ref, departureId)),
  previewEdit: (ref: string, edit: BookingEdit) => withBook("ops.previewEdit", (book) => book.mutations.previewEdit(book.live(), ref, edit)),

  // ---- Bookings: writes -----------------------------------------------------------------------------------------------------
  move: (ref: string, departureId: string, staffId: string) => withBook("ops.move", (book) => book.mutations.moveBookingDates(book.live(), ref, null, departureId, staffId)),
  setStatus: (ref: string, status: Booking["status"], staffId: string) => withBook("ops.setStatus", (book) => book.mutations.moveBookingStatus(book.live(), ref, status, staffId)),
  setStatuses: (refs: string[], status: Booking["status"], staffId: string) => withBook("ops.setStatuses", (book) => book.mutations.changeBookingStatuses(book.live(), refs, status, staffId)),
  assign: (refs: string[], assigneeId: string, staffId: string) => withBook("ops.assign", (book) => book.mutations.assignBookings(book.live(), refs, assigneeId, staffId).map((row) => row.id)),
  recordPayment: (ref: string, amountCents: number, method: PaymentMethod, staffId: string, reference?: string) =>
    withBook("ops.recordPayment", (book) => book.mutations.recordPayment(book.live(), ref, amountCents, method, staffId, reference)),
  refund: (ref: string, amountCents: number, reason: string, staffId: string) => withBook("ops.refund", (book) => book.mutations.requestRefund(book.live(), ref, amountCents, { en: reason, fa: reason }, staffId)),
  cancel: (ref: string, reason: string, pct: number | null, staffId: string) =>
    withBook("ops.cancel", (book) => book.mutations.cancelBooking(book.live(), ref, { en: reason, fa: reason }, { pct: pct ?? undefined, actorId: staffId })),
  note: (ref: string, body: string, staffId: string) => withBook("ops.note", (book) => book.mutations.addBookingNote(book.live(), ref, staffId, { en: body.trim(), fa: body.trim() })),
  /** The composer: staff's own words, or a template's, into the booking's conversation. */
  message: (ref: string, message: StaffMessage, staffId: string) => withBook("ops.message", (book) => book.mutations.sendBookingMessages(book.live(), [{ bookingId: ref, message }], staffId)[0]),
  /** A template filled with each booking's own facts: Send confirmation, the bulk reminder, a payment link. A booking a reminder doesn't fit (owing nothing) is skipped. */
  sendTemplate: (refs: string[], template: TemplateId, staffId: string, channel: StaffMessage["channel"] = "email") =>
    withBook("ops.sendTemplate", async (book) => {
      const db = book.live()
      const items: { bookingId: string; message: StaffMessage }[] = []
      const skipped: string[] = []
      for (const ref of refs) {
        const booking = book.byId(db.bookings, ref)
        if (!booking) continue
        const owes = book.core.bookingMoney(db, booking).dueCents > 0
        if ((template === "reminder" || template === "payment_link") && (!owes || booking.status === "cancelled")) {
          skipped.push(ref)
          continue
        }
        items.push({ bookingId: ref, message: await templated(book, db, booking, template, staffId, channel) })
      }
      const threads = book.mutations.sendBookingMessages(db, items, staffId)
      return { sent: threads.length, skipped }
    }),
  /** A template filled for one booking, for the composer to show before staff send it. */
  fillTemplate: (ref: string, template: TemplateId, staffId: string) =>
    withBook("ops.fillTemplate", async (book) => {
      const db = book.live()
      const booking = book.byId(db.bookings, ref)
      return booking ? templated(book, db, booking, template, staffId, "email") : null
    }),
  create: (input: ConsoleBookingInput, staffId: string, link: boolean) =>
    withBook("ops.create", async (book) => {
      const booking = book.mutations.createConsoleBooking(book.live(), input, staffId)
      // A payment link (a mock): the booking's conversation gets the link, and the booking waits for the money.
      if (link) {
        const db = book.live()
        const already = db.threads.some((thread) => thread.bookingId === booking.id && thread.messages.some((message) => message.template === "payment_link"))
        if (!already) book.mutations.sendBookingMessages(db, [{ bookingId: booking.id, message: await templated(book, db, booking, "payment_link", staffId, "email", booking.schedule[0]?.amountCents) }], staffId)
      }
      return booking
    }),
  edit: (ref: string, edit: BookingEdit, staffId: string) => withBook("ops.edit", (book) => book.mutations.editBooking(book.live(), ref, edit, staffId)),

  // ---- Departures (§10.5) ---------------------------------------------------------------------------------------------------
  /** Every departure, past and upcoming, as the list and the heatmap show it. */
  departureRows: () =>
    withBook("ops.departureRows", (book) => {
      const db = book.live()
      const blackouts = db.blackouts
      return book.core.allDepartures(db).map((view) => {
        const tour = book.byId(db.tours, view.tourId)
        const guide = book.byId(db.guides, view.guideId)
        const blackout = blackouts.find((item) => (item.tourId === null || item.tourId === view.tourId) && view.startDate >= item.from && view.startDate <= item.to)
        return {
          view,
          tour: tour ? { id: tour.id, title: tour.title, style: tour.styles[0] ?? "cultural", minGroup: tour.minGroup, basePriceCents: tour.basePriceCents, code: tour.code, seasonMonths: tour.seasonMonths } : null,
          guide: guide ? { id: guide.id, name: guide.name, avatarSeed: guide.avatarSeed } : null,
          blackoutId: blackout?.id ?? null,
          upcoming: view.startDate > db.today && !view.cancelled,
        }
      })
    }),
  blackouts: () => withBook("ops.blackouts", (book) => book.live().blackouts),
  /** The manifest (§10.5): every traveler with what operations must know, each booking's lead, the guide, the transport and the messages sent. */
  manifest: (id: string) =>
    withBook("ops.manifest", (book) => {
      const db = book.live()
      const departure = book.core.departureById(db, id)
      if (!departure) return null
      const tour = book.byId(db.tours, departure.tourId)
      const bookings = db.bookings.filter((booking) => booking.departureId === id && booking.status !== "cancelled")
      const rows = bookings.map((booking) => {
        const customer = book.byId(db.customers, booking.customerId)
        const sent = db.threads
          .filter((thread) => thread.bookingId === booking.id)
          .flatMap((thread) => thread.messages.filter((message) => message.template === "departure").map((message) => message.createdAt))
          .sort()
          .at(-1) ?? null
        return {
          booking: { id: booking.id, status: booking.status, adults: booking.adults, children: booking.children, infants: booking.infants, singleRooms: booking.singleRooms, travelerIds: booking.travelerIds, lines: booking.lines },
          customer: customer ? { id: customer.id, name: customer.name, countryCode: customer.countryCode, locale: customer.locale } : null,
          money: book.core.bookingMoney(db, booking),
          travelers: booking.travelerIds.flatMap((travelerId) => book.byId(db.travelers, travelerId) ?? []),
          messagedAt: sent,
        }
      })
      return {
        departure,
        tour: tour ? { id: tour.id, slug: tour.slug, title: tour.title, durationDays: tour.durationDays, startCity: tour.startCity, minGroup: tour.minGroup, styles: tour.styles, code: tour.code } : null,
        guide: book.byId(db.guides, departure.guideId) ?? null,
        guides: db.guides.map((guide) => ({ id: guide.id, name: guide.name, avatarSeed: guide.avatarSeed, languages: guide.languages })),
        suppliers: db.suppliers.filter((supplier) => supplier.type === "transport").map((supplier) => ({ id: supplier.id, name: supplier.name })),
        rows,
        extras: Object.fromEntries(db.extras.map((extra) => [extra.id, { name: extra.name, type: extra.type }])),
        waitlist: db.waitlist.filter((entry) => entry.departureId === id).map((entry) => ({ ...entry, name: book.byId(db.customers, entry.customerId)?.name ?? null })),
        activity: db.audit.filter((event) => event.entityId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        today: db.today,
      }
    }),
  planDepartures: (input: DeparturePlanInput) => withBook("ops.planDepartures", (book) => book.mutations.planDepartures(book.live(), input)),
  createDepartures: (input: DeparturePlanInput, staffId: string) => withBook("ops.createDepartures", (book) => book.mutations.createDepartures(book.live(), input, staffId)),
  updateDeparture: (id: string, patch: DeparturePatch, staffId: string) => withBook("ops.updateDeparture", (book) => book.mutations.updateDeparture(book.live(), id, patch, staffId)),
  planSeason: (input: SeasonPriceInput) => withBook("ops.planSeason", (book) => book.mutations.planSeasonPrice(book.live(), input)),
  applySeason: (input: SeasonPriceInput, staffId: string) => withBook("ops.applySeason", (book) => book.mutations.applySeasonPrice(book.live(), input, staffId)),
  addBlackout: (input: Omit<Blackout, "id">, staffId: string) => withBook("ops.addBlackout", (book) => book.mutations.addBlackout(book.live(), input, staffId)),
  removeBlackout: (id: string, staffId: string) => withBook("ops.removeBlackout", (book) => book.mutations.removeBlackout(book.live(), id, staffId)),
  /** "Message all travelers": the departure note template, filled per booking with staff's words in its middle. */
  messageDeparture: (id: string, words: { subject: string; body: string }, staffId: string) =>
    withBook("ops.messageDeparture", async (book) => {
      const db = book.live()
      const bookings = db.bookings.filter((booking) => booking.departureId === id && booking.status !== "cancelled")
      const items: { bookingId: string; message: StaffMessage }[] = []
      for (const booking of bookings) {
        const base = await templated(book, db, booking, "departure", staffId, "email")
        const greet = (text: string) => text.replace("\n\n\n\n", `\n\n${words.body.trim()}\n\n`)
        const subject = words.subject.trim()
        items.push({ bookingId: booking.id, message: { ...base, subject: subject ? subject : base.subject, body: typeof base.body === "string" ? greet(base.body) : { en: greet(base.body.en), fa: greet(base.body.fa) } } })
      }
      return book.mutations.messageDeparture(db, id, items, staffId).length
    }),
})

export type OpsBooking = NonNullable<Awaited<ReturnType<typeof opsApi.booking>>>
export type OpsSchedule = Awaited<ReturnType<typeof opsApi.schedule>>
export type WizardBase = Awaited<ReturnType<typeof opsApi.wizardBase>>
export type DepartureRow = Awaited<ReturnType<typeof opsApi.departureRows>>[number]
export type Manifest = NonNullable<Awaited<ReturnType<typeof opsApi.manifest>>>
