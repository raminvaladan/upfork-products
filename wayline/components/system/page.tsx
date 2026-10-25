"use client"

import { useEffect } from "react"
import { cn } from "@/lib/utils"
import { useShell, type Crumb } from "@/lib/shell-store"

/** Sets the header breadcrumbs for the current page. */
export function useCrumbs(crumbs: Crumb[]) {
  const set = useShell((s) => s.setCrumbs)
  const key = JSON.stringify(crumbs)
  useEffect(() => {
    set(JSON.parse(key))
  }, [key, set])
}

export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-[var(--gutter)] px-4 pt-4 pb-10 sm:px-6 sm:pt-5", className)}>{children}</div>
}

interface PageHeaderProps {
  title: React.ReactNode
  /** Mono ID shown before the title on detail pages. */
  id?: string
  badge?: React.ReactNode
  meta?: React.ReactNode
  actions?: React.ReactNode
  description?: React.ReactNode
  className?: string
  strike?: boolean
}

export function PageHeader({ title, id, badge, meta, actions, description, className, strike }: PageHeaderProps) {
  return (
    <div className={cn("relative flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {id && <span className={cn("num rounded-md border bg-surface px-2 py-0.5 text-[13px] text-muted-foreground", strike && "line-through")}>{id}</span>}
          <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] sm:text-[28px] sm:leading-[34px]">{title}</h1>
          {badge}
        </div>
        {description && <p className="mt-1 max-w-[70ch] text-[14px] text-muted-foreground">{description}</p>}
        {meta && <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">{meta}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function MetaSep() {
  return <span aria-hidden className="text-faint-foreground">·</span>
}

interface CardProps {
  title?: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
  className?: string
  bodyClassName?: string
  id?: string
  /** No padding in the body (tables, maps). */
  flush?: boolean
}

/** The one card: h3 sans title, optional description and actions, 20 px padding (16 compact). */
export function Card({ title, description, actions, children, className, bodyClassName, id, flush }: CardProps) {
  return (
    <section id={id} className={cn("flex min-w-0 flex-col rounded-[var(--radius)] border bg-surface shadow-card", className)}>
      {(title || actions) && (
        <header className={cn("flex items-start justify-between gap-3 px-[var(--card-p)] pt-[calc(var(--card-p)-2px)]", flush ? "pb-3" : "pb-0")}>
          <div className="min-w-0">
            {title && <h3 className="text-[15px] leading-6 font-semibold tracking-[-0.01em]">{title}</h3>}
            {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
        </header>
      )}
      <div className={cn(flush ? "" : "p-[var(--card-p)]", title && !flush && "pt-3", "min-h-0 flex-1", bodyClassName)}>{children}</div>
    </section>
  )
}

/** Label / value list used in detail side panels. */
export function Facts({ rows, className }: { rows: Array<[React.ReactNode, React.ReactNode] | null | false>; className?: string }) {
  return (
    <dl className={cn("divide-y divide-dashed", className)}>
      {rows.filter(Boolean).map((r, i) => {
        const [k, v] = r as [React.ReactNode, React.ReactNode]
        return (
          <div key={i} className="flex items-start justify-between gap-4 py-2 text-[13px]">
            <dt className="shrink-0 text-muted-foreground">{k}</dt>
            <dd className="min-w-0 text-end">{v}</dd>
          </div>
        )
      })}
    </dl>
  )
}

export function Overline({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("micro text-faint-foreground", className)}>{children}</p>
}
