import { notFound } from "next/navigation"

import { LOCALES, type Locale } from "@/lib/i18n/locales"
import { afterTour } from "@/lib/site/checkout.server"

/** A tour's words and what to offer after booking it, as a file: a booking made in a browser is found there with no book, so a reload of its success page stays light. */
export const revalidate = 86_400

export async function GET(_request: Request, { params }: RouteContext<"/api/checkout/[locale]/after/[tourId]">) {
  const { locale, tourId } = await params
  if (!LOCALES.includes(locale as Locale)) notFound()
  const tour = await afterTour(tourId, locale as Locale)
  if (!tour) notFound()
  return Response.json(tour)
}
