"use client"

import { Pause, Play } from "lucide-react"
import { useTranslations } from "next-intl"
import { useCallback, useEffect, useEffectEvent, useRef, useState, type KeyboardEvent, type ReactNode } from "react"

import { KarvanImage } from "@/components/media/karvan-image"
import { cn } from "@/lib/utils"

export type HeroSlide = { id: string; alt: string; label: string }

const FADE_MS = 1600
/** One layer per picture on screen, each with its own key, so choosing a slide that's still fading out starts a new layer over it rather than making the old one jump. */
type Layer = { key: number; slide: number; shown: boolean }

/**
 * The hero's photographs (§8.1, B12). A crossfade without a flash comes down to three rules, each measured in docs/LESSONS.md P4a:
 *
 * 1. Only the incoming picture fades. The outgoing one stays fully opaque under it and is removed afterwards; fading both lets the page behind show through at the midpoint.
 * 2. Nothing fades until `img.decode()` has resolved, so the fade never starts over an empty box or a half-painted picture.
 * 3. The timer is the CSS animation of the indicator's bar and the drift is another CSS animation. Hover, focus and the pause button set `animation-play-state`, so there is no JavaScript
 *    clock to fall out of step, a paused slide holds exactly where it is, and under reduced motion the animations don't exist and so nothing advances.
 *
 * The first picture is in the server's HTML with its drift already running. The rest mount one at a time after first paint.
 */
