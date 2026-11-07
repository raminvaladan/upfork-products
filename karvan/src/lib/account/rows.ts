import type { Overlay } from "@/lib/api/overlay-store"
import { applyCollection } from "@/lib/mock/apply"
import type { Booking, GiftCard, Invoice, Lead, Payment, Refund, Review } from "@/lib/schemas/commerce"
import type { Notification, Thread } from "@/lib/schemas/content"
import type { Customer, Referral, RewardEvent, SavedPaymentMethod, Traveler, TravelDocument, WishlistCollection } from "@/lib/schemas/people"

/**
 * The signed-in traveler's own records, and nobody else's (DECISIONS P6a.1). The demo traveler's seeded rows come from
 * `/api/account/me`, the same kind of file as `/api/checkout/me`, which a real backend answers from its session cookie; an account
 * made in this browser has no seeded rows. Either way the visitor's overlay goes on top with the book's own `applyCollection`, and
 * then every row is kept only if it belongs to the session's customer. That filter is the one door: no page reads a reference, a
 * customer or a thread from its address and trusts it.
 */

export type AccountRows = {
  customer: Customer | null
  travelers: Traveler[]
  bookings: Booking[]
  payments: Payment[]
  refunds: Refund[]
  invoices: Invoice[]
  threads: Thread[]
  reviews: Review[]
  rewards: RewardEvent[]
  collections: WishlistCollection[]
  notifications: Notification[]
  /** P6b: saved cards (brand, last four and expiry only), friends invited, the vault's documents, and gift cards held or sent. */
  savedMethods: SavedPaymentMethod[]
  referrals: Referral[]
  documents: TravelDocument[]
  /** Gift cards have no customer id: the ones this person bought (`purchaserId`) or holds (sent to their e-mail). */
  giftCards: GiftCard[]
  /** Custom-trip requests from /plan-a-trip, matched by the customer's e-mail: a lead has no customer id (§9.2's Requests tab). */
  leads: Lead[]
}

export type AccountSlice = Omit<AccountRows, "customer"> & { customer: Customer | null }

export const EMPTY_SLICE: AccountSlice = { customer: null, travelers: [], bookings: [], payments: [], refunds: [], invoices: [], threads: [], reviews: [], rewards: [], collections: [], notifications: [], leads: [], savedMethods: [], referrals: [], documents: [], giftCards: [] }

const own = <T extends { customerId: string | null }>(rows: readonly T[], customerId: string) => rows.filter((row) => row.customerId === customerId)

/** The slice with this browser's changes on it, scoped to one customer. Pure: the server's seed and the browser's overlay go in, one person's rows come out. */
export function accountRows(slice: AccountSlice, overlay: Overlay, customerId: string): AccountRows {
  const merged = <K extends Exclude<keyof AccountSlice, "customer">>(name: K) => applyCollection(slice[name] as unknown as { id: string }[], overlay.collections[name]) as unknown as AccountSlice[K]
  const customers = applyCollection(slice.customer ? [slice.customer] : [], overlay.collections.customers)
  const customer = customers.find((row) => row.id === customerId) ?? null
  const email = customer?.email.trim().toLowerCase() ?? null
  return {
    customer,
    travelers: own(merged("travelers"), customerId),
    bookings: own(merged("bookings"), customerId),
    payments: own(merged("payments"), customerId),
    refunds: own(merged("refunds"), customerId),
    invoices: own(merged("invoices"), customerId),
    threads: own(merged("threads"), customerId),
    reviews: own(merged("reviews"), customerId),
    rewards: own(merged("rewards"), customerId),
    collections: own(merged("collections"), customerId),
    notifications: merged("notifications").filter((row) => row.audience === "traveler" && row.recipientId === customerId),
    savedMethods: own(merged("savedMethods"), customerId),
    referrals: own(merged("referrals"), customerId),
    documents: own(merged("documents"), customerId),
    giftCards: merged("giftCards").filter((card) => card.purchaserId === customerId || (email !== null && card.recipientEmail.trim().toLowerCase() === email)),
    leads: email ? merged("leads").filter((row) => row.email.trim().toLowerCase() === email) : [],
  }
}
