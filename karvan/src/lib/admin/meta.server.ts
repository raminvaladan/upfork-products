import "server-only"

import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import type { Locale } from "@/lib/i18n/locales"

/**
 * A console page's title, never indexed or followed (§14), and `noindex` in the registry too (LESSONS P4d.7). P7b–P7g add their page's key
 * under `admin.meta` and call this from `generateMetadata`.
 */
export async function adminMetadata(locale: Locale, page: string): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "admin.meta" })
  return { title: t(`${page}.title` as never), description: t(`${page}.description` as never), robots: { index: false, follow: false } }
}
