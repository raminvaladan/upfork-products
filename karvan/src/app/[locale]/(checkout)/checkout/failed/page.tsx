import type { Metadata } from "next"
import { NextIntlClientProvider } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { FailedPage } from "@/components/site/checkout/failed-page"
import { FailureGate } from "@/components/site/failure-gate"
import type { Locale } from "@/lib/i18n/locales"
import { pickMessages } from "@/lib/i18n/messages"

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout/failed">): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as Locale, namespace: "checkoutFailed.meta" })
  return { title: t("title"), description: t("description"), robots: { index: false, follow: false } }
}

export default async function Page({ params, searchParams }: PageProps<"/[locale]/checkout/failed">) {
  const { locale } = await params
  setRequestLocale(locale as Locale)
  const { reason, method, gift } = await searchParams
  const t = await getTranslations("checkoutFailed.failure")
  return (
    <NextIntlClientProvider messages={await pickMessages(["common", "shell", "checkoutShell", "checkoutFailed"])}>
      <FailureGate href="/help" labels={{ title: t("title"), body: t("body"), retry: t("retry"), link: t("link") }}>
        <FailedPage reason={typeof reason === "string" ? reason : null} method={typeof method === "string" ? method : null} gift={gift === "1"} />
      </FailureGate>
    </NextIntlClientProvider>
  )
}
