"use client"

import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState, type ComponentType } from "react"

import { createLoader, LazyIntl, type Loaded } from "@/components/site/lazy"
import { Skeleton } from "@/components/ui/skeleton"
import type { Locale } from "@/lib/i18n/locales"

import { Section } from "../primitives"

type Part = "table" | "charts" | "forms"
const loader = createLoader("designKit", () => import("./kit-sections").then((module) => module.KitSections as ComponentType<{ part: Part }>))

/**
 * The console's kit on the living style guide (P7a): the DataTable over every booking in the book, every chart type, every form piece. The
 * code, the book and the console's words arrive as the sections come near, so the rest of this page doesn't pay for them.
 */
export function SectionKit() {
  const t = useTranslations("designSystem.kit")
  const sections = useTranslations("designSystem.sections")
  const locale = useLocale() as Locale
  const [loaded, setLoaded] = useState<Loaded<ComponentType<{ part: Part }>> | undefined>(() => loader.peek(locale))
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = box.current
    if (!element || loaded) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        void loader
          .load(locale)
          .then(setLoaded)
          .catch(() => undefined)
      },
      { rootMargin: "1200px 0px" },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [locale, loaded])
  const body = (part: Part) =>
    loaded ? (
      <LazyIntl messages={loaded.messages}>
        <loaded.Component part={part} />
      </LazyIntl>
    ) : (
      <Skeleton className="h-96 w-full rounded-card" />
    )
  return (
    <div ref={box} data-ds-kit={loaded ? "ready" : "waiting"}>
      <Section id="table" index={13} title={sections("table")} lede={t("tableLede")}>
        {body("table")}
      </Section>
      <Section id="charts" index={14} title={sections("charts")} lede={t("chartsLede")}>
        {body("charts")}
      </Section>
      <Section id="forms" index={15} title={sections("forms")} lede={t("formsLede")}>
        {body("forms")}
      </Section>
    </div>
  )
}
