"use client"

import { ArrowUp } from "lucide-react"
import Link from "@/components/kit/intent-link"

import { useShellScroll } from "@/components/shell/shell-scroll"
import { Button } from "@/components/ui/button"
import { useWorkspaceHref } from "@/hooks/use-workspace"
import { today } from "@/lib/data/clock"
import { siteConfig } from "@/lib/site-config"
import { cn } from "@/lib/utils"

const linkClass =
  "rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"

/** The product footer (§10.7, fixes D31): copyright, version, system status and three links. No template marketing. */
export function AppFooter() {
  const href = useWorkspaceHref()
  return (
    <footer className="@container mt-auto px-4 lg:px-6">
      <div className="mx-auto flex max-w-content flex-wrap items-center gap-x-4 gap-y-2 border-t py-5 text-caption text-muted-foreground">
        <span>
          © {today().getFullYear()} {siteConfig.name}
        </span>
        <span className="tabular-nums">v{siteConfig.version}</span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-1.5 rounded-full bg-positive" />
          All systems normal
        </span>
        {/* Keeps room for ScrollToTop where the row reaches the panel's edge (Full width, or Compact under ~1600px):
            the button's 2.25rem, its 1.5–2rem inset and a 1rem gap, less the footer's own padding and whatever
            margin centring leaves (100cqw is the footer's inner width, 100% this row's). At a page's end the button
            then sits after "Support" like one more link, never over it. */}
        <nav aria-label="Legal and support" className="mr-[max(0px,calc(3.75rem-(100cqw-100%)/2))] flex items-center gap-4 sm:ml-auto">
          <Link href={href("/settings/privacy")} className={linkClass}>
            Privacy
          </Link>
          <a href={siteConfig.links.terms} target="_blank" rel="noreferrer" className={linkClass}>
            Terms
          </a>
          <a href={siteConfig.links.support} className={linkClass}>
            Support
          </a>
        </nav>
      </div>
    </footer>
  )
}

/**
 * A quiet way back up (§10.7): 36px ghost button, bottom-right of the panel, after 600px of scrolling. AppFooter's
 * links keep room for it, so at a page's end it never covers them.
 */
export function ScrollToTop() {
  const { farDown, scrollToTop } = useShellScroll()
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Scroll to top"
      tabIndex={farDown ? 0 : -1}
      aria-hidden={!farDown}
      onClick={scrollToTop}
      className={cn(
        "absolute right-6 bottom-5 z-20 rounded-full bg-card text-muted-foreground shadow-sm transition-[opacity,translate] duration-(--dur-base) ease-out hover:text-foreground lg:right-8 dark:bg-card dark:hover:bg-accent",
        farDown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0",
      )}
    >
      <ArrowUp strokeWidth={1.75} />
    </Button>
  )
}
