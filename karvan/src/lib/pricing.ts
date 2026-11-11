import { addDays, diffDays, type ISODate } from "@/lib/clock"
import type { LocalizedText } from "@/lib/schemas/common"
import type { BookingLine, Coupon, ScheduleItem } from "@/lib/schemas/commerce"

/**
 * How a price is built. The seed, the booking widget (P4b), checkout (P5a) and the admin's wizard (P7b) all call `quote`, so
 * a total can't mean two things. No imports with weight: a client component may take this file directly and never load
 * the book.
 */

export const TAX_RATE = 0.08
export const DEPOSIT_PCT = 25
/** The balance falls due this many days before the departure (help articles and §8.3's policies say the same). */
export const BALANCE_DUE_DAYS = 60
/** Seats wait this long at checkout. Booking conditions and the help article print this number: `tests/unit/legal.spec.ts` holds them to it. */
export const HOLD_MINUTES = 15
/** A bank transfer keeps the seats this many working days while the money arrives (same promise, same test). */
export const BANK_HOLD_WORKING_DAYS = 3
/** How long a USDT address and amount stand after you confirm (DECISIONS P5a, a new promise). */
export const USDT_WINDOW_MINUTES = 30
export const INSTALLMENT_COUNT = 3
/** Three payments need room between them, so the third falls on the balance date, at least 30 days from the first. */
export const INSTALLMENT_MIN_DAYS = BALANCE_DUE_DAYS + 30
export const CHILD_PRICE_PCT = 75
export const INFANT_PRICE_PCT = 10
const CHILD_MAX_AGE = 11
const INFANT_MAX_AGE = 1

/** Prices end in a tidy $10. */
export const roundPrice = (priceCents: number) => Math.round(priceCents / 1000) * 1000

/**
 * A tour's price rules, the one model (DECISIONS P7c.2). The seed made every price with the house's; a tour the console has priced carries its
 * own (`TourCore.pricing`). `quote` reads the traveler shares and the group discounts, `paymentSchedule` the deposit, and `seatPrice` the
 * base with its season's share, which the catalog writes onto each upcoming date. Nothing else prices a seat.
 */
export type PriceRules = {
  childPct: number
  infantPct: number
  discountPct: number
  groups: { min: number; pct: number }[]
  bands: { low: number; shoulder: number; high: number }
  seasons: { id: string; from: ISODate; to: ISODate; pct: number }[]
  depositPct: number
}
export const HOUSE_RULES: PriceRules = { childPct: CHILD_PRICE_PCT, infantPct: INFANT_PRICE_PCT, discountPct: 0, groups: [], bands: { low: -10, shoulder: 0, high: 12 }, seasons: [], depositPct: DEPOSIT_PCT }
export const rulesOf = (tour: { pricing?: PriceRules | undefined } | null | undefined): PriceRules => tour?.pricing ?? HOUSE_RULES

/** The share on the base for a date: the dated window that holds it (the last one written wins), or its month's band. */
export function seasonShare(rules: Pick<PriceRules, "seasons" | "bands">, date: ISODate, band: keyof PriceRules["bands"]) {
  const window = rules.seasons.findLast((season) => date >= season.from && date <= season.to)
  return window ? window.pct : rules.bands[band]
}
/** A date's seat price before any offer: the base plus its season's share, in tidy tens. */
export const seatPrice = (baseCents: number, rules: Pick<PriceRules, "seasons" | "bands">, date: ISODate, band: keyof PriceRules["bands"]) => roundPrice((baseCents * (100 + seasonShare(rules, date, band))) / 100)
/** The group discount a party of this many gets, 0 when none applies. */
export const groupPct = (rules: { groups: readonly { min: number; pct: number }[] }, seats: number) => rules.groups.reduce((best, rule) => (seats >= rule.min && rule.pct > best ? rule.pct : best), 0)

const LABELS = {
  adult: { en: "Adult", fa: "بزرگ‌سال" },
  child: { en: `Child, up to ${CHILD_MAX_AGE}`, fa: "کودک تا ۱۱ سال" },
  infant: { en: `Infant, up to ${INFANT_MAX_AGE}`, fa: "نوزاد تا یک سال" },
  single: { en: "Single room", fa: "اتاق یک‌نفره" },
  tax: { en: "Taxes and fees", fa: "مالیات و عوارض" },
} satisfies Record<string, LocalizedText>

