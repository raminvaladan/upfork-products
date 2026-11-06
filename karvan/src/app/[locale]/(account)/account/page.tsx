import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { OverviewPage } from "@/components/account/overview/overview-page"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/account">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "overview")
}

/** §9.1. Everything on it is the signed-in traveler's, so it's drawn in the browser from the session (DECISIONS P6a.1). */
export default async function AccountOverview({ params }: PageProps<"/[locale]/account">) {
  setRequestLocale((await params).locale as Locale)
  return <OverviewPage />
}
