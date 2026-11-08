import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { DeparturesListPage } from "@/components/admin/departures/list-page"
import { ConsoleMessages, DEPARTURE_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/admin-ops.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/departures">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "departures")
}

/** §10.5's list: every departure's capacity, sold, held, waitlist, threshold, guide and price; bulk-create, seasons and blackouts. */
export default async function Page({ params }: PageProps<"/[locale]/admin/departures">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <ConsoleMessages names={DEPARTURE_WORDS}>
      <DeparturesListPage />
    </ConsoleMessages>
  )
}
