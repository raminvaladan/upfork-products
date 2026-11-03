import { isEmail, isPhone, parseWhole } from "@/lib/digits"
import { safeStorage } from "@/lib/safe-storage"

/**
 * The custom-trip wizard's answers, what makes each step valid, and how they survive a reload. Pure, with no React and no book, so a unit test can walk it. Everything a visitor types is kept exactly as typed, Persian digits included, and read through `lib/digits` when it matters: a field never rewrites what someone is in the middle of typing.
 */

export const PLAN_STEPS = ["places", "when", "party", "style", "budget", "stay", "interests", "contact"] as const
export type PlanStep = (typeof PLAN_STEPS)[number]

export const PLAN_INTERESTS = ["food", "history", "nature", "photography", "walking", "architecture", "markets", "wildlife", "beach", "nightlife", "crafts", "spiritual"] as const
export const PLAN_PACES = ["slow", "balanced", "full"] as const
export const PLAN_STAYS = ["comfort", "superior", "luxury", "mix"] as const
export const PLAN_CONTACT = ["email", "phone", "whatsapp"] as const

export type PlanAnswers = {
  places: string[]
  unsure: boolean
  when: "exact" | "month" | "flexible" | null
  from: string | null
  to: string | null
  monthLabel: string | null
  days: string
  adults: string
  children: string
  infants: string
  styles: string[]
  pace: (typeof PLAN_PACES)[number] | null
  budget: string
  budgetBasis: "person" | "total"
  budgetUnsure: boolean
  stay: (typeof PLAN_STAYS)[number] | null
  interests: string[]
  notes: string
  name: string
  email: string
  phone: string
  city: string | null
  contactBy: (typeof PLAN_CONTACT)[number]
}

export const EMPTY_PLAN: PlanAnswers = {
  places: [],
  unsure: false,
  when: null,
  from: null,
  to: null,
  monthLabel: null,
  days: "",
  adults: "2",
  children: "0",
  infants: "0",
  styles: [],
  pace: null,
  budget: "",
  budgetBasis: "person",
  budgetUnsure: false,
  stay: null,
  interests: [],
  notes: "",
  name: "",
  email: "",
  phone: "",
  city: null,
  contactBy: "email",
}

export const NOTES_MAX = 600
const MAX_PARTY = 30
const MAX_DAYS = 60

/** A field's problem, as a key under `plan.ui.errors`. */
export type PlanErrors = Partial<Record<keyof PlanAnswers, string>>

/** What's wrong with one step, or nothing. A step with no required answer can't be wrong, so nothing can trap a visitor: every step can be answered, or answered "not sure". */
export function stepProblems(step: PlanStep, answers: PlanAnswers): PlanErrors {
  const problems: PlanErrors = {}
  switch (step) {
    case "places":
      if (answers.places.length === 0 && !answers.unsure) problems.places = "places"
      break
    case "when": {
      if (!answers.when) problems.when = "when"
      else if (answers.when === "exact" && !(answers.from && answers.to)) problems.from = "exact"
      else if (answers.when === "month" && !answers.monthLabel) problems.monthLabel = "month"
      if (answers.days.trim()) {
        const days = parseWhole(answers.days)
        if (days === null || days < 1 || days > MAX_DAYS) problems.days = "days"
      }
      break
    }
    case "party": {
      const adults = parseWhole(answers.adults)
      const children = parseWhole(answers.children)
      const infants = parseWhole(answers.infants)
      if (adults === null || adults < 1) problems.adults = "adults"
      if (children === null) problems.children = "count"
      if (infants === null) problems.infants = "count"
      if (adults !== null && children !== null && infants !== null && adults + children + infants > MAX_PARTY) problems.adults = "tooMany"
      break
    }
    case "budget":
      if (!answers.budgetUnsure) {
        const budget = parseWhole(answers.budget)
        if (budget === null || budget <= 0) problems.budget = "budget"
      }
      break
    case "stay":
      if (!answers.stay) problems.stay = "stay"
      break
    case "interests":
      if (answers.notes.length > NOTES_MAX) problems.notes = "notes"
      break
    case "contact":
      if (answers.name.trim().length < 2) problems.name = "name"
      if (!isEmail(answers.email)) problems.email = "email"
      if (answers.phone.trim() ? !isPhone(answers.phone) : answers.contactBy !== "email") problems.phone = "phone"
      break
    default:
      break
  }
  return problems
}