export type QuoteExtra = { id: string; name: LocalizedText; priceCents: number; unit: "per_person" | "per_booking" }
export type QuoteCoupon = Pick<Coupon, "code" | "kind" | "value" | "minSpendCents">
/**
 * Staff's change to a price (the console's wizard, P7b): a share off what the seats and extras come to after any coupon, or an amount either
 * way. Each is a line of its own, before tax, its reason in the label; the audit keeps who and why. Booked, it's an amount from then on, as a
 * coupon is (`requote`).
 */
export type QuoteAdjustment = { label: LocalizedText; pct?: number; amountCents?: number }

export type QuoteInput = {
  /** The departure's price per adult, after its deal if it has one. */
  unitPriceCents: number
  singleSupplementCents: number
  adults: number
  children: number
  infants: number
  singleRooms: number
  extras: QuoteExtra[]
  coupon?: QuoteCoupon | null
  adjustments?: readonly QuoteAdjustment[]
  /** The tour's rules (`rulesOf(tour)`); the house's when left out. */
  rules?: QuoteRules
}

/** What `quote` reads of a tour's rules: the traveler shares and the group discounts. */
export type QuoteRules = { childPct: number; infantPct: number; groups: readonly { min: number; pct: number }[] }

export type Quote = {
  lines: BookingLine[]
  subtotalCents: number
  discountCents: number
  taxCents: number
  /** The sum of `lines`, always. */
  totalCents: number
}

const line = (kind: BookingLine["kind"], label: LocalizedText, quantity: number, unitCents: number, extraId: string | null = null): BookingLine => ({
  kind,
  label,
  extraId,
  quantity,
  unitCents,
  amountCents: quantity * unitCents,
})

/** The discount a coupon gives on this subtotal, 0 when it doesn't apply. */
export function couponDiscount(coupon: QuoteCoupon | null | undefined, subtotalCents: number) {
  if (!coupon || subtotalCents < coupon.minSpendCents) return 0
  const amount = coupon.kind === "percent" ? Math.round((subtotalCents * coupon.value) / 100) : coupon.value
  return Math.min(amount, subtotalCents)
}

export function quote(input: QuoteInput): Quote {
  const rules = input.rules ?? HOUSE_RULES
  const lines: BookingLine[] = [line("adult", LABELS.adult, input.adults, input.unitPriceCents)]
  if (input.children > 0) lines.push(line("child", LABELS.child, input.children, roundPrice((input.unitPriceCents * rules.childPct) / 100)))
  if (input.infants > 0) lines.push(line("infant", LABELS.infant, input.infants, roundPrice((input.unitPriceCents * rules.infantPct) / 100)))
  const seats = input.adults + input.children + input.infants
  // A group discount is a share off the seats alone, a line of its own before any coupon.
  const group = groupPct(rules, seats)
  if (group > 0) {
    const seatCents = lines.reduce((sum, item) => sum + item.amountCents, 0)
    const amount = Math.round((seatCents * group) / 100)
    if (amount > 0) lines.push(line("group_discount", groupLabel(seats, group), 1, -amount))
  }
  if (input.singleRooms > 0) lines.push(line("single_supplement", LABELS.single, input.singleRooms, input.singleSupplementCents))
  for (const extra of input.extras) {
    lines.push(line("extra", extra.name, extra.unit === "per_person" ? seats : 1, extra.priceCents, extra.id))
  }
  const subtotalCents = lines.reduce((sum, item) => sum + item.amountCents, 0)
  const discountCents = couponDiscount(input.coupon, subtotalCents)
  if (discountCents > 0 && input.coupon) {
    const label = { en: `Coupon ${input.coupon.code}`, fa: `کد تخفیف ${input.coupon.code}` }
    lines.push(line("discount", label, 1, -discountCents))
  }
  // Staff's adjustments, in their order, never taking the price below nothing.
  let adjusted = subtotalCents - discountCents
  for (const adjustment of input.adjustments ?? []) {
    const raw = adjustment.pct !== undefined ? -Math.round((adjusted * adjustment.pct) / 100) : (adjustment.amountCents ?? 0)
    const amount = Math.max(-adjusted, raw)
    if (amount === 0) continue
    adjusted += amount
    lines.push(line("adjustment", adjustment.label, 1, amount))
  }
  const taxCents = Math.round(adjusted * TAX_RATE)
  lines.push(line("tax", LABELS.tax, 1, taxCents))
  return { lines, subtotalCents, discountCents, taxCents, totalCents: sumLines(lines) }
}

const groupLabel = (seats: number, pct: number): LocalizedText => ({
  en: `Group of ${seats}, ${pct}% off the seats`,
  fa: `گروه ${new Intl.NumberFormat("fa-IR").format(seats)} نفره، ${new Intl.NumberFormat("fa-IR").format(pct)}٪ کمتر برای جاها`,
})

