import { collectionOf, updateOverlay, type Overlay } from "@/lib/api/overlay-store"
import { setAvatar } from "@/lib/account/avatar"
import { removeFile } from "@/lib/account/file-store"
import { SARA_ID } from "@/lib/mock/ids"
import type { Customer } from "@/lib/schemas/people"

import type { AccountRows } from "./rows"

type Accounts = { id: string; customer: string }

/** The traveler's own collections in the overlay: only rows the account file or this browser gave them (`AccountRows`). */
const OWN = ["travelers", "bookings", "payments", "refunds", "invoices", "threads", "reviews", "rewards", "collections", "notifications", "savedMethods", "referrals", "documents", "giftCards"] as const

function forget(draft: Overlay, name: string, ids: readonly string[]) {
  const collection = draft.collections[name]
  if (!collection) return
  for (const id of ids) {
    delete collection.created[id]
    delete collection.patched[id]
  }
  collection.removed = collection.removed.filter((id) => !ids.includes(id))
}

/**
 * "Delete my account" (§9.11, DECISIONS P6b.13). Either way it signs out (the page does that), and no other customer's row changes.
 * - **The shared demo traveler** can't be deleted for the next visitor: this takes back everything this browser did to her own rows
 *   (bookings, payments, cards, collections, reviews, settings, two-step sign-in, files, photo), so she's as the demo began.
 * - **An account made here** is closed as a real one would be: its sign-in is deleted (the address can register again), the customer
 *   is kept as "a former traveler" with no name, e-mail or phone, because bookings and payments stay for the operator's records;
 *   saved travelers not on a booking, documents, collections, cards, notifications and settings go; reviews stay, without a name.
 */
/** The demo traveler every visitor shares: "delete" resets her in this browser instead (DECISIONS P6b.13). */
export const isSharedDemo = (customerId: string) => customerId === SARA_ID

export async function closeAccount(rows: AccountRows, customerId: string): Promise<"reset" | "closed"> {
  const docs = rows.documents.map((doc) => doc.id)
  if (customerId === SARA_ID) {
    updateOverlay((draft) => {
      for (const name of OWN) forget(draft, name, (rows[name] as readonly { id: string }[]).map((row) => row.id))
      forget(draft, "customers", [customerId])
      forget(draft, "security", [customerId])
      const signIns = draft.collections.signIns
      if (signIns) for (const [id, row] of Object.entries(signIns.created)) if ((row as { customerId?: string }).customerId === customerId) delete signIns.created[id]
    })
    setAvatar(customerId, null)
    await Promise.all(docs.map((id) => removeFile(id)))
    return "reset"
  }
  const booked = new Set(rows.bookings.flatMap((booking) => booking.travelerIds))
  updateOverlay((draft) => {
    const accounts = collectionOf(draft, "accounts")
    for (const [id, row] of Object.entries(accounts.created)) if ((row as unknown as Accounts).customer === customerId) delete accounts.created[id]
    const customers = collectionOf(draft, "customers")
    const current = (customers.created[customerId] ?? customers.patched[customerId] ?? {}) as Partial<Customer>
    const closed: Partial<Customer> = { name: { en: "Former traveler", fa: "مسافر پیشین" }, email: "", phone: "", city: { en: "", fa: "" }, tags: [], deactivated: true, preferences: { styles: [], note: null } }
    if (customerId in customers.created) customers.created[customerId] = { ...current, ...closed } as Record<string, unknown> & { id: string }
    else customers.patched[customerId] = { ...current, ...closed }
    const remove = (name: string, ids: readonly string[]) => {
      const collection = collectionOf(draft, name)
      for (const id of ids) {
        delete collection.created[id]
        delete collection.patched[id]
        if (!collection.removed.includes(id)) collection.removed.push(id)
      }
    }
    remove("documents", docs)
    remove("collections", rows.collections.map((row) => row.id))
    remove("savedMethods", rows.savedMethods.map((row) => row.id))
    remove("notifications", rows.notifications.map((row) => row.id))
    remove("referrals", rows.referrals.map((row) => row.id))
    remove("travelers", rows.travelers.filter((row) => !booked.has(row.id)).map((row) => row.id))
    const travelers = collectionOf(draft, "travelers")
    for (const row of rows.travelers.filter((item) => booked.has(item.id))) {
      if (row.id in travelers.created) (travelers.created[row.id] as Record<string, unknown>).bookingOnly = true
      else travelers.patched[row.id] = { ...travelers.patched[row.id], bookingOnly: true }
    }
    const reviews = collectionOf(draft, "reviews")
    for (const row of rows.reviews) {
      const patch = { anonymous: true, authorName: "Former traveler" }
      if (row.id in reviews.created) reviews.created[row.id] = { ...reviews.created[row.id], ...patch } as Record<string, unknown> & { id: string }
      else reviews.patched[row.id] = { ...reviews.patched[row.id], ...patch }
    }
    forget(draft, "security", [customerId])
    const signIns = draft.collections.signIns
    if (signIns) for (const [id, row] of Object.entries(signIns.created)) if ((row as { customerId?: string }).customerId === customerId) delete signIns.created[id]
  })
  setAvatar(customerId, null)
  await Promise.all(docs.map((id) => removeFile(id)))
  return "closed"
}