export function HeroStage({ slides, children }: { slides: HeroSlide[]; children: ReactNode }) {
  const t = useTranslations("cards.hero")
  const [layers, setLayers] = useState<Layer[]>([{ key: 0, slide: 0, shown: true }])
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const nextKey = useRef(1)
  // The slide asked for while its picture is still decoding.
  const wanted = useRef<number | null>(null)
  const ready = useRef(new Set<number>())
  const cleanup = useRef<number>(undefined)

  const prepare = useCallback((slide: number) => {
    setLayers((current) => {
      // A slide someone asked for and is still decoding stays: getting the one after it ready can wait for it (docs/LESSONS.md, P5a.26).
      if (current.some((layer) => !layer.shown && (layer.slide === slide || layer.slide === wanted.current))) return current
      const key = nextKey.current++
      return [...current.filter((layer) => layer.shown), { key, slide, shown: false }]
    })
  }, [])

  const reveal = useCallback(
    (key: number) => {
      setLayers((current) => current.map((layer) => (layer.key === key ? { ...layer, shown: true } : layer)))
      window.clearTimeout(cleanup.current)
      const fade = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : FADE_MS
      cleanup.current = window.setTimeout(() => {
        setLayers((current) => {
          const top = current.findIndex((layer) => layer.key === key)
          return top < 0 ? current : current.slice(top)
        })
        // The next picture starts loading only now: two photographs in memory at most, and the visitor's data isn't spent on slides they never reach.
        setActive((slide) => {
          prepare((slide + 1) % slides.length)
          return slide
        })
      }, fade + 80)
    },
    [prepare, slides.length],
  )

  const onDecoded = useCallback(
    (key: number, slide: number) => {
      ready.current.add(key)
      if (wanted.current === slide) {
        wanted.current = null
        reveal(key)
      }
    },
    [reveal],
  )

  const goTo = useCallback(
    (slide: number) => {
      setActive(slide)
      setLayers((current) => {
        const waiting = current.find((layer) => layer.slide === slide && !layer.shown)
        if (waiting) {
          if (ready.current.has(waiting.key)) {
            wanted.current = null
            queueMicrotask(() => reveal(waiting.key))
          } else {
            wanted.current = slide
          }
          return current
        }
        wanted.current = slide
        const key = nextKey.current++
        return [...current.filter((layer) => layer.shown), { key, slide, shown: false }]
      })
    },
    [reveal],
  )

  // After first paint, and only when the browser has a moment: the second photo must not compete with the first.
  useEffect(() => {
    const later = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 800))
    const cancel = window.cancelIdleCallback ?? window.clearTimeout
    const idle = later(() => prepare(1), { timeout: 2500 })
    return () => {
      cancel(idle)
      window.clearTimeout(cleanup.current)
    }
  }, [prepare])

  // The bar runs from first paint, in the server's HTML. On a slow phone it can finish before the page wakes, and its animationend then told nobody: this slide would stay for good (docs/LESSONS.md, P5a.26).
  useEffect(() => {
    if (stage.current?.querySelector(".hero-timer")?.getAnimations()[0]?.playState === "finished") goTo(1 % slides.length)
  }, [goTo, slides.length])

  // Nothing moves where nobody can see it.
  useEffect(() => {
    const element = stage.current
    if (!element) return
    const observer = new IntersectionObserver((entries) => setHidden(!entries.at(-1)?.isIntersecting), { rootMargin: "80px" })
    observer.observe(element)
    const onVisibility = () => setHidden(document.hidden)
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [])

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
    const step = event.key === (rtl ? "ArrowLeft" : "ArrowRight") ? 1 : event.key === (rtl ? "ArrowRight" : "ArrowLeft") ? -1 : 0
    if (step === 0) return
    event.preventDefault()
    const next = (active + step + slides.length) % slides.length
    goTo(next)
    event.currentTarget.querySelector<HTMLElement>(`[data-slide="${next}"]`)?.focus()
  }

  return (
    <div ref={stage} data-hero-stage="" data-paused={paused || hidden ? "" : undefined} className="hero-stage" aria-roledescription={t("carousel")} role="group" aria-label={t("label")}>
      <div className="hero-photos">
        {layers.map((layer) => (
          <HeroLayer key={layer.key} layer={layer} slide={slides[layer.slide] as HeroSlide} first={layer.key === 0} top={layer.slide === active} onDecoded={onDecoded} />
        ))}
        <span aria-hidden="true" className="hero-scrim" />
      </div>
      {children}
      <div data-hero-controls="" className="hero-controls container-marketing">
        <div className="relative min-w-0 flex-1">
          <HeroRoute from={active} count={slides.length} />
          <ul className="hero-indicators" aria-label={t("choose")} onKeyDown={onKeyDown}>
            {slides.map((slide, index) => (
              <li key={slide.id} className="min-w-0 flex-1">
                <button type="button" data-slide={index} aria-current={index === active ? "true" : undefined} aria-label={t("show", { place: slide.label, index: index + 1, total: slides.length })} onClick={() => goTo(index)} className="hero-indicator">
                  <span className="hero-indicator-dot" />
                  <span className="hero-indicator-label">{slide.label}</span>
                  {/* The clock: when this bar finishes, the next slide is due. */}
                  {index === active ? <span key={active} className="hero-timer" onAnimationEnd={() => goTo((active + 1) % slides.length)} /> : null}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <button type="button" aria-pressed={paused} aria-label={paused ? t("play") : t("pause")} onClick={() => setPaused((value) => !value)} className="hero-pause glass">
          {paused ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}
        </button>
      </div>
      <p className="sr-only" aria-live={paused ? "polite" : "off"}>
        {t("showing", { place: (slides[active] as HeroSlide).label, index: active + 1, total: slides.length })}
      </p>
    </div>
  )
}

function HeroLayer({ layer, slide, first, top, onDecoded }: { layer: Layer; slide: HeroSlide; first: boolean; top: boolean; onDecoded: (key: number, slide: number) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const report = useEffectEvent(() => onDecoded(layer.key, layer.slide))
  useEffect(() => {
    if (first) return
    const img = box.current?.querySelector("img")
    if (!img) return
    let live = true
    const ready = () => {
      void img
        .decode()
        .then(() => {
          if (live) report()
        })
        .catch(() => undefined)
    }
    if (img.complete) ready()
    else img.addEventListener("load", ready, { once: true })
    return () => {
      live = false
      img.removeEventListener("load", ready)
    }
  }, [first])
  return (
    <div ref={box} data-hero-layer={layer.slide} data-shown={layer.shown ? "" : undefined} data-drift={layer.slide % 2 === 0 ? "in" : "out"} className={cn("hero-layer")}>
      <KarvanImage id={slide.id} alt={layer.shown && top ? slide.alt : ""} sizes="100vw" ratio="fill" priority={first} className="hero-drift absolute! inset-0" imgClassName="transition-none" />
    </div>
  )
}

/**
 * The route line (§8.1): from the city on show to the next, drawn over the time the slide stays up, so the photograph changes as the line arrives. It's a mask over still dashes, so the dashes
 * never crawl. The strip's real width sets the viewBox, because a stretched SVG would stretch the dot. `mirror-rtl` flips the whole line, and the cities run the other way with it.
 */
function HeroRoute({ from, count }: { from: number; count: number }) {
  const box = useRef<SVGSVGElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const element = box.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry?.contentRect.width ?? 0)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const to = (from + 1) % count
  const x = (index: number) => ((index + 0.5) * width) / count
  const height = 56
  const span = Math.abs(x(to) - x(from))
  const d = `M${x(from)} ${height - 3}Q${(x(from) + x(to)) / 2} ${height - 3 - Math.min(height * 1.7, span * 0.34)} ${x(to)} ${height - 3}`
  return (
    <svg ref={box} aria-hidden="true" data-hero-route="" width="100%" height={height} viewBox={`0 0 ${Math.max(width, 1)} ${height}`} className="hero-route mirror-rtl" fill="none">
      {width > 0 ? (
        <g key={from} data-route-from={from}>
          <defs>
            <mask id={`hero-route-${from}`} maskUnits="userSpaceOnUse">
              <path d={d} pathLength={1} stroke="white" strokeWidth="9" strokeLinecap="round" className="hero-route-reveal" />
            </mask>
          </defs>
          <path d={d} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeDasharray="1.5 7" mask={`url(#hero-route-${from})`} />
          <circle r="3.5" className="hero-route-dot" style={{ offsetPath: `path("${d}")` }} />
        </g>
      ) : null}
    </svg>
  )
}
