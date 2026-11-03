import { CheckCircle2, CreditCard, Headphones, Map as MapIcon, Star } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { TravelIcon } from "@/components/icons/travel"
import { ArrowNext } from "@/components/icons/directional"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { Money } from "@/components/site/money"
import { STYLE_ICONS } from "@/components/site/style-icons"
import { formatDay, formatDays, formatNumber, formatRating } from "@/lib/format"
import { intlTag, type Locale } from "@/lib/i18n/locales"
import type { HomeData } from "@/lib/site/home-data.server"
import type { ShellStyle } from "@/lib/site/shell-data"
import { cn } from "@/lib/utils"

import { CountUpLite } from "./count-up-lite"
import { SectionHeading } from "./home-sections-a"

const WHY_ICONS = ["compass", "pin", "passport", "lantern"] as const

/** §8.1 row 6. An editorial spread: the big photograph runs off the page edge, the figures sit on it like a caption, and the value props read as a list, not a row of cards. */
export function WhyKarvan({ data, photoAlt }: { data: HomeData["why"]; photoAlt: string }) {
  const t = useTranslations("home.why")
  const locale = useLocale() as Locale
  const tag = intlTag(locale)
  const stats = [
    { value: <CountUpLite to={data.travelers} locale={tag} />, label: t("statTravelers") },
    { value: <CountUpLite to={data.rating} locale={tag} fraction={1} />, label: t("statRating", { count: formatNumber(locale, data.reviews) }) },
    { value: <CountUpLite to={data.guides} locale={tag} />, label: t("statGuides") },
    { value: <span dir="ltr">{"24/7"}</span>, label: t("statSupport") },
  ]
  return (
    <section aria-labelledby="home-why" className="why-spread">
      <div className="why-photo rise">
        <KarvanImage id="about-3" alt={photoAlt} sizes="(min-width: 1024px) 56vw, 100vw" ratio="fill" className="absolute! inset-0" />
        <dl className="why-stats glass">
          {stats.map((stat) => (
            <div key={stat.label} className="flex min-w-0 flex-col-reverse justify-end gap-0.5">
              <dt className="text-xs leading-snug text-muted-foreground">{stat.label}</dt>
              <dd className="font-display text-[1.75rem] leading-none font-(--display-weight) tracking-(--display-tracking) sm:text-[2.125rem]">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="why-copy">
        <SectionHeading id="home-why" overline={t("overline")} title={t("title")} subtitle={t("subtitle")} className="rise" />
        <ul className="mt-8 flex flex-col">
          {WHY_ICONS.map((icon, index) => (
            <li key={icon} className="rise flex gap-4 border-t border-border py-5 first:border-t-0 sm:gap-5">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary-soft text-primary-soft-foreground">
                <TravelIcon name={icon} className="size-6" />
              </span>
              <div className="flex min-w-0 flex-col gap-1">
                <h3 className="type-h4">{t(`prop${index + 1}Title` as "prop1Title")}</h3>
                <p className="type-body-sm text-muted-foreground">{t(`prop${index + 1}Body` as "prop1Body")}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/**
 * §8.1 row 7. The whole thing is CSS (home.css): a tall section, a `position: sticky` stage, and a scroll timeline driving the line and the steps. No script means nothing to load, no pin to release and no wheel to trap, and because every
 * frame comes from the scroll position, a fast wheel, an anchor jump or the back button can't leave it blank. Where scroll timelines don't exist the line is drawn and all four steps are lit. A phone gets a vertical line running beside the steps.
 */
export function HowItWorks({ sample }: { sample: HomeData["sample"] }) {
  const t = useTranslations("home.how")
  const locale = useLocale() as Locale
  const steps = [
    { key: "choose", icon: <MapIcon aria-hidden="true" className="size-5" />, art: <ChooseArt sample={sample} /> },
    { key: "customize", icon: <TravelIcon name="suitcase" className="size-5" />, art: <CustomizeArt /> },
    { key: "book", icon: <CreditCard aria-hidden="true" className="size-5" />, art: <BookArt sample={sample} /> },
    { key: "travel", icon: <Headphones aria-hidden="true" className="size-5" />, art: <TravelArt /> },
  ] as const
  return (
    <section aria-labelledby="home-how" className="how">
      <div className="how-stage">
        <div className="container-marketing flex size-full flex-col justify-center gap-8 lg:gap-10">
          <SectionHeading id="home-how" overline={t("overline")} title={t("title")} />
          <div className="how-track">
            <svg aria-hidden="true" viewBox="0 0 1000 60" preserveAspectRatio="none" className="how-line how-line-across mirror-rtl" fill="none">
              <defs>
                <mask id="how-line-mask" maskUnits="userSpaceOnUse">
                  <path d="M16 30 C 150 -10, 250 70, 380 30 S 620 -10, 750 30 S 900 60, 984 30" pathLength={1} stroke="white" strokeWidth="14" strokeLinecap="round" className="how-line-reveal" />
                </mask>
              </defs>
              <path d="M16 30 C 150 -10, 250 70, 380 30 S 620 -10, 750 30 S 900 60, 984 30" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 9" vectorEffect="non-scaling-stroke" mask="url(#how-line-mask)" />
            </svg>
            <ol className="how-steps">
              {steps.map((step, index) => (
                <li key={step.key} data-step={index} className="how-step" style={{ "--step": index } as React.CSSProperties}>
                  <span className="how-step-number">
                    {step.icon}
                    <span className="sr-only">{formatNumber(locale, index + 1)}</span>
                  </span>
                  <div className="how-art" aria-hidden="true">
                    {step.art}
                  </div>
                  <h3 className="type-h4">{t(`${step.key}Title`)}</h3>
                  <p className="type-body-sm text-muted-foreground">{t(`${step.key}Body`)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}

function ChooseArt({ sample }: { sample: HomeData["sample"] }) {
  const locale = useLocale() as Locale
  return (
    <span className="flex items-center gap-2.5 lg:flex-col lg:items-stretch">
      <KarvanImage id={sample.photos[0] as string} alt="" sizes="(min-width: 1024px) 22vw, 56px" ratio="fill" className="size-12 shrink-0 rounded-control lg:h-20 lg:w-full" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[0.8125rem] font-medium">{sample.place}</span>
        <span className="truncate text-xs text-muted-foreground">
          {`${formatDays(locale, sample.days)} · ★ ${formatRating(locale, sample.rating)}`}
        </span>
      </span>
    </span>
  )
}

function CustomizeArt() {
  const t = useTranslations("home.how")
  return (
    <span className="flex flex-wrap gap-1.5">
      {(["optionRoom", "optionDay", "optionAirport"] as const).map((option, index) => (
        <span key={option} className={cn("flex items-center gap-1 rounded-full px-2.5 py-1 text-xs", index === 1 ? "bg-muted text-muted-foreground" : "bg-primary-soft text-primary-soft-foreground")}>
          {index !== 1 ? <CheckCircle2 aria-hidden="true" className="size-3.5" /> : null}
          {t(option)}
        </span>
      ))}
    </span>
  )
}

function BookArt({ sample }: { sample: HomeData["sample"] }) {
  const t = useTranslations("home.how")
  return (
    <span className="flex items-center justify-between gap-3">
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-xs text-muted-foreground">{t("deposit")}</span>
        <Money cents={Math.round(sample.from * 0.25)} compact className="truncate text-sm font-semibold" />
      </span>
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-xs text-success-text">
        <CheckCircle2 aria-hidden="true" className="size-3.5" />
        {t("confirmed")}
      </span>
    </span>
  )
}

function TravelArt() {
  const t = useTranslations("home.how")
  return (
    <span className="flex flex-col gap-1.5">
      <span className="self-start rounded-2xl rounded-es-sm bg-muted px-2.5 py-1.5 text-xs">{t("chatAsk")}</span>
      <span className="self-end rounded-2xl rounded-ee-sm bg-primary px-2.5 py-1.5 text-xs text-primary-foreground">{t("chatAnswer")}</span>
    </span>
  )
}

/** §8.1 row 8. Tall, with the photograph doing the talking; hovering or focusing a card reveals its line and count. A thumb can't hover, so on touch they're simply there. */
export function TravelStyles({ styles }: { styles: ShellStyle[] }) {
  const t = useTranslations("home.styles")
  const locale = useLocale() as Locale
  return (
    <section aria-labelledby="home-styles" className="section-y overflow-hidden">
      <SectionHeading
        id="home-styles"
        overline={t("overline")}
        title={t("title")}
        className="container-marketing rise"
        action={
          <IntentLink href="/travel-styles/cultural" className="link-arrow">
            {t("all")}
            <ArrowNext aria-hidden="true" className="size-4" />
          </IntentLink>
        }
      />
      <ul tabIndex={0} aria-label={t("title")} className="rail styles-rail mt-8 sm:mt-10">
        {styles.map((style) => (
          <li key={style.slug} className="style-card-item snap-start">
            <IntentLink href={`/travel-styles/${style.slug}`} className="style-card group/style">
              <KarvanImage id={style.photoId} alt="" sizes="(min-width: 1024px) 22vw, 70vw" ratio="fill" className="style-card-photo absolute! inset-0 -z-1" />
              <span aria-hidden="true" className="style-card-scrim -z-1" />
              <TravelIcon name={STYLE_ICONS[style.slug]} className="size-7 text-night-foreground" />
              <span className="style-card-text mt-auto flex flex-col gap-1">
                <span className="type-h3">{style.name}</span>
                <span className="style-card-more">
                  <span className="type-body-sm line-clamp-3 text-night-foreground/90">{style.tagline}</span>
                  <span className="mt-1.5 flex items-center gap-1.5 text-sm font-medium">
                    {t("tours", { count: style.tours })}
                    <ArrowNext aria-hidden="true" className="size-4" />
                  </span>
                </span>
              </span>
            </IntentLink>
          </li>
        ))}
        <li aria-hidden="true" className="w-px shrink-0" />
      </ul>
      {/* The count in the document for a screen reader, however the card is showing it. */}
      <p className="sr-only">{t("count", { count: formatNumber(locale, styles.length) })}</p>
    </section>
  )
}

/** §8.1 row 9. The one full-bleed moment: the photograph comes out of the page and goes back into it through a mask, and drifts slower than the scroll (a scroll timeline, 8% at most). The days run along a line at its foot. */
export function SignatureExperience({ data }: { data: HomeData["signature"] }) {
  const t = useTranslations("home.signature")
  const locale = useLocale() as Locale
  return (
    <section aria-labelledby="home-signature" className="signature">
      <div className="signature-photo">
        <KarvanImage id={data.photoId} alt={data.alt} sizes="100vw" ratio="fill" className="signature-parallax absolute! inset-0" />
        <span aria-hidden="true" className="signature-scrim" />
      </div>
      <div className="signature-content container-marketing">
        <div className="flex max-w-2xl flex-col gap-4">
          <p className="signature-stamp">{t("stamp")}</p>
          <h2 id="home-signature" className="type-display-lg">
            {data.title}
          </h2>
          <p className="type-body-lg text-night-foreground/90">{data.summary}</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
            <li className="flex items-center gap-1.5">
              <Star aria-hidden="true" className="size-3.5 fill-accent text-accent" />
              {t("rating", { rating: formatRating(locale, data.rating), count: formatNumber(locale, data.reviews) })}
            </li>
            <li>{formatDays(locale, data.days)}</li>
            <li>{t("next", { date: formatDay(locale, data.next, "dayMonth") })}</li>
            {data.seats !== null && data.seats <= 6 ? <li className="font-medium">{t("seats", { count: data.seats })}</li> : null}
          </ul>
        </div>
        <ol className="signature-days">
          {data.highlights.map((day) => (
            <li key={day.day} className="flex min-w-0 flex-col gap-1.5">
              <span className="signature-day-dot" />
              <span className="type-overline text-night-primary">{t("day", { day: formatNumber(locale, day.day) })}</span>
              <span className="type-body-sm text-night-foreground">{day.title}</span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <IntentLink href={`/tours/${data.slug}`} className="signature-cta">
            {t("cta")}
            <ArrowNext aria-hidden="true" className="size-4" />
          </IntentLink>
          <p className="flex flex-col text-sm">
            <span className="text-xs text-night-muted">{t("from")}</span>
            <span className="flex items-baseline gap-2">
              <Money cents={data.from} className="text-xl font-semibold" />
              {data.was !== null ? (
                <s className="text-sm text-night-muted">
                  <Money cents={data.was} />
                </s>
              ) : null}
            </span>
          </p>
        </div>
      </div>
    </section>
  )
}
