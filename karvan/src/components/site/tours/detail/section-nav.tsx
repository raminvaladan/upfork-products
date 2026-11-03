"use client"

import { useEffect, useRef, useState, type MouseEvent } from "react"

import { getLenis } from "@/components/motion/smooth-scroll"

export type NavItem = { id: string; label: string }

/**
 * The sticky section nav and its scrollspy (§8.3). Each item is a plain `#anchor`: Lenis reads `scroll-margin-top` for its own glide, a shared link's landing is the browser's, and neither
 * needs a line of code here. Scrollspy reads the section crossing a line under the bars, the rail keeps the current one in view by moving only itself (`scrollIntoView` would move the page), and a
 * thin line under the nav shows how far through the trip you are, written straight to the DOM so no scroll frame re-renders anything.
 */
export function SectionNav({ items, label }: { items: readonly NavItem[]; label: string }) {
  const [current, setCurrent] = useState(items[0]?.id)
  const root = useRef<HTMLElement>(null)
  const rail = useRef<HTMLUListElement>(null)
  const progress = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const sections = items.flatMap((item) => document.getElementById(item.id) ?? [])
    let frame = 0
    const update = () => {
      frame = 0
      // A section counts once its top has reached where an anchor lands it: the same line, whichever way you got there.
      const landing = sections[0]
        ? parseFloat(getComputedStyle(sections[0]).scrollMarginBlockStart) + parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart)
        : 0
      const mark = Math.max(root.current?.getBoundingClientRect().bottom ?? 0, landing) + 24
      let active = sections[0]
      for (const section of sections) if (section.getBoundingClientRect().top <= mark) active = section
      if (active) setCurrent(active.id)
      const end = sections[sections.length - 1]
      const first = sections[0]
      if (end && first && progress.current) {
        const span = end.offsetTop + end.offsetHeight - first.offsetTop
        const ratio = Math.max(0, Math.min(1, (window.scrollY + mark - first.offsetTop) / Math.max(1, span)))
        progress.current.style.transform = `scaleX(${ratio})`
      }
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule, { passive: true })
    update()
    return () => {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      cancelAnimationFrame(frame)
    }
  }, [items])

  useEffect(() => {
    const list = rail.current
    const link = list?.querySelector<HTMLElement>('[aria-current="location"]')
    if (!list || !link) return
    const to = link.offsetLeft - (list.clientWidth - link.offsetWidth) / 2
    list.scrollTo({ left: to, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }, [current])

  // Lenis glides on the same click, and it would race the browser's own jump to the hash: that jump is what's stopped here. Focus goes to the heading, so a keyboard carries on from there.
  const go = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    const section = document.getElementById(id)
    if (!section) return
    event.preventDefault()
    window.history.replaceState(window.history.state, "", `#${id}`)
    if (!getLenis()) section.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
    section.querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true })
  }

  return (
    <>
      <nav ref={root} aria-label={label} className="tour-nav" data-tour-nav="">
        <div className="container-marketing">
          <ul ref={rail} className="tour-nav-rail">
            {items.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  onClick={(event) => go(event, item.id)}
                  aria-current={current === item.id ? "location" : undefined}
                  className="tour-nav-link"
                  data-nav-link={item.id}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <span aria-hidden="true" className="tour-nav-progress">
          <span ref={progress} className="tour-nav-progress-bar" />
        </span>
      </nav>
    </>
  )
}
