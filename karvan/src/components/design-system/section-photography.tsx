"use client"

import { useLocale, useTranslations } from "next-intl"

import { Illustration, ILLUSTRATIONS } from "@/components/media/illustrations"
import { KarvanImage } from "@/components/media/karvan-image"
import { PersonAvatar } from "@/components/media/person-avatar"
import { formatNumber } from "@/lib/i18n/format"
import type { Locale } from "@/lib/i18n/locales"
import { resolvePhoto } from "@/lib/mock/photos"
import type { LocalizedText } from "@/lib/schemas/common"

import { Block, LocaleScope, Section, ThemeScope } from "./primitives"

/** The pictures this section shows, and the strings only the server may read (alt text, credits): the page passes them in. */
export const DS_PHOTOS = {
  crops: "dest-isfahan-cover",
  hero: "hero-1",
  card: "dest-santorini-cover",
} as const

export type PhotographyProps = {
  alts: Record<string, LocalizedText | null>
  credits: Record<string, string>
  summary: { photos: number; counts: Record<string, number> }
}

const AVATARS = ["cus-001", "cus-014", "cus-027", "cus-033", "cus-048", "cus-052", "cus-066", "cus-079"] as const

function Figure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <figure className="m-0 grid min-w-0 content-start gap-2">
      {children}
      <figcaption className="type-caption text-muted-foreground">{label}</figcaption>
    </figure>
  )
}

/** A hero with its scrim, and a card with the picture above its text: the two ways a photograph carries words. */
function Composition({ props, locale }: { props: PhotographyProps; locale: Locale }) {
  const t = useTranslations("designSystem.photography")
  const hero = props.alts[DS_PHOTOS.hero]?.[locale] ?? ""
  const card = props.alts[DS_PHOTOS.card]?.[locale] ?? ""
  return (
    <div className="grid gap-4 p-4 sm:p-5">
      <KarvanImage id={DS_PHOTOS.hero} alt={hero} sizes="(min-width: 1024px) 28vw, 90vw" ratio="16 / 10" scrim="bottom" className="rounded-media" caption={props.credits[DS_PHOTOS.hero]}>
        <p className="type-overline text-night-muted">{t("scrimOverline")}</p>
        <p className="type-h3 text-night-foreground">{t("scrimHeading")}</p>
      </KarvanImage>
      <article className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-4 rounded-card border bg-card p-3">
        <KarvanImage id={DS_PHOTOS.card} alt={card} sizes="104px" ratio="1 / 1" className="rounded-xl" />
        <div className="grid gap-1">
          <p className="type-h4">{t("cardTitle")}</p>
          <p className="type-body-sm text-muted-foreground">{t("cardBody")}</p>
        </div>
      </article>
    </div>
  )
}

