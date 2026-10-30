import { Compass, Home } from "lucide-react"
import Link from "@/components/kit/intent-link"

import { KeyboardShortcut } from "@/components/kit/keyboard-shortcut"
import { Button } from "@/components/ui/button"

/** The 404 (§12.23): a large muted "404", one line, "Go to overview" and the command palette hint. */
export function NotFoundPage() {
  return (
    <div className="flex min-h-[60svh] w-full items-center justify-center py-10">
      <section aria-labelledby="not-found-title" className="flex w-full max-w-lg flex-col items-center gap-5 text-center" data-slot="not-found">
        <span aria-hidden className="bg-linear-to-b from-muted-foreground/45 to-muted-foreground/10 bg-clip-text text-[7.5rem] leading-none font-semibold tracking-tighter text-transparent tabular-nums select-none sm:text-[9rem]">
          404
        </span>
        <div className="flex flex-col gap-1.5">
          <h1 id="not-found-title" className="text-h1">
            This page doesn&apos;t exist
          </h1>
          <p className="text-small text-pretty text-muted-foreground">The link may be old, or the page moved. Everything else is where you left it.</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button asChild>
            <Link href="/dashboard/finance">
              <Home strokeWidth={1.75} />
              Go to overview
            </Link>
          </Button>
        </div>
        <p className="flex flex-wrap items-center justify-center gap-1.5 text-small text-muted-foreground">
          <Compass aria-hidden strokeWidth={1.75} className="size-4" />
          Looking for something? Press <KeyboardShortcut keys={["mod", "K"]} /> to search pages, invoices and transactions.
        </p>
      </section>
    </div>
  )
}
