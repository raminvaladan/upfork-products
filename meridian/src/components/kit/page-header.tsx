"use client"

import { CircleCheck, Info, OctagonAlert, TriangleAlert, X, type LucideIcon } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Page anatomy (§11.1, fixes D32): title, one muted line, meta chips, actions on the right (the last one primary), and an
 * optional full-width sub-navigation under a bottom border. Every page starts with it.
 */
export function PageHeader({
  title,
  description,
  meta,
  actions,
  children,
  level = 1,
  className,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  /** Chips after the description ("Updated 2 min ago", a live indicator). */
  meta?: React.ReactNode
  /** Buttons, secondary first, the primary last. */
  actions?: React.ReactNode
  /** Tabs or a segmented sub-navigation, full width under the header. */
  children?: React.ReactNode
  /** The page's h1; 2 when the header is shown inside another page (the kit's demo). */
  level?: 1 | 2
  className?: string
}) {
  const Heading = level === 1 ? "h1" : "h2"
  return (
    <header className={cn("flex flex-col gap-4", children && "border-b pb-0", className)}>
      {/* the title keeps at least 20rem: where the actions would squeeze it (Budget at 768px), they wrap under it */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1 sm:grow sm:basis-80">
          <Heading className="text-h1 text-balance text-foreground">{title}</Heading>
          {(description || meta) && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-small text-muted-foreground">
              {description && <p className="text-pretty">{description}</p>}
              {description && meta && <span aria-hidden className="max-sm:hidden">·</span>}
              {meta}
            </div>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children && <div className="-mb-px">{children}</div>}
    </header>
  )
}

export type AlertTone = "negative" | "warning" | "positive" | "info"

const alertStyle: Record<AlertTone, { box: string; icon: LucideIcon }> = {
  negative: { box: "bg-negative-soft border-negative/25 text-negative-text", icon: OctagonAlert },
  warning: { box: "bg-warning-soft border-warning/30 text-warning-text", icon: TriangleAlert },
  positive: { box: "bg-positive-soft border-positive/25 text-positive-text", icon: CircleCheck },
  info: { box: "bg-info-soft border-info/25 text-info-text", icon: Info },
}

/**
 * The one-line alert under a page header (§7.2, §11.1): soft intent background, its icon, the message, an action and
 * a dismiss button. role="status" for news, "alert" only for negative ones.
 */
export function AlertBanner({
  tone,
  children,
  actions,
  onDismiss,
  className,
}: {
  tone: AlertTone
  children: React.ReactNode
  actions?: React.ReactNode
  onDismiss?: () => void
  className?: string
}) {
  const { box, icon: Icon } = alertStyle[tone]
  return (
    <div
      role={tone === "negative" ? "alert" : "status"}
      data-tone={tone}
      className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-4 py-3 text-body", box, className)}
    >
      <Icon aria-hidden strokeWidth={1.75} className="size-4.5 shrink-0" />
      <p className="min-w-0 flex-1 text-pretty">{children}</p>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      {onDismiss && (
        <Button variant="ghost" size="icon" className="-mr-1 size-8 text-current hover:bg-card/60" onClick={onDismiss} aria-label="Dismiss">
          <X strokeWidth={1.75} />
        </Button>
      )}
    </div>
  )
}
