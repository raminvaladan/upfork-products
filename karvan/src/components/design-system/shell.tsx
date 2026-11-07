"use client"

import { Monitor, Moon, Sun } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useState } from "react"

import { Logo } from "@/components/brand/logo"
import { withViewTransition } from "@/components/motion/view-transition"
import { buttonVariants } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { MODES, PRESET_IDS, type ThemeMode } from "@/config/theme"
import { LOCALES, localeInfo, type Locale } from "@/lib/i18n/locales"
import { Link } from "@/lib/i18n/navigation"
import { cn } from "@/lib/utils"
import { useThemeStore } from "@/stores/theme"

import { useTheme } from "./primitives"

export const SECTION_IDS = [
  "brand",
  "colour",
  "type",
  "shape",
  "layout",
  "motion",
  "states",
  "overlays",
  "data",
  "icons",
  "photography",
  "direction",
  "table",
  "charts",
  "forms",
] as const

const MODE_ICONS: Record<ThemeMode, typeof Sun> = { light: Sun, dark: Moon, system: Monitor }

/** Six swatches that switch the whole page. Each one is drawn in its own preset's real tokens. */
export function PresetSwitcher({ className }: { className?: string }) {
  const t = useTranslations("designSystem.shell")
  const presets = useTranslations("designSystem.presets")
  const { preset, resolved } = useTheme()
  const setPreset = useThemeStore((state) => state.setPreset)
  return (
    <div role="radiogroup" aria-label={t("presetLabel")} className={cn("flex items-center gap-1", className)}>
      {PRESET_IDS.map((id) => (
        <Tooltip key={id}>
          <TooltipTrigger
            render={
              <button
                type="button"
                role="radio"
                aria-checked={preset === id}
                aria-label={presets(`${id}.name`)}
                data-preset={id}
                onClick={() => withViewTransition(() => setPreset(id))}
                className={cn(
                  resolved,
                  "relative grid size-9 place-items-center rounded-full transition-colors hover:bg-muted aria-checked:bg-muted pointer-coarse:after:absolute pointer-coarse:after:-inset-1",
                )}
              />
            }
          >
            <span className="relative flex size-5 overflow-hidden rounded-full border border-foreground/15">
              <span className="w-1/2 bg-primary" />
              <span className="w-1/2 bg-accent" />
            </span>
          </TooltipTrigger>
          <TooltipContent>{presets(`${id}.name`)}</TooltipContent>
        </Tooltip>
      ))}
    </div>
  )
}

export function ModeSwitcher() {
  const t = useTranslations("designSystem.shell")
  const mode = useThemeStore((state) => state.mode)
  const setMode = useThemeStore((state) => state.setMode)
  return (
    <ToggleGroup
      aria-label={t("modeLabel")}
      value={[mode]}
      onValueChange={(value) => {
        const next = value[0] as ThemeMode | undefined
        if (next) withViewTransition(() => setMode(next))
      }}
      className="gap-0.5"
    >
      {MODES.map((id) => {
        const Icon = MODE_ICONS[id]
        return (
          <ToggleGroupItem key={id} value={id} size="sm" aria-label={t(`mode.${id}`)} className="px-2.5">
            <Icon />
          </ToggleGroupItem>
        )
      })}
    </ToggleGroup>
  )
}

export function LocaleSwitcher() {
  const t = useTranslations("designSystem.shell")
  const locale = useLocale() as Locale
  return (
    <nav aria-label={t("languageLabel")} className="flex items-center gap-0.5">
      {LOCALES.map((id) => (
        <Link
          key={id}
          href="/design-system"
          locale={id}
          aria-current={id === locale ? "page" : undefined}
          lang={id}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary-soft-foreground",
          )}
        >
          {localeInfo(id).label}
        </Link>
      ))}
    </nav>
  )
}

export function TopBar() {
  const t = useTranslations("designSystem.shell")
  const locale = useLocale() as Locale
  return (
    <header className="glass sticky top-0 z-40 rounded-none border-x-0 border-t-0">
      <div className="relative z-1 container-marketing flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
        <Link href="/" className="flex items-center gap-3 rounded-md">
          <Logo locale={locale} size={1.75} className="max-sm:hidden" />
          <Logo variant="mark" locale={locale} size={1.75} className="sm:hidden" />
          <span className="hidden border-s ps-3 type-caption text-muted-foreground sm:block">{t("title")}</span>
        </Link>
        <div className="flex flex-1 flex-wrap items-center justify-end gap-x-2 gap-y-1">
          <PresetSwitcher className="max-sm:order-last max-sm:w-full max-sm:justify-end" />
          <span aria-hidden="true" className="hidden h-5 border-s lg:block" />
          <ModeSwitcher />
          <LocaleSwitcher />
        </div>
      </div>
    </header>
  )
}

/** The side index, with the section in view marked. */
export function SideNav() {
  const t = useTranslations("designSystem.sections")
  const [active, setActive] = useState<string>(SECTION_IDS[0])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (visible) setActive(visible.target.id === "top" ? SECTION_IDS[0] : visible.target.id)
      },
      { rootMargin: "-20% 0px -70% 0px" },
    )
    for (const id of ["top", ...SECTION_IDS]) {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    }
    return () => observer.disconnect()
  }, [])

  return (
    <nav
      aria-label={t("label")}
      className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] self-start overflow-y-auto py-14 xl:block"
    >
      <ul className="grid gap-0.5">
        {SECTION_IDS.map((id) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={active === id ? "true" : undefined}
              className="block rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current=true]:bg-primary-soft aria-[current=true]:font-medium aria-[current=true]:text-primary-soft-foreground"
            >
              {t(id)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
