"use client"

import { useEffect, useState, type ComponentType } from "react"

import { createLoader, LazyIntl, shellSignal, type Loaded } from "@/components/site/lazy"
import type { Locale } from "@/lib/i18n/locales"

/**
 * The tours pages' on-intent dialogs (quick view, price alert, ask a question, share, booking sheet): one `import()` and one strings file each, opened from anywhere, with focus handed back to
 * whatever opened them. Same idea as the shell's panels (DECISIONS P3.2), so a dialog opens complete or not at all, and a failed load is a toast, never an error page.
 */
type PanelProps = { open: boolean; onOpenChange: (open: boolean) => void; [key: string]: unknown }
type Panel = ComponentType<PanelProps>

const loaders = {
  quick: createLoader("toursPanels", () =>
    import("./quick-view").then((module) => module.QuickView as unknown as Panel),
  ),
  alert: createLoader("toursPanels", () =>
    import("./price-alert").then((module) => module.PriceAlert as unknown as Panel),
  ),
  ask: createLoader("toursPanels", () =>
    import("../detail/ask-question").then((module) => module.AskQuestion as unknown as Panel),
  ),
}

export type TourPanelName = keyof typeof loaders

type Showing = {
  name: TourPanelName
  loaded: Loaded<Panel>
  props: Record<string, unknown>
  trigger: HTMLElement | null
  open: boolean
} | null

let show: ((value: Showing) => void) | null = null

export const preloadTourPanel = (name: TourPanelName, locale: Locale) =>
  void loaders[name].load(locale).catch(() => undefined)

export async function openTourPanel(
  name: TourPanelName,
  locale: Locale,
  props: Record<string, unknown>,
  trigger: HTMLElement | null,
) {
  shellSignal.start()
  try {
    const loaded = await loaders[name].load(locale)
    show?.({ name, loaded, props, trigger, open: true })
  } catch {
    shellSignal.failed()
  } finally {
    shellSignal.done()
  }
}

/** Put one on a page. It renders nothing until a panel is asked for. */
export function TourPanels() {
  const [showing, setShowing] = useState<Showing>(null)
  useEffect(() => {
    show = setShowing
    return () => {
      show = null
    }
  }, [])
  if (!showing) return null
  const { Component, messages } = showing.loaded
  return (
    <LazyIntl messages={messages}>
      <Component
        {...showing.props}
        open={showing.open}
        onOpenChange={(open) => {
          setShowing({ ...showing, open })
          if (!open) showing.trigger?.focus({ preventScroll: true })
        }}
      />
    </LazyIntl>
  )
}
