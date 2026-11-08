import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { BookingDetailPage } from "@/components/admin/bookings/detail-page"
import { BOOKING_WORDS, ConsoleMessages } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"
import { isBookingRef } from "@/lib/site/checkout-success"

import "@/styles/admin-ops.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/bookings/[ref]">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "bookingsDetail")
}

/**
 * Row 52. A reference that can't be one is a 404 from the server; a well-formed one gets the page, which finds the booking in the browser's
 * book (a booking made in this browser exists only there) and gives an unknown one its designed answer (DECISIONS P7b.9, P6a.3's rule).
 */
export default async function Page({ params, searchParams }: PageProps<"/[locale]/admin/bookings/[ref]">) {
  const { locale, ref } = await params
  setRequestLocale(locale as Locale)
  const reference = decodeURIComponent(ref).toUpperCase()
  if (!isBookingRef(reference)) notFound()
  const { tab } = await searchParams
  return (
    <ConsoleMessages names={BOOKING_WORDS}>
      <BookingDetailPage reference={reference} initialTab={typeof tab === "string" ? tab : null} />
    </ConsoleMessages>
  )
}
