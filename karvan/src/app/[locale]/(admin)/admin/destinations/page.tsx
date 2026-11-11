import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { DestinationsListPage } from "@/components/admin/catalog/destinations"
import { ConsoleMessages, TOURS_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/admin-ops.css"
import "@/styles/admin-catalog.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/destinations">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "destinations")
}

/** §10.8, row 55: every destination on a map and in a table. */
export default async function Page({ params }: PageProps<"/[locale]/admin/destinations">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <ConsoleMessages names={TOURS_WORDS}>
      <DestinationsListPage />
    </ConsoleMessages>
  )
}
