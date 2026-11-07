import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { NotificationsPage } from "@/components/account/notifications/notifications-page"
import { PageMessages } from "@/components/account/page-messages"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/notifications">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "notifications")
}

/** §9.10, row 39. The tab is in the address, read here for the first paint. */
export default async function Notifications({ params, searchParams }: PageProps<"/[locale]/account/notifications">) {
  setRequestLocale((await params).locale as Locale)
  const { tab } = await searchParams
  return (
    <PageMessages names={["account.notifications"]}>
      <NotificationsPage initial={{ tab: typeof tab === "string" ? tab : null }} />
    </PageMessages>
  )
}
