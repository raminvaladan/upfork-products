import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { AuthHeading, AuthShell } from "@/components/auth/auth-shell"
import { TwoFactor } from "@/components/auth/two-factor"
import { authMetadata } from "@/lib/auth/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/two-factor">): Promise<Metadata> {
  return authMetadata((await params).locale as Locale, "two-factor")
}

export default async function TwoFactorPage({ params }: PageProps<"/[locale]/two-factor">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations("auth.twoFactor")
  return (
    <AuthShell page="two-factor" locale={locale}>
      <AuthHeading title={t("title")} lead={t("lead")} />
      <TwoFactor />
    </AuthShell>
  )
}
