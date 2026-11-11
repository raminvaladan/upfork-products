import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { ExtrasPage } from "@/components/admin/catalog/extras-stays"
import { ConsoleMessages, EXTRAS_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/admin-ops.css"
import "@/styles/admin-catalog.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/extras">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "extras")
}

/** §10.8: insurance, transfers and activities, with the rules the checkout charges. */
export default async function Page({ params }: PageProps<"/[locale]/admin/extras">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <ConsoleMessages names={EXTRAS_WORDS}>
      <ExtrasPage />
    </ConsoleMessages>
  )
}
