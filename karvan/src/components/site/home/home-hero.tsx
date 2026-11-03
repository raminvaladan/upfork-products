import { ChevronDown, ShieldCheck, Star, Undo2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { EmphasisText } from "@/components/motion/emphasis"
import { HeaderOverPhoto } from "@/components/site/header/header-tone"
import { TripSearchConsole } from "@/components/site/search/trip-search"
import { formatNumber, formatRating } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { HomeData } from "@/lib/site/home-data.server"

import { HeroStage } from "./hero-stage"

/**
 * §8.1 row 1. The server writes everything but the photographs' timing: the headline, the console and the trust row are plain HTML over the first picture. Hovering any of them, or focus by keyboard anywhere in
 * the hero, holds the slide (home.css): but not the bare photograph, because a resting mouse is on the photograph all the time on a page this tall, and the hero would simply never move (DECISIONS P4a.2).
 */
export function HomeHero({ data }: { data: Pick<HomeData, "hero" | "why"> }) {
  const t = useTranslations("home.hero")
  const locale = useLocale() as Locale
  return (
    <section aria-labelledby="home-title" className="home-hero">
      <HeaderOverPhoto />
      <HeroStage slides={data.hero}>
        <div className="hero-content container-marketing">
          <div data-hero-hold="" className="flex max-w-4xl flex-col gap-4 sm:gap-5">
            <h1 id="home-title" className="type-display-xl hero-words">
              <EmphasisText text={t("title")} />
            </h1>
            <p className="type-body-lg hero-rise max-w-2xl text-night-foreground/90 [animation-delay:90ms]">{t("subtitle")}</p>
          </div>
          <div data-hero-hold="" className="hero-rise mt-7 max-w-none text-foreground [animation-delay:160ms] sm:mt-9">
            <TripSearchConsole />
          </div>
          <div data-hero-hold="" className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <p className="flex items-center gap-1.5" data-hero-rating="">
              <span className="flex" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((star) => (
                  <Star key={star} className="size-3.5 fill-accent text-accent" />
                ))}
              </span>
              <span>{t("rating", { rating: formatRating(locale, data.why.rating), count: formatNumber(locale, data.why.reviews) })}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <ShieldCheck aria-hidden="true" className="size-4 text-night-primary" />
              {t("licensed")}
            </p>
            <p className="flex items-center gap-1.5">
              <Undo2 aria-hidden="true" className="size-4 text-night-primary" />
              {t("flexible")}
            </p>
            <a href="#home-discover" className="hero-scroll-cue ms-auto max-sm:hidden">
              {t("scroll")}
              <ChevronDown aria-hidden="true" className="size-4" />
            </a>
          </div>
        </div>
      </HeroStage>
    </section>
  )
}
