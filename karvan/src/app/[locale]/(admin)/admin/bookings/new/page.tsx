import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { BookingWizardPage } from "@/components/admin/bookings/wizard-page"
import { ConsoleMessages, WIZARD_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"
import { isBookingRef } from "@/lib/site/checkout-success"

import "@/styles/admin-ops.css"
import "@/styles/forms.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/bookings/new">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "bookingsNew")
}

/** Row 51's wizard. `?from=TRV-…` duplicates a booking: the reference alone, which says nothing about anyone; anything else is ignored. */
export default async function Page({ params, searchParams }: PageProps<"/[locale]/admin/bookings/new">) {
  setRequestLocale((await params).locale as Locale)
  const { from } = await searchParams
  const reference = typeof from === "string" && isBookingRef(from.toUpperCase()) ? from.toUpperCase() : null
  return (
    <ConsoleMessages names={WIZARD_WORDS}>
      <BookingWizardPage mode="new" reference={reference} />
    </ConsoleMessages>
  )
}
