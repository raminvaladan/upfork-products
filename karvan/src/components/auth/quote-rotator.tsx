"use client"

import { Pause, Play } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import type { AuthQuote } from "@/lib/auth/auth-data.server"

const EVERY_MS = 8000

/**
 * Travelers' words on the photograph, one at a time. All of them sit in one grid cell, so the box is as tall as the longest from the
 * first paint and a change moves nothing; the next one fades in over the last, slowly. It never changes while the pointer is on it, while
 * anything in it has focus, or while someone is filling in the form beside it: a sentence changing in the corner of the eye pulls the
 * eye. Under reduced motion it doesn't change by itself at all. The dots and the pause button are the controls WCAG 2.2.2 asks for.
 */
export function QuoteRotator({ quotes, labels }: { quotes: AuthQuote[]; labels: { region: string; pause: string; play: string; pick: string[] } }) {
  const [active, setActive] = useState(0)
  const [stopped, setStopped] = useState(false)
  const [held, setHeld] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // The form's own focus holds it too: someone typing shouldn't see words move beside the field.
    const hold = () => setHeld(Boolean(box.current?.matches(":hover, :focus-within") || document.activeElement?.closest("[data-auth-form]") || document.hidden))
    // Focus and the pointer have left only once the browser has moved them, a frame later.
    const later = () => requestAnimationFrame(hold)
    hold()
    const node = box.current
    document.addEventListener("focusin", hold)
    document.addEventListener("focusout", later)
    document.addEventListener("visibilitychange", hold)
    node?.addEventListener("pointerenter", hold)
    node?.addEventListener("pointerleave", later)
    return () => {
      document.removeEventListener("focusin", hold)
      document.removeEventListener("focusout", later)
      document.removeEventListener("visibilitychange", hold)
      node?.removeEventListener("pointerenter", hold)
      node?.removeEventListener("pointerleave", later)
    }
  }, [])

  useEffect(() => {
    if (stopped || held || quotes.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = window.setTimeout(() => setActive((current) => (current + 1) % quotes.length), EVERY_MS)
    return () => window.clearTimeout(timer)
  }, [active, stopped, held, quotes.length])

  if (quotes.length === 0) return null
  return (
    <div ref={box} role="region" aria-label={labels.region} className="auth-quotes" data-quotes="" data-quote-active={active} data-quote-held={held || stopped ? "" : undefined}>
      <div className="auth-quote-stack">
        {quotes.map((quote, index) => (
          <figure key={quote.id} className="auth-quote" data-shown={index === active ? "" : undefined} aria-hidden={index === active ? undefined : true}>
            <blockquote>
              <p>{quote.text}</p>
            </blockquote>
            <figcaption>
              <span className="font-medium">{quote.by}</span>
              <span aria-hidden="true" className="opacity-60">
                {"  ·  "}
              </span>
              <span className="opacity-80">{quote.trip}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      {quotes.length > 1 ? (
        <div className="auth-quote-controls">
          {quotes.map((quote, index) => (
            <button key={quote.id} type="button" aria-label={labels.pick[index]} aria-current={index === active ? "true" : undefined} onClick={() => setActive(index)} className="auth-quote-dot">
              <span />
            </button>
          ))}
          <button type="button" aria-label={stopped ? labels.play : labels.pause} aria-pressed={stopped} onClick={() => setStopped(!stopped)} className="auth-quote-pause">
            {stopped ? <Play aria-hidden="true" className="size-3.5" /> : <Pause aria-hidden="true" className="size-3.5" />}
          </button>
        </div>
      ) : null}
    </div>
  )
}
