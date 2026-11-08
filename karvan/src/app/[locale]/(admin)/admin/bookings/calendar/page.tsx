import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { BookingsCalendarPage } from "@/components/admin/bookings/calendar-page"
import { ConsoleMessages, BOOKING_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/admin-ops.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/bookings/calendar">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "bookingsCalendar")
}

/** Row 50: Month, Week and Timeline, with a booking dragged (or moved by keyboard) to another date of its tour. */
export default async function Page({ params }: PageProps<"/[locale]/admin/bookings/calendar">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <ConsoleMessages names={BOOKING_WORDS}>
      <BookingsCalendarPage />
    </ConsoleMessages>
  )
}
