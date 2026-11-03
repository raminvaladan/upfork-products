import { addDays, instantOn, type ISODate } from "@/lib/clock"
import type { TravelStyle } from "@/lib/schemas/common"
import type { TourCardData } from "@/lib/site/tour-card-data"

/**
 * What a deal is, for /deals and the home's tiles alike, so a tile that says "9 trips" lands on a page that shows nine. A sale price belongs to one departure, and a tour's next date may be full price, so every kind reads the departures actually on sale: a tile that
 * promised last minute and led to a discount six months away would be selling something else. No book here: the page filters in the browser with this file alone.
 */
export const DEAL_KINDS = ["last-minute", "early-bird", "seasonal", "flash", "honeymoon", "weekend"] as const
export type DealKind = (typeof DEAL_KINDS)[number]

export const LAST_MINUTE_DAYS = 21
export const FLASH_DAYS = 7
export const EARLY_BIRD_DAYS = 120
export const WEEKEND_DAYS = 5
/** A tour that runs six months of the year or fewer is one you can only take in its season. */
export const SEASONAL_MONTHS = 6

export const parseDealKind = (value: unknown): DealKind | null => (DEAL_KINDS.includes(value as DealKind) ? (value as DealKind) : null)

export type SaleRow = { id: string; start: ISODate; price: number; sale: number; seats: number }
export type DealSource = { styles: readonly TravelStyle[] | readonly string[]; days: number; seasonMonths: readonly number[]; sales: readonly SaleRow[] }
export type DealTour = TourCardData & { styles: TravelStyle[]; seasonMonths: number[]; sales: SaleRow[] }

const open = (source: DealSource, today: ISODate) => source.sales.filter((sale) => sale.start > today && sale.seats > 0)
const cheapest = (sales: readonly SaleRow[]) => [...sales].sort((a, b) => a.sale - b.sale)[0] ?? null
const soonest = (sales: readonly SaleRow[]) => [...sales].sort((a, b) => a.start.localeCompare(b.start))[0] ?? null

/** Which of a tour's sale departures this kind is about, or null if it isn't this kind at all. */
export function saleFor(source: DealSource, kind: DealKind | null, today: ISODate): SaleRow | null {
  const sales = open(source, today)
  if (sales.length === 0) return null
  switch (kind) {
    case "flash":
      return soonest(sales.filter((sale) => sale.start <= addDays(today, FLASH_DAYS)))
    case "last-minute":
      return soonest(sales.filter((sale) => sale.start <= addDays(today, LAST_MINUTE_DAYS)))
    case "early-bird":
      return cheapest(sales.filter((sale) => sale.start >= addDays(today, EARLY_BIRD_DAYS)))
    case "seasonal":
      return source.seasonMonths.length <= SEASONAL_MONTHS ? cheapest(sales) : null
    case "honeymoon":
      return source.styles.includes("honeymoon" as never) ? cheapest(sales) : null
    case "weekend":
      return source.days <= WEEKEND_DAYS ? cheapest(sales) : null
    default:
      return cheapest(sales)
  }
}

export const savingPct = (sale: SaleRow) => Math.round((1 - sale.sale / sale.price) * 100)

/** Seats on a departure can be bought until its day starts on the operator's clock, which is what `createBooking` enforces. */
export const closesAt = (start: ISODate) => instantOn(start, 0, 0)

export type DealView<T extends DealSource = DealTour> = { tour: T; sale: SaleRow }

/** A kind's deals: what's closing first where time is the point, the biggest saving everywhere else. */
export function dealsFor<T extends DealSource>(tours: readonly T[], kind: DealKind | null, today: ISODate): DealView<T>[] {
  const views = tours.flatMap((tour) => {
    const sale = saleFor(tour, kind, today)
    return sale ? [{ tour, sale }] : []
  })
  const urgent = kind === "flash" || kind === "last-minute"
  return views.sort((a, b) => (urgent ? a.sale.start.localeCompare(b.sale.start) : savingPct(b.sale) - savingPct(a.sale) || a.sale.start.localeCompare(b.sale.start)))
}

/** A card's numbers are the sale's: the price, the old price, the date and the seats that go with it. */
export const dealCard = ({ tour, sale }: DealView<DealTour>): TourCardData => ({ ...tour, from: sale.sale, was: sale.price, next: sale.start, seats: sale.seats })

/** The one that closes first. */
export const firstToClose = <T extends DealSource>(views: readonly DealView<T>[]) => [...views].sort((a, b) => a.sale.start.localeCompare(b.sale.start))[0] ?? null
