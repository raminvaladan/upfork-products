import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { StaysPage } from "@/components/admin/catalog/extras-stays"
import { ConsoleMessages, EXTRAS_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/admin-ops.css"
import "@/styles/admin-catalog.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/stays">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "stays")
}

/** §10.8: the stays the itineraries sleep in: photos, stars, room types and contracts. */
export default async function Page({ params }: PageProps<"/[locale]/admin/stays">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <ConsoleMessages names={EXTRAS_WORDS}>
      <StaysPage />
    </ConsoleMessages>
  )
}
