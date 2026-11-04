"use client"

import { ChevronDown } from "lucide-react"
import { useEffect, useState } from "react"

import { getLenis } from "@/components/motion/smooth-scroll"
import { cn } from "@/lib/utils"

type Entry = { id: string; text: string }

/** How far down the screen the reading line sits while a section is being read. */
const LINE = 0.3

/**
 * Which heading the reader is in. A heading counts once it has crossed a line a third of the way down the screen, but a short last section can never reach that line: the page ends first, and the highlight would stop one short for ever.
 * So over the final screen of the article the line itself slides down to the bottom edge, and every heading still on screen gets its turn, the last one when the article's end arrives. Above the first heading, the first is current (P1.32).
 */
export function currentHeading(tops: readonly number[], articleBottom: number, viewport: number) {
  const remaining = Math.max(0, articleBottom - viewport)
  const finalStretch = viewport * (1 - LINE)
  const slide = remaining < finalStretch ? 1 - remaining / finalStretch : 0
  const line = viewport * (LINE + (1 - LINE) * slide)
  let current = 0
  tops.forEach((top, index) => {
    if (top <= line) current = index
  })
  return current
}

/**
 * The table of contents: sticky beside the text on a wide screen, and in the flow above it on a phone, folded, so nothing floats near the dock there. A link that scrolls is a plain anchor, which Lenis takes (`anchors: true`), and the highlight
 * follows a scroll listener rather than an observer, because it needs the rule above and not "what's on screen". `root` is the article the headings live in.
 */
export function ArticleToc({ entries, label, root = "[data-article-body]" }: { entries: readonly Entry[]; label: string; root?: string }) {
  const [active, setActive] = useState(0)
  useEffect(() => {
    const article = document.querySelector(root)
    const headings = entries.map((entry) => document.getElementById(entry.id)).filter((item): item is HTMLElement => item !== null)
    if (!article || headings.length === 0) return
    let frame = 0
    const read = () => {
      frame = 0
      setActive(currentHeading(headings.map((heading) => heading.getBoundingClientRect().top), article.getBoundingClientRect().bottom, window.innerHeight))
    }
    const later = () => {
      frame ||= requestAnimationFrame(read)
    }
    read()
    window.addEventListener("scroll", later, { passive: true })
    window.addEventListener("resize", later)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", later)
      window.removeEventListener("resize", later)
    }
  }, [entries, root])

  if (entries.length < 2) return null
  const links = (
    <ol className="toc-list">
      {entries.map((entry, index) => (
        <li key={entry.id}>
          <a
            href={`#${entry.id}`}
            aria-current={index === active ? "location" : undefined}
            className={cn("toc-link", index === active && "toc-link-on")}
            onClick={() => {
              // Lenis handles the anchor when it runs. Without it, the browser's jump is honest under reduced motion.
              if (!getLenis()) document.getElementById(entry.id)?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
            }}
          >
            {entry.text}
          </a>
        </li>
      ))}
    </ol>
  )
  return (
    <nav aria-label={label} className="toc" data-toc="">
      <details className="toc-fold">
        <summary className="toc-summary">
          {label}
          <ChevronDown aria-hidden="true" className="size-4 toc-chevron" />
        </summary>
        {links}
      </details>
    </nav>
  )
}
