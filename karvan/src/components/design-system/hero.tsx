"use client"

import { useLocale, useTranslations } from "next-intl"

import { Stamp } from "@/components/brand/stamp"
import { Ticket } from "@/components/brand/ticket"
import { CountUp } from "@/components/motion/count-up"
import { RouteLine } from "@/components/motion/route-line"
import { WordReveal } from "@/components/motion/word-reveal"
import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"

import report from "./contrast-report.json"
import { Ltr } from "./primitives"

const STATS = [
  { key: "presets", value: report.themes / 2 },
  { key: "tokens", value: report.tokens },
  { key: "pairs", value: report.pairs },
  { key: "components", value: report.components },
] as const

const ARC = "M20 196C180 40 420 16 780 110"

export function Hero() {
  const t = useTranslations("designSystem.hero")
  const locale = useLocale() as Locale
  return (
    <div id="top" className="band-night grain topo overflow-hidden">
      <div className="relative z-2 container-marketing grid grid-cols-1 items-end gap-x-12 gap-y-10 py-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:py-24">
        <RouteLine
          d={ARC}
          loop
          className="pointer-events-none absolute inset-x-0 top-6 -z-1 h-56 w-full text-night-muted/60 lg:h-72"
        />
        <div className="grid gap-6">
          <p className="type-overline text-night-primary">{t("overline")}</p>
          <h1 className="type-display-2xl">
            <WordReveal text={t("title")} />
          </h1>
          <p className="max-w-xl type-body-lg text-night-muted">{t("lede")}</p>
          <dl className="mt-2 grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4">
            {STATS.map(({ key, value }) => (
              <div key={key} className="grid gap-0.5">
                <dd className="m-0 type-h1">
                  <CountUp to={value} />
                </dd>
                <dt className="type-caption text-night-muted">{t(`stats.${key}`)}</dt>
              </div>
            ))}
          </dl>
        </div>
        <div className="grid gap-6">
          <div className="flex items-end justify-end gap-4 max-sm:justify-start">
            <Stamp ring={t("stampRing")} label={t("stampLabel")} tone="accent" rotate={-6} className="text-accent" />
            <Stamp
              shape="rect"
              ring={t("stampRectRing")}
              label={t("stampRectLabel")}
              tone="primary"
              rotate={5}
              className="text-night-primary"
            />
          </div>
          <div className="text-foreground">
            <Ticket
              surface="card"
              cut="66%"
              stub={
                <div className="grid h-full content-between gap-2">
                  <p className="type-caption opacity-70">{t("ticket.gate")}</p>
                  <Ltr className="font-mono text-2xl font-medium">{"A7"}</Ltr>
                  <Ltr className="font-mono text-xs opacity-70">{"TRV-7K2QXM"}</Ltr>
                </div>
              }
            >
              <div className="grid gap-3">
                <p className="type-overline text-primary-text">{siteConfig.name[locale]}</p>
                <p className="type-h3">{t("ticket.route")}</p>
                <p className="type-body-sm text-muted-foreground">{t("ticket.detail")}</p>
              </div>
            </Ticket>
          </div>
        </div>
      </div>
    </div>
  )
}
