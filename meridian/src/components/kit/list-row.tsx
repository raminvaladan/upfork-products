import Link from "@/components/kit/intent-link"
import * as React from "react"

import { EntityLogo } from "@/components/kit/entity-logo"
import { Meter, type MeterTone } from "@/components/kit/meter"
import { StatusBadge } from "@/components/kit/status-badge"
import { parts, type ISODay } from "@/lib/data/dates"
import { daysFromNow, formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"

/**
 * List rows (§11.3). A row with a destination is one link (the whole row), hovers with an accent wash and keeps its
 * focus ring; a row without one is plain. Values are tabular and right-aligned.
 */

type RowShellProps = {
  href?: string
  onClick?: () => void
  className?: string
  children: React.ReactNode
  /** Accessible name for a clickable row (defaults to its text). */
  ariaLabel?: string
}

function RowShell({ href, onClick, className, children, ariaLabel }: RowShellProps) {
  const classes = cn(
    "-mx-2 flex min-w-0 items-center gap-3 rounded-lg p-2",
    (href || onClick) &&
      "transition-colors duration-(--dur-fast) hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
    className,
  )
  if (href) {
    return (
      <Link href={href} className={classes} aria-label={ariaLabel}>
        {children}
      </Link>
    )
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cn(classes, "w-[calc(100%+1rem)] text-left")} aria-label={ariaLabel}>
        {children}
      </button>
    )
  }
  return <div className={classes}>{children}</div>
}

export type ListRowProps = Omit<RowShellProps, "children"> & {
  title: React.ReactNode
  subtitle?: React.ReactNode
  /** The left visual: an EntityLogo by default (from `logoName`), or any node (an IconChip). */
  leading?: React.ReactNode
  logoName?: string
  /** Right side: the value (tabular) and a secondary line (delta, chip, date). */
  value?: React.ReactNode
  secondary?: React.ReactNode
  /** Something under the text (a RankedBarRow's meter). */
  below?: React.ReactNode
}

export function ListRow({ title, subtitle, leading, logoName, value, secondary, below, ...shell }: ListRowProps) {
  return (
    <RowShell {...shell}>
      {leading ?? (logoName ? <EntityLogo name={logoName} size="md" /> : null)}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex min-w-0 items-baseline justify-between gap-3">
          <span className="min-w-0 truncate text-body-strong text-foreground">{title}</span>
          {value !== undefined && <span className="shrink-0 text-body-strong text-foreground tabular-nums">{value}</span>}
        </div>
        {(subtitle || secondary) && (
          <div className="flex min-w-0 items-center justify-between gap-3">
            <span className="min-w-0 truncate text-small text-muted-foreground">{subtitle}</span>
            {secondary && <span className="shrink-0 text-small text-muted-foreground tabular-nums">{secondary}</span>}
          </div>
        )}
        {below}
      </div>
    </RowShell>
  )
}

/** A ListRow with a 6px meter under it (§11.3): share of a total, payoff, OI change. */
export function RankedBarRow({
  share,
  meterTone = "primary",
  meterLabel,
  ...props
}: ListRowProps & { share: number; meterTone?: MeterTone; meterLabel?: string }) {
  return (
    <ListRow
      {...props}
      below={<Meter value={share} tone={meterTone} className="mt-1.5" ariaLabel={meterLabel ?? (typeof props.title === "string" ? props.title : "Share")} />}
    />
  )
}

const monthShort = (day: ISODay) => new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`))

/**
 * A dated row for bills, payouts, renewals and instalments (§11.3): the day and month in a block on the left, the
 * relative date as a chip — warning within `soonDays`, negative when overdue, neutral otherwise.
 */
export function TimelineRow({
  date,
  title,
  subtitle,
  value,
  soonDays = 3,
  chip,
  action,
  ...shell
}: Omit<RowShellProps, "children"> & {
  date: ISODay
  title: React.ReactNode
  subtitle?: React.ReactNode
  value?: React.ReactNode
  soonDays?: number
  /** Replaces the relative-date chip (e.g. a "Repeat" chip, or "Today" in primary-soft for payouts). */
  chip?: React.ReactNode
  /** A small button on the right ("Pay", "Schedule"). */
  action?: React.ReactNode
}) {
  const days = daysFromNow(date)
  const relative = formatDate(date, "relative", { past: "overdue", within: 60 })
  const status = days < 0 ? "overdue" : days <= soonDays ? "due-soon" : "scheduled"
  const { day } = parts(date)
  return (
    <RowShell {...shell} className={cn(action && "pr-1")}>
      <span
        aria-hidden
        className="flex size-10 shrink-0 flex-col items-center justify-center rounded-[10px] bg-muted leading-none text-muted-foreground"
      >
        <span className="text-body-strong text-foreground tabular-nums">{day}</span>
        <span className="text-[0.625rem] font-medium uppercase">{monthShort(date)}</span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex min-w-0 items-baseline justify-between gap-3">
          <span className="min-w-0 truncate text-body-strong text-foreground">{title}</span>
          {value !== undefined && <span className="shrink-0 text-body-strong text-foreground tabular-nums">{value}</span>}
        </div>
        <div className="flex min-w-0 items-center justify-between gap-3">
          <span className="min-w-0 truncate text-small text-muted-foreground">
            <span className="sr-only">{formatDate(date, "medium")} · </span>
            {subtitle}
          </span>
          {chip ??
            (status === "scheduled" ? (
              <span className="shrink-0 text-caption whitespace-nowrap text-muted-foreground">{relative}</span>
            ) : (
              <StatusBadge status={status} label={relative} className="h-5" />
            ))}
        </div>
      </div>
      {action}
    </RowShell>
  )
}
