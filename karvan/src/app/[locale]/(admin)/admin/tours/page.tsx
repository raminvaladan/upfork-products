import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { ToursListPage } from "@/components/admin/catalog/tours-list"
import { ConsoleMessages, TOURS_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/admin-ops.css"
import "@/styles/admin-catalog.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/tours">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "tours")
}

/** §10.7's list: every tour with its state, KPIs, a table or a grid, bulk publish and a quick price. */
export default async function Page({ params }: PageProps<"/[locale]/admin/tours">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <ConsoleMessages names={TOURS_WORDS}>
      <ToursListPage />
    </ConsoleMessages>
  )
}
