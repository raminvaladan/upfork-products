import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { PageMessages } from "@/components/account/page-messages"
import { SecurityPage } from "@/components/account/settings/security-page"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/checkout.css"
import "@/styles/auth.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/settings/security">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "security")
}

/** §9.11's Security (row 40). */
export default async function Security({ params }: PageProps<"/[locale]/account/settings/security">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <PageMessages names={["account.settings.security", "auth.fields", "auth.errors", "auth.strength"]}>
      <SecurityPage />
    </PageMessages>
  )
}
