"use client"

import { Home, RotateCcw, ServerCrash } from "lucide-react"
import Link from "@/components/kit/intent-link"
import * as React from "react"

import { CopyButton } from "@/components/kit/copy-button"
import { IconChip } from "@/components/kit/icon-chip"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** A short, stable reference for an error without a server digest (client errors): the hash of its message. */
function referenceOf(error: Error & { digest?: string }) {
  if (error.digest) return error.digest
  let hash = 0
  for (const char of `${error.name}:${error.message}`) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return `client-${hash.toString(36)}`
}

/**
 * The route-level error card (§12.23): what happened in one line, "Try again" (re-renders the segment) and the error's
 * digest in mono with a copy button, so support can find it in the logs. Inside the shell it sits in the panel;
 * `standalone` centres it on the page when the shell itself failed.
 */
export function ErrorPage({ error, reset, standalone = false }: { error: Error & { digest?: string }; reset: () => void; standalone?: boolean }) {
  const reference = referenceOf(error)
  React.useEffect(() => {
    console.error(error)
  }, [error])
  return (
    <div className={cn("flex w-full items-center justify-center", standalone ? "min-h-svh bg-background p-6" : "min-h-[60svh] py-10")}>
      <section aria-labelledby="error-title" className="flex w-full max-w-md flex-col items-center gap-5 rounded-2xl border bg-card px-6 py-10 text-center shadow-sm" data-slot="error-page">
        <IconChip icon={ServerCrash} tone="negative" size="lg" />
        <div className="flex flex-col gap-1.5">
          <h1 id="error-title" className="text-h1">
            Something went wrong
          </h1>
          <p className="text-small text-pretty text-muted-foreground">This part of Meridian couldn&apos;t load. Your data is safe — try again, or go back to the overview.</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button onClick={reset}>
            <RotateCcw strokeWidth={1.75} />
            Try again
          </Button>
          <Button variant="secondary" asChild>
            <Link href="/dashboard/finance">
              <Home strokeWidth={1.75} />
              Go to overview
            </Link>
          </Button>
        </div>
        <div className="flex flex-col items-center gap-1.5 border-t pt-4">
          <span className="text-caption text-muted-foreground">Error reference</span>
          <span className="inline-flex items-center gap-1 rounded-md bg-muted py-0.5 pr-0.5 pl-2 font-mono text-caption text-muted-foreground" data-slot="error-digest">
            {reference}
            <CopyButton value={reference} label="Copy error reference" />
          </span>
        </div>
      </section>
    </div>
  )
}
