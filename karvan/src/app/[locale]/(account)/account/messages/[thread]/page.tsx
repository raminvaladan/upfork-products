import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { ThreadPage } from "@/components/account/messages/thread-page"
import { PageMessages } from "@/components/account/page-messages"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/messages/[thread]">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "thread")
}

/**
 * §9.9's thread. An id that can't be a thread's (`TCK-` and four digits) is the server's 404; any well-formed one gets the same page, and
 * whether it's the session's is decided in the browser, with one answer for "not yours" and "no such" (DECISIONS P6a.3).
 */
export default async function Thread({ params }: PageProps<"/[locale]/account/messages/[thread]">) {
  const { locale, thread } = await params
  setRequestLocale(locale as Locale)
  const id = decodeURIComponent(thread).toUpperCase()
  if (!/^TCK-\d{4}$/.test(id)) notFound()
  return (
    <PageMessages names={["account.inbox", "account.trip.messages"]}>
      <ThreadPage id={id} />
    </PageMessages>
  )
}
