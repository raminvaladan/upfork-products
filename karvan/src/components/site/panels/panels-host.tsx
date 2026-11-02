"use client"

import { useLocale } from "next-intl"
import { useEffect, useRef } from "react"

import { LazyIntl } from "@/components/site/lazy"
import type { Locale } from "@/lib/i18n/locales"
import { useShellUi, type PanelName } from "@/stores/shell-ui"

import { openPanel, panelLoaders, popoverLoader } from "./open"

const NAMES = Object.keys(panelLoaders) as PanelName[]

/** Renders what has been opened, once its chunk has arrived, and the keyboard shortcuts that reach for the palette (§7.3). */
export function PanelsHost() {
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
      void openPanel("palette", locale).finally(() => {
        paletteRequested.current = false
      })
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return
      // Before any defaultPrevented check: cmdk's vim bindings take Ctrl+K inside the palette (UpFork L-7Z8Y).
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        const ui = useShellUi.getState()
        if (ui.panels.palette) ui.setPanel("palette", false)
        else request()
        return
      }
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement
      if (target.closest("input, textarea, select, [contenteditable='true'], [role='dialog']")) return
      const ui = useShellUi.getState()
      if (paletteRequested.current && !ui.panels.palette && event.key.length === 1) {
        event.preventDefault()
        ui.setPaletteSeed(ui.paletteSeed + event.key)
        return
      }
      if (event.key !== "/") return
      event.preventDefault()
      request()
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [locale])

  const loadedPopover = popover ? popoverLoader.peek(locale) : undefined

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
