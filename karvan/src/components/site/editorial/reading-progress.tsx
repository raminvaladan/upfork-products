"use client"

import { useEffect, useRef } from "react"

/**
 * How far through the story, moved by `transform` only, so it can never shift anything. Where the browser has scroll timelines it needs no script at all: the bar's animation runs on the article's view timeline (editorial.css). Where it doesn't (Firefox), this
 * sets the same scale from a scroll listener. It measures the words and not the page, so the related stories and the footer don't count as unread. A `progressbar` for assistive tech would announce every pixel, so it's decoration, and the table of contents says where you are.
 */
export function ReadingProgress({ label }: { label: string }) {
  const bar = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (CSS.supports("animation-timeline: view()")) return
    const article = document.querySelector("[data-article-body]")
    if (!article || !bar.current) return
    let frame = 0
    const read = () => {
      frame = 0
      const box = article.getBoundingClientRect()
      const run = box.height - window.innerHeight
      const done = run <= 0 ? 1 : Math.min(1, Math.max(0, -box.top / run))
      bar.current?.style.setProperty("transform", `scaleX(${done})`)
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
  }, [])
  return (
    <div aria-hidden="true" title={label} className="reading-progress" data-reading-progress="">
      <span ref={bar} className="reading-progress-bar" />
    </div>
  )
}
