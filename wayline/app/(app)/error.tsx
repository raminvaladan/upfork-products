"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Check, Copy, Gauge, OctagonX, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Page, useCrumbs } from "@/components/system/page"

/** Route-level error boundary inside the app shell: retry, copy details for support, or go somewhere safe. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useCrumbs([{ label: "Something went wrong" }])
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    console.error(error)
  }, [error])

  const copy = async () => {
    const details = [
      `Message: ${error.message || "Unknown error"}`,
      error.digest ? `Digest: ${error.digest}` : null,
      `Page: ${window.location.pathname}${window.location.search}`,
      `Time: ${new Date().toISOString()}`,
      `Browser: ${navigator.userAgent}`,
      error.stack ? `\n${error.stack.split("\n").slice(0, 8).join("\n")}` : null,
    ]
      .filter(Boolean)
      .join("\n")
    try {
      await navigator.clipboard.writeText(details)
      setCopied(true)
      toast.success("Error details copied", { description: "Paste them into your message to support." })
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error("Couldn't copy", { description: "Your browser blocked the clipboard. Select the details below instead." })
    }
  }

  return (
    <Page>
      <div className="relative mx-auto flex w-full max-w-[560px] flex-col items-center overflow-hidden rounded-[var(--radius)] border bg-surface px-6 py-12 text-center shadow-card">
        <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full text-foreground opacity-[0.05]" preserveAspectRatio="xMidYMid slice" viewBox="0 0 400 200">
          {Array.from({ length: 7 }, (_, i) => (
            <path key={i} d={`M-20 ${60 + i * 18} C 80 ${20 + i * 22}, 160 ${110 + i * 10}, 240 ${70 + i * 16} S 380 ${40 + i * 20}, 440 ${80 + i * 14}`} fill="none" stroke="currentColor" strokeWidth="1" />
          ))}
        </svg>
        <span className="relative mb-4 flex size-12 items-center justify-center rounded-[12px] bg-critical-bg text-critical-fg">
          <OctagonX className="size-6" strokeWidth={1.75} />
        </span>
        <h1 className="relative text-[22px] leading-7 font-semibold tracking-[-0.02em]">This page hit a problem</h1>
        <p className="relative mt-1.5 max-w-[44ch] text-[13.5px] text-muted-foreground">Something broke while loading it. Your saved changes are safe — try again, or copy the details for support.</p>
        {(error.message || error.digest) && (
          <p className="num relative mt-4 max-w-full truncate rounded-[10px] bg-surface-sunken px-3 py-2 text-[12px] text-muted-foreground select-all" title={error.message}>
            {error.digest ? `${error.digest} · ` : ""}
            {error.message}
          </p>
        )}
        <div className="relative mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button onClick={() => reset()} className="h-11 sm:h-9">
            <RotateCcw /> Try again
          </Button>
          <Button variant="outline" onClick={copy} className="h-11 sm:h-9">
            {copied ? <Check className="text-success-fg" /> : <Copy />} Copy error details
          </Button>
          <Button variant="ghost" asChild className="h-11 sm:h-9">
            <Link href="/operations">
              <Gauge /> Go to Operations
            </Link>
          </Button>
        </div>
      </div>
    </Page>
  )
}
