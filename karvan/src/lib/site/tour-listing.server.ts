import "server-only"

import { demoToday } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import { buildListing } from "@/lib/site/tour-listing-build"
import type { ListingData } from "@/lib/site/tour-listing"

const cache = new Map<string, Promise<ListingData>>()

/** Every tour as /tours needs it, in one language, once a day per language: the list is computed on the first request and read after that. */
export function getListingData(locale: Locale) {
  const day = demoToday()
  const key = `${locale}:${day}`
  let promise = cache.get(key)
  if (!promise) {
    for (const old of cache.keys()) if (!old.endsWith(day)) cache.delete(old)
    promise = buildListing(locale, day)
    cache.set(key, promise)
  }
  return promise
}
