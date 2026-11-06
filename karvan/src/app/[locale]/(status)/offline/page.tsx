import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { Logo } from "@/components/brand/logo"
import { Illustration } from "@/components/media/illustrations"
import { IntentLink } from "@/components/site/intent-link"
import { OfflineStatus } from "@/components/system/status-pages"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/offline">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "system.meta" })
  return { title: t("offline"), robots: { index: false, follow: false } }
}

/** §8.17's offline page: the lighthouse is drawn in code, so it needs no network, and the words say what this site can and can't do offline. */
export default async function OfflinePage({ params }: PageProps<"/[locale]/offline">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations("system.offline")
  return (
    <main id="main-content" tabIndex={-1} className="system-calm girih outline-none" data-system-page="offline">
      <div className="system-calm-inner">
        <IntentLink href="/" className="self-start" aria-label={t("home")}>
          <Logo locale={locale} size={1.75} />
        </IntentLink>
        <div className="system-split">
          <Illustration name="lighthouse" className="system-art" />
          <div className="system-calm-body">
            <p className="system-overline">{t("overline")}</p>
            <h1 className="type-h1">{t("title")}</h1>
            <p className="type-body-lg max-w-prose text-muted-foreground">{t("body")}</p>
            <OfflineStatus />
          </div>
        </div>
      </div>
    </main>
  )
}
