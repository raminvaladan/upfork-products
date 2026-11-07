import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { PageMessages } from "@/components/account/page-messages"
import { ProfilePage } from "@/components/account/settings/profile-page"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/checkout.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/settings/profile">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "profile")
}

/** §9.11's Profile (row 40). */
export default async function Profile({ params }: PageProps<"/[locale]/account/settings/profile">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <PageMessages names={["account.settings.profile", "checkout.travelers", "checkout.errors", "checkout.country"]}>
      <ProfilePage />
    </PageMessages>
  )
}
