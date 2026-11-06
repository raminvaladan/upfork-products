import { patchCustomer } from "@/lib/auth/accounts"
import { readOverlay } from "@/lib/api/overlay-store"
import type { Locale } from "@/lib/i18n/locales"
import type { DisplayCurrency, TravelStyle } from "@/lib/schemas/common"
import type { Customer } from "@/lib/schemas/people"
import type { TourIndexItem } from "@/lib/site/shell-data"

/**
 * What onboarding asks (§8.16) and where it lands: the customer's own `preferences` (styles, budget, pace, home city) and their
 * `currency` and `locale`, through the overlay, so the home can read them without the book (DECISIONS P5b.8). The same record P6b's
 * Preferences page edits.
 */

export const BUDGETS = ["under-1500", "1500-3000", "3000-5000", "5000-plus"] as const
export const PACES = ["slow", "balanced", "full"] as const
export type Budget = (typeof BUDGETS)[number]
export type Pace = (typeof PACES)[number]
/** Per person, in dollar cents, as the book prices tours. */
export const BUDGET_RANGE: Record<Budget, [number, number]> = { "under-1500": [0, 150_000], "1500-3000": [150_000, 300_000], "3000-5000": [300_000, 500_000], "5000-plus": [500_000, Infinity] }
/** A tour's activity level, 1 to 5, as each pace reads it. */
export const PACE_LEVELS: Record<Pace, [number, number]> = { slow: [1, 2], balanced: [2, 4], full: [4, 5] }

export type Preferences = { styles: TravelStyle[]; budget?: Budget; pace?: Pace; homeCity?: string; currency?: DisplayCurrency; locale?: Locale }

/** The overlay's word on a customer's preferences: a row this browser made, or a patch over the seed's. Null if onboarding never ran. */
export function readPreferences(customer: string): Preferences | null {
  const collection = readOverlay().collections.customers
  const row = (collection?.created[customer] ?? collection?.patched[customer]) as Partial<Customer> | undefined
  const prefs = row?.preferences
  if (!prefs || (!prefs.budget && !prefs.pace && !prefs.homeCity && prefs.styles.length === 0)) return null
  return { styles: prefs.styles, budget: prefs.budget, pace: prefs.pace, homeCity: prefs.homeCity, currency: row?.currency, locale: row?.locale }
}

/** Saves them. A seeded customer's note is kept: their record is read from the book once, here, so the patch doesn't drop it. */
export async function savePreferences(customer: string, prefs: Preferences) {
  const created = readOverlay().collections.customers?.created[customer] as Customer | undefined
  let note: Customer["preferences"]["note"] = created?.preferences.note ?? null
  if (!created) {
    const { customersApi } = await import("@/lib/api/people")
    note = (await customersApi.detail(customer))?.customer.preferences.note ?? null
  }
  patchCustomer(customer, {
    preferences: { styles: prefs.styles, note, budget: prefs.budget, pace: prefs.pace, homeCity: prefs.homeCity },
    ...(prefs.currency ? { currency: prefs.currency } : {}),
    ...(prefs.locale ? { locale: prefs.locale } : {}),
  })
}

/**
 * The tours that fit, best first: a shared style counts most, then the budget, then the pace, and a better rating breaks a tie. If the
 * strict fit is thin, the budget and the pace loosen in turn, so the home never shows a lonely card; `loosened` says which gave way.
 */
export function pickTours(tours: readonly TourIndexItem[], prefs: Preferences, limit = 8): { tours: TourIndexItem[]; loosened: ("budget" | "pace")[] } {
  const inBudget = (tour: TourIndexItem) => !prefs.budget || (tour.from >= BUDGET_RANGE[prefs.budget][0] && tour.from < BUDGET_RANGE[prefs.budget][1])
  const atPace = (tour: TourIndexItem) => !prefs.pace || (tour.level >= PACE_LEVELS[prefs.pace][0] && tour.level <= PACE_LEVELS[prefs.pace][1])
  const styled = (tour: TourIndexItem) => prefs.styles.length === 0 || tour.styles.some((style) => prefs.styles.includes(style as TravelStyle))
  const score = (tour: TourIndexItem) => tour.styles.filter((style) => prefs.styles.includes(style as TravelStyle)).length * 4 + (inBudget(tour) ? 2 : 0) + (atPace(tour) ? 1 : 0) + tour.rating / 10
  const ranked = (filter: (tour: TourIndexItem) => boolean) => tours.filter(filter).sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id))
  const attempts: [((tour: TourIndexItem) => boolean), ("budget" | "pace")[]][] = [
    [(tour) => styled(tour) && inBudget(tour) && atPace(tour), []],
    [(tour) => styled(tour) && inBudget(tour), ["pace"]],
    [(tour) => styled(tour) && atPace(tour), ["budget"]],
    [styled, ["budget", "pace"]],
  ]
  for (const [filter, loosened] of attempts) {
    const found = ranked(filter)
    if (found.length >= 3) return { tours: found.slice(0, limit), loosened }
  }
  return { tours: ranked(() => true).slice(0, limit), loosened: ["budget", "pace"] }
}