export function SectionPhotography(props: PhotographyProps) {
  const t = useTranslations("designSystem.photography")
  const sections = useTranslations("designSystem.sections")
  const locale = useLocale() as Locale
  const photo = resolvePhoto(DS_PHOTOS.crops)
  const alt = props.alts[DS_PHOTOS.crops]?.[locale] ?? ""
  const { counts, photos } = props.summary
  return (
    <Section id="photography" index={11} title={sections("photography")} lede={t("lede")}>
      <Block title={t("cropsTitle")} note={t("cropsNote")}>
        <div className="grid grid-cols-2 items-end gap-4 lg:grid-cols-[1.6fr_1.2fr_1fr_0.6fr]">
          <Figure label={t("crop.wide")}>
            <KarvanImage id={DS_PHOTOS.crops} alt={alt} sizes="(min-width: 1024px) 28vw, 45vw" ratio="16 / 9" className="rounded-xl" />
          </Figure>
          <Figure label={t("crop.card")}>
            <KarvanImage id={DS_PHOTOS.crops} alt="" sizes="(min-width: 1024px) 22vw, 45vw" ratio="4 / 3" className="rounded-xl" />
          </Figure>
          <Figure label={t("crop.square")}>
            <KarvanImage id={DS_PHOTOS.crops} alt="" sizes="(min-width: 1024px) 18vw, 45vw" ratio="1 / 1" className="rounded-xl" />
          </Figure>
          <Figure label={t("crop.tall")}>
            <KarvanImage id={DS_PHOTOS.crops} alt="" sizes="(min-width: 1024px) 11vw, 30vw" ratio="9 / 16" className="rounded-xl" />
          </Figure>
        </div>
      </Block>

      <Block title={t("loadTitle")} note={t("loadNote")}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Figure label={t("load.colour")}>
            <div className="rounded-xl" style={{ aspectRatio: "4 / 3", backgroundColor: photo.dominant ?? undefined }} />
          </Figure>
          <Figure label={t("load.blur")}>
            <div className="relative overflow-hidden rounded-xl" style={{ aspectRatio: "4 / 3", backgroundColor: photo.dominant ?? undefined }}>
              <span aria-hidden="true" className="absolute inset-0 scale-110 blur-2xl" style={{ backgroundImage: `url("${photo.blurDataURL ?? ""}")`, backgroundSize: "100% 100%" }} />
            </div>
          </Figure>
          <Figure label={t("load.photo")}>
            <KarvanImage id={DS_PHOTOS.crops} alt="" sizes="(min-width: 1024px) 28vw, 90vw" ratio="4 / 3" className="rounded-xl" />
          </Figure>
        </div>
      </Block>

      <Block title={t("scrimTitle")} note={t("scrimNote")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {(["light", "dark"] as const).map((mode) => (
            <Figure key={mode} label={t(`mode.${mode}`)}>
              <ThemeScope mode={mode} className="overflow-hidden rounded-card border">
                <Composition props={props} locale={locale} />
              </ThemeScope>
            </Figure>
          ))}
        </div>
      </Block>

      <Block title={t("directionTitle")} note={t("directionNote")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {(["en", "fa"] as const).map((id) => (
            <Figure key={id} label={t(`direction.${id}`)}>
              <LocaleScope locale={id} className="overflow-hidden rounded-card border bg-background text-foreground">
                <Composition props={props} locale={id} />
              </LocaleScope>
            </Figure>
          ))}
        </div>
      </Block>

      <Block title={t("illustrationsTitle")} note={t("illustrationsNote")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {(["light", "dark"] as const).map((mode) => (
            <Figure key={mode} label={t(`mode.${mode}`)}>
              <ThemeScope mode={mode} className="rounded-card border p-4">
                <ul className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-6 p-0 sm:grid-cols-4">
                  {ILLUSTRATIONS.map((name) => (
                    <li key={name} className="grid min-w-0 justify-items-center gap-1">
                      <Illustration name={name} title={t(`illustrations.${name}`)} className="max-w-36" />
                      <span className="type-caption text-muted-foreground">{t(`illustrations.${name}`)}</span>
                    </li>
                  ))}
                </ul>
              </ThemeScope>
            </Figure>
          ))}
        </div>
      </Block>

      <Block title={t("avatarsTitle")} note={t("avatarsNote")}>
        <ul className="m-0 flex list-none flex-wrap items-end gap-4 rounded-xl border bg-card p-5">
          {AVATARS.map((seed) => (
            <li key={seed}>
              <PersonAvatar seed={seed} name={seed} className="size-14" />
            </li>
          ))}
        </ul>
      </Block>

      <Block title={t("creditsTitle")}>
        <p className="type-body max-w-3xl text-muted-foreground">
          {t("creditsNote", { count: formatNumber(locale, photos), bySa: formatNumber(locale, counts["CC BY-SA"] ?? 0), by: formatNumber(locale, counts["CC BY"] ?? 0), zero: formatNumber(locale, counts["CC0"] ?? 0), pd: formatNumber(locale, counts["Public domain"] ?? 0) })}
        </p>
      </Block>
    </Section>
  )
}
