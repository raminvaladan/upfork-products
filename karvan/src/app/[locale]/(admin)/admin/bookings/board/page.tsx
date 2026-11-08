import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { BookingsBoardPage } from "@/components/admin/bookings/board-page"
import { ConsoleMessages, BOOKING_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/admin-ops.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/bookings/board">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "bookingsBoard")
}

/** Row 50's board: a column per status, its totals and WIP limits, moves judged by the status machine. */
export default async function Page({ params }: PageProps<"/[locale]/admin/bookings/board">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <ConsoleMessages names={BOOKING_WORDS}>
      <BookingsBoardPage />
    </ConsoleMessages>
  )
}
