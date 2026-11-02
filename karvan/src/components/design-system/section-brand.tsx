"use client"

import { useLocale, useTranslations } from "next-intl"

import { Logo, LogoMark, TileMark } from "@/components/brand/logo"
import { Stamp } from "@/components/brand/stamp"
import { Ticket } from "@/components/brand/ticket"
import { RouteLine } from "@/components/motion/route-line"
import type { Locale } from "@/lib/i18n/locales"

import { Block, Ltr, Section, Specimen } from "./primitives"

const MARK_SIZES = [16, 24, 32, 48, 64, 96] as const

export function SectionBrand() {
  const t = useTranslations("designSystem.brand")
  const sections = useTranslations("designSystem.sections")
  const locale = useLocale() as Locale
  return (
    <Section id="brand" index={1} title={sections("brand")} lede={t("lede")}>
      <Block title={t("logoTitle")} note={t("logoNote")}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Specimen label={t("variants.full")} className="min-h-40">
            <Logo variant="full" locale={locale} size={2.75} />
          </Specimen>
          <Specimen label={t("variants.mark")} className="min-h-40">
            <Logo variant="mark" locale={locale} size={4} />
          </Specimen>
          <Specimen label={t("variants.mono")} className="min-h-40">
            <Logo variant="mono" locale={locale} size={2.75} />
          </Specimen>
          <Specimen label={t("variants.inverted")} bare className="band-night min-h-40">
            <Logo variant="inverted" locale={locale} size={2.75} />
          </Specimen>
        </div>
      </Block>

      <Block title={t("sizesTitle")} note={t("sizesNote")}>
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4 rounded-xl border bg-card p-6">
          {MARK_SIZES.map((size) => (
            <div key={size} className="grid justify-items-center gap-2">
              <LogoMark optical={size < 24} style={{ width: size, height: size }} />
              <Ltr className="font-mono text-xs text-muted-foreground">{size}</Ltr>
            </div>
          ))}
          <div className="grid justify-items-center gap-2 sm:ms-auto">
            <TileMark className="size-16" />
            <span className="type-caption text-muted-foreground">{t("appIcon")}</span>
          </div>
          <div className="grid justify-items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- the shipped favicon itself, at its real size */}
            <img src="/icons/icon-192.png" alt={t("favicon")} width={32} height={32} className="size-8 rounded-md" />
            <span className="type-caption text-muted-foreground">{t("favicon")}</span>
          </div>
        </div>
      </Block>

      <div className="grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-2">
        <Block title={t("routeTitle")} note={t("routeNote")}>
          <div className="grid h-56 place-items-center overflow-hidden rounded-xl border bg-card px-4 text-primary-text">
            <RouteLine d="M20 190C160 60 340 30 620 150" viewBox="0 0 640 220" className="h-44 w-full" />
          </div>
        </Block>
        <Block title={t("stampTitle")} note={t("stampNote")}>
          <div className="flex h-56 flex-wrap items-center justify-center gap-5 overflow-hidden rounded-xl border bg-card p-4">
            <Stamp ring={t("stamps.ring")} label={t("stamps.isfahan")} rotate={-6} />
            <Stamp
              shape="rect"
              ring={t("stamps.statusRing")}
              label={t("stamps.bestSeller")}
              tone="highlight"
              rotate={4}
            />
            <Stamp
              shape="rect"
              ring={t("stamps.newRing")}
              label={t("stamps.new")}
              tone="lapis"
              rotate={-3}
              className="max-sm:hidden"
            />
          </div>
        </Block>
      </div>

      <Block title={t("ticketTitle")} note={t("ticketNote")}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Ticket
            surface="card"
            stub={
              <div className="grid h-full content-center justify-items-center gap-1 text-center">
                <p className="type-h2">{t("ticket.off")}</p>
                <Ltr className="font-mono text-xs text-muted-foreground">{"SILK-15"}</Ltr>
              </div>
            }
          >
            <p className="type-overline text-primary-text">{t("ticket.couponLabel")}</p>
            <p className="mt-2 type-h3">{t("ticket.couponTitle")}</p>
            <p className="mt-1 type-body-sm text-muted-foreground">{t("ticket.couponBody")}</p>
          </Ticket>
          <Ticket
            surface="night"
            stub={
              <div className="grid h-full content-center justify-items-center gap-1 text-center">
                <p className="type-caption text-night-muted">{t("ticket.seat")}</p>
                <Ltr className="font-mono text-2xl font-medium">{"12F"}</Ltr>
              </div>
            }
          >
            <p className="type-overline text-night-primary">{t("ticket.passLabel")}</p>
            <p className="mt-2 type-h3">{t("ticket.passTitle")}</p>
            <p className="mt-1 type-body-sm text-night-muted">{t("ticket.passBody")}</p>
          </Ticket>
        </div>
      </Block>

      <Block title={t("voiceTitle")} note={t("voiceNote")}>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {(["warm", "specific", "short"] as const).map((rule) => (
            <li key={rule} className="grid gap-1 rounded-xl border bg-card p-5">
              <p className="type-h5">{t(`voice.${rule}Title`)}</p>
              <p className="type-body-sm text-muted-foreground">{t(`voice.${rule}Body`)}</p>
            </li>
          ))}
        </ul>
      </Block>
    </Section>
  )
}
