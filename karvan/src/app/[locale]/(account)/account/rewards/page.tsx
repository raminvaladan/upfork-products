import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { PageMessages } from "@/components/account/page-messages"
import { RewardsPage } from "@/components/account/rewards/rewards-page"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/rewards">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "rewards")
}

/** §9.6, row 41. */
export default async function Rewards({ params }: PageProps<"/[locale]/account/rewards">) {
  setRequestLocale((await params).locale as Locale)
  return (
    <PageMessages names={["account.rewards"]}>
      <RewardsPage />
    </PageMessages>
  )
}
