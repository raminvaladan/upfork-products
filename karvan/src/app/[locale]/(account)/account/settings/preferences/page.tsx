import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { PageMessages } from "@/components/account/page-messages"
import { PreferencesPage } from "@/components/account/settings/preferences-page"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/settings/preferences">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "preferences")
}

/** §9.11's Preferences (row 40). */
export default async function Preferences({ params }: PageProps<"/[locale]/account/settings/preferences">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <PageMessages names={["account.settings.preferences"]}>
      <PreferencesPage />
    </PageMessages>
  )
}
