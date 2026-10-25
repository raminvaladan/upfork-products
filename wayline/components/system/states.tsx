"use client"

import { cn } from "@/lib/utils"
import { AlertTriangle, Info, OctagonX, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"

export function Shimmer({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div aria-hidden className={cn("skeleton-shimmer rounded-md", className)} style={style} />
}

/** A page-shaped skeleton: header, KPI row, two cards. Used while the demo data boots. */
export function PageSkeleton({ kpis = 4, variant = "dashboard" }: { kpis?: number; variant?: "dashboard" | "table" | "detail" }) {
  return (
    <div className="flex flex-col gap-6 px-4 pt-5 pb-10 sm:px-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <Shimmer className="h-4 w-40" />
        <Shimmer className="h-8 w-72" />
      </div>
      {variant !== "detail" && kpis > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: kpis }, (_, i) => (
            <div key={i} className="rounded-[var(--radius)] border bg-surface p-5">
              <Shimmer className="h-3.5 w-24" />
              <Shimmer className="mt-3 h-8 w-28" />
              <Shimmer className="mt-3 h-4 w-16" />
            </div>
          ))}
        </div>
      )}
      {variant === "table" ? (
        <div className="rounded-[var(--radius)] border bg-surface">
          <div className="flex gap-3 border-b p-4">
            <Shimmer className="h-9 w-64" />
            <Shimmer className="h-9 w-28" />
            <Shimmer className="h-9 w-28" />
          </div>
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 border-b px-4 last:border-0" style={{ height: "var(--row-h)" }}>
              <Shimmer className="h-4 w-20" />
              <Shimmer className="h-4 w-40" />
              <Shimmer className="h-5 w-24 rounded-full" />
              <Shimmer className="ms-auto h-4 w-16" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 rounded-[var(--radius)] border bg-surface p-5 lg:col-span-2">
            <Shimmer className="h-4 w-36" />
            <Shimmer className="h-56 w-full" />
          </div>
          <div className="space-y-4 rounded-[var(--radius)] border bg-surface p-5">
            <Shimmer className="h-4 w-28" />
            {Array.from({ length: 5 }, (_, i) => (
              <Shimmer key={i} className="h-8 w-full" />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/** Empty states teach: what this area is for, and how to fill it. */
export function EmptyState({ icon: Icon, title, description, action, secondary, className }: { icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>; title: string; description: string; action?: React.ReactNode; secondary?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative flex flex-col items-center overflow-hidden rounded-[var(--radius)] px-6 py-12 text-center", className)}>
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full text-foreground opacity-[0.05]" preserveAspectRatio="xMidYMid slice" viewBox="0 0 400 200">
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={`M-20 ${60 + i * 18} C 80 ${20 + i * 22}, 160 ${110 + i * 10}, 240 ${70 + i * 16} S 380 ${40 + i * 20}, 440 ${80 + i * 14}`} fill="none" stroke="currentColor" strokeWidth="1" />
        ))}
      </svg>
      {Icon && (
        <span className="relative mb-3 flex size-11 items-center justify-center rounded-[12px] border bg-surface text-muted-foreground shadow-card">
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
      )}
      <p className="relative text-[15px] font-semibold">{title}</p>
      <p className="relative mt-1 max-w-[46ch] text-[13px] text-muted-foreground">{description}</p>
      {(action || secondary) && (
        <div className="relative mt-4 flex items-center gap-2">
          {action}
          {secondary}
        </div>
      )}
    </div>
  )
}

export function InlineAlert({ tone = "info", title, children, action, className }: { tone?: "info" | "warning" | "critical"; title: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  const Icon = tone === "critical" ? OctagonX : tone === "warning" ? AlertTriangle : Info
  return (
    <div role={tone === "critical" ? "alert" : "status"} className={cn("flex items-start gap-3 rounded-[var(--radius)] border px-4 py-3", tone === "critical" ? "border-critical-line/30 bg-critical-bg" : tone === "warning" ? "border-warning-line/30 bg-warning-bg" : "border-info-line/25 bg-info-bg", className)}>
      <Icon className={cn("mt-0.5 size-4 shrink-0", tone === "critical" ? "text-critical-fg" : tone === "warning" ? "text-warning-fg" : "text-info-fg")} />
      <div className="min-w-0 flex-1 text-[13px]">
        <p className="font-semibold">{title}</p>
        {children && <div className="mt-0.5 text-muted-foreground">{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export function ErrorState({ title = "Something went wrong", description, onRetry }: { title?: string; description?: string; onRetry?: () => void }) {
  return (
    <EmptyState
      icon={OctagonX}
      title={title}
      description={description ?? "The request failed. Try again — your changes are kept."}
      action={
        onRetry ? (
          <Button variant="outline" onClick={onRetry}>
            <RotateCcw /> Retry
          </Button>
        ) : undefined
      }
    />
  )
}
