"use client"

import { Minus, PartyPopper, Plus, RotateCcw } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"

import { fireConfetti } from "@/components/motion/confetti"
import { CountUp } from "@/components/motion/count-up"
import { CouponTear } from "@/components/motion/coupon-tear"
import { HeartButton } from "@/components/motion/heart-button"
import { Marquee } from "@/components/motion/marquee"
import { Parallax } from "@/components/motion/parallax"
import { PriceTicker } from "@/components/motion/price-ticker"
import { RevealGroup, RevealItem } from "@/components/motion/reveal"
import { RouteLine } from "@/components/motion/route-line"
import { SmoothScroll } from "@/components/motion/smooth-scroll"
import { sharedImageName, withViewTransition } from "@/components/motion/view-transition"
import { WordReveal } from "@/components/motion/word-reveal"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import type { Locale } from "@/lib/i18n/locales"
import { DURATION, EASE } from "@/lib/motion"
import { cn } from "@/lib/utils"

import { Dunes } from "./dunes"
import { Block, Ltr, Section } from "./primitives"

const DURATIONS = [
  { id: "fast", value: DURATION.fast },
  { id: "base", value: DURATION.base },
  { id: "slow", value: DURATION.slow },
  { id: "cinematic", value: DURATION.cinematic },
] as const

function useReplay() {
  const [run, setRun] = useState(0)
  return { run, replay: () => setRun((value) => value + 1) }
}

