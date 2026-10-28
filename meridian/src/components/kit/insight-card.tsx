"use client"

import { ArrowRight, Sparkles } from "lucide-react"

import { IconChip } from "@/components/kit/icon-chip"
import { Money } from "@/components/kit/money"
import { Skeleton } from "@/components/kit/states"
import { useShell } from "@/components/shell/shell-provider"
import { cn } from "@/lib/utils"
import type { Insight } from "@/types/finance"

/**
 * One sentence about the data with its key number emphasised (§11.7): a sparkle chip in primary-soft, the text, and a
 * "Why?" link that opens Ask Meridian with the question already asked.
 */
export function InsightCard({ insight, className }: { insight: Insight; className?: string }) {
  const { open } = useShell()
  return (
    <article className={cn("flex min-w-0 items-start gap-3 rounded-xl border bg-card p-4 shadow-xs inset-shadow-highlight", className)}>
      <IconChip icon={Sparkles} tone="primary" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="text-body text-pretty text-muted-foreground">
          {insight.spans.map((span, index) =>
            "money" in span ? (
              <Money key={index} value={span.money} currency={span.currency} className={cn(span.strong && "font-semibold text-foreground")} />
            ) : span.strong ? (
              <strong key={index} className="font-semibold text-foreground">
                {span.text}
              </strong>
            ) : (
              <span key={index}>{span.text}</span>
            ),
          )}
        </p>
        <button
          type="button"
          onClick={() => open("assistant", { prompt: insight.prompt })}
          className="group -ml-1 inline-flex w-fit items-center gap-1 rounded-md px-1 text-caption text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:text-primary-soft-foreground"
        >
          Why?
          <span className="sr-only"> Ask {`"${insight.prompt}"`}</span>
          <ArrowRight aria-hidden strokeWidth={1.75} className="size-3.5 transition-transform duration-(--dur-fast) group-hover:translate-x-0.5" />
        </button>
      </div>
    </article>
  )
}

export function InsightCardSkeleton() {
  return (
    <div aria-hidden className="flex items-start gap-3 rounded-xl border bg-card p-4">
      <Skeleton className="size-8 rounded-lg" />
      <div className="flex flex-1 flex-col gap-2 pt-1">
        <Skeleton className="h-3.5 w-11/12" />
        <Skeleton className="h-3.5 w-2/3" />
        <Skeleton className="mt-1 h-3 w-10" />
      </div>
    </div>
  )
}
