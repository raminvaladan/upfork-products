import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { AuthHeading, AuthShell } from "@/components/auth/auth-shell"
import { MagicLink } from "@/components/auth/magic-link"
import { authMetadata } from "@/lib/auth/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/magic-link">): Promise<Metadata> {
  return authMetadata((await params).locale as Locale, "magic-link")
}

export default async function MagicLinkPage({ params }: PageProps<"/[locale]/magic-link">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations("auth.magic")
  return (
    <AuthShell page="magic-link" locale={locale}>
      <AuthHeading title={t("title")} lead={t("lead")} />
      <MagicLink />
    </AuthShell>
  )
}
