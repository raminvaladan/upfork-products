import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { TourBuilderPage } from "@/components/admin/catalog/builder/builder-page"
import { ConsoleMessages, BUILDER_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/admin-ops.css"
import "@/styles/admin-catalog.css"
// The itinerary step draws the route with the tour page's own map (`RouteMap`), whose styles live with the tour page.
import "@/styles/tours.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/tours/new">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "toursNew")
}

/** Row 54: the tour builder, eight steps, a draft kept in this browser as it's typed. */
export default async function Page({ params }: PageProps<"/[locale]/admin/tours/new">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <ConsoleMessages names={BUILDER_WORDS}>
      <TourBuilderPage mode="new" id={null} />
    </ConsoleMessages>
  )
}
