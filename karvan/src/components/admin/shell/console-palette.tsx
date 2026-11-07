"use client"

import {
  Clock,
  CornerDownLeft,
  FileText,
  Hash,
  Plus,
  ReceiptText,
  Route as RouteIcon,
  Ticket,
  Users,
  X,
} from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useMemo, useState } from "react"

import { KarvanImage } from "@/components/media/karvan-image"
import type { PanelProps } from "@/components/site/panels/open"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"
import { Skeleton } from "@/components/ui/skeleton"
import { hrefFor, routeById } from "@/config/routes"
import { avatarSrc } from "@/lib/account/avatar"
import { SEARCH_KINDS, SEARCH_ROUTE, searchConsole, type SearchEntry, type SearchKind } from "@/lib/admin/search"
import { useConsoleSearchIndex } from "@/lib/api/console-hooks"
import { formatMoney } from "@/lib/currency"
import { formatNumber } from "@/lib/format"
import { separator, type Locale } from "@/lib/i18n/locales"
import { useRouter } from "@/lib/i18n/navigation"
import { safeStorage } from "@/lib/safe-storage"
import { foldText } from "@/lib/site/text-search"
import { cn } from "@/lib/utils"
import { useShellUi } from "@/stores/shell-ui"

import { CONSOLE_NAV, labelKeyOf } from "./nav"
import { SHORTCUTS, shortcutHref } from "./shortcuts"

const ICONS: Record<SearchKind, typeof Ticket> = {
  booking: Ticket,
  customer: Users,
  tour: RouteIcon,
  invoice: ReceiptText,
}
const RECENT_KEY = "karvan-admin-recent"
type Recent = { kind: SearchKind; id: string }

function readRecent(): Recent[] {
  try {
    const parsed = JSON.parse(safeStorage.getItem(RECENT_KEY) ?? "[]") as Recent[]
    return Array.isArray(parsed)
      ? parsed.filter((item) => SEARCH_KINDS.includes(item.kind) && typeof item.id === "string").slice(0, 6)
      : []
  } catch {
    return []
  }
}
function remember(entry: Recent) {
  safeStorage.setItem(
    RECENT_KEY,
    JSON.stringify(
      [entry, ...readRecent().filter((item) => !(item.kind === entry.kind && item.id === entry.id))].slice(0, 6),
    ),
  )
}

const hrefOf = (entry: Pick<SearchEntry, "kind" | "id">) =>
  hrefFor(routeById(SEARCH_ROUTE[entry.kind].route), { params: { [SEARCH_ROUTE[entry.kind].param]: entry.id } })

/**
 * ⌘K in the console (§10.1): bookings, customers, tours and invoices from the book, in both languages (a Persian name finds its person), with
 * type filters, the last records opened, the console's pages and Quick create. P3's palette parts and its rule for keys typed while it loads
 * (P3.11: `paletteSeed`); its index arrives with the first open. A record opens by its id, never by a name or an e-mail.
 */
