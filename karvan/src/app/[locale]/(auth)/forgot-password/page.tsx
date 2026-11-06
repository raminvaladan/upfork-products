import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { AuthHeading, AuthShell } from "@/components/auth/auth-shell"
import { ForgotPassword } from "@/components/auth/recover"
import { authMetadata } from "@/lib/auth/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/forgot-password">): Promise<Metadata> {
  return authMetadata((await params).locale as Locale, "forgot-password")
}

export default async function ForgotPasswordPage({ params }: PageProps<"/[locale]/forgot-password">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations("auth.forgot")
  return (
    <AuthShell page="forgot-password" locale={locale}>
      <AuthHeading title={t("title")} lead={t("lead")} />
      <ForgotPassword />
    </AuthShell>
  )
}
