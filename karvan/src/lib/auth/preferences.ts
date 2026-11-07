import { readOverlay } from "@/lib/api/overlay-store"
import { patchCustomer } from "@/lib/auth/accounts"
import type { Customer } from "@/lib/schemas/people"

import type { Preferences } from "./picks"

export { BUDGETS, BUDGET_RANGE, PACES, PACE_LEVELS, pickTours, readPreferences, type Budget, type Pace, type Preferences } from "./picks"

/**
 * What onboarding asks (§8.16) and where it lands: the customer's own `preferences` (styles, budget, pace, home city) and their
 * `currency` and `locale`, through the overlay, so the home can read them without the book (DECISIONS P5b.8). The same record P6b's
 * Preferences page edits. The read side is `picks.ts` (P6a).
 */

/** Saves them. A seeded customer's note is kept: their record is read from the book once, here, so the patch doesn't drop it. */
export async function savePreferences(customer: string, prefs: Preferences) {
  const collection = readOverlay().collections.customers
  const created = collection?.created[customer] as Customer | undefined
  // P6b's settings live in the same record: what they set (calendar, notifications, diet…) stays when onboarding saves again.
  const kept = (created ?? (collection?.patched[customer] as Partial<Customer> | undefined))?.preferences ?? {}
  let note: Customer["preferences"]["note"] = created?.preferences.note ?? null
  if (!created) {
    const { customersApi } = await import("@/lib/api/people")
    note = (await customersApi.detail(customer))?.customer.preferences.note ?? null
  }
  patchCustomer(customer, {
    preferences: { ...kept, styles: prefs.styles, note, budget: prefs.budget, pace: prefs.pace, homeCity: prefs.homeCity },
    ...(prefs.currency ? { currency: prefs.currency } : {}),
    ...(prefs.locale ? { locale: prefs.locale } : {}),
  })
}