/** The shares a booking was priced with, read back from its own lines: a booking keeps its rules when the tour's change later (P7c). */
function rulesFromLines(lines: readonly BookingLine[]): QuoteRules {
  const seatLines = lines.filter((item) => item.kind === "adult" || item.kind === "child" || item.kind === "infant")
  const adult = lines.find((item) => item.kind === "adult")
  const share = (kind: BookingLine["kind"], fallback: number) => {
    const found = lines.find((item) => item.kind === kind)
    return found && adult && adult.unitCents > 0 ? Math.round((found.unitCents / adult.unitCents) * 100) : fallback
  }
  const group = lines.find((item) => item.kind === "group_discount")
  const seatCents = seatLines.reduce((sum, item) => sum + item.amountCents, 0)
  const seats = seatLines.reduce((sum, item) => sum + item.quantity, 0)
  const groupShare = group && seatCents > 0 ? Math.round((-group.amountCents / seatCents) * 100) : 0
  return { childPct: share("child", HOUSE_RULES.childPct), infantPct: share("infant", HOUSE_RULES.infantPct), groups: groupShare > 0 ? [{ min: seats, pct: groupShare }] : [] }
}

export const sumLines = (lines: readonly Pick<BookingLine, "amountCents">[]) => lines.reduce((sum, item) => sum + item.amountCents, 0)

export type PaymentPlan = "deposit" | "full" | "installments"
export type PlanProblem = "inside_balance_days" | "too_close_for_installments"

/** Why a plan can't be had for this date, or null. Inside the balance window the whole price is due, as Booking conditions says, so the other two plans explain themselves instead of vanishing. */
export function planProblem(plan: PaymentPlan, bookedOn: ISODate, startDate: ISODate): PlanProblem | null {
  if (plan === "full") return null
  const days = diffDays(bookedOn, startDate)
  if (days <= BALANCE_DUE_DAYS) return "inside_balance_days"
  if (plan === "installments" && days < INSTALLMENT_MIN_DAYS) return "too_close_for_installments"
  return null
}

/**
 * Deposit today and the balance later, three parts, or all of it at once when the departure is too close to split. The only place a schedule's rounding happens: each part is whole cents, and whatever a division leaves goes on the first payment, so the parts always add up to the total exactly.
 */
export function paymentSchedule(totalCents: number, bookedOn: ISODate, startDate: ISODate, plan: PaymentPlan = "deposit", depositPct = DEPOSIT_PCT): ScheduleItem[] {
  if (plan === "full" || depositPct >= 100 || diffDays(bookedOn, startDate) <= BALANCE_DUE_DAYS) return [{ kind: "full", dueDate: bookedOn, amountCents: totalCents }]
  if (plan === "installments" && !planProblem(plan, bookedOn, startDate)) {
    const part = Math.floor(totalCents / INSTALLMENT_COUNT)
    const last = addDays(startDate, -BALANCE_DUE_DAYS)
    return [
      { kind: "installment", dueDate: bookedOn, amountCents: totalCents - part * (INSTALLMENT_COUNT - 1) },
      { kind: "installment", dueDate: addDays(bookedOn, Math.round(diffDays(bookedOn, last) / 2)), amountCents: part },
      { kind: "installment", dueDate: last, amountCents: part },
    ]
  }
  const deposit = Math.round((totalCents * depositPct) / 100)
  return [
    { kind: "deposit", dueDate: bookedOn, amountCents: deposit },
    { kind: "balance", dueDate: addDays(startDate, -BALANCE_DUE_DAYS), amountCents: totalCents - deposit },
  ]
}

/** The cancellation tiers of §8.3: what share comes back this many days before the departure. */
export function refundPct(daysBefore: number, freeCancellation: boolean) {
  if (freeCancellation && daysBefore >= 7) return 100
  if (daysBefore >= BALANCE_DUE_DAYS) return 90
  if (daysBefore >= 30) return 50
  return 0
}

// ---- A booking as the widget and the checkout see it (P4b, P5a): one function, so they can't disagree ------------------------------

export const CHILD_AGE_LIMIT = CHILD_MAX_AGE
export const INFANT_AGE_LIMIT = INFANT_MAX_AGE
/** Free cancellation runs until this many days before the departure. */
export const FREE_CANCELLATION_DAYS = 7

export type DraftDeparture = { startDate: ISODate; priceCents: number; salePriceCents: number | null }

