import { setRequestLocale } from "next-intl/server"

import { CreditsView } from "@/components/site/editorial/credits-view"
import { creditsPage } from "@/lib/api/photos.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/sections.css"
import "@/styles/editorial.css"

/** /credits as it reads after `pnpm images:placeholders`, without swapping 58 MB of photographs to see it. */
export default async function CreditsPlaceholdersFixture({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  return <CreditsView locale={locale} data={{ ...creditsPage(), mode: "placeholders" }} />
}
