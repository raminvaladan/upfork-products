"use client"

import { useLocale } from "next-intl"
import { useEffect, useRef } from "react"

import { LazyIntl } from "@/components/site/lazy"
import type { Locale } from "@/lib/i18n/locales"
import { useShellUi, type PanelName } from "@/stores/shell-ui"

import { openPanel, panelLoaders, popoverLoaderOf } from "./open"

const NAMES = Object.keys(panelLoaders) as PanelName[]

/** The console's ⌘K is its own palette over the book (P7a); the keys typed while it loads land in it the same way (P3.11). */
export type PanelsHostProps = { palette?: Extract<PanelName, "palette" | "consolePalette"> }

/** Renders what has been opened, once its chunk has arrived, and the keyboard shortcuts that reach for the palette (§7.3). */
export function PanelsHost({ palette = "palette" }: PanelsHostProps = {}) {
  const locale = useLocale() as Locale
  const panels = useShellUi((state) => state.panels)
  const setPanel = useShellUi((state) => state.setPanel)
  const popover = useShellUi((state) => state.popover)
  const setPopover = useShellUi((state) => state.setPopover)
  const paletteRequested = useRef(false)

  useEffect(() => {
    // From the shortcut until the palette is open, what's typed is kept for its input.
    const request = () => {
      paletteRequested.current = true
      void openPanel(palette, locale).finally(() => {
        // Open is not yet typeable: the dialog mounts, then moves focus to its field, and a key in between landed on the dialog and was
        // lost ("TRV-Y5T" arrived as "TV-Y5T", LESSONS P7a.18). Keys stay the field's until a field has focus, or for a second at most.
        let frames = 0
        const settle = () => {
          if (document.activeElement?.matches("input, textarea, [contenteditable='true']") || ++frames > 60)
            paletteRequested.current = false
          else requestAnimationFrame(settle)
        }
        requestAnimationFrame(settle)
      })
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return
      // Before any defaultPrevented check: cmdk's vim bindings take Ctrl+K inside the palette (UpFork L-7Z8Y).
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        const ui = useShellUi.getState()
        if (ui.panels[palette]) ui.setPanel(palette, false)
        else request()
        return
      }
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement
      const inField = Boolean(target.closest("input, textarea, select, [contenteditable='true']"))
      const ui = useShellUi.getState()
      // Before the dialog check: while the palette is on its way, a key on its still-unfocused dialog is the field's too.
      if (paletteRequested.current && !inField && event.key.length === 1) {
        event.preventDefault()
        ui.setPaletteSeed(ui.paletteSeed + event.key)
        return
      }
      if (inField || target.closest("[role='dialog']")) return
      if (event.key !== "/") return
      event.preventDefault()
      request()
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [locale, palette])

  const loadedPopover = popover ? popoverLoaderOf(popover.name).peek(locale) : undefined

  return (
    <>
      {NAMES.map((name) => {
        // Panels stay mounted after their first open (`undefined` until then), so they can animate out and keep their state.
        if (panels[name] === undefined) return null
        const loaded = panelLoaders[name].peek(locale)
        if (!loaded) return null
        return (
          <LazyIntl key={name} messages={loaded.messages}>
            <loaded.Component open={Boolean(panels[name])} onOpenChange={(open) => setPanel(name, open)} />
          </LazyIntl>
        )
      })}
      {popover && loadedPopover ? (
        <LazyIntl messages={loadedPopover.messages}>
          <loadedPopover.Component name={popover.name} anchor={popover.anchor} onClose={() => setPopover(null)} />
        </LazyIntl>
      ) : null}
    </>
  )
}
