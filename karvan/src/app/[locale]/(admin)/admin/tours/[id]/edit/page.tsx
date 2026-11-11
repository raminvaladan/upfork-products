import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { TourBuilderPage } from "@/components/admin/catalog/builder/builder-page"
import { ConsoleMessages, BUILDER_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/admin-ops.css"
import "@/styles/admin-catalog.css"
// The itinerary step draws the route with the tour page's own map (`RouteMap`), whose styles live with the tour page.
import "@/styles/tours.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/tours/[id]/edit">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "toursEdit")
}

/** "tr-kyoto-autumn-colours": a tour id (schemas/catalog.ts). Anything else can't be one. */
const TOUR_ID = /^tr-[a-z0-9-]+$/

/** Row 54's edit: the builder over a tour, with the diff review before it saves. */
export default async function Page({ params }: PageProps<"/[locale]/admin/tours/[id]/edit">) {
  const { locale, id } = await params
  setRequestLocale(locale as Locale)
  const value = decodeURIComponent(id).toLowerCase()
  if (!TOUR_ID.test(value)) notFound()
  return (
    <ConsoleMessages names={BUILDER_WORDS}>
      <TourBuilderPage mode="edit" id={value} />
    </ConsoleMessages>
  )
}
