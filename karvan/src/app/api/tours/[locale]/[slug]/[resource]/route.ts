import { notFound } from "next/navigation"

import { LOCALES, type Locale } from "@/lib/i18n/locales"
import { compareResource, pdfResource, photosResource, reviewsResource, tripResource } from "@/lib/site/tour-page.server"

/**
 * What a tour page needs only when someone reaches for it: all its reviews and every photo's words; and a booked trip's page its days, stays and dates (`trip`, P6a). Static files, one per tour and language, made on first request and read after that, so a
 * filter's first touch costs a few KB and no server work, and the page's document doesn't carry them (DECISIONS P3.2).
 */
export const dynamic = "force-static"
export const revalidate = 86_400

export async function GET(_request: Request, { params }: RouteContext<"/api/tours/[locale]/[slug]/[resource]">) {
  const { locale, slug, resource } = await params
  if (!LOCALES.includes(locale as Locale)) notFound()
  const data = resource === "reviews" ? await reviewsResource(slug, locale as Locale) : resource === "photos" ? await photosResource(slug, locale as Locale) : resource === "compare" ? await compareResource(slug, locale as Locale) : resource === "pdf" ? await pdfResource(slug, locale as Locale) : resource === "trip" ? await tripResource(slug, locale as Locale) : null
  if (!data) notFound()
  return Response.json(data)
}
