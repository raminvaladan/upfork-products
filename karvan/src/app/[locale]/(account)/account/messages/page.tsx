import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { InboxPage } from "@/components/account/messages/inbox-page"
import { PageMessages } from "@/components/account/page-messages"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/messages">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "messages")
}

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : null)

/** §9.9. The tab and the search are in the address, read here for the first paint. */
export default async function Messages({ params, searchParams }: PageProps<"/[locale]/account/messages">) {
  setRequestLocale((await params).locale as Locale)
  const query = await searchParams
  return (
    <PageMessages names={["account.inbox"]}>
      <InboxPage initial={{ tab: one(query.tab), q: one(query.q) }} />
    </PageMessages>
  )
}
