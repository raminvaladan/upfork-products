import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { Logo } from "@/components/brand/logo"
import { Illustration } from "@/components/media/illustrations"
import { IntentLink } from "@/components/site/intent-link"
import { MaintenanceCountdown, NotifyForm } from "@/components/system/status-pages"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/maintenance">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "system.meta" })
  return { title: t("maintenance"), robots: { index: false, follow: false } }
}

/** §8.17's maintenance page: what's happening, when it ends, and a way to hear when it has. No photograph: it loads nothing it can't promise. */
export default async function MaintenancePage({ params }: PageProps<"/[locale]/maintenance">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations("system.maintenance")
  return (
    <main id="main-content" tabIndex={-1} className="system-calm girih outline-none" data-system-page="maintenance">
      <div className="system-calm-inner">
        <IntentLink href="/" className="self-start" aria-label={t("home")}>
          <Logo locale={locale} size={1.75} />
        </IntentLink>
        <div className="system-split">
          <Illustration name="compass" className="system-art" />
          <div className="system-calm-body">
            <p className="system-overline">{t("overline")}</p>
            <h1 className="type-h1">{t("title")}</h1>
            <p className="type-body-lg max-w-prose text-muted-foreground">{t("body")}</p>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">{t("backIn")}</p>
              <MaintenanceCountdown label={t("backIn")} ended={t("ended")} />
            </div>
            <NotifyForm />
            <p className="text-sm text-muted-foreground">{t("urgent")}</p>
          </div>
        </div>
      </div>
    </main>
  )
}