export type BookingDraft = Omit<QuoteInput, "unitPriceCents"> & {
  departure: DraftDeparture
  /** The day it's priced on: it decides deposit or all at once. */
  today: ISODate
  /** Deposit unless a checkout says otherwise. */
  plan?: PaymentPlan
  /** The tour's deposit share (`rulesOf(tour).depositPct`). */
  depositPct?: number
}

export type BookingPrice = Quote & {
  unitPriceCents: number
  /** What a seat costs without the departure's deal. */
  regularUnitCents: number
  /** What the departure's deal takes off this party, before tax. Already inside `lines`. */
  dealSavingCents: number
  schedule: ScheduleItem[]
  dueTodayCents: number
  balanceCents: number
  balanceDueDate: ISODate | null
}

export function priceBooking({ departure, today, plan, depositPct, ...party }: BookingDraft): BookingPrice {
  const unitPriceCents = departure.salePriceCents ?? departure.priceCents
  const priced = quote({ ...party, unitPriceCents })
  const regular = departure.salePriceCents === null ? priced : quote({ ...party, unitPriceCents: departure.priceCents, coupon: null })
  const schedule = paymentSchedule(priced.totalCents, today, departure.startDate, plan, depositPct)
  const later = schedule.slice(1)
  return {
    ...priced,
    unitPriceCents,
    regularUnitCents: departure.priceCents,
    dealSavingCents: regular.subtotalCents - priced.subtotalCents,
    schedule,
    dueTodayCents: (schedule[0] as ScheduleItem).amountCents,
    balanceCents: later.reduce((sum, item) => sum + item.amountCents, 0),
    balanceDueDate: later.at(-1)?.dueDate ?? null,
  }
}

export type CouponProblem = "expired" | "scheduled" | "exhausted" | "min_spend"

/** Why a known code can't be used on this subtotal today, or null. `exhausted` comes from the book's count of uses. */
export function couponProblem(coupon: QuoteCoupon & { startsAt: ISODate; endsAt: ISODate; status?: string }, subtotalCents: number, today: ISODate): CouponProblem | null {
  if (coupon.endsAt < today) return "expired"
  if (coupon.startsAt > today) return "scheduled"
  if (coupon.status === "exhausted") return "exhausted"
  if (subtotalCents < coupon.minSpendCents) return "min_spend"
  return null
}

/** Two adults share a room, so rooms run from half the adults up to one each. */
export const roomRange = (adults: number) => ({ min: Math.ceil(adults / 2), max: Math.max(1, adults) })
/** A room with one adult in it pays the supplement. Children share with an adult and change nothing. */
export const singleRoomsFor = (adults: number, rooms: number) => Math.max(0, 2 * Math.min(rooms, adults) - adults)

export type PartyProblem = "no_adult" | "too_many_infants" | "not_enough_seats" | "children_not_allowed" | "infants_not_allowed"

/** What the party itself breaks, in the order a person would fix it. `ageMin` is the tour's. */
export function partyProblem(party: { adults: number; children: number; infants: number }, seatsLeft: number, ageMin: number): PartyProblem | null {
  if (party.adults < 1) return "no_adult"
  if (party.infants > 0 && ageMin > INFANT_MAX_AGE) return "infants_not_allowed"
  if (party.children > 0 && ageMin > CHILD_MAX_AGE) return "children_not_allowed"
  if (party.infants > party.adults) return "too_many_infants"
  if (party.adults + party.children + party.infants > seatsLeft) return "not_enough_seats"
  return null
}

/** The last day free cancellation still applies, or null when it doesn't, or that day has passed. */
export function freeCancellationUntil(freeCancellation: boolean, startDate: ISODate, today: ISODate) {
  if (!freeCancellation) return null
  const last = addDays(startDate, -FREE_CANCELLATION_DAYS)
  return last >= today ? last : null
}

export type RefundTier = { fromDays: number; toDays: number | null; refundPct: number }

/** §8.3's timeline as data, nearest the departure last, read from `refundPct` so the picture and the rule can't drift. */
export function refundTiers(freeCancellation: boolean): RefundTier[] {
  const edges = freeCancellation ? [FREE_CANCELLATION_DAYS, 0] : [BALANCE_DUE_DAYS, 30, 0]
  return edges.map((fromDays, index) => ({ fromDays, toDays: index === 0 ? null : (edges[index - 1] as number) - 1, refundPct: refundPct(fromDays, freeCancellation) }))
}

// ---- A booked trip changed (P6a): one way to re-price it, so the preview and the booking can't disagree ------------------------------

