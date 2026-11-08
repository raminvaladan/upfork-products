import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { DeparturesCalendarPage } from "@/components/admin/departures/calendar-page"
import { ConsoleMessages, DEPARTURE_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/admin-ops.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/departures/calendar">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "departuresCalendar")
}

/** §10.5's availability heatmap: tours by week, each departure's share of seats taken. */
export default async function Page({ params }: PageProps<"/[locale]/admin/departures/calendar">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <ConsoleMessages names={DEPARTURE_WORDS}>
      <DeparturesCalendarPage />
    </ConsoleMessages>
  )
}
