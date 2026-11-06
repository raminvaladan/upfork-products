import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { AuthHeading, AuthShell } from "@/components/auth/auth-shell"
import { ResetPassword } from "@/components/auth/recover"
import { authMetadata } from "@/lib/auth/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/reset-password">): Promise<Metadata> {
  return authMetadata((await params).locale as Locale, "reset-password")
}

export default async function ResetPasswordPage({ params }: PageProps<"/[locale]/reset-password">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations("auth.reset")
  return (
    <AuthShell page="reset-password" locale={locale}>
      <AuthHeading title={t("title")} lead={t("lead")} />
      <ResetPassword />
    </AuthShell>
  )
}
