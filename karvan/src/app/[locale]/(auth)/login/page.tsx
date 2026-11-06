import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { AuthHeading, AuthShell } from "@/components/auth/auth-shell"
import { LoginForm } from "@/components/auth/login-form"
import { authMetadata } from "@/lib/auth/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/login">): Promise<Metadata> {
  return authMetadata((await params).locale as Locale, "login")
}

export default async function LoginPage({ params }: PageProps<"/[locale]/login">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations("auth.login")
  return (
    <AuthShell page="login" locale={locale}>
      <AuthHeading title={t("title")} lead={t("lead")} />
      <LoginForm />
    </AuthShell>
  )
}
