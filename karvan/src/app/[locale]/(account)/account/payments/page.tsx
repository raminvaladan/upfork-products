import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { PageMessages } from "@/components/account/page-messages"
import { PaymentsPage } from "@/components/account/payments/payments-page"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"

// The add-card dialog is P5a's card form, which brings its own styles (the preview and the fields).
import "@/styles/checkout.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/payments">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "payments")
}

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : null)

/** §9.5, row 38. The history's filters are in the address, read here for the first paint. */
export default async function Payments({ params, searchParams }: PageProps<"/[locale]/account/payments">) {
  setRequestLocale((await params).locale as Locale)
  const query = await searchParams
  return (
    <PageMessages names={["account.payments", "checkout.card", "checkout.errors"]}>
      <PaymentsPage initial={{ status: one(query.status), method: one(query.method), trip: one(query.trip) }} />
    </PageMessages>
  )
}
