import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { PageMessages } from "@/components/account/page-messages"
import { TravelersPage } from "@/components/account/travelers/travelers-page"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"

// The checkout's traveler fields (country and date pickers) bring their own styles.
import "@/styles/checkout.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/travelers">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "travelers")
}

/** §9.8. */
export default async function Travelers({ params }: PageProps<"/[locale]/account/travelers">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <PageMessages names={["account.travelers", "account.trip.travelers", "checkout.travelers", "checkout.errors", "checkout.country"]}>
      <TravelersPage />
    </PageMessages>
  )
}
