"use client"

import { DirectionProvider } from "@base-ui/react/direction-provider"
import { NextIntlClientProvider, useLocale, type Messages } from "next-intl"
import { createContext, useContext, useSyncExternalStore } from "react"

import type { PresetId, ResolvedMode } from "@/config/theme"
import { contrastRatio, parseColor } from "@/lib/contrast"
import { directionOf, type Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"
import { useThemeStore } from "@/stores/theme"

export type DsMessages = Record<Locale, Pick<Messages, "common" | "designSystem">>

/** Both dictionaries, so a panel can speak the other language on the same page. Only this route carries them. */
const DsContext = createContext<DsMessages | null>(null)
export const DsMessagesProvider = DsContext.Provider
export function useDsMessages() {
  const value = useContext(DsContext)
  if (!value) throw new Error("useDsMessages needs DsMessagesProvider")
  return value
}

const subscribeNever = () => () => {}
export const useMounted = () =>
  useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  )

/** The theme the page is in right now. */
export function useTheme() {
  const preset = useThemeStore((state) => state.preset)
  const resolved = useThemeStore((state) => state.resolved)
  return { preset, resolved }
}

/** A subtree in a given mode and preset, whatever the page is in: its tokens resolve inside it. */
export function ThemeScope({
  mode,
  preset,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { mode: ResolvedMode; preset?: PresetId }) {
  const current = useThemeStore((state) => state.preset)
  return (
    <div {...props} data-preset={preset ?? current} className={cn(mode, "bg-background text-foreground", className)}>
      {children}
    </div>
  )
}

/** A subtree in another language and direction, with its own strings, Base UI direction and fonts. */
export function LocaleScope({
  locale,
  className,
  children,
}: {
  locale: Locale
  className?: string
  children: React.ReactNode
}) {
  const messages = useDsMessages()
  const dir = directionOf(locale)
  return (
    <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="UTC">
      <DirectionProvider direction={dir}>
        <div lang={locale} dir={dir} className={className}>
          {children}
        </div>
      </DirectionProvider>
    </NextIntlClientProvider>
  )
}

/** Keeps a code, a card number or a phone reading LTR inside any sentence (brief §13). */
export function Ltr({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <bdi dir="ltr" lang="en" className={className}>
      {children}
    </bdi>
  )
}

function readToken(token: string, element: Element) {
  return getComputedStyle(element).getPropertyValue(`--${token}`).trim()
}

/** WCAG contrast of two tokens, measured live from the CSS the browser actually has. */
export function useContrast(foreground: string, background: string) {
  const { preset, resolved } = useTheme()
  const mounted = useMounted()
  if (!mounted) return null
  void preset
  void resolved
  const root = document.documentElement
  const fg = parseColor(readToken(foreground, root))
  const bg = parseColor(readToken(background, root))
  return fg && bg ? contrastRatio(fg, bg) : null
}

export function Section({
  id,
  index,
  title,
  lede,
  children,
  className,
}: {
  id: string
  index: number
  title: string
  lede: string
  children: React.ReactNode
  className?: string
}) {
  const locale = useLocale() as Locale
  const number = new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US", { minimumIntegerDigits: 2 }).format(index)
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn("scroll-mt-24 border-t py-14 first:border-t-0 lg:py-20", className)}
    >
      <header className="mb-10 grid max-w-3xl gap-3">
        <p className="type-overline text-primary-text">{number}</p>
        <h2 id={`${id}-title`} className="type-h1">
          {title}
        </h2>
        <p className="type-body-lg text-muted-foreground">{lede}</p>
      </header>
      <div className="grid grid-cols-1 gap-12">{children}</div>
    </section>
  )
}

export function Block({
  title,
  note,
  children,
  className,
}: {
  title: string
  note?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <div className="mb-4 grid gap-1">
        <h3 className="type-h4">{title}</h3>
        {note ? <p className="max-w-2xl type-body-sm text-muted-foreground">{note}</p> : null}
      </div>
      {children}
    </div>
  )
}

/** A labelled well to show something in. */
export function Specimen({
  label,
  className,
  children,
  bare,
}: {
  label?: string
  className?: string
  children: React.ReactNode
  bare?: boolean
}) {
  return (
    <figure className="m-0 flex min-w-0 flex-col gap-2">
      <div
        className={cn(
          "flex min-h-24 flex-1 flex-wrap items-center justify-center gap-3 rounded-xl p-4",
          !bare && "border bg-card",
          className,
        )}
      >
        {children}
      </div>
      {label ? <figcaption className="type-caption text-muted-foreground">{label}</figcaption> : null}
    </figure>
  )
}
