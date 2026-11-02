"use client"

import { BookOpen, Clock, Coins, CornerDownLeft, FileText, Globe, Languages, LifeBuoy, MoonStar, Palette, Sparkles, Sun, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"

import { ArrowPrev, ChevronNext } from "@/components/icons/directional"
import { TravelIcon } from "@/components/icons/travel"
import { STYLE_ICONS } from "@/components/site/style-icons"
import { KarvanImage } from "@/components/media/karvan-image"
import { openPanel, type PanelProps } from "@/components/site/panels/open"
import { useShellData } from "@/components/site/shell-context"
import { useTourIndex } from "@/components/site/tour-index"
import { useCurrency, useMoney } from "@/components/site/use-money"
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"
import { Skeleton } from "@/components/ui/skeleton"
import { LOCALES } from "@/config/routes"
import { CURRENCIES } from "@/lib/currency"
import { formatDays } from "@/lib/format"
import { localeInfo, type Locale } from "@/lib/i18n/locales"
import { usePathname, useRouter } from "@/lib/i18n/navigation"
import { useCurrencyStore, useRecentStore, useSearchesStore } from "@/stores/shell"
import { useShellUi } from "@/stores/shell-ui"
import { useThemeStore } from "@/stores/theme"

const PAGES = [
  { href: "/tours", key: "tours" },
  { href: "/destinations", key: "destinations" },
  { href: "/deals", key: "deals" },
  { href: "/plan-a-trip", key: "plan" },
  { href: "/compare", key: "compare" },
  { href: "/track-booking", key: "track" },
  { href: "/journal", key: "journal" },
  { href: "/help", key: "help" },
  { href: "/gift-cards", key: "gift" },
  { href: "/about", key: "about" },
  { href: "/contact", key: "contact" },
  { href: "/account/trips", key: "trips" },
] as const

const thumb = "size-10 shrink-0 rounded-control"

/**
 * ⌘K, Ctrl+K or `/` (§7.3). Places and styles are already in the page; tours, help and the journal come from the small index the moment
 * it opens, so opening it never loads the book. It lives in a dialog, because an inline cmdk list scrolls the window (P1.3).
 */
export function CommandPalette({ open, onOpenChange }: PanelProps) {
  const t = useTranslations("palette")
  const locale = useLocale() as Locale
  const router = useRouter()
  const pathname = usePathname()
  const { destinations, styles, trending } = useShellData()
  const { data: index, isPending } = useTourIndex({ enabled: open })
  const money = useMoney()
  const currency = useCurrency()
  const setCurrency = useCurrencyStore((state) => state.setCurrency)
  const recentIds = useRecentStore((state) => state.ids)
  const { queries, rememberQuery } = useSearchesStore()
  const setConciergeQuestion = useShellUi((state) => state.setConciergeQuestion)
  const resolved = useThemeStore((state) => state.resolved)
  const setMode = useThemeStore((state) => state.setMode)
  // What was typed while this was still loading comes first, until the next keystroke folds it in.
  const seed = useShellUi((state) => state.paletteSeed)
  const setSeed = useShellUi((state) => state.setPaletteSeed)
  const [typed, setTyped] = useState("")
  const query = typed + seed
  const setQuery = (next: string) => {
    setTyped(next)
    setSeed("")
  }
  const [page, setPage] = useState<"root" | "currency" | "recent">("root")

  const typing = query.trim().length > 0
  const finish = () => {
    if (typing) rememberQuery(query.trim())
    onOpenChange(false)
    setQuery("")
    setPage("root")
  }
  const go = (href: string) => {
    finish()
    router.push(href)
  }
  const recentTours = recentIds.flatMap((id) => index?.tours.find((tour) => tour.id === id) ?? [])
  const shownDestinations = typing ? destinations : trending.flatMap((slug) => destinations.find((item) => item.slug === slug) ?? []).slice(0, 4)
  const shownTours = index ? (typing ? index.tours : [...index.tours].sort((a, b) => b.reviews - a.reviews).slice(0, 4)) : []
  const otherLocale = LOCALES.find((code) => code !== locale) as Locale

  return (
    <CommandDialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) setPage("root")
      }}
      title={t("title")}
      description={t("description")}
      className="top-[8vh] max-w-[calc(100%-1.5rem)] sm:max-w-2xl"
    >
      {/* vimBindings off: its Ctrl+K would swallow the shortcut that closes this (UpFork L-7Z8Y). */}
      <Command vimBindings={false} loop data-palette="" className="h-[min(36rem,76dvh)] rounded-none! p-0">
        <CommandInput value={query} onValueChange={setQuery} placeholder={page === "currency" ? t("currencyPlaceholder") : t("placeholder")} className="h-11 text-base sm:text-sm" />
        <CommandList className="max-h-none min-h-0 flex-1 overflow-y-auto px-1.5 pb-1.5" data-lenis-prevent="">
          <CommandEmpty>
            <p className="py-6 text-center text-sm text-muted-foreground">{t("empty", { query })}</p>
          </CommandEmpty>

          {page === "currency" ? (
            <CommandGroup heading={t("sections.currency")}>
              <CommandItem value={t("back")} onSelect={() => setPage("root")}>
                <ArrowPrev aria-hidden="true" className="size-4" />
                {t("back")}
              </CommandItem>
              {CURRENCIES.map((code) => (
                <CommandItem
                  key={code}
                  value={`${code} ${t(`currencies.${code}`)}`}
                  data-checked={code === currency}
                  onSelect={() => {
                    setCurrency(code)
                    finish()
                  }}
                >
                  <Coins aria-hidden="true" className="size-4" />
                  <span dir="ltr" className="w-9 text-[0.8125rem] font-medium">
                    {code}
                  </span>
                  {t(`currencies.${code}`)}
                </CommandItem>
              ))}
            </CommandGroup>
          ) : page === "recent" ? (
            <CommandGroup heading={t("sections.recentlyViewed")}>
              <CommandItem value={t("back")} onSelect={() => setPage("root")}>
                <ArrowPrev aria-hidden="true" className="size-4" />
                {t("back")}
              </CommandItem>
              {recentTours.length === 0 ? <p className="px-2 py-3 text-sm text-muted-foreground">{t("nothingRecent")}</p> : null}
              {recentTours.map((tour) => (
                <CommandItem key={tour.id} value={`recent ${tour.title} ${tour.alt}`} onSelect={() => go(`/tours/${tour.slug}`)}>
                  <KarvanImage id={tour.photoId} alt="" sizes="48px" ratio="1 / 1" className={thumb} />
                  <span className="min-w-0 flex-1 truncate">{tour.title}</span>
                  <span className="text-xs text-muted-foreground">{money(tour.from)}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : (
            <>
              {!typing && queries.length > 0 ? (
                <CommandGroup heading={t("sections.recent")}>
                  {queries.slice(0, 3).map((text) => (
                    <CommandItem key={text} value={`query ${text}`} onSelect={() => setQuery(text)}>
                      <Clock aria-hidden="true" className="size-4 text-muted-foreground" />
                      {text}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : null}

              {!typing && recentTours.length > 0 ? (
                <CommandGroup heading={t("sections.recentlyViewed")}>
                  {recentTours.slice(0, 3).map((tour) => (
                    <CommandItem key={tour.id} value={`recent ${tour.title} ${tour.alt}`} onSelect={() => go(`/tours/${tour.slug}`)}>
                      <KarvanImage id={tour.photoId} alt="" sizes="48px" ratio="1 / 1" className={thumb} />
                      <span className="min-w-0 flex-1 truncate">{tour.title}</span>
                      <span className="text-xs text-muted-foreground">{money(tour.from)}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : null}

              <CommandGroup heading={t("sections.destinations")}>
                {shownDestinations.map((destination) => (
                  <CommandItem key={destination.slug} value={`${destination.slug} ${destination.name} ${destination.country}`} onSelect={() => go(`/destinations/${destination.slug}`)}>
                    <KarvanImage id={`dest-${destination.slug}-cover`} alt="" sizes="48px" ratio="1 / 1" className={thumb} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate">{destination.name}</span>
                      <span className="truncate text-xs text-muted-foreground">{destination.country}</span>
                    </span>
                    {destination.from !== null ? <span className="text-xs text-muted-foreground">{t("from", { price: money(destination.from) })}</span> : null}
                  </CommandItem>
                ))}
              </CommandGroup>

              {isPending ? (
                <div className="flex flex-col gap-1.5 p-2" aria-hidden="true">
                  <Skeleton className="h-12" />
                  <Skeleton className="h-12" />
                </div>
              ) : (
                <CommandGroup heading={t("sections.tours")}>
                  {shownTours.map((tour) => (
                    <CommandItem key={tour.id} value={`${tour.slug} ${tour.title} ${tour.alt} ${tour.place}`} onSelect={() => go(`/tours/${tour.slug}`)}>
                      <KarvanImage id={tour.photoId} alt="" sizes="48px" ratio="1 / 1" className={thumb} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate">{tour.title}</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {tour.place}
                          {" · "}
                          {formatDays(locale, tour.days)}
                        </span>
                      </span>
                      <span className="text-xs font-medium">{money(tour.from)}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              <CommandGroup heading={t("sections.styles")}>
                {(typing ? styles : styles.slice(0, 4)).map((style) => (
                  <CommandItem key={style.slug} value={`${style.slug} ${style.name} ${style.tagline}`} onSelect={() => go(`/travel-styles/${style.slug}`)}>
                    <TravelIcon name={STYLE_ICONS[style.slug]} className="size-5 text-primary-text" />
                    <span className="min-w-0 flex-1 truncate">{style.name}</span>
                    <span className="truncate text-xs text-muted-foreground max-sm:hidden">{style.tagline}</span>
                  </CommandItem>
                ))}
              </CommandGroup>

              {typing && index ? (
                <CommandGroup heading={t("sections.help")}>
                  {index.help.map((article) => (
                    <CommandItem key={article.slug} value={`help ${article.slug} ${article.title}`} onSelect={() => go(`/help/${article.category}/${article.slug}`)}>
                      <LifeBuoy aria-hidden="true" className="size-4 text-muted-foreground" />
                      <span className="min-w-0 flex-1 truncate">{article.title}</span>
                    </CommandItem>
                  ))}
                  {index.journal.map((post) => (
                    <CommandItem key={post.slug} value={`journal ${post.slug} ${post.title}`} onSelect={() => go(`/journal/${post.slug}`)}>
                      <BookOpen aria-hidden="true" className="size-4 text-muted-foreground" />
                      <span className="min-w-0 flex-1 truncate">{post.title}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : null}

              <CommandGroup heading={t("sections.pages")}>
                {(typing ? PAGES : PAGES.slice(0, 4)).map((entry) => (
                  <CommandItem key={entry.href} value={`page ${entry.href} ${t(`pages.${entry.key}`)}`} onSelect={() => go(entry.href)}>
                    <FileText aria-hidden="true" className="size-4 text-muted-foreground" />
                    {t(`pages.${entry.key}`)}
                  </CommandItem>
                ))}
              </CommandGroup>

              {/* No CommandSeparator: it is role="separator", which a listbox may not contain (axe aria-required-children, serious). */}
              <CommandGroup heading={t("sections.actions")} className="border-t">
                <CommandItem
                  value={`action currency ${t("actions.currency")}`}
                  onSelect={() => {
                    setQuery("")
                    setPage("currency")
                  }}
                >
                  <Coins aria-hidden="true" className="size-4" />
                  <span className="min-w-0 flex-1">{t("actions.currency")}</span>
                  <span dir="ltr" className="text-xs text-muted-foreground">
                    {currency}
                  </span>
                  <ChevronNext aria-hidden="true" className="size-4 text-muted-foreground" />
                </CommandItem>
                <CommandItem
                  value={`action theme ${t("actions.theme")}`}
                  onSelect={() => {
                    setMode(resolved === "dark" ? "light" : "dark")
                    finish()
                  }}
                >
                  {resolved === "dark" ? <Sun aria-hidden="true" className="size-4" /> : <MoonStar aria-hidden="true" className="size-4" />}
                  {t(resolved === "dark" ? "actions.themeLight" : "actions.themeDark")}
                </CommandItem>
                <CommandItem
                  value={`action language ${localeInfo(otherLocale).label} ${t("actions.language")}`}
                  onSelect={() => {
                    finish()
                    router.replace(`${pathname}${window.location.search}`, { locale: otherLocale, scroll: false })
                  }}
                >
                  <Languages aria-hidden="true" className="size-4" />
                  {t("actions.language")}
                  <span lang={localeInfo(otherLocale).htmlLang} className="ms-auto text-xs text-muted-foreground">
                    {localeInfo(otherLocale).label}
                  </span>
                </CommandItem>
                <CommandItem
                  value={`action recent ${t("actions.recent")}`}
                  onSelect={() => {
                    setQuery("")
                    setPage("recent")
                  }}
                >
                  <Globe aria-hidden="true" className="size-4" />
                  <span className="min-w-0 flex-1">{t("actions.recent")}</span>
                  <ChevronNext aria-hidden="true" className="size-4 text-muted-foreground" />
                </CommandItem>
                <CommandItem
                  value={`action customize ${t("actions.customize")}`}
                  onSelect={() => {
                    finish()
                    void openPanel("customizer", locale)
                  }}
                >
                  <Palette aria-hidden="true" className="size-4" />
                  {t("actions.customize")}
                </CommandItem>
              </CommandGroup>

              {/* Both forceMount: a forced item still vanishes when its group has no other match (UpFork L-JEXH). */}
              <CommandGroup forceMount>
                <CommandItem
                  forceMount
                  value={`ask karvan ai ${query}`}
                  data-ask-karvan=""
                  onSelect={() => {
                    const question = query.trim()
                    finish()
                    if (question) setConciergeQuestion(question)
                    void openPanel("concierge", locale)
                  }}
                >
                  <Sparkles aria-hidden="true" className="size-4 text-accent-text" />
                  <span className="min-w-0 flex-1 truncate font-medium">{typing ? t("askWith", { query: query.trim() }) : t("ask")}</span>
                </CommandItem>
              </CommandGroup>
            </>
          )}
        </CommandList>
        <div className="flex shrink-0 items-center gap-3 border-t px-3 py-2 text-xs text-muted-foreground max-sm:hidden">
          <span className="flex items-center gap-1">
            <Kbd>{"↑"}</Kbd>
            <Kbd>{"↓"}</Kbd>
            {t("hints.move")}
          </span>
          <span className="flex items-center gap-1">
            <Kbd>
              <CornerDownLeft aria-hidden="true" className="size-3" />
            </Kbd>
            {t("hints.open")}
          </span>
          <span className="flex items-center gap-1">
            <Kbd>{"Esc"}</Kbd>
            {t("hints.close")}
          </span>
          <button type="button" aria-label={t("hints.close")} onClick={() => onOpenChange(false)} className="sr-only focus:not-sr-only">
            <X aria-hidden="true" className="size-3" />
          </button>
        </div>
      </Command>
    </CommandDialog>
  )
}
