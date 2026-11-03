"use client"

import { useTranslations } from "next-intl"
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"

import { ChevronNext, ChevronPrev } from "@/components/icons/directional"
import { cn } from "@/lib/utils"

/**
 * A horizontal rail: native scrolling with snap, so a touchpad, a thumb and Lenis all just work, and no carousel library. It runs out to the page's edge and starts at the
 * container's edge, so the fade (a mask, in utilities) only ever eats what's off the page. Buttons appear where there's a mouse, and each is disabled at its end.
 */
export function Rail({ label, children, className, controlsClassName, listClassName }: { label: string; children: ReactNode; className?: string; controlsClassName?: string; listClassName?: string }) {
  const t = useTranslations("cards.rail")
  const list = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ start: true, end: false })

  const measure = useCallback(() => {
    const element = list.current
    if (!element) return
    // RTL's scrollLeft runs from 0 down to a negative number, so the distance is the absolute value in both directions.
    const travelled = Math.abs(element.scrollLeft)
    const room = element.scrollWidth - element.clientWidth
    setEdges({ start: travelled < 4, end: travelled > room - 4 })
  }, [])

  useEffect(() => {
    const element = list.current
    if (!element) return
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    element.addEventListener("scroll", measure, { passive: true })
    return () => {
      observer.disconnect()
      element.removeEventListener("scroll", measure)
    }
  }, [measure])

  const step = (direction: 1 | -1) => {
    const element = list.current
    if (!element) return
    const rtl = getComputedStyle(element).direction === "rtl"
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
    element.scrollBy({ left: direction * (rtl ? -1 : 1) * element.clientWidth * 0.8, behavior: reduced ? "auto" : "smooth" })
  }

  return (
    <div className={cn("relative min-w-0", className)} data-rail="">
      <div className={cn("flex justify-end gap-2 max-md:hidden", controlsClassName)}>
        <button type="button" aria-label={t("back")} disabled={edges.start} onClick={() => step(-1)} className="rail-button">
          <ChevronPrev aria-hidden="true" className="size-5" />
        </button>
        <button type="button" aria-label={t("forward")} disabled={edges.end} onClick={() => step(1)} className="rail-button">
          <ChevronNext aria-hidden="true" className="size-5" />
        </button>
      </div>
      <ul ref={list} tabIndex={0} aria-label={label} className={cn("rail", listClassName)}>
        {children}
      </ul>
    </div>
  )
}
