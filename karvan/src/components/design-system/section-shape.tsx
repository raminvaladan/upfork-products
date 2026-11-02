"use client"

import { useTranslations } from "next-intl"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { Dunes } from "./dunes"
import { Block, Ltr, Section, Specimen } from "./primitives"

const RADII = [
  { id: "control", px: 12 },
  { id: "base", px: 14 },
  { id: "card", px: 20 },
  { id: "media", px: 24 },
  { id: "full", px: 999 },
] as const

const SHADOWS = ["shadow-xs", "shadow-sm", "shadow-md", "shadow-lg", "shadow-xl"] as const

const RADIUS_CLASS = {
  control: "rounded-control",
  base: "rounded-base",
  card: "rounded-card",
  media: "rounded-media",
  full: "rounded-full",
} as const

export function SectionShape() {
  const t = useTranslations("designSystem.shape")
  const sections = useTranslations("designSystem.sections")
  return (
    <Section id="shape" index={4} title={sections("shape")} lede={t("lede")}>
      <div className="grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-2">
        <Block title={t("radiusTitle")} note={t("radiusNote")}>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {RADII.map(({ id, px }) => (
              <li key={id} className="grid gap-2">
                <div className={cn("aspect-square border-2 border-primary/50 bg-primary-soft", RADIUS_CLASS[id])} />
                <span className="type-caption">{t(`radii.${id}`)}</span>
                <Ltr className="font-mono text-[0.6875rem] text-muted-foreground">
                  {px === 999 ? "full" : `${px}px`}
                </Ltr>
              </li>
            ))}
          </ul>
        </Block>
        <Block title={t("nestedTitle")} note={t("nestedNote")}>
          <div className="grid flex-1 place-items-center rounded-xl border bg-card p-5">
            <div className="w-full max-w-sm rounded-card bg-muted p-2">
              <div className="flex items-center justify-between gap-3 rounded-control bg-card p-4 shadow-xs">
                <span className="type-h6">{t("nestedInner")}</span>
                <Ltr className="font-mono text-xs text-muted-foreground">{"20 − 8 = 12"}</Ltr>
              </div>
            </div>
          </div>
        </Block>
      </div>

      <Block title={t("shadowTitle")} note={t("shadowNote")}>
        <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
          {SHADOWS.map((shadow) => (
            <li key={shadow} className={cn("grid h-28 place-items-center rounded-card bg-card", shadow)}>
              <Ltr className="font-mono text-xs text-muted-foreground">{shadow}</Ltr>
            </li>
          ))}
        </ul>
      </Block>

      <Block title={t("glassTitle")} note={t("glassNote")}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="photo-dim relative h-80 overflow-hidden rounded-media">
            <Dunes className="absolute inset-0" />
            <div className="absolute inset-x-5 bottom-5 sm:inset-x-auto sm:start-6 sm:bottom-6 sm:w-80">
              <div className="glass rounded-card p-5">
                <div className="relative z-1 grid gap-3">
                  <Badge variant="glass" className="w-fit">
                    {t("glassBadge")}
                  </Badge>
                  <p className="type-h4">{t("glassCardTitle")}</p>
                  <Button size="sm" variant="default" className="w-fit">
                    {t("glassAction")}
                  </Button>
                </div>
              </div>
            </div>
          </div>
          <div className="relative h-80 overflow-hidden rounded-media">
            <Dunes className="absolute inset-0" />
            <div className="scrim-bottom absolute inset-0" />
            <div className="absolute inset-x-6 bottom-6 grid gap-1 text-night-foreground">
              <p className="type-overline">{t("scrimOverline")}</p>
              <p className="type-h2">{t("scrimTitle")}</p>
            </div>
          </div>
        </div>
      </Block>

      <Block title={t("texturesTitle")} note={t("texturesNote")}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Specimen bare label={t("textures.grain")} className="grain h-44 bg-primary text-primary-foreground">
            <span className="relative z-2 type-h3">{t("textures.grainWord")}</span>
          </Specimen>
          <Specimen bare label={t("textures.topo")} className="topo h-44 border bg-card text-primary-text">
            <span className="type-h3 text-foreground">{t("textures.topoWord")}</span>
          </Specimen>
          <Specimen bare label={t("textures.girih")} className="band-night girih h-44">
            <span className="type-h3">{t("textures.girihWord")}</span>
          </Specimen>
          <Specimen bare label={t("textures.night")} className="band-night grain topo h-44">
            <span className="relative z-2 type-h3">{t("textures.nightWord")}</span>
          </Specimen>
        </div>
      </Block>
    </Section>
  )
}

const BREAKPOINTS = [360, 390, 640, 768, 1024, 1280, 1536] as const

export function SectionLayout() {
  const t = useTranslations("designSystem.layout")
  const sections = useTranslations("designSystem.sections")
  return (
    <Section id="layout" index={5} title={sections("layout")} lede={t("lede")}>
      <Block title={t("gridTitle")} note={t("gridNote")}>
        <div className="grid-12 rounded-xl border bg-card p-4" aria-hidden="true">
          {Array.from({ length: 12 }, (_, index) => (
            <div
              key={index}
              className="grid h-24 place-items-center rounded-md bg-primary-soft font-mono text-xs text-primary-soft-foreground"
            >
              <span className="max-sm:hidden">{index + 1}</span>
            </div>
          ))}
        </div>
      </Block>
      <div className="grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-3">
        <Block title={t("containerTitle")} note={t("containerNote")}>
          <Ltr className="type-h2">{"1520 px"}</Ltr>
        </Block>
        <Block title={t("rhythmTitle")} note={t("rhythmNote")}>
          <Ltr className="type-h2">{"64–144 px"}</Ltr>
        </Block>
        <Block title={t("breakpointsTitle")} note={t("breakpointsNote")}>
          <ul className="flex flex-wrap gap-2">
            {BREAKPOINTS.map((value) => (
              <li key={value}>
                <Badge variant="secondary" className="font-mono">
                  <Ltr>{value}</Ltr>
                </Badge>
              </li>
            ))}
          </ul>
        </Block>
      </div>
    </Section>
  )
}
