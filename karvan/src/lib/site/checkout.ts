import { addMonths, nowMs, type ISODate } from "@/lib/clock"
import { isEmail, isPhone, toLatinDigits } from "@/lib/digits"
import { safeSession, safeStorage } from "@/lib/safe-storage"
import { cardProblems, type CardFields } from "@/lib/site/card"
import { CHILD_AGE_LIMIT, HOLD_MINUTES, INFANT_AGE_LIMIT, partyProblem, roomRange, type PaymentPlan, type PartyProblem, type QuoteCoupon } from "@/lib/pricing"
import type { DepartureRow, TourExtra } from "@/lib/site/tour-page"

/**
 * The checkout's rules and its memory (§8.15). No book and no heavy import: a step's code takes this file and nothing here costs the book. What's decided here is decided once, so the form, the review and the tests can't disagree. Words live in `messages`, problems here are codes.
 */

// ---- What the server hands the page ----------------------------------------------------------------------------------

export const CHECKOUT_STEPS = ["travelers", "extras", "payment", "review"] as const
export type CheckoutStep = (typeof CHECKOUT_STEPS)[number]
export const GIFT_STEPS = ["payment", "review"] as const

export const isCheckoutStep = (value: string | null): value is CheckoutStep => CHECKOUT_STEPS.includes(value as CheckoutStep)

export type CheckoutCoupon = QuoteCoupon & { startsAt: ISODate; endsAt: ISODate; status: string }
export type CouponIssue = "unknown" | "expired" | "scheduled" | "exhausted" | "min_spend"

export type CheckoutTour = {
  id: string
  slug: string
  title: string
  photoId: string
  place: string
  startCity: string
  endCity: string
  days: number
  nights: number
  ageMin: number
  singleSupplement: number
  freeCancellation: boolean
  /** The tour's price rules as `quote` and `paymentSchedule` read them (P7c.2). */
  rules: { childPct: number; infantPct: number; groups: readonly { min: number; pct: number }[]; depositPct: number }
}

export type CheckoutParty = { adults: number; children: number; infants: number; rooms: number }

export type CheckoutOffer = {
  tour: CheckoutTour
  departure: DepartureRow
  party: CheckoutParty
  /** What this tour offers. Anything else in a link is dropped and said so. */
  extras: TourExtra[]
  extraIds: string[]
  droppedExtras: number
  coupon: CheckoutCoupon | null
  couponCode: string | null
  couponIssue: CouponIssue | null
  /** The tour's next open dates, for when this one fills while someone is typing. */
  otherDates: DepartureRow[]
  step: CheckoutStep
  stepWasUnknown: boolean
}

export type CheckoutProblem =
  | { kind: "nothing" }
  | { kind: "tour" }
  | { kind: "no_date"; tour: CheckoutTour; dates: DepartureRow[]; party: CheckoutParty }
  | { kind: "other_tour"; tour: CheckoutTour; dates: DepartureRow[]; party: CheckoutParty }
  | { kind: "departed"; tour: CheckoutTour; departure: DepartureRow; dates: DepartureRow[]; party: CheckoutParty }
  | { kind: "sold_out"; tour: CheckoutTour; departure: DepartureRow; dates: DepartureRow[]; party: CheckoutParty }
  | { kind: "seats"; tour: CheckoutTour; departure: DepartureRow; seats: number; dates: DepartureRow[]; party: CheckoutParty }
  | { kind: "party"; tour: CheckoutTour; departure: DepartureRow; code: PartyProblem | "too_big" | "bad_numbers"; dates: DepartureRow[]; party: CheckoutParty }

export type CheckoutState = { kind: "offer"; offer: CheckoutOffer } | { kind: "gift"; step: CheckoutStep } | { kind: "problem"; problem: CheckoutProblem }

/** The most a link can ask for: more than any tour's group, and more than a person should book here without talking to someone. */
export const PARTY_LINK_MAX = 30

