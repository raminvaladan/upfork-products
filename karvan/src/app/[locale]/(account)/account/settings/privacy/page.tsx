import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { PageMessages } from "@/components/account/page-messages"
import { PrivacyPage } from "@/components/account/settings/privacy-page"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/settings/privacy">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "privacy")
}

/** §9.11's Privacy (row 40). */
export default async function Privacy({ params }: PageProps<"/[locale]/account/settings/privacy">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <PageMessages names={["account.settings.privacy"]}>
      <PrivacyPage />
    </PageMessages>
  )
}
