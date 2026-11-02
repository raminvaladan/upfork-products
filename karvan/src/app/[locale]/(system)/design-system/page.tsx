import type { Metadata } from "next"
import { NextIntlClientProvider } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { DesignSystemPage } from "@/components/design-system/design-system-page"
import { LOCALES, type Locale } from "@/lib/i18n/locales"
import { pickMessages } from "@/lib/i18n/messages"
import { getPathname } from "@/lib/i18n/navigation"

import "flag-icons/css/flag-icons.min.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/design-system">): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as Locale, namespace: "designSystem.meta" })
  return {
    title: t("title"),
    description: t("description"),
    robots: { index: false, follow: false },
    alternates: {
      canonical: getPathname({ href: "/design-system", locale: locale as Locale }),
      languages: Object.fromEntries(LOCALES.map((id) => [id, getPathname({ href: "/design-system", locale: id })])),
    },
  }
}

export default async function Page({ params }: PageProps<"/[locale]/design-system">) {
  const { locale } = await params
  setRequestLocale(locale as Locale)
  const [en, fa] = await Promise.all(LOCALES.map((id) => pickMessages(["common", "designSystem"], id)))
  const messages = { en, fa }
  return (
    <NextIntlClientProvider messages={messages[locale as Locale]}>
      <DesignSystemPage messages={messages} />
    </NextIntlClientProvider>
  )
}
