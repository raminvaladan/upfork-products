"use client"

import {
  Building2,
  Clock,
  CornerDownLeft,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  HandCoins,
  Keyboard,
  Layers,
  LineChart,
  Moon,
  Palette,
  Receipt,
  ShieldCheck,
  Sparkles,
  Sun,
  type LucideIcon,
} from "lucide-react"
import { usePathname, useRouter } from "next/navigation"
import * as React from "react"
import { toast } from "sonner"

import { EntityLogo } from "@/components/kit/entity-logo"
import { useShell } from "@/components/shell/shell-provider"
import { usePrivacy } from "@/components/theme/privacy-provider"
import { useThemeCustomizer } from "@/components/theme/theme-customizer-provider"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"
import { useModKey } from "@/hooks/use-platform"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import { entities } from "@/lib/data/entities"
import { searchRecordsFor, type SearchRecordType } from "@/lib/data/shell"
import { navGroups, navItems, pageTitleOf, settingsItem, settingsTabs, type NavItem } from "@/lib/navigation"
import { readRecentPages } from "@/lib/recent-pages"
import { EXPORT_TABLE_EVENT, type ExportTableDetail } from "@/lib/events"
import { siteConfig } from "@/lib/site-config"

/**
 * Actions open the page that owns them with `?sheet=new`; each page's phase reads it to open its create sheet.
 * "Export current table" asks the page's DataTable (phase 3) through a window event.
 */
const actions: { label: string; href: string; icon: LucideIcon; hint: string }[] = [
  { label: "New transaction", href: "/transactions?sheet=new", icon: Receipt, hint: "Payments" },
  { label: "Create invoice", href: "/invoices/create", icon: FilePlus2, hint: "Invoicing" },
  { label: "Add account", href: "/accounts?sheet=new", icon: Building2, hint: "Accounts" },
  { label: "Add card", href: "/cards?sheet=new", icon: CreditCard, hint: "Cards" },
  { label: "Add policy", href: "/insurance-premiums?sheet=new", icon: ShieldCheck, hint: "Obligations" },
  { label: "Add loan", href: "/emis?sheet=new", icon: HandCoins, hint: "Obligations" },
  { label: "Add investment", href: "/investments/equities?sheet=new", icon: LineChart, hint: "Investments" },
  { label: "Add position", href: "/investments/fno?sheet=new", icon: Layers, hint: "Investments" },
  { label: "New reminder", href: "/invoices/reminders?sheet=new", icon: Clock, hint: "Invoicing" },
]

/** The DataTable answers on this event (lib/events.ts): it sets `detail.handled` when it exports. */
export { EXPORT_TABLE_EVENT }

const recordIcon: Record<SearchRecordType, LucideIcon> = { invoice: FileText, transaction: Receipt, holding: LineChart }
const recordHint: Record<SearchRecordType, string> = { invoice: "Invoice", transaction: "Transaction", holding: "Holding" }

const groupOf = new Map<string, string>(navGroups.flatMap((group) => group.items.map((item) => [item.href, group.label])))

function itemFor(path: string): NavItem | undefined {
  return [...navItems, settingsItem].find((item) => item.href === path || item.matches?.test(path))
}

function Hint({ children }: { children: React.ReactNode }) {
  return <span className="ml-auto pl-3 text-caption whitespace-nowrap text-muted-foreground">{children}</span>
}

