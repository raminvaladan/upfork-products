"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { CheckIcon, CircleHelpIcon, MonitorIcon, MoonIcon, PaletteIcon, RotateCcwIcon, SunIcon } from "lucide-react"
import { toast } from "sonner"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { FONTS, type FontId } from "@/config/fonts"
import { PRESETS } from "@/config/presets"
import { useAppearance, useAppearanceStore, useResolvedMode } from "@/hooks/use-appearance"
import type { Appearance } from "@/lib/appearance"
import { cn } from "@/lib/utils"
import { HeaderButton } from "./header-button"

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string; icon?: React.ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-muted p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex h-7 items-center justify-center gap-1.5 rounded-md text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-9 [&_svg]:size-3.5",
              value === o.value && "bg-card text-foreground shadow-surface"
            )}
          >
            {o.icon}
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Every control of the Theme Customizer (also embedded in Settings → Appearance). */
export function AppearanceControls() {
  const t = useTranslations("customizer")
  const a = useAppearance()
  const set = useAppearanceStore((s) => s.set)
  const resolved = useResolvedMode()
  const patch = (p: Partial<Appearance>) => set(p)

  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">{t("preset")}</span>
        <div role="radiogroup" aria-label={t("preset")} className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {PRESETS.map((p) => {
            const on = a.preset === p.id
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => patch({ preset: p.id })}
                className={cn(
                  "flex h-9 items-center gap-2 rounded-lg border bg-card px-2 text-start text-xs font-medium outline-none transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring",
                  on && "border-primary ring-1 ring-primary"
                )}
              >
                <span aria-hidden className="flex shrink-0 -space-x-1 rtl:space-x-reverse">
                  {p.swatch[resolved].map((c, i) => (
                    <span key={i} className="size-3.5 rounded-full ring-1 ring-black/10 dark:ring-white/15" style={{ background: c }} />
                  ))}
                </span>
                <span className="min-w-0 flex-1 truncate">{p.name}</span>
                {on && <CheckIcon className="size-3.5 shrink-0 text-primary" />}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid gap-1.5">
        <span id="font-label" className="text-xs font-medium text-muted-foreground">
          {t("font")}
        </span>
        <Select value={a.font} onValueChange={(v) => patch({ font: v as FontId })}>
          <SelectTrigger aria-labelledby="font-label" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-80">
            {(["sans", "mono", "serif"] as const).map((g) => (
              <SelectGroup key={g}>
                <SelectLabel>{t(g === "sans" ? "fontSans" : g === "mono" ? "fontMono" : "fontSerif")}</SelectLabel>
                {FONTS.filter((f) => f.group === g).map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    <span style={{ fontFamily: `var(${f.variable})` }}>{f.name}</span>
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Segmented
        label={t("colorMode")}
        value={a.mode}
        onChange={(mode) => patch({ mode })}
        options={[
          { value: "light", label: t("light"), icon: <SunIcon /> },
          { value: "dark", label: t("dark"), icon: <MoonIcon /> },
          { value: "system", label: t("system"), icon: <MonitorIcon /> },
        ]}
      />
      <Segmented
        label={t("radius")}
        value={a.radius}
        onChange={(radius) => patch({ radius })}
        options={[
          { value: "none", label: t("radiusNone") },
          { value: "sm", label: t("radiusSm") },
          { value: "md", label: t("radiusMd") },
          { value: "lg", label: t("radiusLg") },
        ]}
      />
      <div className="grid grid-cols-2 gap-3">
        <Segmented label={t("layout")} value={a.layout} onChange={(layout) => patch({ layout })} options={[{ value: "compact", label: t("compact") }, { value: "full", label: t("full") }]} />
        <Segmented
          label={t("scale")}
          value={a.scale}
          onChange={(scale) => patch({ scale })}
          options={[
            { value: "sm", label: t("scaleSm") },
            { value: "md", label: t("scaleMd") },
            { value: "lg", label: t("scaleLg") },
          ]}
        />
      </div>
      <Segmented label={t("sidebarVariant")} value={a.sidebarVariant} onChange={(sidebarVariant) => patch({ sidebarVariant })} options={[{ value: "floating", label: t("floating") }, { value: "inset", label: t("inset") }]} />
      <Segmented
        label={t("sidebarMode")}
        value={a.sidebarMode}
        onChange={(sidebarMode) => patch({ sidebarMode })}
        options={[
          { value: "default", label: t("modeDefault") },
          { value: "icon", label: t("modeIcon") },
          { value: "full", label: t("modeFull") },
        ]}
      />
    </div>
  )
}

export function ThemeCustomizer() {
  const t = useTranslations("customizer")
  const reset = useAppearanceStore((s) => s.reset)
  return (
    <Popover>
      <PopoverTrigger asChild>
        <HeaderButton label={t("title")}>
          <PaletteIcon />
        </HeaderButton>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label={t("title")}
        className="w-[min(24rem,calc(100vw-1.5rem))] p-0"
        // Open on the chosen preset, not the first button: focusing "How it works" would pop its tooltip over the presets.
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          const panel = e.currentTarget as HTMLElement
          ;(panel.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]') ?? panel).focus({ preventScroll: true })
        }}
      >
        <div className="flex items-center gap-2 border-b px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{t("title")}</p>
            <p className="text-xs text-muted-foreground">{t("description")}</p>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" aria-label={t("help")} className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring">
                <CircleHelpIcon className="size-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-64">{t("helpBody")}</TooltipContent>
          </Tooltip>
          <HeaderButton
            label={t("reset")}
            className="size-8"
            onClick={() => {
              reset()
              toast(t("resetDone"))
            }}
          >
            <RotateCcwIcon />
          </HeaderButton>
        </div>
        <div className="max-h-[min(36rem,calc(100dvh-8rem))] overflow-y-auto p-4">
          <AppearanceControls />
        </div>
      </PopoverContent>
    </Popover>
  )
}
