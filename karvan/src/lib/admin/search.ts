import { foldText } from "@/lib/site/text-search"

/**
 * ⌘K's matching (§10.1), apart from the book so the palette's chunk carries only this. The index itself comes from
 * `searchIndex` in `lib/mock/selectors/console.ts`, through the service.
 */

export type SearchKind = "booking" | "customer" | "tour" | "invoice"
export const SEARCH_KINDS: readonly SearchKind[] = ["booking", "customer", "tour", "invoice"]

/** One row of the index: ids and words to show, never an e-mail. `text` is folded (`foldText`) for matching, in both languages and the ids. */
export type SearchEntry = {
  kind: SearchKind
  id: string
  /** A booking's or an invoice's customer, a customer's or a tour's own name. Bookings and invoices show their id beside it. */
  title: { en: string; fa: string }
  detail: { en: string; fa: string }
  /** A status or a figure, as data for the row to word. */
  meta: string
  /** An avatar seed for a customer, a photo id for a tour. */
  picture: string | null
  text: string
}

/** Every word of the query somewhere in the row, in the index's order. At most `limit` per kind; `totals` counts them all. */
export function searchConsole(index: readonly SearchEntry[], query: string, kinds: readonly SearchKind[] | null, limit: number) {
  const words = foldText(query).split(" ").filter(Boolean)
  const counts: Record<SearchKind, number> = { booking: 0, customer: 0, tour: 0, invoice: 0 }
  const totals: Record<SearchKind, number> = { booking: 0, customer: 0, tour: 0, invoice: 0 }
  const hits: SearchEntry[] = []
  if (words.length === 0) return { hits, totals }
  for (const entry of index) {
    if (kinds && !kinds.includes(entry.kind)) continue
    if (!words.every((word) => entry.text.includes(word))) continue
    totals[entry.kind] += 1
    if (counts[entry.kind] >= limit) continue
    counts[entry.kind] += 1
    hits.push(entry)
  }
  return { hits, totals }
}

/** The registry route a hit opens, by id only: never a name or an e-mail in the address. */
export const SEARCH_ROUTE: Record<SearchKind, { route: string; param: string }> = {
  booking: { route: "admin.bookings.detail", param: "ref" },
  customer: { route: "admin.customers.detail", param: "id" },
  tour: { route: "admin.tours.detail", param: "id" },
  invoice: { route: "admin.invoices.detail", param: "id" },
}