function DemoCard({
  title,
  note,
  onReplay,
  action,
  children,
  className,
}: {
  title: string
  note: string
  onReplay?: () => void
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  const t = useTranslations("designSystem.motion")
  return (
    <li className={cn("flex min-w-0 flex-col overflow-hidden rounded-card border bg-card shadow-xs", className)}>
      <div className="relative grid min-h-44 flex-1 place-items-center overflow-hidden p-5">{children}</div>
      <div className="grid gap-3 border-t p-5">
        <div className="grid gap-0.5">
          <p className="type-h5">{title}</p>
          <p className="type-body-sm text-muted-foreground">{note}</p>
        </div>
        {action ?? (
          <Button variant="outline" size="sm" onClick={onReplay} className="w-fit">
            <RotateCcw data-icon="inline-start" />
            {t("replay")}
          </Button>
        )}
      </div>
    </li>
  )
}

function DurationTracks() {
  const t = useTranslations("designSystem.motion")
  const reduced = useReducedMotion()
  const [at, setAt] = useState(false)
  return (
    <div className="grid gap-3 rounded-xl border bg-card p-5">
      {DURATIONS.map(({ id, value }) => (
        <div key={id} className="grid grid-cols-[6rem_minmax(0,1fr)_3.5rem] items-center gap-3">
          <span className="type-caption">{t(`durations.${id}`)}</span>
          <span className="relative h-1.5 rounded-full bg-muted">
            <motion.span
              className="absolute top-1/2 -mt-1.5 size-3 rounded-full bg-primary"
              initial={false}
              animate={{ insetInlineStart: at ? "calc(100% - 0.75rem)" : "0%" }}
              transition={reduced ? { duration: 0 } : { duration: value, ease: EASE }}
            />
          </span>
          <Ltr className="text-end font-mono text-xs text-muted-foreground">{`${value * 1000} ms`}</Ltr>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => setAt((value) => !value)} className="mt-1 w-fit">
        <RotateCcw data-icon="inline-start" />
        {t("replay")}
      </Button>
    </div>
  )
}

function SharedElementDemo() {
  const t = useTranslations("designSystem.motion")
  const [open, setOpen] = useState(false)
  const name = sharedImageName("design-system-demo")
  return (
    <DemoCard
      title={t("shared.title")}
      note={t("shared.note")}
      action={
        <Button
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() => withViewTransition(() => setOpen((value) => !value))}
        >
          {open ? t("shared.back") : t("shared.open")}
        </Button>
      }
    >
      {open ? (
        <div className="grid w-full gap-3">
          <div className="h-36 w-full overflow-hidden rounded-media" style={{ viewTransitionName: name }}>
            <Dunes />
          </div>
          <p className="type-h4">{t("shared.detailTitle")}</p>
        </div>
      ) : (
        <div className="flex w-full items-center gap-3">
          <div className="size-20 shrink-0 overflow-hidden rounded-control" style={{ viewTransitionName: name }}>
            <Dunes />
          </div>
          <p className="type-h5">{t("shared.cardTitle")}</p>
        </div>
      )}
    </DemoCard>
  )
}

function PriceDemo() {
  const t = useTranslations("designSystem.motion")
  const locale = useLocale() as Locale
  const [travelers, setTravelers] = useState(2)
  const persian = locale === "fa"
  const value = (persian ? 96_400_000 : 1_240) * travelers
  return (
    <DemoCard
      title={t("price.title")}
      note={t("price.note")}
      action={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={t("price.fewer")}
            disabled={travelers <= 1}
            onClick={() => setTravelers((count) => count - 1)}
          >
            <Minus />
          </Button>
          <span className="min-w-20 text-center type-body-sm tabular-nums">
            {t("price.travelers", { count: travelers })}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={t("price.more")}
            disabled={travelers >= 9}
            onClick={() => setTravelers((count) => count + 1)}
          >
            <Plus />
          </Button>
        </div>
      }
    >
      <PriceTicker
        value={value}
        prefix={persian ? undefined : "$"}
        suffix={persian ? t("price.toman") : undefined}
        className="type-h1"
      />
    </DemoCard>
  )
}

export function SectionMotion() {
  const t = useTranslations("designSystem.motion")
  const sections = useTranslations("designSystem.sections")
  const reduced = useReducedMotion()
  const words = useReplay()
  const route = useReplay()
  const reveal = useReplay()
  const count = useReplay()
  const [smooth, setSmooth] = useState(false)

  return (
    <Section id="motion" index={6} title={sections("motion")} lede={t("lede")}>
      <SmoothScroll enabled={smooth} />
      <div className="grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-2">
        <Block title={t("tokensTitle")} note={t("tokensNote")}>
          <DurationTracks />
        </Block>
        <Block title={t("reducedTitle")} note={t("reducedNote")}>
          <div className="grid flex-1 content-start gap-3 rounded-xl border bg-card p-5">
            <p className="type-h3">{reduced ? t("reducedOn") : t("reducedOff")}</p>
            <p className="type-body-sm text-muted-foreground">{t("reducedBody")}</p>
          </div>
        </Block>
      </div>

      <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
        <DemoCard title={t("words.title")} note={t("words.note")} onReplay={words.replay}>
          <p className="text-center type-h1">
            <WordReveal key={words.run} text={t("words.sample")} />
          </p>
        </DemoCard>
        <DemoCard title={t("route.title")} note={t("route.note")} onReplay={route.replay}>
          <RouteLine
            key={route.run}
            d="M20 150C110 40 260 30 380 110"
            viewBox="0 0 400 170"
            className="h-36 w-full text-primary-text"
          />
        </DemoCard>
        <DemoCard title={t("reveal.title")} note={t("reveal.note")} onReplay={reveal.replay}>
          <RevealGroup key={reveal.run} className="grid w-full grid-cols-5 gap-2">
            {[0, 1, 2, 3, 4].map((index) => (
              <RevealItem key={index} className="h-20 rounded-control bg-primary-soft" />
            ))}
          </RevealGroup>
        </DemoCard>
        <DemoCard title={t("count.title")} note={t("count.note")} onReplay={count.replay}>
          <p className="type-display-lg">
            <CountUp key={count.run} to={18420} />
          </p>
        </DemoCard>
        <PriceDemo />
        <DemoCard
          title={t("heart.title")}
          note={t("heart.note")}
          action={<p className="type-caption text-muted-foreground">{t("heart.hint")}</p>}
        >
          <HeartButton label={t("heart.label")} size="icon-lg" />
        </DemoCard>
        <DemoCard
          title={t("coupon.title")}
          note={t("coupon.note")}
          action={<p className="type-caption text-muted-foreground">{t("coupon.hint")}</p>}
        >
          <CouponTear
            code="SILK-15"
            title={t("coupon.label")}
            copyLabel={t("coupon.copy")}
            copiedLabel={t("coupon.copied")}
            className="w-full"
          />
        </DemoCard>
        <DemoCard
          title={t("confetti.title")}
          note={t("confetti.note")}
          action={
            <Button variant="outline" size="sm" className="w-fit" onClick={() => void fireConfetti()}>
              <PartyPopper data-icon="inline-start" />
              {t("confetti.fire")}
            </Button>
          }
        >
          <p className="text-center type-h2">{t("confetti.sample")}</p>
        </DemoCard>
        <SharedElementDemo />
        <DemoCard
          title={t("parallax.title")}
          note={t("parallax.note")}
          className="[&>div:first-child]:p-0"
          action={<p className="type-caption text-muted-foreground">{t("parallax.hint")}</p>}
        >
          <Parallax className="absolute inset-0">
            <Dunes />
          </Parallax>
        </DemoCard>
        <DemoCard
          title={t("marquee.title")}
          note={t("marquee.note")}
          action={<p className="type-caption text-muted-foreground">{t("marquee.hint")}</p>}
        >
          <Marquee className="w-full">
            {(["one", "two", "three", "four"] as const).map((id) => (
              <span key={id} className="px-6 font-display text-2xl whitespace-nowrap text-muted-foreground">
                {t(`marquee.${id}`)}
              </span>
            ))}
          </Marquee>
        </DemoCard>
        <DemoCard
          title={t("smooth.title")}
          note={t("smooth.note")}
          action={
            <label className="flex w-fit items-center gap-3">
              <Switch checked={smooth} onCheckedChange={setSmooth} aria-label={t("smooth.label")} />
              <span className="type-body-sm">{t("smooth.label")}</span>
            </label>
          }
        >
          <p className="text-center type-h2">{smooth ? t("smooth.on") : t("smooth.off")}</p>
        </DemoCard>
      </ul>
    </Section>
  )
}
