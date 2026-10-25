"use client"

import { ServerCrash } from "lucide-react"
import { Wordmark } from "@/components/brand/logo"

/**
 * The full-page 500: shown when the app itself can't render (app/global-error.tsx) and previewable at /500. Plain
 * links and a reload — nothing here depends on the app shell or the demo data.
 */
export function ServerErrorScreen({ digest, onRetry }: { digest?: string; onRetry?: () => void }) {
  return (
    <div className="dot-grid flex min-h-dvh flex-col bg-background px-4 text-foreground sm:px-10">
      <header className="flex h-[72px] shrink-0 items-center">
        <a href="/live-map" aria-label="Wayline — live map" className="rounded-md">
          <Wordmark />
        </a>
      </header>
      <main id="main" className="mx-auto flex w-full max-w-[560px] flex-1 flex-col items-center justify-center py-10 text-center">
        <span className="mb-5 flex size-14 items-center justify-center rounded-[14px] bg-critical-bg text-critical-fg">
          <ServerCrash className="size-7" strokeWidth={1.75} />
        </span>
        <p className="micro text-faint-foreground">Error 500</p>
        <h1 className="mt-2 text-[28px] leading-[34px] font-semibold tracking-[-0.02em] sm:text-[32px] sm:leading-[38px]">Wayline couldn&apos;t load</h1>
        <p className="mt-2 max-w-[46ch] text-[14px] text-muted-foreground">
          Something failed on our side before the page could open. Your changes are saved in this browser — reload in a moment, or check the system status.
        </p>
        {digest && <p className="num mt-4 rounded-[10px] bg-surface-sunken px-3 py-2 text-[12px] text-muted-foreground select-all">Reference {digest}</p>}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => (onRetry ? onRetry() : location.reload())}
            className="inline-flex h-11 items-center gap-2 rounded-md bg-primary px-4 text-[14px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:h-10"
          >
            Reload
          </button>
          <a href="/maintenance" className="inline-flex h-11 items-center rounded-md border bg-surface px-4 text-[14px] font-medium transition-colors hover:bg-accent sm:h-10">
            System status
          </a>
        </div>
      </main>
    </div>
  )
}