// ---- The draft: this tab's session ------------------------------------------------------------------------------------

export const BOOKING_DRAFT_KEY = "karvan-booking-draft"
const CHECKOUT_DONE_KEY = "karvan-checkout-done"
const HOLD_KEY = "karvan-checkout-hold"

export type TravelerKind = "adult" | "child" | "infant"
export type Gender = "female" | "male"
export const TITLES = ["mr", "ms", "dr"] as const
export type Title = (typeof TITLES)[number]

export type TravelerDraft = {
  /** A stable key: a traveler's card keeps its fields when the party around it changes. */
  key: string
  kind: TravelerKind
  savedId: string | null
  title: Title | null
  givenName: string
  familyName: string
  gender: Gender | null
  dateOfBirth: ISODate | null
  nationality: string | null
  passportNumber: string
  passportExpiry: ISODate | null
  dietary: string[]
  accessibility: boolean
  save: boolean
}

export type MethodId = "card" | "paypal" | "apple_pay" | "google_pay" | "bank_transfer" | "usdt"
export const METHODS: readonly MethodId[] = ["card", "paypal", "apple_pay", "google_pay", "bank_transfer", "usdt"]
/** The ones that take the money now. A gift card is sent as soon as it's paid, so only these sell one. */
export const PAYS_NOW: readonly MethodId[] = ["card", "paypal", "apple_pay", "google_pay"]
export const WALLETS: readonly MethodId[] = ["paypal", "apple_pay", "google_pay"]

export type BillingDraft = { address: string; city: string; postal: string; country: string | null; name: string; email: string }

export type CheckoutDraft = {
  v: 1
  id: string
  contact: { email: string; phone: string; phoneCountry: string }
  travelers: TravelerDraft[]
  plan: PaymentPlan
  method: MethodId | null
  /** A wallet's own step said yes (the demo's stand-in for its approval). */
  walletApproved: MethodId | null
  billing: BillingDraft
  /** A gift card applied to this booking, and what was on it when it was checked. The book checks it again at confirmation. */
  gift: { code: string; balanceCents: number } | null
  terms: boolean
  /** The address of this checkout: party and choices, and nothing personal. `/checkout/failed` goes back to it. */
  returnQuery: string
}

const newKey = () => Math.floor(nowMs() + Math.random() * 1e9).toString(36)

export const emptyTraveler = (kind: TravelerKind, key = newKey()): TravelerDraft => ({ key, kind, savedId: null, title: null, givenName: "", familyName: "", gender: null, dateOfBirth: null, nationality: null, passportNumber: "", passportExpiry: null, dietary: [], accessibility: false, save: false })

export const newDraft = (party: { adults: number; children: number; infants: number } | null, defaultCountry: string, returnQuery: string): CheckoutDraft => ({
  v: 1,
  id: `d${newKey()}`,
  contact: { email: "", phone: "", phoneCountry: defaultCountry },
  travelers: party ? reconcileTravelers([], party) : [],
  plan: "deposit",
  method: null,
  walletApproved: null,
  billing: { address: "", city: "", postal: "", country: null, name: "", email: "" },
  gift: null,
  terms: false,
  returnQuery,
})

const isDraft = (value: unknown): value is CheckoutDraft => Boolean(value) && typeof value === "object" && (value as CheckoutDraft).v === 1 && Array.isArray((value as CheckoutDraft).travelers)