/** The first step something's missing from, up to but not including `upTo`. Null when all of them are fine. */
export function firstInvalid(answers: PlanAnswers, upTo: number = PLAN_STEPS.length) {
  for (let index = 0; index < upTo; index++) if (Object.keys(stepProblems(PLAN_STEPS[index] as PlanStep, answers)).length > 0) return index
  return null
}

// ---- Keeping them -------------------------------------------------------------------------------------------------

export const PLAN_KEY = "karvan-plan-trip"
const VERSION = 1

export type PlanSent = { leadId: string; name: string; email: string; owner: { name: { en: string; fa: string }; title: { en: string; fa: string }; seed: string; languages: string[] } | null; via: "wizard" | "draft" }

export type PlanSaved = { step: number; tab: "steps" | "ai"; prompt: string; answers: PlanAnswers; sent: PlanSent | null }

export const EMPTY_SAVED: PlanSaved = { step: 0, tab: "steps", prompt: "", answers: EMPTY_PLAN, sent: null }

/** Anything not understood starts clean, and a field added later keeps its default. */
export function readPlan(): PlanSaved | null {
  const raw = safeStorage.getItem(PLAN_KEY)
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as { v?: number } & PlanSaved
    if (value.v !== VERSION || typeof value.answers !== "object" || value.answers === null) return null
    return { ...EMPTY_SAVED, ...value, answers: { ...EMPTY_PLAN, ...value.answers } }
  } catch {
    return null
  }
}

/** Through `safeStorage`: with storage blocked, the session still has it, in memory. */
export const writePlan = (saved: PlanSaved) => safeStorage.setItem(PLAN_KEY, JSON.stringify({ v: VERSION, ...saved }))
export const clearPlan = () => safeStorage.removeItem(PLAN_KEY)

// ---- From another page's link ------------------------------------------------------------------------------------

const DAY = /^\d{4}-\d{2}-\d{2}$/

/** What the Trip Search Console's Custom tab, a destination page or the concierge already know. The console's `from` is a date and the concierge's is its own name, so only a date counts. */
export function answersFromUrl(query: URLSearchParams, validPlace: (slug: string) => boolean, validStyle: (slug: string) => boolean): Partial<PlanAnswers> {
  const out: Partial<PlanAnswers> = {}
  const dest = query.get("dest")
  if (dest && validPlace(dest)) out.places = [dest]
  const from = query.get("from")
  const to = query.get("to")
  if (from && to && DAY.test(from) && DAY.test(to) && from <= to) {
    out.when = "exact"
    out.from = from
    out.to = to
  }
  const adults = Number(query.get("adults"))
  if (Number.isInteger(adults) && adults >= 1 && adults <= MAX_PARTY) out.adults = String(adults)
  const ages = query.get("ages")
  if (ages) out.children = String(ages.split(",").filter(Boolean).length)
  const infants = Number(query.get("infants"))
  if (Number.isInteger(infants) && infants > 0 && infants <= MAX_PARTY) out.infants = String(infants)
  const styles = (query.get("style") ?? "").split(",").filter(Boolean).filter(validStyle)
  if (styles.length > 0) out.styles = styles
  const maxPrice = Number(query.get("maxPrice"))
  if (Number.isFinite(maxPrice) && maxPrice > 0) out.budget = String(maxPrice)
  const note = query.get("note")
  if (note) out.notes = note.slice(0, NOTES_MAX)
  return out
}
