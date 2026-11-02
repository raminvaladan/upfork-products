"use client"

import { useTranslations } from "next-intl"

import { EmphasisText } from "@/components/motion/word-reveal"

import { Block, Ltr, Section, useDsMessages } from "./primitives"

const SCALE = [
  { id: "type-display-2xl", size: "52–112" },
  { id: "type-display-xl", size: "44–84" },
  { id: "type-display-lg", size: "36–60" },
  { id: "type-h1", size: "32–48" },
  { id: "type-h2", size: "26–36" },
  { id: "type-h3", size: "20–24" },
  { id: "type-h4", size: "18" },
  { id: "type-h5", size: "16" },
  { id: "type-h6", size: "14" },
  { id: "type-body-lg", size: "18" },
  { id: "type-body-md", size: "16" },
  { id: "type-body-sm", size: "14" },
  { id: "type-caption", size: "12" },
  { id: "type-overline", size: "11" },
] as const

type Specimens = { display: string; headline: string; body: string; short: string; overline: string }

function Sample({ id, specimens }: { id: (typeof SCALE)[number]["id"]; specimens: Specimens }) {
  if (id === "type-overline") return <p className={id}>{specimens.overline}</p>
  if (id.startsWith("type-body") || id === "type-caption") return <p className={id}>{specimens.body}</p>
  if (id.startsWith("type-display") || id === "type-h1" || id === "type-h2") {
    return (
      <p className={id}>
        <EmphasisText text={id.startsWith("type-display") ? specimens.display : specimens.headline} />
      </p>
    )
  }
  return <p className={id}>{specimens.short}</p>
}

export function SectionType() {
  const t = useTranslations("designSystem.type")
  const sections = useTranslations("designSystem.sections")
  const all = useDsMessages()
  const specimens = {
    en: all.en.designSystem.type.specimen as Specimens,
    fa: all.fa.designSystem.type.specimen as Specimens,
  }
  return (
    <Section id="type" index={3} title={sections("type")} lede={t("lede")}>
      <Block title={t("familiesTitle")} note={t("familiesNote")}>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <li className="grid content-between gap-6 rounded-xl border bg-card p-5" lang="en" dir="ltr">
            <p className="font-display text-5xl leading-none">
              <em>{"Aa"}</em> {"Aa"}
            </p>
            <p className="type-caption text-muted-foreground">{t("fonts.display")}</p>
          </li>
          <li className="grid content-between gap-6 rounded-xl border bg-card p-5" lang="en" dir="ltr">
            <p className="text-5xl leading-none font-medium tracking-tight">{"Aa"}</p>
            <p className="type-caption text-muted-foreground">{t("fonts.sans")}</p>
          </li>
          <li className="grid content-between gap-6 rounded-xl border bg-card p-5" lang="en" dir="ltr">
            <p className="font-mono text-4xl leading-none">{"TRV-7K"}</p>
            <p className="type-caption text-muted-foreground">{t("fonts.mono")}</p>
          </li>
          <li className="grid content-between gap-6 rounded-xl border bg-card p-5" lang="fa" dir="rtl">
            <p className="text-5xl leading-none font-black">{"کاروان"}</p>
            <p className="type-caption text-muted-foreground">{t("fonts.persian")}</p>
          </li>
        </ul>
      </Block>

      <Block title={t("scaleTitle")} note={t("scaleNote")}>
        <div className="grid gap-px overflow-hidden rounded-xl border bg-border">
          {SCALE.map(({ id, size }) => (
            <div
              key={id}
              className="grid grid-cols-1 gap-x-8 gap-y-3 bg-card p-5 lg:grid-cols-[9rem_minmax(0,1fr)_minmax(0,1fr)]"
            >
              <div className="grid content-start gap-0.5">
                <Ltr className="font-mono text-xs">{id.replace("type-", "")}</Ltr>
                <Ltr className="font-mono text-[0.6875rem] text-muted-foreground">{`${size} px`}</Ltr>
              </div>
              <div lang="en" dir="ltr" className="min-w-0 overflow-hidden">
                <Sample id={id} specimens={specimens.en} />
              </div>
              <div lang="fa" dir="rtl" className="min-w-0 overflow-hidden">
                <Sample id={id} specimens={specimens.fa} />
              </div>
            </div>
          ))}
        </div>
      </Block>

      <div className="grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-2">
        <Block title={t("numbersTitle")} note={t("numbersNote")}>
          <div className="grid gap-2 rounded-xl border bg-card p-5">
            {[1284.5, 96.25, 12400].map((value) => (
              <div
                key={value}
                className="flex items-baseline justify-between gap-6 border-b border-dashed pb-2 last:border-0 last:pb-0"
              >
                <span lang="en" dir="ltr" className="text-lg tabular-nums">
                  {new Intl.NumberFormat("en-US", { minimumFractionDigits: 2 }).format(value)}
                </span>
                <span lang="fa" dir="rtl" className="text-lg tabular-nums">
                  {new Intl.NumberFormat("fa-IR", { minimumFractionDigits: 2 }).format(value)}
                </span>
              </div>
            ))}
          </div>
        </Block>
        <Block title={t("codesTitle")} note={t("codesNote")}>
          <div className="grid gap-2 rounded-xl border bg-card p-5">
            {["TRV-7K2QXM", "INV-2026-0418", "SILK-15", "4242 •••• •••• 1881"].map((code) => (
              <Ltr key={code} className="font-mono text-base">
                {code}
              </Ltr>
            ))}
          </div>
        </Block>
      </div>
    </Section>
  )
}
