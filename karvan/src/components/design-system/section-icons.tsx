"use client"

import { Download, Pause, Play, Search, Volume2 } from "lucide-react"
import { useTranslations } from "next-intl"

import { ArrowNext, ArrowPrev, ChevronNext, ChevronPrev } from "@/components/icons/directional"
import { BRAND_MARKS, BrandMark } from "@/components/icons/marks"
import { TRAVEL_ICONS, TravelIcon } from "@/components/icons/travel"

import { Block, Section } from "./primitives"

const FLAGS = ["ir", "tr", "jp", "ma", "pe", "is", "it", "ae"] as const

export function SectionIcons() {
  const t = useTranslations("designSystem.icons")
  const sections = useTranslations("designSystem.sections")
  return (
    <Section id="icons" index={10} title={sections("icons")} lede={t("lede")}>
      <Block title={t("travelTitle")} note={t("travelNote")}>
        <ul className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border xs:grid-cols-4 sm:grid-cols-6 xl:grid-cols-8">
          {TRAVEL_ICONS.map((name) => (
            <li key={name} className="grid justify-items-center gap-2 bg-card px-2 py-5 text-center">
              <TravelIcon name={name} className="size-10 text-primary-text" />
              <span className="type-caption text-muted-foreground">{t(`names.${name}`)}</span>
            </li>
          ))}
        </ul>
      </Block>
      <div className="grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-2">
        <Block title={t("mirrorTitle")} note={t("mirrorNote")}>
          <div className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-5">
            <ChevronPrev aria-hidden="true" />
            <ChevronNext aria-hidden="true" />
            <ArrowPrev aria-hidden="true" />
            <ArrowNext aria-hidden="true" />
            <span className="type-caption text-muted-foreground">{t("mirrored")}</span>
          </div>
        </Block>
        <Block title={t("stayTitle")} note={t("stayNote")}>
          <div className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-5">
            <Play aria-hidden="true" />
            <Pause aria-hidden="true" />
            <Volume2 aria-hidden="true" />
            <Search aria-hidden="true" />
            <Download aria-hidden="true" />
            <span className="type-caption text-muted-foreground">{t("unmirrored")}</span>
          </div>
        </Block>
      </div>
      <div className="grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-2">
        <Block title={t("marksTitle")} note={t("marksNote")}>
          <ul className="flex flex-wrap gap-4 rounded-xl border bg-card p-5">
            {BRAND_MARKS.map((name) => (
              <li key={name}>
                <BrandMark name={name} title className="size-6 text-foreground" />
              </li>
            ))}
          </ul>
        </Block>
        <Block title={t("flagsTitle")} note={t("flagsNote")}>
          <ul className="flex flex-wrap gap-3 rounded-xl border bg-card p-5">
            {FLAGS.map((code) => (
              <li key={code}>
                <span
                  className={`fi fi-${code} block! h-6! w-8! rounded-[3px] shadow-xs`}
                  role="img"
                  aria-label={t(`flags.${code}`)}
                />
              </li>
            ))}
          </ul>
        </Block>
      </div>
    </Section>
  )
}
