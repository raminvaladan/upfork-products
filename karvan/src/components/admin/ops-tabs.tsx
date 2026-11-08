"use client"

import { useLocale } from "next-intl"

import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"

/**
 * PageHeader's tab strip on its own (P7b), for a record's page whose summary and quick actions sit between its title and its tabs: a booking,
 * a manifest. Same classes, so the same look and the same tests (`data-page-tab`).
 */
export function OpsTabs({ label, tabs, tab, onTab }: { label: string; tabs: readonly { id: string; label: string; count?: number }[]; tab: string; onTab: (id: string) => void }) {
  const locale = useLocale() as Locale
  return (
    <div role="tablist" aria-label={label} className="console-page-tabs ops-tabs" data-page-tabs="">
      {tabs.map((item) => (
        <button key={item.id} type="button" role="tab" aria-selected={item.id === tab} className="console-page-tab" onClick={() => onTab(item.id)} data-page-tab={item.id}>
          {item.label}
          {item.count !== undefined ? <span className="console-page-tab-count">{formatNumber(locale, item.count)}</span> : null}
        </button>
      ))}
    </div>
  )
}
