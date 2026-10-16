"use client"

import * as React from "react"
import { useLocale, useTranslations } from "next-intl"
import { BrainIcon, CheckIcon, ChevronDownIcon, ImageIcon, LightbulbIcon, MessageCircleHeartIcon, SlidersHorizontalIcon, TelescopeIcon, ZapIcon } from "lucide-react"
import { ProviderGlyph } from "@/components/brand/provider-glyph"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { MODELS, modelById } from "@/config/models"
import type { Mode, ResponseStyle } from "@/lib/chat/types"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"

export const MODES: { id: Mode; icon: React.ComponentType<{ className?: string }>; label: "reasoning" | "research" | "image"; hint: "reasoningHint" | "researchHint" | "imageHint" }[] = [
  { id: "reasoning", icon: BrainIcon, label: "reasoning", hint: "reasoningHint" },
  { id: "research", icon: TelescopeIcon, label: "research", hint: "researchHint" },
  { id: "image", icon: ImageIcon, label: "image", hint: "imageHint" },
]

export const STYLES: { id: ResponseStyle; icon: React.ComponentType<{ className?: string }>; label: "styleDefault" | "styleQuick" | "styleBrainstorm" | "styleSensitive"; hint: "styleDefaultHint" | "styleQuickHint" | "styleBrainstormHint" | "styleSensitiveHint" }[] = [
  { id: "default", icon: SlidersHorizontalIcon, label: "styleDefault", hint: "styleDefaultHint" },
  { id: "quick", icon: ZapIcon, label: "styleQuick", hint: "styleQuickHint" },
  { id: "brainstorm", icon: LightbulbIcon, label: "styleBrainstorm", hint: "styleBrainstormHint" },
  { id: "sensitive", icon: MessageCircleHeartIcon, label: "styleSensitive", hint: "styleSensitiveHint" },
]

const chip =
  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-9 [&_svg]:size-3.5"

/** Reasoning / Deep research / Image generation: single-select toggles, in every view. */
export function ModeChips({ value, onChange }: { value: Mode | null; onChange: (m: Mode | null) => void }) {
  const t = useTranslations("composer")
  return (
    <div role="group" aria-label={t("modes")} className="flex shrink-0 items-center gap-1.5">
      {MODES.map((m) => {
        const on = value === m.id
        return (
          <Tooltip key={m.id}>
            <TooltipTrigger asChild>
              <button type="button" aria-pressed={on} aria-label={t(m.label)} onClick={() => onChange(on ? null : m.id)} className={cn(chip, on && "border-primary/30 bg-accent text-accent-foreground")}>
                <m.icon />
                {/* Narrow composers show icons only; the active mode keeps its name. */}
                <span className={cn(!on && "hidden @min-[50rem]/composer:inline")}>{t(m.label)}</span>
                {on && <span aria-hidden className="size-1.5 rounded-full bg-aurora" />}
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-60">{t(m.hint)}</TooltipContent>
          </Tooltip>
        )
      })}
    </div>
  )
}

/** The Style menu (Quick answer / Brainstorm / Sensitive topic), plus the modes: ⌘. opens it. */
export function StyleMenu({
  style,
  onStyle,
  mode,
  onMode,
  open,
  onOpenChange,
}: {
  style: ResponseStyle
  onStyle: (s: ResponseStyle) => void
  mode: Mode | null
  onMode: (m: Mode | null) => void
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const t = useTranslations("composer")
  const current = STYLES.find((s) => s.id === style) ?? STYLES[0]
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger className={cn(chip, style !== "default" && "border-primary/30 bg-accent text-accent-foreground")} aria-label={`${t("style")}: ${t(current.label)}`}>
            <current.icon />
            <span className={cn(style === "default" && "hidden @min-[50rem]/composer:inline")}>{style === "default" ? t("style") : t(current.label)}</span>
            <ChevronDownIcon className="size-3 opacity-60" />
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>
          {t("style")} <kbd dir="ltr" className="ms-1 font-sans opacity-70">⌘.</kbd>
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-xs text-muted-foreground">{t("style")}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={style} onValueChange={(v) => onStyle(v as ResponseStyle)}>
            {STYLES.map((s) => (
              <DropdownMenuRadioItem key={s.id} value={s.id} className="items-start py-2">
                <span className="grid gap-0.5">
                  <span className="flex items-center gap-2 font-medium">
                    <s.icon className="size-3.5" />
                    {t(s.label)}
                  </span>
                  <span className="text-xs text-muted-foreground">{t(s.hint)}</span>
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-xs text-muted-foreground">{t("modes")}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={mode ?? "none"} onValueChange={(v) => onMode(v === "none" ? null : (v as Mode))}>
            <DropdownMenuRadioItem value="none">{t("styleDefault")}</DropdownMenuRadioItem>
            {MODES.map((m) => (
              <DropdownMenuRadioItem key={m.id} value={m.id}>
                <m.icon className="size-3.5" />
                {t(m.label)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Dots({ value, label }: { value: number; label: string }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${label}: ${value} / 5`}>
      <span className="text-[10px] text-muted-foreground">{label}</span>
      <span aria-hidden className="flex gap-0.5">
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i} className={cn("size-1.5 rounded-full", i < value ? "bg-primary" : "bg-muted-foreground/25")} />
        ))}
      </span>
    </span>
  )
}

/** The model picker: name, provider, what it's good at, speed and intelligence, context window; search and arrows. */
export function ModelPicker({ value, onChange, compact }: { value: string; onChange: (id: string) => void; compact?: boolean }) {
  const t = useTranslations("composer")
  const locale = useLocale()
  const [open, setOpen] = React.useState(false)
  const current = modelById(value)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={cn(chip, "border-transparent ps-2.5 pe-2")} aria-label={`${t("model")}: ${current.name}`}>
        <ProviderGlyph glyph={current.glyph} className="size-3.5" />
        <span className={cn("max-w-28 truncate", compact ? "hidden @min-[40rem]/composer:inline" : "hidden @min-[34rem]/composer:inline")}>{current.name}</span>
        <ChevronDownIcon className="size-3 opacity-60" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(22rem,calc(100vw-1.5rem))] p-0">
        <Command loop>
          <CommandInput placeholder={t("modelSearch")} />
          <CommandList className="max-h-80">
            <CommandEmpty>{t("noModel")}</CommandEmpty>
            <CommandGroup heading={t("model")}>
              {MODELS.map((m) => (
                <CommandItem
                  key={m.id}
                  value={`${m.name} ${m.provider}`}
                  onSelect={() => {
                    onChange(m.id)
                    setOpen(false)
                  }}
                  className="items-start gap-3 py-2.5"
                >
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border bg-background text-foreground">
                    <ProviderGlyph glyph={m.glyph} />
                  </span>
                  <span className="grid min-w-0 flex-1 gap-1">
                    <span className="flex items-center gap-1.5">
                      <span className="font-medium">{m.name}</span>
                      <span className="text-xs text-muted-foreground">{m.provider}</span>
                      {m.badge && (
                        <span className={cn("rounded-full px-1.5 py-px text-[10px] font-semibold", m.badge === "Pro" ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground")}>{m.badge}</span>
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground">{m.description}</span>
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <Dots value={m.speed} label={t("speed")} />
                      <Dots value={m.intelligence} label={t("intelligence")} />
                      <span className="font-mono text-[10px] text-muted-foreground">{t("context", { tokens: formatNumber(m.context, locale, { notation: "compact" }) })}</span>
                    </span>
                  </span>
                  {m.id === value && <CheckIcon className="mt-1 size-4 shrink-0 text-primary" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
