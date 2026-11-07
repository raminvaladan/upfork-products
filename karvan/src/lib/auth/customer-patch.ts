import { collectionOf, updateOverlay } from "@/lib/api/overlay-store"
import type { Customer } from "@/lib/schemas/people"

/**
 * Merges a change into a customer: the created row if the visitor made it, a patch over the seed's if not. In a file of its own since
 * P6b, because `accounts.ts` beside it carries the password hashing, and a page that saves a preference shouldn't (LESSONS P6a.2).
 */
export function patchCustomer(id: string, patch: Partial<Customer>) {
  updateOverlay((draft) => {
    const collection = collectionOf(draft, "customers")
    const created = collection.created[id] as unknown as Customer | undefined
    if (created) collection.created[id] = { ...created, ...patch } as unknown as Record<string, unknown> & { id: string }
    else collection.patched[id] = { ...collection.patched[id], ...(patch as object) }
  })
}

/** A traveler's own preferences changed in place: the rest of the record, onboarding's answers and the seed's note included, stays. */
export const patchPreferences = (customer: Customer, patch: Partial<Customer["preferences"]>) => patchCustomer(customer.id, { preferences: { ...customer.preferences, ...patch } })
