import type { Metadata } from "next"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { FailureGate } from "@/components/site/failure-gate"
import { LazyIntl } from "@/components/site/lazy"
import { PageHead } from "@/components/site/page-head"
import { TrackPage } from "@/components/site/track/track-page"
import type { Locale } from "@/lib/i18n/locales"
import { pageMeta } from "@/lib/seo/page-meta"

import "@/styles/sections.css"
import "@/styles/discover.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/track-booking">): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: "track.meta" })
  return pageMeta({ locale, path: "/track-booking", title: t("title"), description: t("description"), noindex: true })
}

/** Static and `noindex`: nothing about a booking is on the server's page, or in its URL. */
export default async function TrackRoute({ params }: PageProps<"/[locale]/track-booking">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const [messages, t] = await Promise.all([getMessages(), getTranslations("track")])
  return (
    <LazyIntl messages={{ track: { ui: messages.track.ui } }}>
      <FailureGate href="/" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
        <div className="track-route">
          <PageHead title={t("heading")} lead={t("lead")} size="lg" />
          <div className="container-marketing mt-6 pb-16">
            <TrackPage />
          </div>
        </div>
      </FailureGate>
    </LazyIntl>
  )
}
