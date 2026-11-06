import type { Metadata } from "next"
import { getMessages, setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { TripPage } from "@/components/account/trip/trip-page"
import { LazyIntl } from "@/components/site/lazy"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"
import { isBookingRef } from "@/lib/site/checkout-success"

// The pieces a trip reuses bring their own styles: the boarding pass, fields and card form (checkout), the route picture (tours).
import "@/styles/checkout.css"
import "@/styles/tours.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/trips/[ref]">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "trip")
}

/**
 * §9.3. A reference that can't be one (not `TRV-` and six of its letters) is a 404 here: that says nothing about anyone's bookings. Any
 * well-formed reference gets the same 200 page, because a booking made in this browser exists only in the browser, and whether it's
 * yours is decided there, from the session, with one answer for "not yours" and "no such trip" (DECISIONS P6a.3).
 */
export default async function TripDetail({ params, searchParams }: PageProps<"/[locale]/account/trips/[ref]">) {
  const { locale, ref } = await params
  setRequestLocale(locale as Locale)
  const reference = decodeURIComponent(ref).toUpperCase()
  if (!isBookingRef(reference)) notFound()
  const [{ tab }, all] = await Promise.all([searchParams, getMessages()])
  // The checkout's field kit, card form and boarding pass speak with their own strings: only those, on top of the shell's.
  const reused = { checkout: { errors: all.checkout.errors, country: all.checkout.country, card: all.checkout.card, travelers: all.checkout.travelers }, checkoutSuccess: { pass: all.checkoutSuccess.pass } }
  return (
    <LazyIntl messages={reused as never}>
      <TripPage reference={reference} initialTab={typeof tab === "string" ? tab : null} />
    </LazyIntl>
  )
}