export function readDraft(): CheckoutDraft | null {
  try {
    const raw = safeSession.getItem(BOOKING_DRAFT_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    return isDraft(parsed) ? parsed : null
  } catch {
    return null
  }
}

/** Names, birth dates, passport numbers, e-mail and phone: this tab's session and never the address. A card's details are never in it. */
export const writeDraft = (draft: CheckoutDraft) => safeSession.setItem(BOOKING_DRAFT_KEY, JSON.stringify(draft))
export const clearDraft = () => safeSession.removeItem(BOOKING_DRAFT_KEY)

/** False when a browser won't keep anything: what's typed then lasts only until a reload, and the page says so. */
export function storageWorks() {
  try {
    const probe = "checkout-probe"
    window.sessionStorage.setItem(probe, "1")
    window.sessionStorage.removeItem(probe)
    return true
  } catch {
    return false
  }
}

/** What was just booked from this tab, so Back to a confirmed checkout says so and doesn't offer it again. A reference and the address, nothing else. */
export type CheckoutDone = { query: string; ref: string }
export const markDone = (done: CheckoutDone) => safeSession.setItem(CHECKOUT_DONE_KEY, JSON.stringify(done))
export const clearDone = () => safeSession.removeItem(CHECKOUT_DONE_KEY)
export function readDone(): CheckoutDone | null {
  try {
    const raw = safeSession.getItem(CHECKOUT_DONE_KEY)
    return raw ? (JSON.parse(raw) as CheckoutDone) : null
  } catch {
    return null
  }
}

/** One arrival from a real confirmation: kept in memory, so a reload or a shared link has none, and the confetti can't fire twice. */
let arrival: string | null = null
export const markArrival = (ref: string) => {
  arrival = ref
}
export const takeArrival = (ref: string) => {
  const matched = arrival === ref
  if (matched) arrival = null
  return matched
}

// ---- The hold ---------------------------------------------------------------------------------------------------------

/** After this long past its end a hold is forgotten: someone coming back tomorrow gets a fresh fifteen minutes, not a stale "time's up". */
const HOLD_FORGOTTEN_MS = 60 * 60_000
/**
 * A hold ends on a whole second. The clock reads the moment to the second, so an end at, say, .400 showed 15:01 for its first second, and the
 * page would say 00:01 after time was up (docs/LESSONS.md, P5a.27).
 */
const holdEndFrom = (now: number) => Math.floor(now / 1000) * 1000 + HOLD_MINUTES * 60_000

type Holds = Record<string, number>

function readHolds(): Holds {
  try {
    const raw = safeStorage.getItem(HOLD_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    return parsed && typeof parsed === "object" ? (parsed as Holds) : {}
  } catch {
    return {}
  }
}

/**
 * When a hold on this departure ends: one start, kept in local storage, so a reload and a second tab read the same moment. Nothing about a person is in it. A hold isn't in the book: nobody competes for seats in the demo, and a seat count that dropped for fifteen minutes would have to come back by itself on every page (DECISIONS P5a). A real backend reserves here.
 */
export function holdFor(departureId: string): number {
  const now = nowMs()
  const holds = readHolds()
  const live = Object.fromEntries(Object.entries(holds).filter(([, end]) => now - end < HOLD_FORGOTTEN_MS))
  if (typeof live[departureId] === "number") return live[departureId]
  const end = holdEndFrom(now)
  safeStorage.setItem(HOLD_KEY, JSON.stringify({ ...live, [departureId]: end }))
  return end
}

/** After time ran out and the seats were still there: a new fifteen minutes. */
export function renewHold(departureId: string): number {
  const end = holdEndFrom(nowMs())
  safeStorage.setItem(HOLD_KEY, JSON.stringify({ ...readHolds(), [departureId]: end }))
  return end
}

export function clearHold(departureId: string) {
  safeStorage.setItem(HOLD_KEY, JSON.stringify(Object.fromEntries(Object.entries(readHolds()).filter(([id]) => id !== departureId))))
}

/** Another tab renewing or ending the hold: this one follows. */
export const HOLD_STORAGE_KEY = HOLD_KEY

// ---- The party --------------------------------------------------------------------------------------------------------

const hasWords = (person: TravelerDraft) => Boolean(person.givenName || person.familyName || person.passportNumber || person.dateOfBirth || person.savedId)

/** Cards to match the party, by kind: filled ones stay and empty ones go first, adults, then children, then infants. */
export function reconcileTravelers(list: readonly TravelerDraft[], party: { adults: number; children: number; infants: number }) {
  const take = (kind: TravelerKind, count: number) => {
    const own = list.filter((person) => person.kind === kind)
    const keep = [...own.filter(hasWords), ...own.filter((person) => !hasWords(person))].slice(0, count)
    const fresh = Array.from({ length: Math.max(0, count - keep.length) }, (_, index) => emptyTraveler(kind, `${kind}-${keep.length + index}-${newKey()}`))
    // In their original order, so the lead stays first.
    return [...own.filter((person) => keep.includes(person)), ...fresh]
  }
  return [...take("adult", party.adults), ...take("child", party.children), ...take("infant", party.infants)]
}

/** The party moved one person to another kind, keeping what's typed for them. */
export const moveTraveler = (list: readonly TravelerDraft[], key: string, kind: TravelerKind) => {
  const moved = list.map((person) => (person.key === key ? { ...person, kind } : person))
  const order: TravelerKind[] = ["adult", "child", "infant"]
  return [...moved].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
}

export const partyOf = (list: readonly TravelerDraft[]) => ({ adults: list.filter((person) => person.kind === "adult").length, children: list.filter((person) => person.kind === "child").length, infants: list.filter((person) => person.kind === "infant").length })

export const clampRooms = (rooms: number, adults: number, nights: number) => {
  if (nights <= 0) return 0
  const range = roomRange(adults)
  return Math.max(range.min, Math.min(range.max, rooms))
}

// ---- Rules ------------------------------------------------------------------------------------------------------------

/** Whole years on a day: someone born on the 12th is a year older on the 12th. */
export function ageOn(birth: ISODate, day: ISODate) {
  const years = Number(day.slice(0, 4)) - Number(birth.slice(0, 4))
  return day.slice(5) < birth.slice(5) ? years - 1 : years
}

/** Which fare a person pays, by their age on the day the tour starts: under 2, up to 11, and everyone else. */
export const kindForAge = (age: number): TravelerKind => (age <= INFANT_AGE_LIMIT ? "infant" : age <= CHILD_AGE_LIMIT ? "child" : "adult")

/** The lead signs for the booking, so an adult in the ordinary sense, not only in fare. */
export const LEAD_MIN_AGE = 18
/** A passport should stay valid this many months after you come home: the common rule, and what the checkout warns by. Not every country asks it (DECISIONS P6a.9). */
export const EXPIRY_WARN_MONTHS = 6

const ARABIC_SCRIPT = /\p{Script=Arabic}/u
const LATIN_NAME = /^[\p{Script=Latin}\s'’.-]+$/u

export type FieldProblem = { code: string; values?: Record<string, string | number> }

/** For the sentence under a name field: this keyboard is typing Persian, and passports print in Latin letters. */
export const isPersianTyping = (text: string) => ARABIC_SCRIPT.test(text)

export const cleanPassport = (text: string) => toLatinDigits(text).toUpperCase().replace(/[\s-]/g, "")

/** A passport's warning doesn't stop anyone: conditions say a number can be corrected free at any time, and someone may renew before they go. */
export function passportWarning(expiry: ISODate | null, today: ISODate, endDate: ISODate) {
  if (!expiry || expiry <= today) return null
  return expiry < addMonths(endDate, EXPIRY_WARN_MONTHS) ? { until: addMonths(endDate, EXPIRY_WARN_MONTHS) } : null
}

export type TripFacts = { startDate: ISODate; endDate: ISODate; ageMin: number; today: ISODate }

/** A traveler's first problem per field, in the card's own order. */
export function travelerProblems(person: TravelerDraft, index: number, list: readonly TravelerDraft[], trip: TripFacts) {
  const problems: Record<string, FieldProblem> = {}
  if (!person.title) problems.title = { code: "title" }
  for (const field of ["givenName", "familyName"] as const) {
    const value = person[field].trim()
    if (!value) problems[field] = { code: field }
    else if (!LATIN_NAME.test(value)) problems[field] = { code: "latinName" }
  }
  if (!person.gender) problems.gender = { code: "gender" }
  if (!person.dateOfBirth) problems.dateOfBirth = { code: "birth" }
  else if (person.dateOfBirth > trip.today) problems.dateOfBirth = { code: "birthFuture" }
  else {
    const age = ageOn(person.dateOfBirth, trip.startDate)
    const fare = kindForAge(age)
    if (age < trip.ageMin) problems.dateOfBirth = { code: "tooYoung", values: { age, min: trip.ageMin } }
    else if (index === 0 && age < LEAD_MIN_AGE) problems.dateOfBirth = { code: "leadAge", values: { age, min: LEAD_MIN_AGE } }
    else if (fare !== person.kind) {
      // Whether moving them to the right fare leaves a party that can travel. If it doesn't, the sentence says so rather than offering a button that fails.
      const after = partyOf(moveTraveler(list, person.key, fare))
      const stuck = partyProblem(after, Number.POSITIVE_INFINITY, trip.ageMin)
      problems.dateOfBirth = { code: stuck ? "fareStuck" : "fare", values: { age, fare } }
    }
  }
  if (!person.nationality) problems.nationality = { code: "nationality" }
  const passport = cleanPassport(person.passportNumber)
  if (!passport) problems.passportNumber = { code: "passport" }
  else if (ARABIC_SCRIPT.test(passport)) problems.passportNumber = { code: "latinPassport" }
  else if (!/^[A-Z0-9]{5,15}$/.test(passport)) problems.passportNumber = { code: "passportShape" }
  if (!person.passportExpiry) problems.passportExpiry = { code: "expiry" }
  else if (person.passportExpiry <= trip.today) problems.passportExpiry = { code: "expired" }
  return problems
}

export function contactProblems(contact: CheckoutDraft["contact"], phoneLooksWrong?: (text: string, country: string) => boolean) {
  const problems: Record<string, FieldProblem> = {}
  if (!contact.email.trim()) problems.email = { code: "email" }
  else if (!isEmail(contact.email)) problems.email = { code: "emailShape" }
  if (!contact.phone.trim()) problems.phone = { code: "phone" }
  else if (!isPhone(contact.phone) || phoneLooksWrong?.(contact.phone, contact.phoneCountry)) problems.phone = { code: "phoneShape" }
  return problems
}

export function billingProblems(billing: BillingDraft, gift: boolean) {
  const problems: Record<string, FieldProblem> = {}
  if (gift) {
    if (!billing.name.trim()) problems.name = { code: "billName" }
    if (!billing.email.trim()) problems.email = { code: "email" }
    else if (!isEmail(billing.email)) problems.email = { code: "emailShape" }
  }
  if (!billing.country) problems.country = { code: "billCountry" }
  if (!billing.city.trim()) problems.city = { code: "billCity" }
  if (!billing.address.trim()) problems.address = { code: "billAddress" }
  return problems
}

/** Everything the payment step asks, in the order it's checked. The review's Confirm asks the same, since it can be edited there too. */
export function paymentProblems({ method, walletApproved, terms, billing, needsMethod, card, today }: { method: MethodId | null; walletApproved: MethodId | null; terms: boolean; billing: BillingDraft; needsMethod: boolean; card: CardFields; today: ISODate }) {
  const problems: Record<string, FieldProblem> = {}
  if (needsMethod) {
    if (!method) problems.method = { code: "method" }
    else if (WALLETS.includes(method) && walletApproved !== method) problems.method = { code: "walletPending" }
    else if (method === "card" && Object.keys(cardProblems(card, today)).length > 0) problems.card = { code: "card" }
  }
  Object.assign(problems, billingProblems(billing, false))
  if (!terms) problems.terms = { code: "terms" }
  return problems
}

/** Which step a person belongs on: a link to a later one with an earlier one unfinished goes to the first unfinished, and says why. */
export function firstIncomplete(draft: CheckoutDraft, trip: TripFacts): "travelers" | null {
  const anyTraveler = draft.travelers.some((person, index) => Object.keys(travelerProblems(person, index, draft.travelers, trip)).length > 0)
  return anyTraveler || Object.keys(contactProblems(draft.contact)).length > 0 ? "travelers" : null
}

// ---- Who's asking -----------------------------------------------------------------------------------------------------

/**
 * Who's signed in, from the session (`useRoleStore`, P5b). A guest is null. Only a traveler has a customer record behind them; an admin booking here books as a guest.
 */
export const isSignedInRole = (role: string) => role === "traveler"

/** A saved traveler as the form can use it. The passport's number was never kept, so it's asked for again. */
export type SavedTraveler = { id: string; name: string; kind: TravelerKind; gender: Gender; dateOfBirth: ISODate; nationality: string; passportExpiry: ISODate; masked: string; dietary: string[]; accessibility: boolean }
export type CurrentCustomer = { id: string; givenName: string; familyName: string; email: string; phone: string; country: string; saved: SavedTraveler[] }

export function splitName(name: string) {
  const parts = name.trim().split(/\s+/)
  return { givenName: parts.slice(0, -1).join(" ") || (parts[0] ?? ""), familyName: parts.length > 1 ? (parts.at(-1) as string) : "" }
}

export const fillFromSaved = (person: TravelerDraft, saved: SavedTraveler): TravelerDraft => ({ ...person, ...splitName(saved.name), savedId: saved.id, gender: saved.gender, title: person.title ?? (saved.gender === "female" ? "ms" : "mr"), dateOfBirth: saved.dateOfBirth, nationality: saved.nationality, passportExpiry: saved.passportExpiry, passportNumber: "", dietary: saved.dietary, accessibility: saved.accessibility })

/**
 * The signed-in traveler, answered from the session and only for that session's person (P5b). The book's demo traveler comes from `/api/checkout/me`, a static file a real backend would answer from its session cookie; an account made in this browser comes from the overlay, its customer row and the travelers saved since. Null for a guest, an admin, or a file that can't be read: then the form is simply empty. P6a reads the same answer.
 */
export async function loadCurrentCustomer(session: { role: string; account: string | null }): Promise<CurrentCustomer | null> {
  if (!isSignedInRole(session.role) || !session.account) return null
  try {
    const { readOverlay } = await import("@/lib/api/overlay-store")
    const { SARA_ID } = await import("@/lib/mock/ids")
    let me: CurrentCustomer
    if (session.account === SARA_ID) {
      const response = await fetch("/api/checkout/me")
      if (!response.ok) return null
      me = (await response.json()) as CurrentCustomer
    } else {
      const row = readOverlay().collections.customers?.created[session.account] as { id: string; name: { en: string }; email: string; phone: string; countryCode: string } | undefined
      if (!row) return null
      me = { id: row.id, ...splitName(row.name.en), email: row.email, phone: row.phone, country: row.countryCode, saved: [] }
    }
    const rows = Object.values(readOverlay().collections.travelers?.created ?? {}) as unknown as (Omit<SavedTraveler, "name" | "passportExpiry" | "masked" | "accessibility"> & { customerId: string; name: { en: string }; passport: { masked: string; expiry: ISODate }; accessibilityFlag: boolean; bookingOnly?: boolean })[]
    const mine = rows.filter((row) => row.customerId === me.id && !row.bookingOnly).map((row) => ({ id: row.id, name: row.name.en, kind: row.kind, gender: row.gender, dateOfBirth: row.dateOfBirth, nationality: row.nationality, passportExpiry: row.passport.expiry, masked: row.passport.masked, dietary: row.dietary, accessibility: row.accessibilityFlag }))
    return { ...me, saved: [...me.saved, ...mine] }
  } catch {
    return null
  }
}
