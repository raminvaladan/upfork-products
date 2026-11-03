import "server-only"

import type { TicketCouponData } from "@/components/site/cards/ticket-coupon"
import { departuresApi, toursApi } from "@/lib/api/catalog"
import { marketingApi } from "@/lib/api/operations"
import { demoToday } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import { newestCodes, toTourCardData } from "@/lib/site/tour-card-data"
import type { TourCard } from "@/lib/tour-cards"

import type { DealTour, SaleRow } from "./deals"

/** Every tour with a departure on sale, with those departures: what the home's tiles and /deals both read. */
export async function dealSources() {
  const cards = await toursApi.cards()
  const rows = await Promise.all(
    cards.map(async (card) => {
      const departures = await departuresApi.forTour(card.id)
      const sales: SaleRow[] = departures.filter((view) => view.salePriceCents !== null && view.seatsLeft > 0).map((view) => ({ id: view.id, start: view.startDate, price: view.priceCents, sale: view.salePriceCents as number, seats: view.seatsLeft }))
      return { card, sales, styles: card.styles, days: card.durationDays, seasonMonths: card.seasonMonths }
    }),
  )
  return rows.filter((row) => row.sales.length > 0)
}

export type DealSourceRow = Awaited<ReturnType<typeof dealSources>>[number] & { card: TourCard }

export type DealsData = { day: string; tours: DealTour[]; coupons: TicketCouponData[] }

const cache = new Map<string, Promise<DealsData>>()

async function build(locale: Locale, day: string): Promise<DealsData> {
  const [sources, cards, coupons] = await Promise.all([dealSources(), toursApi.cards(), marketingApi.coupons({ pageSize: 0 })])
  const newest = newestCodes(cards)
  return {
    day,
    tours: sources.map(({ card, sales }) => ({ ...toTourCardData(card, locale, { newest }), styles: card.styles, seasonMonths: card.seasonMonths, sales })),
    coupons: coupons.items
      .filter((coupon) => coupon.status === "active")
      .sort((a, b) => Number(b.featured) - Number(a.featured) || a.endsAt.localeCompare(b.endsAt))
      .map((coupon): TicketCouponData => ({ code: coupon.code, kind: coupon.kind, value: coupon.value, minSpend: coupon.minSpendCents, endsAt: coupon.endsAt, firstBookingOnly: coupon.firstBookingOnly })),
  }
}

/** Once a day per language, like the listing: `/deals` reads the URL on the server, so the first paint of a tile's link is already that kind. */
export function getDealsData(locale: Locale) {
  const day = demoToday()
  const key = `${locale}:${day}`
  let promise = cache.get(key)
  if (!promise) {
    for (const old of cache.keys()) if (!old.endsWith(day)) cache.delete(old)
    promise = build(locale, day)
    cache.set(key, promise)
  }
  return promise
}
