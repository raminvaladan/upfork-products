import { CalendarClock, Plane, Users, Wallet } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { TravelIcon } from "@/components/icons/travel"
import { ArrowNext } from "@/components/icons/directional"
import { KarvanImage } from "@/components/media/karvan-image"
import { EmphasisText } from "@/components/motion/emphasis"
import { IntentLink } from "@/components/site/intent-link"
import { Money } from "@/components/site/money"
import { STYLE_ICONS } from "@/components/site/style-icons"
import { formatDay, formatNumber, formatPercent } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { HomeData } from "@/lib/site/home-data.server"
import type { ShellStyle } from "@/lib/site/shell-data"
import { toursHref } from "@/lib/site/tour-links"
import { cn } from "@/lib/utils"

import { DealEnds } from "./deal-ends"

/** A section's heading. `align` and the link's place change from section to section, because a page of identical headings reads as a template. */
export function SectionHeading({ overline, title, subtitle, id, action, align = "start", className }: { overline?: string; title: string; subtitle?: string; id: string; action?: React.ReactNode; align?: "start" | "center"; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-8 gap-y-4", align === "center" && "flex-col items-center text-center", className)}>
      <div className={cn("flex max-w-3xl min-w-0 flex-col gap-2.5", align === "center" && "items-center")}>
        {overline ? <p className="type-overline text-primary-text">{overline}</p> : null}
        <h2 id={id} className="type-display-lg">
          <EmphasisText text={title} />
        </h2>
        {subtitle ? <p className="type-body-lg max-w-2xl text-muted-foreground">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  )
}

/** §8.1 row 2. Chips, not cards: the first thing under the hero, half over its fade, so the photograph hands over to the page without a line. */
export function DiscoveryStrip({ data, styles }: { data: HomeData["discovery"]; styles: ShellStyle[] }) {
  const t = useTranslations("home.discovery")
  const locale = useLocale() as Locale
  const count = (value: number) => formatNumber(locale, value)
  const smart = [
    { id: "under1000", href: toursHref({ maxPrice: 1000 }), icon: <Wallet aria-hidden="true" className="size-[1.125rem] text-accent-text" />, label: <>{t.rich("under", { price: () => <Money cents={100_000} compact /> })}</>, count: data.under1000 },
    { id: "lastMinute", href: "/deals?kind=last-minute", icon: <CalendarClock aria-hidden="true" className="size-[1.125rem] text-accent-text" />, label: t("lastMinute"), count: data.lastMinute },
    { id: "smallGroup", href: toursHref({ group: "small_group" }), icon: <Users aria-hidden="true" className="size-[1.125rem] text-accent-text" />, label: t("smallGroups"), count: data.smallGroup },
    { id: "visaFree", href: "/help/documents/visas-and-entry-rules", icon: <Plane aria-hidden="true" className="size-[1.125rem] text-accent-text" />, label: t("visa"), count: null },
  ]
  return (
    <section id="home-discover" aria-label={t("label")} className="relative z-1 -mt-10 scroll-mt-24 sm:-mt-14">
      <ul tabIndex={0} aria-label={t("label")} className="rail rail-chips">
        {smart.map((chip) => (
          <li key={chip.id} className="snap-start">
            <IntentLink href={chip.href} className="discovery-chip">
              {chip.icon}
              <span className="whitespace-nowrap">{chip.label}</span>
              {chip.count !== null ? <span className="text-xs text-muted-foreground">{count(chip.count)}</span> : null}
            </IntentLink>
          </li>
        ))}
        {styles.map((style) => (
          <li key={style.slug} className="snap-start">
            <IntentLink href={`/travel-styles/${style.slug}`} className="discovery-chip">
              <TravelIcon name={STYLE_ICONS[style.slug]} className="size-[1.125rem] text-primary-text" />
              <span className="whitespace-nowrap">{style.name}</span>
              <span className="text-xs text-muted-foreground">{count(style.tours)}</span>
            </IntentLink>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** §8.1 row 3. One large and three small, each a whole link with a real discount, real price and real end, and a button in the same corner. */
export function DealsBento({ tiles, today }: { tiles: HomeData["dealTiles"]; today: string }) {
  const t = useTranslations("home.deals")
  const locale = useLocale() as Locale
  return (
    <section aria-labelledby="home-deals" className="container-marketing pt-16 pb-10 sm:pt-24 sm:pb-16">
      <SectionHeading
        id="home-deals"
        overline={t("overline")}
        title={t("title")}
        className="rise"
        action={
          <IntentLink href="/deals" className="link-arrow">
            {t("all")}
            <ArrowNext aria-hidden="true" className="size-4" />
          </IntentLink>
        }
      />
      <ul className="deals-bento mt-8 sm:mt-10">
        {tiles.map((tile, index) => (
          <li key={tile.id} data-deal-tile={tile.id} className={cn("rise", index === 0 && "deals-bento-large")}>
            <IntentLink href={tile.href} className="deal-tile group/tile">
              <KarvanImage id={tile.photoId} alt="" sizes={index === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"} ratio="fill" className="deal-tile-photo absolute! inset-0 -z-1" />
              <span aria-hidden="true" className="deal-tile-scrim -z-1" />
              <DiscountSeal amount={formatPercent(locale, tile.discount / 100)} label={t("save")} large={index === 0} />
              <DealEnds on={tile.endsOn} today={today} countdown={index === 0} className="deal-tile-ends" />
              <span className="mt-auto flex min-w-0 flex-col gap-1.5">
                <span className={cn("block", index === 0 ? "type-display-lg" : "type-h3")}>{t(tile.id, { year: formatDay(locale, tile.endsOn, "year") })}</span>
                {index === 0 ? <span className="type-body-md max-w-md text-night-foreground/90 max-sm:hidden">{t(`${tile.id}Body` as "earlyBirdBody")}</span> : null}
                <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 pt-1">
                  <span className="flex flex-col">
                    <span className="text-xs text-night-muted">{t("tours", { count: tile.count })}</span>
                    <span className="text-lg leading-tight font-semibold">{t.rich("from", { price: () => <Money cents={tile.from} compact="toman" /> })}</span>
                  </span>
                  <span className="deal-tile-cta">
                    {t("cta")}
                    <ArrowNext aria-hidden="true" className="size-4" />
                  </span>
                </span>
              </span>
            </IntentLink>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** A stamped seal, drawn: a stamp's ink mask would eat the small text, and it has to read on any photograph. The edge is scalloped like a stamp and its tilt stays in RTL. */
function DiscountSeal({ amount, label, large }: { amount: string; label: string; large: boolean }) {
  const points = 28
  const outer = 49
  const inner = 45.5
  let path = ""
  for (let index = 0; index <= points * 2; index++) {
    const angle = (index / (points * 2)) * Math.PI * 2
    const radius = index % 2 === 0 ? outer : inner
    path += `${index === 0 ? "M" : "L"}${(50 + Math.cos(angle) * radius).toFixed(1)} ${(50 + Math.sin(angle) * radius).toFixed(1)}`
  }
  return (
    <span className={cn("deal-seal", large ? "size-24 sm:size-28" : "size-[4.75rem]")}>
      <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 size-full">
        <path d={`${path}Z`} fill="currentColor" className="text-highlight" />
        <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="1.5 3" strokeLinecap="round" className="text-highlight-foreground/60" />
      </svg>
      <span className="relative flex flex-col items-center leading-none text-highlight-foreground">
        <span className="text-[0.625rem] font-medium">{label}</span>
        <span className={cn("font-semibold", large ? "text-2xl sm:text-3xl" : "text-xl")}>{amount}</span>
      </span>
    </span>
  )
}
