"use client"

import { useLocale } from "next-intl"
import { useRef, type ReactNode } from "react"

import { ConsentSlot, DemoPill, useDockMeasure } from "@/components/site/dock/dock-parts"
import { LazyIntl } from "@/components/site/lazy"
import { panelLoaders } from "@/components/site/panels/open"
import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"
import { useShellUi } from "@/stores/shell-ui"

function DemoPanel() {
  const locale = useLocale() as Locale
  const open = useShellUi((state) => state.panels.demo)
  const setPanel = useShellUi((state) => state.setPanel)
  if (open === undefined) return null
  const loaded = panelLoaders.demo.peek(locale)
  if (!loaded) return null
  return (
    <LazyIntl messages={loaded.messages}>
      <loaded.Component open={Boolean(open)} onOpenChange={(next) => setPanel("demo", next)} />
    </LazyIntl>
  )
}

/**
 * What floats on a focused page: the consent card, the Demo Navigator's pill, the page's own bar and, in My Karvan, the phone's tab bar, in the site's own dock so they can't land on each other. No back-to-top, no concierge (DECISIONS P5a): each would float over a form someone is filling in, and the concierge would load the book.
 */
export function FocusedDock({ tabs }: { tabs?: ReactNode } = {}) {
  const dock = useRef<HTMLDivElement>(null)
  const column = useRef<HTMLDivElement>(null)
  const corners = useRef<HTMLDivElement>(null)
  useDockMeasure(dock, column, corners)
  return (
    <>
      <div ref={dock} data-dock="" className="dock">
        <div ref={column} className="dock-column">
          <div className="dock-consent">
            <ConsentSlot />
          </div>
          <div id="dock-page-bar" className="dock-bar empty:hidden" />
          {tabs ? <div className="dock-tabs">{tabs}</div> : null}
        </div>
        <div ref={corners} className="dock-corners">
          {siteConfig.demoMode ? <DemoPill /> : null}
        </div>
      </div>
      <DemoPanel />
    </>
  )
}
