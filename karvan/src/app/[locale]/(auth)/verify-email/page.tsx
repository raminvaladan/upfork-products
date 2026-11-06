import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { AuthHeading, AuthShell } from "@/components/auth/auth-shell"
import { VerifyEmail } from "@/components/auth/verify-email"
import { authMetadata } from "@/lib/auth/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/verify-email">): Promise<Metadata> {
  return authMetadata((await params).locale as Locale, "verify-email")
}

export default async function VerifyEmailPage({ params }: PageProps<"/[locale]/verify-email">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations("auth.verify")
  return (
    <AuthShell page="verify-email" locale={locale}>
      <AuthHeading title={t("title")} lead={t("lead")} />
      <VerifyEmail />
    </AuthShell>
  )
}
