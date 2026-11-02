"use client"

import { CalendarDays, Play, Search } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { Logo } from "@/components/brand/logo"
import { ArrowNext } from "@/components/icons/directional"
import { RouteLine } from "@/components/motion/route-line"
import { EmphasisText } from "@/components/motion/word-reveal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Progress } from "@/components/ui/progress"
import { Switch } from "@/components/ui/switch"
import type { ResolvedMode } from "@/config/theme"
import { formatDate, formatNumber } from "@/lib/i18n/format"
import type { Locale } from "@/lib/i18n/locales"

import { Block, LocaleScope, Ltr, Section, ThemeScope } from "./primitives"

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-dashed py-2 last:border-0">
      <dt className="type-body-sm text-muted-foreground">{label}</dt>
      <dd className="m-0 text-sm font-medium">{children}</dd>
    </div>
  )
}

/** A slice of a real screen: everything that has to flip does, and everything that must not, doesn't. */
function Composition() {
  const t = useTranslations("designSystem.direction.panel")
  const locale = useLocale() as Locale
  const departure = new Date(2026, 11, 18)
  const price =
    locale === "fa" ? `${formatNumber(locale, 192_800_000)} ${t("toman")}` : `$${formatNumber(locale, 2480)}`
  return (
    <div className="grid gap-5">
      <div className="flex items-center justify-between gap-3">
        <Logo locale={locale} size={1.5} />
        <Badge variant="success">{t("confirmed")}</Badge>
      </div>
      <p className="type-h2">
        <EmphasisText text={t("title")} />
      </p>
      <RouteLine d="M16 66C90 12 220 8 384 54" viewBox="0 0 400 80" className="h-14 w-full text-primary-text" />
      <dl className="m-0">
        <Row label={t("ref")}>
          <Ltr className="font-mono">{"TRV-7K2QXM"}</Ltr>
        </Row>
        <Row label={t("card")}>
          <Ltr className="font-mono">{"4242 •••• •••• 1881"}</Ltr>
        </Row>
        <Row label={t("phone")}>
          <Ltr className="font-mono">{"+1 555 0142"}</Ltr>
        </Row>
        <Row label={t("departure")}>{formatDate(locale, departure, { dateStyle: "long" })}</Row>
        <Row label={t("total")}>
          <span className="tabular-nums">{price}</span>
        </Row>
      </dl>
      <InputGroup>
        <InputGroupAddon>
          <Search />
        </InputGroupAddon>
        <InputGroupInput aria-label={t("search")} placeholder={t("searchPlaceholder")} />
      </InputGroup>
      <div className="grid gap-1.5">
        <label className="type-body-sm" htmlFor={`phone-${locale}-${t("ref")}`}>
          {t("phone")}
        </label>
        <Input
          id={`phone-${locale}-${t("ref")}`}
          dir="ltr"
          inputMode="tel"
          defaultValue="+1 555 0142"
          className="ltr-field font-mono"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <label className="flex items-center gap-2.5">
          <Switch defaultChecked aria-label={t("alerts")} />
          <span className="type-body-sm">{t("alerts")}</span>
        </label>
        <label className="flex items-center gap-2.5">
          <Checkbox defaultChecked aria-label={t("insurance")} />
          <span className="type-body-sm">{t("insurance")}</span>
        </label>
      </div>
      <div className="grid gap-1.5">
        <div className="flex justify-between">
          <span className="type-caption text-muted-foreground">{t("paid")}</span>
          <span className="type-caption tabular-nums">{formatNumber(locale, 0.62, { style: "percent" })}</span>
        </div>
        <Progress value={62} aria-label={t("paid")} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button>
          {t("continue")}
          <ArrowNext data-icon="inline-end" />
        </Button>
        <Button variant="outline" size="icon" aria-label={t("watch")}>
          <Play />
        </Button>
        <Button variant="ghost" size="icon" aria-label={t("calendar")}>
          <CalendarDays />
        </Button>
      </div>
    </div>
  )
}

const PANELS: { mode: ResolvedMode; locale: Locale }[] = [
  { mode: "light", locale: "en" },
  { mode: "dark", locale: "en" },
  { mode: "light", locale: "fa" },
  { mode: "dark", locale: "fa" },
]

export function SectionDirection() {
  const t = useTranslations("designSystem.direction")
  const sections = useTranslations("designSystem.sections")
  return (
    <Section id="direction" index={11} title={sections("direction")} lede={t("lede")}>
      <ul className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {PANELS.map(({ mode, locale }) => (
          <li key={`${mode}-${locale}`} className="grid min-w-0 gap-2">
            <p className="type-caption text-muted-foreground">{t(`labels.${mode}-${locale}`)}</p>
            <ThemeScope mode={mode} className="overflow-hidden rounded-card border p-5 sm:p-6">
              <LocaleScope locale={locale}>
                <Composition />
              </LocaleScope>
            </ThemeScope>
          </li>
        ))}
      </ul>
      <Block title={t("rulesTitle")}>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {(["flip", "stay", "islands"] as const).map((rule) => (
            <li key={rule} className="grid content-start gap-1 rounded-xl border bg-card p-5">
              <p className="type-h5">{t(`rules.${rule}Title`)}</p>
              <p className="type-body-sm text-muted-foreground">{t(`rules.${rule}Body`)}</p>
            </li>
          ))}
        </ul>
      </Block>
    </Section>
  )
}
