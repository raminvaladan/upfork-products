"use client"

import type { ComponentType } from "react"

import { createLoader, shellSignal } from "@/components/site/lazy"
import type { Locale } from "@/lib/i18n/locales"
import { useShellUi, type ConsolePopoverName, type PanelName, type PopoverName, type SitePopoverName } from "@/stores/shell-ui"

export type PanelProps = { open: boolean; onOpenChange: (open: boolean) => void }

/** One chunk and one strings file per panel, so opening the palette never pays for the Demo Navigator. */
export const panelLoaders = {
  palette: createLoader("palette", () => import("@/components/site/palette/command-palette").then((module) => module.CommandPalette as ComponentType<PanelProps>)),
  concierge: createLoader("concierge", () => import("@/components/site/concierge/concierge-panel").then((module) => module.ConciergePanel as ComponentType<PanelProps>)),
  demo: createLoader("demo", () => import("@/components/site/demo/demo-navigator").then((module) => module.DemoNavigator as ComponentType<PanelProps>)),
  customizer: createLoader("customizer", () => import("@/components/site/customizer/theme-customizer").then((module) => module.ThemeCustomizer as ComponentType<PanelProps>)),
  mobileMenu: createLoader("menus", () => import("@/components/site/header/mobile-menu").then((module) => module.MobileMenu as ComponentType<PanelProps>)),
  searchSheet: createLoader("search", () => import("@/components/site/search/console-sheet").then((module) => module.ConsoleSheet as ComponentType<PanelProps>)),
  // The console's (P7a): ⌘K over the book, and the shortcuts sheet.
  consolePalette: createLoader("consolePalette", () => import("@/components/admin/shell/console-palette").then((module) => module.ConsolePalette as ComponentType<PanelProps>)),
  consoleShortcuts: createLoader("consoleShortcuts", () => import("@/components/admin/shell/shortcuts-dialog").then((module) => module.ShortcutsDialog as ComponentType<PanelProps>)),
} satisfies Record<PanelName, unknown>

type PopoverComponent = ComponentType<{ name: PopoverName; anchor: HTMLElement; onClose: () => void }>
const sitePopovers = createLoader("popovers", () => import("@/components/site/header/utility-popovers").then((module) => module.UtilityPopovers as PopoverComponent))
/** The console's popovers have their own chunk and strings, so the site never pays for them (P7a). */
const consolePopovers = createLoader("consoleInbox", () => import("@/components/admin/shell/console-popovers").then((module) => module.ConsolePopovers as PopoverComponent))
const CONSOLE_POPOVERS: readonly ConsolePopoverName[] = ["consoleInbox"]
/** Which chunk holds a popover. */
export const popoverLoaderOf = (name: PopoverName) => ((CONSOLE_POPOVERS as readonly string[]).includes(name) ? consolePopovers : sitePopovers)
export type { SitePopoverName }

export function preloadPanel(name: PanelName, locale: Locale) {
  void panelLoaders[name].load(locale).catch(() => undefined)
}

export function preloadPopovers(locale: Locale, name: PopoverName = "locale") {
  void popoverLoaderOf(name).load(locale).catch(() => undefined)
}

const withSignal = async (load: () => Promise<unknown>, ready: boolean) => {
  if (!ready) shellSignal.start()
  try {
    await load()
    return true
  } catch {
    shellSignal.failed()
    return false
  } finally {
    if (!ready) shellSignal.done()
  }
}

/** Loads a panel if it must, then opens it. The button that asked keeps focus until then, so the dialog has somewhere to give it back. */
export async function openPanel(name: PanelName, locale: Locale) {
  const loader = panelLoaders[name]
  if (await withSignal(() => loader.load(locale), Boolean(loader.peek(locale)))) useShellUi.getState().setPanel(name, true)
}

export async function togglePopover(name: PopoverName, anchor: HTMLElement, locale: Locale) {
  const ui = useShellUi.getState()
  if (ui.popover?.name === name) {
    ui.setPopover(null)
    return
  }
  const loader = popoverLoaderOf(name)
  if (await withSignal(() => loader.load(locale), Boolean(loader.peek(locale)))) useShellUi.getState().setPopover({ name, anchor })
}
