"use client"

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react"

import { cn } from "@/lib/utils"

export type PillTab<Id extends string> = { id: Id; label: ReactNode }

/**
 * Tabs with a pill that slides to the chosen one (§12 row 8). The pill is measured from the tab itself, in physical pixels, so it's right in RTL and when a font arrives late.
 * Before it has measured, the chosen tab carries its own background, so the first paint is already correct and nothing jumps. Arrow keys follow reading order and activate.
 */
export function PillTabs<Id extends string>({ tabs, value, onChange, label, idPrefix, className }: { tabs: readonly PillTab<Id>[]; value: Id; onChange: (id: Id) => void; label: string; idPrefix: string; className?: string }) {
  const list = useRef<HTMLDivElement>(null)
  const [pill, setPill] = useState<{ x: number; width: number } | null>(null)
  const [settled, setSettled] = useState(false)

  useEffect(() => {
    const element = list.current
    if (!element) return
    const measure = () => {
      const tab = element.querySelector<HTMLElement>('[aria-selected="true"]')
      if (tab) setPill({ x: tab.offsetLeft, width: tab.offsetWidth })
    }
    measure()
    // A strip wider than its box (a trip's seven tabs on a phone) shows the chosen tab, also when the address opened it. The strip
    // scrolls sideways by itself; `scrollIntoView` would also move the page to the strip, which can be a screen below (LESSONS P6a.11).
    const chosen = element.querySelector<HTMLElement>('[aria-selected="true"]')
    if (chosen && element.scrollWidth > element.clientWidth) {
      const box = element.getBoundingClientRect()
      const at = chosen.getBoundingClientRect()
      if (at.right > box.right) element.scrollLeft += at.right - box.right
      else if (at.left < box.left) element.scrollLeft -= box.left - at.left
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    for (const tab of element.querySelectorAll("[role=tab]")) observer.observe(tab)
    return () => observer.disconnect()
  }, [value])

  // Two frames, so the first placement has painted before anything can animate.
  useEffect(() => {
    let inner = 0
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setSettled(true))
    })
    return () => {
      cancelAnimationFrame(outer)
      cancelAnimationFrame(inner)
    }
  }, [])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
    const forward = rtl ? "ArrowLeft" : "ArrowRight"
    const back = rtl ? "ArrowRight" : "ArrowLeft"
    const at = tabs.findIndex((tab) => tab.id === value)
    const next = event.key === forward ? (at + 1) % tabs.length : event.key === back ? (at - 1 + tabs.length) % tabs.length : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : -1
    if (next < 0) return
    event.preventDefault()
    const id = (tabs[next] as PillTab<Id>).id
    onChange(id)
    event.currentTarget.querySelector<HTMLElement>(`#${idPrefix}-${id}`)?.focus()
    event.currentTarget.querySelector<HTMLElement>(`#${idPrefix}-${id}`)?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }

  return (
    <div ref={list} role="tablist" aria-label={label} onKeyDown={onKeyDown} data-ready={pill ? "" : undefined} data-settled={settled ? "" : undefined} className={cn("pill-tabs", className)}>
      <span aria-hidden="true" className="pill-tabs-pill" style={pill ? { width: pill.width, transform: `translateX(${pill.x}px)` } : undefined} />
      {tabs.map((tab) => (
        <button key={tab.id} id={`${idPrefix}-${tab.id}`} type="button" role="tab" aria-selected={tab.id === value} aria-controls={`${idPrefix}-panel`} tabIndex={tab.id === value ? 0 : -1} onClick={() => onChange(tab.id)} className="pill-tabs-tab">
          {tab.label}
        </button>
      ))}
    </div>
  )
}
