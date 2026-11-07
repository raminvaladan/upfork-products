import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { PageMessages } from "@/components/account/page-messages"
import { WishlistPage } from "@/components/account/wishlist/wishlist-page"
import { accountMetadata } from "@/lib/account/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/wishlist">): Promise<Metadata> {
  return accountMetadata((await params).locale as Locale, "wishlist")
}

/** §9.4. The sort is in the address, read here for the first paint. */
export default async function Wishlist({ params, searchParams }: PageProps<"/[locale]/account/wishlist">) {
  setRequestLocale((await params).locale as Locale)
  const { sort } = await searchParams
  return (
    <PageMessages names={["account.wishlist"]}>
      <WishlistPage initial={{ sort: typeof sort === "string" ? sort : null }} />
    </PageMessages>
  )
}
