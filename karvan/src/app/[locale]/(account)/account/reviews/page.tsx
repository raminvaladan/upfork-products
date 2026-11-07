import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { PageMessages } from "@/components/account/page-messages"
import { ReviewsPage } from "@/components/account/reviews/reviews-page"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/reviews">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "reviews")
}

/** §9.7. The composer is P6a's, with its own words. */
export default async function Reviews({ params }: PageProps<"/[locale]/account/reviews">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <PageMessages names={["account.reviews", "account.trip.review"]}>
      <ReviewsPage />
    </PageMessages>
  )
}
