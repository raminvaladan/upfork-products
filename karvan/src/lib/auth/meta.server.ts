import "server-only"

import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"
import { ogImage } from "@/lib/seo/page-meta"

import type { AuthPage } from "./auth-data.server"

/** A sign-in page's title and description, never indexed (§14, and `noindex` in the registry too: LESSONS P4d.7), with the OG image route. */
export async function authMetadata(locale: Locale, page: AuthPage): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: `auth.meta.${page}` as "auth.meta.login" })
  const title = t("title")
  return {
    title,
    description: t("description"),
    robots: { index: false, follow: false },
    openGraph: { title, siteName: siteConfig.name[locale], images: [{ url: ogImage(title, locale), width: 1200, height: 630 }] },
  }
}
