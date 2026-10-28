"use client"

import { RotateCcw, SearchX, TriangleAlert, type LucideIcon } from "lucide-react"
import * as React from "react"

import { CopyButton } from "@/components/kit/copy-button"
import { IconChip } from "@/components/kit/icon-chip"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Loading, empty and error states (§11.7, §8.6). Skeletons keep the shape of what is coming (a 1.2s shimmer that
 * reduced motion stills); empty states say why and offer the way out; errors offer a retry and their digest.
 */

export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="skeleton" aria-hidden className={cn("skeleton-shimmer rounded-md bg-muted", className)} {...props} />
}

/** Lines of text-shaped skeletons. */
export function SkeletonLines({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)} aria-hidden>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className="h-3.5" style={{ width: `${92 - ((index * 23) % 40)}%` }} />
      ))}
    </div>
  )
}

export function EmptyState({
  icon = SearchX,
  title,
  description,
  action,
  compact = false,
  className,
}: {
  icon?: LucideIcon
  title: React.ReactNode
  description?: React.ReactNode
  /** Usually a secondary "Clear filters" / "Adjust filters" button. */
  action?: React.ReactNode
  /** One line inside a list ("No other bills due this month"), not a block. */
  compact?: boolean
  className?: string
}) {
  if (compact) {
    return (
      <div className={cn("flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg px-3 py-2.5 text-small text-muted-foreground", className)}>
        <span>{title}</span>
        {action}
      </div>
    )
  }
  return (
    <div role="status" className={cn("flex flex-col items-center justify-center gap-3 px-6 py-10 text-center", className)}>
      <IconChip icon={icon} size="lg" />
      <div className="flex max-w-sm flex-col gap-1">
        <p className="text-body-strong text-foreground">{title}</p>
        {description && <p className="text-small text-pretty text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function ErrorState({
  title = "Couldn't load this",
  description = "Something went wrong while loading the data. Try again in a moment.",
  onRetry,
  digest,
  className,
}: {
  title?: React.ReactNode
  description?: React.ReactNode
  onRetry?: () => void
  /** The error's digest, shown in mono with a copy button (route-level errors). */
  digest?: string
  className?: string
}) {
  return (
    <div role="alert" className={cn("flex flex-col items-center justify-center gap-3 px-6 py-10 text-center", className)}>
      <IconChip icon={TriangleAlert} tone="negative" size="lg" />
      <div className="flex max-w-sm flex-col gap-1">
        <p className="text-body-strong text-foreground">{title}</p>
        <p className="text-small text-pretty text-muted-foreground">{description}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            <RotateCcw strokeWidth={1.75} />
            Try again
          </Button>
        )}
        {digest && (
          <span className="inline-flex items-center gap-1 rounded-md bg-muted py-0.5 pr-0.5 pl-2 font-mono text-caption text-muted-foreground">
            {digest}
            <CopyButton value={digest} label="Copy error digest" />
          </span>
        )}
      </div>
    </div>
  )
}
