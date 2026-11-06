import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { AuthHeading, AuthShell } from "@/components/auth/auth-shell"
import { RegisterForm } from "@/components/auth/register-form"
import { authMetadata } from "@/lib/auth/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/register">): Promise<Metadata> {
  return authMetadata((await params).locale as Locale, "register")
}

export default async function RegisterPage({ params }: PageProps<"/[locale]/register">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations("auth.register")
  return (
    <AuthShell page="register" locale={locale}>
      <AuthHeading title={t("title")} lead={t("lead")} />
      <RegisterForm />
    </AuthShell>
  )
}
