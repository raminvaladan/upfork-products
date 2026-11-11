import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { TourOverviewPage } from "@/components/admin/catalog/overview-page"
import { ConsoleMessages, OVERVIEW_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/admin-ops.css"
import "@/styles/admin-catalog.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/tours/[id]">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "toursDetail")
}

/** "tr-kyoto-autumn-colours": a tour id (schemas/catalog.ts). Anything else can't be one. */
const TOUR_ID = /^tr-[a-z0-9-]+$/

/** Row 56: a tour's performance, dates, bookings and reviews. A malformed id is a 404; a well-formed one the book lacks gets the designed answer. */
export default async function Page({ params }: PageProps<"/[locale]/admin/tours/[id]">) {
  const { locale, id } = await params
  setRequestLocale(locale as Locale)
  const value = decodeURIComponent(id).toLowerCase()
  if (!TOUR_ID.test(value)) notFound()
  return (
    <ConsoleMessages names={OVERVIEW_WORDS}>
      <TourOverviewPage id={value} />
    </ConsoleMessages>
  )
}
