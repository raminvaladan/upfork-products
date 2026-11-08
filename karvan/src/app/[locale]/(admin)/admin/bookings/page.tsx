import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { BookingsListPage } from "@/components/admin/bookings/list-page"
import { ConsoleMessages, BOOKING_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/admin-ops.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/bookings">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "bookings")
}

/** §10.4's list: every booking, its saved views, facets, bulk actions and the side peek, read from the book in the browser. */
export default async function Page({ params }: PageProps<"/[locale]/admin/bookings">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <ConsoleMessages names={BOOKING_WORDS}>
      <BookingsListPage />
    </ConsoleMessages>
  )
}
