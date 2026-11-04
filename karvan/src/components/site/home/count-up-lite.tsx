"use client"

import { useEffect, useRef } from "react"

/**
 * A stat that counts up when it comes into view (§8.1 row 6), for the cost of one observer and no `motion`. The server prints the real number and it stays there without JavaScript, for a reader and under reduced
 * motion. `format` is a server-made pair of strings, so the digits are the page's own. Once played, it never runs again.
 */
export function CountUpLite({ to, locale, fraction = 0, className }: { to: number; locale: string; fraction?: number; className?: string }) {
  const box = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const element = box.current
    if (!element || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const format = new Intl.NumberFormat(locale, { minimumFractionDigits: fraction, maximumFractionDigits: fraction })
    const final = element.textContent
    let frame = 0
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        const started = performance.now()
        const tick = (time: number) => {
          const progress = Math.min(1, (time - started) / 1400)
          // The token's ease-out: fast, then settling, so it never stops dead.
          const eased = 1 - Math.pow(1 - progress, 3)
          element.textContent = progress === 1 ? final : format.format(to * eased)
          if (progress < 1) frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
      },
      { rootMargin: "-10% 0px" },
    )
    observer.observe(element)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      element.textContent = final
    }
  }, [to, locale, fraction])
  return (
    <span ref={box} className={className}>
      {new Intl.NumberFormat(locale, { minimumFractionDigits: fraction, maximumFractionDigits: fraction }).format(to)}
    </span>
  )
}
