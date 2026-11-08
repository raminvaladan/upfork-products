"use client"

import { RefreshCw } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import type { ReactNode } from "react"

import { useNow } from "@/lib/clock-react"
import { formatNumber, formatTimeAgo } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

export type PageHeaderTab = { id: string; label: string; count?: number; href?: string }

/**
 * The console's page head (§10.1), one for every page: a title, a sentence, the page's actions (the first is primary), optional tabs, and
 * when the data was read with a refresh beside it. P7b–P7g write `<PageHeader title=… actions=… />` and nothing else at the top.
 */
export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  tabs,
  tab,
  onTab,
  updatedAt,
  onRefresh,
  refreshing,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  eyebrow?: ReactNode
  /** Buttons or links, primary first; they wrap under the title on a phone. */
  actions?: ReactNode
  tabs?: readonly PageHeaderTab[]
  tab?: string
  onTab?: (id: string) => void
  /** When the shown data was read, in ms; with `onRefresh` it reads "Updated 2 minutes ago" and a refresh button. */
  updatedAt?: number
  onRefresh?: () => void
  refreshing?: boolean
  className?: string
}) {
  const t = useTranslations("admin.page")
  const locale = useLocale() as Locale
  const now = useNow()
  return (
    <header className={cn("console-page-head", className)} data-page-header="">
      <div className="console-page-titles">
        {eyebrow ? <p className="console-page-eyebrow">{eyebrow}</p> : null}
        <h1 className="console-page-title">{title}</h1>
        {description ? <p className="console-page-description">{description}</p> : null}
      </div>
      {actions || onRefresh ? (
        <div className="console-page-actions">
          {onRefresh ? (
            <span className="console-page-updated" aria-live="polite">
              {/* Its place is kept, invisible, until the data and the clock arrive: the actions beside it don't move (CLS 0, P7b). */}
              <span className={cn("max-sm:hidden", !(updatedAt && now) && "invisible")} aria-hidden={updatedAt && now ? undefined : true}>
                {t("updated", { when: updatedAt && now ? formatTimeAgo(locale, new Date(updatedAt).toISOString(), now) : formatTimeAgo(locale, new Date(0).toISOString(), 0) })}
              </span>
              <button type="button" className="header-control" onClick={onRefresh} disabled={refreshing} aria-label={t("refresh")} data-page-refresh="">
                <RefreshCw aria-hidden="true" className={cn("size-4", refreshing && "console-spin")} />
              </button>
            </span>
          ) : null}
          {actions}
        </div>
      ) : null}
      {tabs && tabs.length > 0 ? (
        <div role="tablist" aria-label={typeof title === "string" ? title : undefined} className="console-page-tabs" data-page-tabs="">
          {tabs.map((item) => (
            <button key={item.id} type="button" role="tab" aria-selected={item.id === tab} className="console-page-tab" onClick={() => onTab?.(item.id)} data-page-tab={item.id}>
              {item.label}
              {item.count !== undefined ? <span className="console-page-tab-count">{formatNumber(locale, item.count)}</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </header>
  )
}
