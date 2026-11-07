import "server-only"

import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import type { Locale } from "@/lib/i18n/locales"

export type AccountMetaPage =
  | "overview"
  | "trips"
  | "trip"
  | "wishlist"
  | "collection"
  | "payments"
  | "rewards"
  | "reviews"
  | "travelers"
  | "messages"
  | "thread"
  | "notifications"
  | "profile"
  | "security"
  | "preferences"
  | "privacy"

/** An account page's title, never indexed or followed (§14), and `noindex` in the registry too (LESSONS P4d.7). */
export async function accountMetadata(locale: Locale, page: AccountMetaPage): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "account.meta" })
  return { title: t(`${page}.title`), description: t(`${page}.description`), robots: { index: false, follow: false } }
}
