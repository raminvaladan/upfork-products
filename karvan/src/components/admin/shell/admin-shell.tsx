"use client"

import { LayoutDashboard, Menu, Search, Ticket, Users } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useCallback, type ReactNode } from "react"
import { create } from "zustand"

import { BottomTabs } from "@/components/site/dock/bottom-tabs"
import { openPanel } from "@/components/site/panels/open"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import type { Locale } from "@/lib/i18n/locales"
import { usePathname, useRouter } from "@/lib/i18n/navigation"
import { useThemeStore } from "@/stores/theme"

import { CONSOLE_NAV, labelKeyOf, routeMatches } from "./nav"
import { shortcutHref, useConsoleShortcuts, type Shortcut } from "./shortcuts"
import { ConsoleSidebar, consoleRail } from "./sidebar"
import { ConsoleTopBar } from "./top-bar"

/** The phone's menu sheet: opened from the top bar's menu button or the tab bar's last tab. */
const useConsoleMenu = create<{ open: boolean | null; setOpen: (open: boolean) => void }>((set) => ({ open: null, setOpen: (open) => set({ open }) }))

function MenuSheet() {
  const t = useTranslations("admin.shell")
  const open = useConsoleMenu((state) => state.open)
  const setOpen = useConsoleMenu((state) => state.setOpen)
  if (open === null) return null
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="start" className="console-menu-sheet w-[min(20rem,88vw)] gap-0 p-0" data-console-menu-sheet="">
        <SheetTitle className="sr-only">{t("menuTitle")}</SheetTitle>
        <SheetDescription className="sr-only">{t("menuBody")}</SheetDescription>
        <ConsoleSidebar inSheet onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  )
}

/**
 * Karvan Ops' app shell (§10.1, §15): no marketing header or footer. The sidebar folds to a rail and widens by its edge, both from <html>
 * attributes the boot script sets (`lib/shell/rail.ts`, shared with My Karvan); under 768 px a menu sheet and the phone's tab bar take its
 * place. The keyboard's shortcuts run from here.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const locale = useLocale() as Locale
  const router = useRouter()
  const setOpen = useConsoleMenu((state) => state.setOpen)
  const run = useCallback(
    (shortcut: Shortcut) => {
      if (shortcut.action === "help") return void openPanel("consoleShortcuts", locale)
      if (shortcut.action === "search") return void openPanel("consolePalette", locale)
      if (shortcut.action === "fold") return consoleRail.setRail(!consoleRail.readRail())
      if (shortcut.action === "theme") {
        const theme = useThemeStore.getState()
        return theme.setMode(theme.resolved === "dark" ? "light" : "dark")
      }
      const href = shortcutHref(shortcut)
      if (href) router.push(href as never)
    },
    [locale, router],
  )
  useConsoleShortcuts(run)
  return (
    <div className="admin-app" data-admin-app="">
      <ConsoleSidebar />
      <div className="console-column">
        <ConsoleTopBar onMenu={() => setOpen(true)} />
        <main id="main-content" tabIndex={-1} className="console-main outline-hidden">
          {children}
        </main>
      </div>
      <MenuSheet />
    </div>
  )
}

/** The phone's five: the dashboard, bookings, customers, search, and the whole menu. */
export function AdminTabs() {
  const t = useTranslations("admin.shell")
  const tr = useTranslations("routes")
  const locale = useLocale() as Locale
  const path = usePathname()
  const open = useConsoleMenu((state) => state.open)
  const setOpen = useConsoleMenu((state) => state.setOpen)
  const items = CONSOLE_NAV.flatMap((group) => group.items)
  const pick = (id: string) => items.find((entry) => entry.id === id)
  const tab = (id: string, Icon: typeof Ticket) => {
    const entry = pick(id)
    if (!entry) return null
    return { id, href: entry.route.path, Icon, label: tr(labelKeyOf(entry.route) as never), current: routeMatches(entry.route, path) }
  }
  const tabs = [tab("admin.dashboard", LayoutDashboard), tab("admin.bookings", Ticket), tab("admin.customers", Users)].filter((value) => value !== null)
  return (
    <BottomTabs
      label={t("tabsLabel")}
      className="when-member"
      tabs={[
        ...tabs,
        { id: "search", Icon: Search, label: t("searchShort"), current: false, onSelect: () => void openPanel("consolePalette", locale), expanded: false },
        { id: "menu", Icon: Menu, label: t("menuShort"), current: false, onSelect: () => setOpen(true), expanded: open === true },
      ]}
    />
  )
}