export type RequoteChange = {
  unitPriceCents?: number
  adults?: number
  children?: number
  infants?: number
  addExtras?: QuoteExtra[]
  /** The console's edit (P7b): the whole new list of extras, single rooms and adjustments, each replacing the booking's own. */
  extras?: QuoteExtra[]
  singleRooms?: number
  adjustments?: readonly QuoteAdjustment[]
  /** The tour's supplement, for an edit adding the first single room: a booking without one has no line to read it from. */
  singleSupplementCents?: number
  /** The tour's rules for a new party; left out, the shares the booking was priced with, read from its own lines. */
  rules?: QuoteRules
}

/**
 * A booking's own lines read back into `quote`, one thing changed, and priced again: a new date's seat price, a traveler more, an extra.
 * Children and infants follow the seat price as they always do; a coupon's discount stays the amount it was when booked (DECISIONS
 * P6a.10), and taxes follow the new subtotal. With no change it gives back the booking's own total, to the cent (a unit test holds it).
 */
export function requote(lines: readonly BookingLine[], units: Readonly<Record<string, "per_person" | "per_booking">>, change: RequoteChange = {}): Quote {
  const find = (kind: BookingLine["kind"]) => lines.find((item) => item.kind === kind)
  const adult = find("adult")
  const single = find("single_supplement")
  const discount = find("discount")
  const seatsBefore = lines.filter((item) => item.kind === "adult" || item.kind === "child" || item.kind === "infant").reduce((sum, item) => sum + item.quantity, 0)
  const extras: QuoteExtra[] = lines
    .filter((item) => item.kind === "extra" && item.extraId !== null)
    .map((item) => ({ id: item.extraId as string, name: item.label, priceCents: item.unitCents, unit: units[item.extraId as string] ?? (item.quantity === seatsBefore && seatsBefore > 1 ? "per_person" : "per_booking") }))
  const code = discount ? discount.label.en.replace(/^Coupon /, "") : ""
  // A booking's adjustments stay the amounts they were, like its coupon, unless the edit names new ones.
  const kept: QuoteAdjustment[] = lines.filter((item) => item.kind === "adjustment").map((item) => ({ label: item.label, amountCents: item.amountCents }))
  return quote({
    unitPriceCents: change.unitPriceCents ?? adult?.unitCents ?? 0,
    singleSupplementCents: single?.unitCents ?? change.singleSupplementCents ?? 0,
    adults: change.adults ?? adult?.quantity ?? 1,
    children: change.children ?? find("child")?.quantity ?? 0,
    infants: change.infants ?? find("infant")?.quantity ?? 0,
    singleRooms: change.singleRooms ?? single?.quantity ?? 0,
    extras: [...(change.extras ?? extras), ...(change.addExtras ?? [])],
    coupon: discount ? { code, kind: "fixed", value: -discount.amountCents, minSpendCents: 0 } : null,
    adjustments: change.adjustments ?? kept,
    rules: change.rules ?? rulesFromLines(lines),
  })
}

/**
 * The schedule after a booked price changes. Parts already paid stay as they were. A dearer trip puts the difference on the last part
 * still open, or due today when nothing is open; a cheaper one takes it off the open parts, last first; and if what's been paid is now
 * more than the price, the schedule becomes the price paid at once and the rest is a refund. The parts always add up to the new total.
 */
export function amendSchedule(schedule: readonly ScheduleItem[], paidCents: number, totalCents: number, today: ISODate): { schedule: ScheduleItem[]; refundCents: number } {
  if (paidCents >= totalCents) return { schedule: [{ kind: "full", dueDate: (schedule[0] as ScheduleItem).dueDate, amountCents: totalCents }], refundCents: paidCents - totalCents }
  let covered = 0
  const kept: ScheduleItem[] = []
  const open: ScheduleItem[] = []
  for (const item of schedule) {
    if (open.length === 0 && covered + item.amountCents <= paidCents) {
      covered += item.amountCents
      kept.push(item)
    } else open.push({ ...item })
  }
  const rest = totalCents - covered
  if (open.length === 0) return { schedule: [...kept, { kind: "balance", dueDate: today, amountCents: rest }], refundCents: 0 }
  // The open parts must now sum to `rest`: give the change to the last, and if a cut empties it, carry the rest to the one before.
  while (open.length > 0) {
    const others = open.slice(0, -1).reduce((sum, item) => sum + item.amountCents, 0)
    const last = open[open.length - 1] as ScheduleItem
    if (rest - others > 0) {
      last.amountCents = rest - others
      break
    }
    open.pop()
  }
  const dated = open.map((item) => (item.dueDate < today ? { ...item, dueDate: today } : item))
  return { schedule: [...kept, ...dated], refundCents: 0 }
}
