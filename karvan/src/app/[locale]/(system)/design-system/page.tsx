import type { Metadata } from "next"
import { NextIntlClientProvider } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { DesignSystemPage } from "@/components/design-system/design-system-page"
import { DS_PHOTOS } from "@/components/design-system/photography-ids"
import { creditsPage, photoCredit, resolvePhotoServer } from "@/lib/api/photos.server"
import { LOCALES, type Locale } from "@/lib/i18n/locales"
import { pickMessages } from "@/lib/i18n/messages"
import { getPathname } from "@/lib/i18n/navigation"

import "flag-icons/css/flag-icons.min.css"
import "@/styles/forms.css"
import "@/styles/admin.css"
import "@/styles/data-table.css"
import "@/styles/kit-forms.css"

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
  // The kit's form section (P7a) uses the checkout's country picker, which reads these three strings.
  const { checkout } = (await pickMessages(["checkout"], locale as Locale)) as unknown as { checkout: { country: Record<string, string> } }
  // Alt texts and credits are server-only (src/lib/api/photos.server.ts): this page hands the client just the strings it shows.
  const ids = Object.values(DS_PHOTOS)
  const credits = creditsPage()
  const creditLine = (id: string) => {
    const credit = photoCredit(id)
    return credit ? `${credit.author.slice(0, 40)} · ${credit.licence}` : ""
  }
  const photography = {
    alts: Object.fromEntries(ids.map((id) => [id, resolvePhotoServer(id).alt])),
    credits: Object.fromEntries(ids.map((id) => [id, creditLine(id)])),
    summary: { photos: credits.photos.length, counts: credits.counts },
  }
  return (
    <NextIntlClientProvider messages={{ ...messages[locale as Locale], checkout: { country: checkout.country } } as never}>
      <DesignSystemPage messages={messages} photography={photography} />
    </NextIntlClientProvider>
  )
}
