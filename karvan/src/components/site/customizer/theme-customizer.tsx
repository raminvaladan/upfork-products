"use client"

import { Monitor, Moon, RotateCcw, Sun } from "lucide-react"
import { useTranslations } from "next-intl"

import { Logo } from "@/components/brand/logo"
import type { PanelProps } from "@/components/site/panels/open"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { DENSITIES, LATIN_FONTS, MODES, PERSIAN_FONTS, PRESET_IDS, RADII, type ThemeMode } from "@/config/theme"
import { cn } from "@/lib/utils"
import { useThemeStore } from "@/stores/theme"

const MODE_ICONS: Record<ThemeMode, typeof Sun> = { light: Sun, dark: Moon, system: Monitor }

function Choices<T extends string>({ label, options, value, onChange, optionLabel, optionIcon }: { label: string; options: readonly T[]; value: T; onChange: (next: T) => void; optionLabel: (option: T) => string; optionIcon?: (option: T) => typeof Sun }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-control bg-muted p-1">
        {options.map((option) => {
          const Icon = optionIcon?.(option)
          return (
            <button key={option} type="button" role="radio" aria-checked={option === value} onClick={() => onChange(option)} className="flex min-h-10 items-center justify-center gap-1.5 rounded-md px-2 text-[0.8125rem] font-medium text-muted-foreground transition-colors duration-150 aria-checked:bg-card aria-checked:text-foreground aria-checked:shadow-xs">
              {Icon ? <Icon aria-hidden="true" className="size-4" /> : null}
              {optionLabel(option)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const PREVIEW = {
  en: { title: "Kyoto in autumn", line: "9 days, small group", price: "from $3,380", cta: "View" },
  fa: { title: "پاییز در کیوتو", line: "۹ روز، گروه کوچک", price: "از ۳۸۸ میلیون", cta: "دیدن" },
}

/** One card in each direction, side by side, whatever language the page is in. The radius, the preset and the fonts apply to both. */
function DirectionPreview() {
  const t = useTranslations("customizer")
  const card = (dir: "ltr" | "rtl", lang: "en" | "fa", { title, line, price, cta }: (typeof PREVIEW)["en"]) => (
    <div dir={dir} lang={lang} className="flex min-w-0 flex-col gap-1.5 rounded-card border bg-card p-3 text-start text-card-foreground shadow-xs">
      <Logo variant="mark" size={1.25} />
      <p className="type-h5 truncate font-display">{title}</p>
      <p className="truncate text-xs text-muted-foreground">{line}</p>
      <div className="flex items-center justify-between gap-1">
        <span className="text-xs font-semibold">{price}</span>
        <span className="rounded-control bg-primary px-2 py-1 text-[0.6875rem] font-medium text-primary-foreground">{cta}</span>
      </div>
    </div>
  )
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{t("preview")}</span>
      <div className="grid grid-cols-2 gap-2" data-direction-preview="">
        {card("ltr", "en", PREVIEW.en)}
        {card("rtl", "fa", PREVIEW.fa)}
      </div>
    </div>
  )
}

/** §12 row 20. Everything applies at once, persists, and is on <html> before the first paint of the next visit. */
export function ThemeCustomizer({ open, onOpenChange }: PanelProps) {
  const t = useTranslations("customizer")
  const { preset, setPreset, mode, setMode, resolved, radius, density, fontLatin, fontPersian, customize, reset } = useThemeStore()
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="end" data-customizer="" data-lenis-prevent="" className="gap-0 data-[side=end]:w-full data-[side=end]:sm:max-w-sm">
        <SheetHeader className="border-b pe-14">
          <SheetTitle>{t("title")}</SheetTitle>
          <SheetDescription>{t("description")}</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("preset")}</span>
            <div role="radiogroup" aria-label={t("preset")} className="grid grid-cols-2 gap-2">
              {PRESET_IDS.map((id) => (
                <button key={id} type="button" role="radio" aria-checked={id === preset} data-preset={id} onClick={() => setPreset(id)} className={cn(resolved === "dark" && "dark", "flex min-h-14 flex-col gap-1.5 rounded-control border bg-background p-2.5 text-start text-foreground transition-colors duration-150 aria-checked:border-primary aria-checked:ring-1 aria-checked:ring-primary")}>
                  <span className="flex gap-1" aria-hidden="true">
                    <span className="size-4 rounded-full bg-primary" />
                    <span className="size-4 rounded-full bg-accent" />
                    <span className="size-4 rounded-full bg-highlight" />
                    <span className="size-4 rounded-full bg-night" />
                  </span>
                  <span className="text-[0.8125rem] font-medium">{t(`presets.${id}`)}</span>
                </button>
              ))}
            </div>
          </div>
          <Choices label={t("mode")} options={MODES} value={mode} onChange={setMode} optionLabel={(option) => t(`modes.${option}`)} optionIcon={(option) => MODE_ICONS[option]} />
          <Choices label={t("radius")} options={RADII} value={radius} onChange={(next) => customize({ radius: next })} optionLabel={(option) => t(`radii.${option}`)} />
          <Choices label={t("density")} options={DENSITIES} value={density} onChange={(next) => customize({ density: next })} optionLabel={(option) => t(`densities.${option}`)} />
          <Choices label={t("latin")} options={LATIN_FONTS} value={fontLatin} onChange={(next) => customize({ fontLatin: next })} optionLabel={(option) => t(`latinFonts.${option}`)} />
          <Choices label={t("persian")} options={PERSIAN_FONTS} value={fontPersian} onChange={(next) => customize({ fontPersian: next })} optionLabel={(option) => t(`persianFonts.${option}`)} />
          <DirectionPreview />
        </div>
        <div className="border-t p-3">
          <Button variant="outline" className="w-full" onClick={reset} data-customizer-reset="">
            <RotateCcw aria-hidden="true" />
            {t("reset")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
