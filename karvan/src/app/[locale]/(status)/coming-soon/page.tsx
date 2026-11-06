import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { Logo } from "@/components/brand/logo"
import { KarvanImage } from "@/components/media/karvan-image"
import { Countdown } from "@/components/site/deals/countdown"
import { Newsletter } from "@/components/site/footer/footer-bits"
import { IntentLink } from "@/components/site/intent-link"
import { photoAlt } from "@/lib/api/photos.server"
import { addDays, demoToday, instantOn } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"

/** The demo's launch is three weeks from the book's today, at 09:00 in Istanbul, so the page always counts down to something. */
export const revalidate = 86_400
const LAUNCH_DAYS = 21

export async function generateMetadata({ params }: PageProps<"/[locale]/coming-soon">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "system.meta" })
  return { title: t("comingSoon"), robots: { index: false, follow: false } }
}

/** §8.17's coming soon: a launch countdown and the footer's own newsletter form, on the sailing photograph. */
export default async function ComingSoonPage({ params }: PageProps<"/[locale]/coming-soon">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations("system.comingSoon")
  const launch = process.env.NEXT_PUBLIC_LAUNCH_AT && !Number.isNaN(Date.parse(process.env.NEXT_PUBLIC_LAUNCH_AT)) ? process.env.NEXT_PUBLIC_LAUNCH_AT : instantOn(addDays(demoToday(), LAUNCH_DAYS), 9)
  return (
    <main id="main-content" tabIndex={-1} className="system-hero outline-none" data-system-page="coming-soon">
      <KarvanImage id="system-coming-soon" alt={photoAlt("system-coming-soon", locale)} sizes="100vw" ratio="fill" priority className="absolute! inset-0 photo-dim" />
      <span aria-hidden="true" className="system-hero-scrim" />
      <div className="system-hero-inner container-marketing">
        <IntentLink href="/" className="system-hero-logo" aria-label={t("home")}>
          <Logo variant="inverted" locale={locale} size={1.75} />
        </IntentLink>
        <div className="system-hero-body">
          <p className="system-overline system-overline-night">{t("overline")}</p>
          <h1 className="system-hero-title">{t("title")}</h1>
          <p className="system-hero-lead">{t("lead")}</p>
          <Countdown to={launch} label={t("countdown")} ended={t("ended")} className="system-countdown system-countdown-night" />
          <div className="max-w-md">
            <p className="mb-3 text-sm font-medium">{t("newsletter")}</p>
            <Newsletter />
          </div>
        </div>
      </div>
    </main>
  )
}
