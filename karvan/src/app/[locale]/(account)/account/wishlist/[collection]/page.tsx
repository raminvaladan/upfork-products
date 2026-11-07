import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { PageMessages } from "@/components/account/page-messages"
import { CollectionPage } from "@/components/account/wishlist/collection-page"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/wishlist/[collection]">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "collection")
}

/**
 * §9.4's collection page. An id that can't be a collection's is the server's 404; any well-formed one gets the same page, and whether it
 * is the session's is decided in the browser from the session's own rows, with one answer for "not yours" and "no such" (DECISIONS P6a.3).
 */
export default async function Collection({ params, searchParams }: PageProps<"/[locale]/account/wishlist/[collection]">) {
  const { locale, collection } = await params
  setRequestLocale(locale as Locale)
  const id = decodeURIComponent(collection).toLowerCase()
  if (!/^col-[a-z0-9-]{3,40}$/.test(id)) notFound()
  const { sort } = await searchParams
  return (
    <PageMessages names={["account.wishlist"]}>
      <CollectionPage id={id} initial={{ sort: typeof sort === "string" ? sort : null }} />
    </PageMessages>
  )
}
