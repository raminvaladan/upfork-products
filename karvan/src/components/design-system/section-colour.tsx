"use client"

import { Check } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { withViewTransition } from "@/components/motion/view-transition"
import { Button } from "@/components/ui/button"
import { PRESET_IDS, type PresetId, type ResolvedMode } from "@/config/theme"
import { formatNumber } from "@/lib/i18n/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"
import { useThemeStore } from "@/stores/theme"

import report from "./contrast-report.json"
import { Block, Ltr, Section, ThemeScope, useContrast, useTheme } from "./primitives"

type Swatch = { token: string; on?: string; min?: number }

const GROUPS: { key: "surfaces" | "brand" | "status" | "night" | "charts" | "illustration"; swatches: Swatch[] }[] = [
  {
    key: "surfaces",
    swatches: [
      { token: "background", on: "foreground", min: 4.5 },
      { token: "card", on: "card-foreground", min: 4.5 },
      { token: "muted", on: "muted-foreground", min: 4.5 },
      { token: "popover", on: "popover-foreground", min: 4.5 },
      { token: "border" },
      { token: "input-strong" },
    ],
  },
  {
    key: "brand",
    swatches: [
      { token: "primary", on: "primary-foreground", min: 4.5 },
      { token: "primary-soft", on: "primary-soft-foreground", min: 4.5 },
      { token: "accent", on: "accent-foreground", min: 4.5 },
      { token: "accent-soft", on: "accent-text", min: 4.5 },
      { token: "highlight", on: "highlight-foreground", min: 4.5 },
      { token: "highlight-soft", on: "highlight-text", min: 4.5 },
      { token: "lapis", on: "lapis-foreground", min: 4.5 },
      { token: "lapis-soft", on: "lapis-text", min: 4.5 },
    ],
  },
  {
    key: "status",
    swatches: [
      { token: "success", on: "success-foreground", min: 4.5 },
      { token: "success-soft", on: "success-text", min: 4.5 },
      { token: "warning", on: "warning-foreground", min: 4.5 },
      { token: "warning-soft", on: "warning-text", min: 4.5 },
      { token: "destructive", on: "destructive-foreground", min: 4.5 },
      { token: "destructive-soft", on: "destructive-text", min: 4.5 },
      { token: "info", on: "info-foreground", min: 4.5 },
      { token: "info-soft", on: "info-text", min: 4.5 },
    ],
  },
  {
    key: "night",
    swatches: [
      { token: "night", on: "night-foreground", min: 4.5 },
      { token: "night-card", on: "night-muted", min: 4.5 },
      { token: "night-border" },
      { token: "ring" },
    ],
  },
  {
    key: "charts",
    swatches: [
      { token: "chart-1" },
      { token: "chart-2" },
      { token: "chart-3" },
      { token: "chart-4" },
      { token: "chart-5" },
      { token: "chart-6" },
    ],
  },
  {
    key: "illustration",
    swatches: [
      { token: "map-marker", on: "map-marker-foreground", min: 4.5 },
      { token: "map-route" },
      { token: "illus-sky" },
      { token: "illus-sun" },
      { token: "illus-far" },
      { token: "illus-mid" },
      { token: "illus-near" },
    ],
  },
]

function SwatchTile({ token, on, min }: Swatch) {
  const t = useTranslations("designSystem.colour")
  const ratio = useContrast(on ?? "foreground", token)
  return (
    <li className="grid gap-2">
      <div
        style={{ backgroundColor: `var(--${token})`, color: on ? `var(--${on})` : undefined }}
        className="flex h-20 items-end justify-between rounded-xl border border-foreground/8 p-2.5"
      >
        {on ? <span className="font-display text-2xl leading-none">{t("sample")}</span> : <span />}
        {on && ratio ? <Ltr className="font-mono text-[0.6875rem] tabular-nums">{ratio.toFixed(1)}</Ltr> : null}
      </div>
      <div className="grid min-w-0">
        <Ltr className="truncate font-mono text-xs">{token}</Ltr>
        {on ? (
          <span
            className={cn(
              "flex items-center gap-1 type-caption",
              ratio && min && ratio >= min ? "text-success-text" : "text-muted-foreground",
            )}
          >
            {ratio && min && ratio >= min ? <Check className="size-3" /> : null}
            {t("aa")}
          </span>
        ) : (
          <span className="type-caption text-muted-foreground">{t("noText")}</span>
        )}
      </div>
    </li>
  )
}

