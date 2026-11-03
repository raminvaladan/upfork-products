import "../../src/lib/mock/runtime"

import { departuresApi, toursApi } from "../../src/lib/api/catalog"
import { demoToday } from "../../src/lib/clock"
import { closesAt, dealsFor, firstToClose, type DealKind, type DealTour } from "../../src/lib/site/deals"

/** A kind with deals today, and the moment its first deal closes: what a countdown test needs from the book. */
export async function dealSources(): Promise<{ kind: DealKind; closesAt: string }> {
  const cards = await toursApi.cards()
  const rows = await Promise.all(
    cards.map(async (card) => ({
      id: card.id,
      styles: card.styles,
      days: card.durationDays,
      seasonMonths: card.seasonMonths,
      sales: (await departuresApi.forTour(card.id)).filter((view) => view.salePriceCents !== null && view.seatsLeft > 0).map((view) => ({ id: view.id, start: view.startDate, price: view.priceCents, sale: view.salePriceCents as number, seats: view.seatsLeft })),
    })),
  )
  const tours = rows.filter((row) => row.sales.length > 0) as unknown as DealTour[]
  for (const kind of ["flash", "last-minute", "early-bird"] as const) {
    const first = firstToClose(dealsFor(tours, kind, demoToday()))
    if (first) return { kind, closesAt: closesAt(first.sale.start) }
  }
  throw new Error("no deals today")
}