/** The ⌘K / Ctrl+K command palette (§10.3): navigate, act, reopen recent pages, find records, change preferences. */
export function CommandMenu() {
  const { isOpen, setOpen, close, open } = useShell()
  const router = useRouter()
  const pathname = usePathname()
  const href = useWorkspaceHref()
  const { entityId, setEntity } = useWorkspace()
  const { resolvedMode, setMode } = useThemeCustomizer()
  const privacy = usePrivacy()
  const mod = useModKey()
  const [search, setSearch] = React.useState("")
  const [recent, setRecent] = React.useState<string[]>([])
  const paletteOpen = isOpen("palette")

  function onOpenChange(next: boolean) {
    setOpen("palette", next)
  }

  // Read recent pages when the palette opens (localStorage is client-only).
  const [wasOpen, setWasOpen] = React.useState(false)
  if (paletteOpen !== wasOpen) {
    setWasOpen(paletteOpen)
    if (paletteOpen) {
      setSearch("")
      setRecent(readRecentPages())
    }
  }

  function run(task: () => void) {
    close()
    task()
  }

  function go(path: string) {
    run(() => router.push(href(path)))
  }

  function exportTable() {
    run(() => {
      const detail: ExportTableDetail = { handled: false }
      window.dispatchEvent(new CustomEvent(EXPORT_TABLE_EVENT, { detail }))
      if (!detail.handled) toast("No table on this page", { description: "Open a page with a table, then export it." })
    })
  }

  const recentItems = recent
    .filter((path) => path !== pathname)
    .map((path) => ({ path, item: itemFor(path) }))
    .filter((entry): entry is { path: string; item: NavItem } => Boolean(entry.item))
    .slice(0, 5)

  const query = search.trim()
  // Records are built when someone first searches, for the selected entity.
  const searching = query.length > 0
  const searchRecords = React.useMemo(() => (searching ? searchRecordsFor(entityId) : []), [searching, entityId])

  return (
    <CommandDialog
      open={paletteOpen}
      onOpenChange={onOpenChange}
      title="Command palette"
      description="Search pages, actions and records"
      showCloseButton={false}
      className="top-[12%] translate-y-0 rounded-xl border bg-popover shadow-lg sm:max-w-xl"
    >
      <CommandInput
        value={search}
        onValueChange={setSearch}
        placeholder="Search pages, actions, invoices, holdings…"
        className="text-body"
      />
      <CommandList className="max-h-[min(26rem,60svh)] px-1 pb-1">
        <CommandEmpty>
          <div className="flex flex-col items-center gap-1.5 px-6 py-4">
            <p className="text-body-strong">No results for “{query}”</p>
            <p className="text-small text-muted-foreground">
              Try a page name, an invoice number such as 5099, a ticker, or an action like “add card”.
            </p>
          </div>
        </CommandEmpty>

        {!query && recentItems.length > 0 && (
          <>
            <CommandGroup heading="Recent">
              {recentItems.map(({ path, item }) => (
                <CommandItem key={`recent-${path}`} value={`recent ${path}`} onSelect={() => go(path)}>
                  <item.icon strokeWidth={1.75} />
                  {pageTitleOf(item)}
                  <Hint>{groupOf.get(item.href) ?? "Workspace"}</Hint>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        <CommandGroup heading="Navigate">
          {navItems.map((item) => (
            <CommandItem
              key={item.href}
              value={`go ${pageTitleOf(item)}`}
              keywords={[item.title, groupOf.get(item.href) ?? ""]}
              onSelect={() => go(item.href)}
            >
              <item.icon strokeWidth={1.75} />
              {pageTitleOf(item)}
              <Hint>{groupOf.get(item.href)}</Hint>
              {item.jump && (
                <CommandShortcut className="ml-2 flex gap-1 tracking-normal">
                  <Kbd>G</Kbd>
                  <Kbd>{item.jump.toUpperCase()}</Kbd>
                </CommandShortcut>
              )}
            </CommandItem>
          ))}
          {settingsTabs.map((tab) => (
            <CommandItem
              key={tab.slug}
              value={`go settings ${tab.title}`}
              keywords={["settings", "preferences"]}
              onSelect={() => go(`/settings/${tab.slug}`)}
            >
              <settingsItem.icon strokeWidth={1.75} />
              Settings: {tab.title}
              <Hint>Workspace</Hint>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />
        <CommandGroup heading="Actions">
          {actions.map((action) => (
            <CommandItem key={action.label} value={action.label} keywords={["new", "add", "create"]} onSelect={() => go(action.href)}>
              <action.icon strokeWidth={1.75} />
              {action.label}
              <Hint>{action.hint}</Hint>
            </CommandItem>
          ))}
          <CommandItem value="Export current table" keywords={["csv", "download"]} onSelect={exportTable}>
            <Download strokeWidth={1.75} />
            Export current table
            <Hint>CSV</Hint>
          </CommandItem>
        </CommandGroup>

        {query && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Records">
              {searchRecords.map((record) => {
                const Icon = recordIcon[record.type]
                return (
                  <CommandItem
                    key={record.id}
                    value={`${record.type === "invoice" ? "open " : ""}${record.title} ${record.subtitle}`}
                    keywords={record.keywords}
                    onSelect={() => go(record.href)}
                  >
                    <Icon strokeWidth={1.75} />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate">
                        {record.type === "invoice" ? `Open ${record.title.replace("Invoice", "invoice")}` : record.title}
                      </span>
                      <span className="truncate text-caption text-muted-foreground">{record.subtitle}</span>
                    </span>
                    <Hint>{recordHint[record.type]}</Hint>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </>
        )}

        <CommandSeparator />
        <CommandGroup heading="Preferences">
          <CommandItem
            value={`Toggle theme ${resolvedMode === "dark" ? "light" : "dark"} mode`}
            onSelect={() => run(() => setMode(resolvedMode === "dark" ? "light" : "dark"))}
          >
            {resolvedMode === "dark" ? <Sun strokeWidth={1.75} /> : <Moon strokeWidth={1.75} />}
            Switch to {resolvedMode === "dark" ? "light" : "dark"} mode
            <Hint>Theme</Hint>
          </CommandItem>
          <CommandItem value="Toggle privacy hide amounts" onSelect={() => run(privacy.toggle)}>
            {privacy.hidden ? <Eye strokeWidth={1.75} /> : <EyeOff strokeWidth={1.75} />}
            {privacy.hidden ? "Show amounts" : "Hide amounts"}
            <CommandShortcut className="ml-auto flex gap-1 tracking-normal">
              <Kbd>{mod}</Kbd>
              <Kbd>.</Kbd>
            </CommandShortcut>
          </CommandItem>
          {entities
            .filter((entity) => entity.id !== entityId)
            .map((entity) => (
              <CommandItem
                key={entity.id}
                value={`Switch entity ${entity.name}`}
                keywords={[entity.currency, entity.country]}
                onSelect={() => run(() => setEntity(entity.id))}
              >
                <EntityLogo name={entity.name} size="xs" className="size-5 rounded-[5px] text-[0.5625rem]" />
                Switch to {entity.shortName}
                <Hint>{entity.currency}</Hint>
              </CommandItem>
            ))}
          <CommandItem value="Appearance theme customizer" onSelect={() => run(() => open("customizer"))}>
            <Palette strokeWidth={1.75} />
            Appearance…
            <Hint>Preset, font, density</Hint>
          </CommandItem>
          <CommandItem value={`Ask ${siteConfig.name} assistant`} onSelect={() => run(() => open("assistant"))}>
            <Sparkles strokeWidth={1.75} />
            Ask {siteConfig.name}
            <Hint>Assistant</Hint>
          </CommandItem>
          <CommandItem value="Keyboard shortcuts" onSelect={() => run(() => open("shortcuts"))}>
            <Keyboard strokeWidth={1.75} />
            Keyboard shortcuts
            <CommandShortcut className="ml-auto tracking-normal">
              <Kbd>?</Kbd>
            </CommandShortcut>
          </CommandItem>
        </CommandGroup>
      </CommandList>
      <div className="flex items-center gap-4 border-t px-4 py-2.5 text-caption text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
          to move
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>
            <CornerDownLeft aria-hidden />
          </Kbd>
          to open
        </span>
        <span className="ml-auto flex items-center gap-1.5">
          <Kbd>Esc</Kbd>
          to close
        </span>
      </div>
    </CommandDialog>
  )
}