function PresetHalf({ id, mode }: { id: PresetId; mode: ResolvedMode }) {
  const presets = useTranslations("designSystem.presets")
  const t = useTranslations("designSystem.colour")
  return (
    <ThemeScope mode={mode} preset={id} className="grid gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="type-caption text-muted-foreground">{t(`modes.${mode}`)}</span>
        <span className="flex gap-1" aria-hidden="true">
          <span className="size-3 rounded-full bg-primary" />
          <span className="size-3 rounded-full bg-accent" />
          <span className="size-3 rounded-full bg-highlight" />
        </span>
      </div>
      <p className="font-display text-xl leading-tight">{presets(`${id}.name`)}</p>
      <div className="flex items-end gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5, 6].map((index) => (
          <span
            key={index}
            className="w-full rounded-t-[3px]"
            style={{ backgroundColor: `var(--chart-${index})`, height: 10 + ((index * 7) % 24) }}
          />
        ))}
      </div>
      <span className="rounded-md bg-primary px-3 py-1.5 text-center text-xs font-medium text-primary-foreground">
        {t("presetAction")}
      </span>
    </ThemeScope>
  )
}

function PresetCard({ id }: { id: PresetId }) {
  const t = useTranslations("designSystem.colour")
  const presets = useTranslations("designSystem.presets")
  const { preset } = useTheme()
  const setPreset = useThemeStore((state) => state.setPreset)
  const active = preset === id
  return (
    <li
      className={cn(
        "flex flex-col overflow-hidden rounded-card border bg-card shadow-xs",
        active && "border-primary ring-1 ring-primary",
      )}
    >
      <div className="grid grid-cols-2 divide-x divide-border rtl:divide-x-reverse">
        <PresetHalf id={id} mode="light" />
        <PresetHalf id={id} mode="dark" />
      </div>
      <div className="flex flex-1 flex-col justify-between gap-3 border-t p-4">
        <p className="type-body-sm text-muted-foreground">{presets(`${id}.mood`)}</p>
        <Button
          variant={active ? "secondary" : "outline"}
          size="sm"
          aria-pressed={active}
          onClick={() => withViewTransition(() => setPreset(id))}
        >
          {active ? <Check data-icon="inline-start" /> : null}
          {active ? t("presetActive") : t("presetApply", { name: presets(`${id}.name`) })}
        </Button>
      </div>
    </li>
  )
}

export function SectionColour() {
  const locale = useLocale() as Locale
  const t = useTranslations("designSystem.colour")
  const sections = useTranslations("designSystem.sections")
  return (
    <Section id="colour" index={2} title={sections("colour")} lede={t("lede")}>
      <Block title={t("presetsTitle")} note={t("presetsNote")}>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {PRESET_IDS.map((id) => (
            <PresetCard key={id} id={id} />
          ))}
        </ul>
      </Block>
      {GROUPS.map(({ key, swatches }) => (
        <Block key={key} title={t(`groups.${key}`)}>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
            {swatches.map((swatch) => (
              <SwatchTile key={swatch.token} {...swatch} />
            ))}
          </ul>
        </Block>
      ))}
      <Block title={t("measuredTitle")} note={t("measuredNote")}>
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {(
            [
              ["themes", report.themes],
              ["pairs", report.pairs],
              ["failures", report.failures],
              ["floor", report.lowestText],
            ] as const
          ).map(([key, value]) => (
            <div key={key} className="grid gap-0.5 rounded-xl border bg-card p-5">
              <dd className="m-0 type-h2 tabular-nums">
                {formatNumber(locale, value, key === "floor" ? { minimumFractionDigits: 2 } : undefined)}
              </dd>
              <dt className="type-caption text-muted-foreground">{t(`measured.${key}`)}</dt>
            </div>
          ))}
        </dl>
      </Block>
    </Section>
  )
}