export function ConsolePalette({ open, onOpenChange }: PanelProps) {
  const t = useTranslations("adminPalette")
  const tr = useTranslations("routes")
  const locale = useLocale() as Locale
  const router = useRouter()
  const { data: index, isPending, isError, refetch } = useConsoleSearchIndex(open)
  const seed = useShellUi((state) => state.paletteSeed)
  const setSeed = useShellUi((state) => state.setPaletteSeed)
  const [typed, setTyped] = useState("")
  const query = typed + seed
  const setQuery = (next: string) => {
    setTyped(next)
    setSeed("")
  }
  const [kind, setKind] = useState<SearchKind | "all">("all")
  const [recent, setRecent] = useState<Recent[]>(() => readRecent())
  const typing = query.trim().length > 0

  const result = useMemo(
    () => (index ? searchConsole(index, query, kind === "all" ? null : [kind], kind === "all" ? 5 : 30) : null),
    [index, query, kind],
  )
  const recentEntries = useMemo(
    () =>
      index
        ? recent.flatMap((item) => index.find((entry) => entry.kind === item.kind && entry.id === item.id) ?? [])
        : [],
    [index, recent],
  )
  const pages = useMemo(() => {
    const words = foldText(query).split(" ").filter(Boolean)
    const all = CONSOLE_NAV.flatMap((group) => group.items.flatMap((entry) => [entry.route, ...(entry.children ?? [])]))
    if (words.length === 0) return all.slice(0, 4)
    return all
      .filter((route) =>
        words.every((word) => foldText(`${tr(labelKeyOf(route) as never)} ${route.path}`).includes(word)),
      )
      .slice(0, 6)
  }, [query, tr])

  const finish = () => {
    onOpenChange(false)
    setQuery("")
    setKind("all")
  }
  const go = (href: string) => {
    finish()
    router.push(href as never)
  }
  const openEntry = (entry: SearchEntry) => {
    remember({ kind: entry.kind, id: entry.id })
    setRecent(readRecent())
    go(hrefOf(entry))
  }

  const describe = (entry: SearchEntry) => {
    if (entry.kind === "booking") return `${entry.detail[locale]}`
    if (entry.kind === "invoice") {
      const [status, cents] = entry.meta.split(":")
      return [
        entry.detail[locale],
        t(`invoiceStatus.${status as "paid"}`),
        formatMoney(locale, Number(cents), { currency: "USD", precise: true }),
      ].join(separator(locale))
    }
    if (entry.kind === "tour") return t("tourDays", { days: Number(entry.meta) })
    return entry.detail[locale]
  }
  const row = (entry: SearchEntry, prefix = "") => {
    const Icon = ICONS[entry.kind]
    return (
      <CommandItem
        key={`${prefix}${entry.kind}:${entry.id}`}
        value={`${prefix}${entry.kind}:${entry.id}`}
        onSelect={() => openEntry(entry)}
        data-palette-hit={entry.kind}
        data-palette-id={entry.id}
      >
        {entry.kind === "customer" && entry.picture ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarSrc(null, entry.picture)}
            alt=""
            width={32}
            height={32}
            className="size-8 shrink-0 rounded-full bg-muted"
          />
        ) : entry.kind === "tour" && entry.picture ? (
          <KarvanImage
            id={entry.picture}
            alt=""
            sizes="40px"
            ratio="1 / 1"
            className="size-8 shrink-0 rounded-control"
          />
        ) : (
          <span
            className="grid size-8 shrink-0 place-items-center rounded-control bg-muted text-muted-foreground"
            aria-hidden="true"
          >
            <Icon className="size-4" />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          {/* The reference and the name are two isolates: one string with dir="auto" took the reference's direction and read backwards in Persian (LESSONS P7a.4). */}
          <span className="truncate">
            {entry.kind === "booking" || entry.kind === "invoice" ? (
              <>
                <bdi dir="ltr" className="font-mono text-[0.8125rem]">
                  {entry.id}
                </bdi>
                {separator(locale)}
              </>
            ) : null}
            <bdi dir="auto">{entry.title[locale]}</bdi>
          </span>
          <span className="truncate text-xs text-muted-foreground">{describe(entry)}</span>
        </span>
        <span className="console-palette-kind">{t(`kinds.${entry.kind}`)}</span>
      </CommandItem>
    )
  }

  const byKind = (wanted: SearchKind) => result?.hits.filter((hit) => hit.kind === wanted) ?? []
  const nothing = typing && result && result.hits.length === 0 && pages.length === 0

  return (
    <CommandDialog
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : finish())}
      title={t("title")}
      description={t("description")}
      className="top-[8vh] max-w-[calc(100%-1.5rem)] sm:max-w-2xl"
    >
      {/* Our own matching (`searchConsole`), not cmdk's: hundreds of records, in two scripts, folded once. vimBindings off for Ctrl+K (L-7Z8Y). */}
      <Command
        vimBindings={false}
        loop
        shouldFilter={false}
        data-palette="console"
        className="h-[min(38rem,78dvh)] rounded-none! p-0"
      >
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder={t("placeholder")}
          className="h-11 text-base sm:text-sm"
          data-console-palette-input=""
        />
        <div className="console-palette-kinds" role="radiogroup" aria-label={t("filterLabel")}>
          {(["all", ...SEARCH_KINDS] as const).map((item) => (
            <button
              key={item}
              type="button"
              role="radio"
              aria-checked={kind === item}
              className="console-palette-filter"
              onClick={() => setKind(item)}
              data-palette-filter={item}
            >
              {t(`filters.${item}`)}
              {typing && result && item !== "all" ? (
                <span className="console-palette-filter-count">{formatNumber(locale, result.totals[item])}</span>
              ) : null}
            </button>
          ))}
        </div>
        {/* Loading, failed and nothing found sit above the list, not in it: a listbox may hold only options and groups, and a status or an
            alert inside one is axe's aria-required-children (LESSONS P7a.15). The list is empty in all three. */}
        {isPending ? (
          <div className="flex flex-col gap-1.5 p-2" aria-hidden="true">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center text-sm" role="alert">
            <p>{t("loadFailed")}</p>
            <button
              type="button"
              className="text-sm font-semibold text-primary-text underline"
              onClick={() => void refetch()}
            >
              {t("retry")}
            </button>
          </div>
        ) : nothing ? (
          <div className="flex flex-col items-center gap-1 py-10 text-center" role="status" data-palette-none="">
            <Hash aria-hidden="true" className="size-6 text-muted-foreground" />
            <p className="text-sm font-medium">{t("none", { query: query.trim() })}</p>
            <p className="max-w-xs text-xs text-muted-foreground">{t("noneBody")}</p>
          </div>
        ) : null}
        <CommandList className="max-h-none min-h-0 flex-1 overflow-y-auto px-1.5 pb-1.5" data-lenis-prevent="">
          <CommandEmpty>{null}</CommandEmpty>

          {!typing && recentEntries.length > 0 ? (
            <CommandGroup heading={t("sections.recent")}>
              {recentEntries.map((entry) => row(entry, "recent "))}
            </CommandGroup>
          ) : null}

          {typing && result
            ? SEARCH_KINDS.filter((item) => kind === "all" || kind === item).map((item) =>
                byKind(item).length > 0 ? (
                  <CommandGroup
                    key={item}
                    heading={
                      kind === "all" && result.totals[item] > 5
                        ? t("sections.kindMore", { kind: t(`filters.${item}`), count: result.totals[item] })
                        : t(`filters.${item}`)
                    }
                  >
                    {byKind(item).map((entry) => row(entry))}
                  </CommandGroup>
                ) : null,
              )
            : null}

          {kind === "all" && pages.length > 0 ? (
            <CommandGroup heading={t("sections.pages")}>
              {pages.map((route) => (
                <CommandItem
                  key={route.id}
                  value={`page ${route.id}`}
                  onSelect={() => go(route.path)}
                  data-palette-page={route.id}
                >
                  <FileText aria-hidden="true" className="size-4 text-muted-foreground" />
                  {tr(labelKeyOf(route) as never)}
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}

          {kind === "all" && !typing ? (
            <CommandGroup heading={t("sections.create")} className={cn(recentEntries.length > 0 && "border-t")}>
              {SHORTCUTS.filter((shortcut) => shortcut.group === "create").map((shortcut) => (
                <CommandItem
                  key={shortcut.id}
                  value={`create ${shortcut.id}`}
                  onSelect={() => go(shortcutHref(shortcut) as string)}
                  data-palette-create={shortcut.id}
                >
                  <Plus aria-hidden="true" className="size-4" />
                  <span className="min-w-0 flex-1">{t(`create.${shortcut.id as "newBooking"}`)}</span>
                  <Kbd dir="ltr">{shortcut.keys.join(" ")}</Kbd>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
          {!typing && recentEntries.length === 0 && index ? (
            <p className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
              <Clock aria-hidden="true" className="size-3.5" />
              {t("recentHint")}
            </p>
          ) : null}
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
          <button type="button" aria-label={t("hints.close")} onClick={finish} className="sr-only focus:not-sr-only">
            <X aria-hidden="true" className="size-3" />
          </button>
        </div>
      </Command>
    </CommandDialog>
  )
}
