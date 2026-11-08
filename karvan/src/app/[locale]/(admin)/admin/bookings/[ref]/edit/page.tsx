import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { BookingWizardPage } from "@/components/admin/bookings/wizard-page"
import { ConsoleMessages, WIZARD_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"
import { isBookingRef } from "@/lib/site/checkout-success"

import "@/styles/admin-ops.css"
import "@/styles/forms.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/bookings/[ref]/edit">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "bookingsEdit")
}

/** Row 51's edit: the wizard again, with the diff review before it saves. A malformed reference is a 404. */
export default async function Page({ params }: PageProps<"/[locale]/admin/bookings/[ref]/edit">) {
  const { locale, ref } = await params
  setRequestLocale(locale as Locale)
  const reference = decodeURIComponent(ref).toUpperCase()
  if (!isBookingRef(reference)) notFound()
  return (
    <ConsoleMessages names={WIZARD_WORDS}>
      <BookingWizardPage mode="edit" reference={reference} />
    </ConsoleMessages>
  )
}
