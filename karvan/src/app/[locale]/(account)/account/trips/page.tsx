import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { TripsPage } from "@/components/account/trips/trips-page"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/trips">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "trips")
}

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : null)

/** §9.2. The tab, filters, sort and search are in the address, read here for the first paint and kept there after (`useUrlFilters`). */
export default async function MyTrips({ params, searchParams }: PageProps<"/[locale]/account/trips">) {
  setRequestLocale((await params).locale as Locale)
  const query = await searchParams
  return <TripsPage initial={{ tab: one(query.tab), q: one(query.q), sort: one(query.sort), status: one(query.status), year: one(query.year) }} />
}
