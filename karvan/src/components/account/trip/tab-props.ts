import type { AccountRows } from "@/lib/account/rows"
import type { Trip } from "@/lib/account/trips"
import type { Locale } from "@/lib/i18n/locales"
import type { TripResource } from "@/lib/site/tour-page.server"

/** What every tab of a trip's page is given. A new tab is a file with a default export taking these, a row in `TRIP_TABS` and `LOADERS`, and its words under `account.trip.<id>`. */
export type TripTabProps = {
  trip: Trip
  rows: AccountRows
  customerId: string
  today: string
  /** The tour's days, stays, dates and extras, once they've arrived (`/api/tours/<locale>/<slug>/trip`). */
  resource: TripResource | null
  resourceFailed: boolean
  locale: Locale
}
