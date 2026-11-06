import "server-only"

import { loadBook } from "@/lib/api/client"
import { SARA_ID } from "@/lib/mock/ids"
import type { Locale } from "@/lib/i18n/locales"

import type { TripCatalog } from "./catalog"
import type { AccountSlice } from "./rows"
import { catalogFor, sliceFor } from "./slice"

/**
 * The demo traveler's own records from the seed: what `/api/account/me` serves, and what a real backend answers for the session's
 * customer. Every row here has Sara's customer id (or her e-mail, for requests); `accountRows` filters again in the browser anyway.
 */
export async function demoTravelerSlice(): Promise<AccountSlice> {
  const book = await loadBook()
  return sliceFor(book.live(), SARA_ID)
}

/** Every tour, destination and coordinator, as the account pages draw them. Public facts only (see `catalog.ts`). */
export async function tripCatalog(locale: Locale): Promise<TripCatalog> {
  const book = await loadBook()
  return catalogFor(book.live(), locale)
}
