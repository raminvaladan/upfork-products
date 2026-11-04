"use client"

import createGlobe, { type Globe } from "cobe"
import { useTranslations } from "next-intl"
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"

import { Flag } from "@/components/media/flag"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { useCurrency, useMoney } from "@/components/site/use-money"
import { tokenToRgb } from "@/lib/colors"
import type { ShellDestination } from "@/lib/site/shell-data"
import { cn } from "@/lib/utils"

import type { GlobeIslandProps } from "./destination-explorer"
import { mapX, mapY } from "./world-dots"

const TAU = Math.PI * 2
const TILT = 0.28
const IDLE_SPEED = 0.0016
const MAX_DPR = 2

const rad = (degrees: number) => (degrees * Math.PI) / 180

/** Where cobe puts a place: the same rotation as its shader, read from its source. Returns the point on the unit disc and whether it faces us. */
function project(lat: number, lng: number, phi: number, theta: number) {
  const a = rad(lat)
  const b = rad(lng) - Math.PI
  const cosA = Math.cos(a)
  const px = -cosA * Math.cos(b)
  const py = Math.sin(a)
  const pz = cosA * Math.sin(b)
  const cp = Math.cos(phi)
  const sp = Math.sin(phi)
  const ct = Math.cos(theta)
  const st = Math.sin(theta)
  const c = cp * px + sp * pz
  const s = sp * st * px + ct * py - cp * st * pz
  const depth = -sp * ct * px + st * py + cp * ct * pz
  return { x: c, y: s, front: depth >= 0, depth }
}

/** The rotation that brings a place to the middle of the disc. */
const faceOf = (lat: number, lng: number) => ({ phi: Math.PI / 2 - (rad(lng) - Math.PI), theta: Math.max(-0.5, Math.min(0.75, rad(lat))) })

function regionCentre(places: readonly ShellDestination[]) {
  let x = 0
  let y = 0
  let z = 0
  for (const place of places) {
    const a = rad(place.lat)
    const b = rad(place.lng)
    x += Math.cos(a) * Math.cos(b)
    y += Math.sin(a)
    z += Math.cos(a) * Math.sin(b)
  }
  return { lat: (Math.atan2(y, Math.hypot(x, z)) * 180) / Math.PI, lng: (Math.atan2(z, x) * 180) / Math.PI }
}

function canUseWebgl() {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2") ?? document.createElement("canvas").getContext("webgl"))
  } catch {
    return false
  }
}

const toUnit = (token: string, element: Element) => tokenToRgb(token, element).map((channel) => channel / 255) as [number, number, number]

/**
 * The explorer's globe (§8.1 row 4). cobe was measured against MapLibre: 5.8 KB gzip and no network against 452 KB gzip and a tile server (DECISIONS P4a.1). cobe 2 has no loop of its own, so this file owns the only one: it runs in
 * view, stops when the section leaves or the tab hides, and starts no faster than the display. The canvas is sized to the box times the device's ratio, capped at 2, so it's sharp on a high-DPI screen and bounded on a 4K one.
 * Without WebGL, or under reduced motion, there's no canvas at all: the server's still map stays, and the same pins go on it.
 */
export function GlobeIsland({ root, region, places, onRegion, labels }: GlobeIslandProps & { root: HTMLElement }) {
  // This file only ever runs in the browser, loaded on approach, so it can read the device while it initialises.
  const [mode] = useState<"globe" | "still">(() => (!canUseWebgl() || matchMedia("(prefers-reduced-motion: reduce)").matches ? "still" : "globe"))
  const [mount] = useState<HTMLElement>(() => root.querySelector<HTMLElement>("[data-explorer-still]")?.parentElement ?? root)
  const [preview, setPreview] = useState<string | null>(null)
  const pinsBox = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const rotation = useRef({ phi: 0, theta: TILT, targetPhi: null as number | null, targetTheta: TILT, dragging: false, idle: true })
  const selected = useRef(region)
  const globe = useRef<Globe | null>(null)
  const inRegion = useMemo(() => (region === "all" ? places : places.filter((place) => place.region === region)), [places, region])

  const markers = useCallback(
    (active: string) => places.map((place) => ({ location: [place.lat, place.lng] as [number, number], size: active === "all" || place.region === active ? 0.042 : 0.018, color: undefined })),
    [places],
  )

  // Fly to the region the tab chose. A short route the long way round would look wrong, so take the shortest turn.
  useEffect(() => {
    selected.current = region
    if (region === "all") {
      rotation.current.idle = true
      globe.current?.update({ markers: markers(region) })
      return
    }
    const spot = regionCentre(inRegion)
    const face = faceOf(spot.lat, spot.lng)
    const state = rotation.current
    const delta = ((face.phi - state.phi + Math.PI) % TAU + TAU) % TAU - Math.PI
    state.targetPhi = state.phi + delta
    state.targetTheta = face.theta
    state.idle = false
    globe.current?.update({ markers: markers(region) })
  }, [region, inRegion, markers])

  const placePins = useEffectEvent(() => {
    const box = pinsBox.current
    if (!box) return
    const { phi, theta } = rotation.current
    for (const pin of box.children as HTMLCollectionOf<HTMLElement>) {
      const lat = Number(pin.dataset.lat)
      const lng = Number(pin.dataset.lng)
      const point = project(lat, lng, phi, theta)
      // The disc fills 80% of the canvas here (cobe's own proportion).
      pin.style.transform = `translate(calc(${(50 + point.x * 40).toFixed(2)}cqw - 50%), calc(${(50 - point.y * 40).toFixed(2)}cqw - 50%))`
      const visible = point.front && point.depth > 0.12
      pin.style.opacity = visible ? "1" : "0"
      pin.style.visibility = visible ? "visible" : "hidden"
    }
  })

  const hasCanvas = mode === "globe"
  useEffect(() => {
    if (!hasCanvas) return
    const element = canvas.current
    if (!element) return
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_DPR)
    const dark = () => (document.documentElement.classList.contains("dark") ? 1 : 0)
    const colours = () => {
      const isDark = dark()
      return {
        dark: isDark,
        baseColor: isDark ? ([0.32, 0.36, 0.4] as [number, number, number]) : toUnit("--muted", element),
        markerColor: toUnit("--primary", element),
        glowColor: isDark ? ([0.1, 0.12, 0.14] as [number, number, number]) : toUnit("--card", element),
        mapBrightness: isDark ? 3.4 : 2.4,
        mapBaseBrightness: isDark ? 0 : 0.02,
      }
    }
    let size = element.offsetWidth
    const instance = createGlobe(element, {
      devicePixelRatio: ratio,
      // CSS pixels: cobe multiplies these by devicePixelRatio itself. Its README passes both, which is four times the pixels at DPR 2 (docs/LESSONS.md, P4a).
      width: size,
      height: size,
      phi: rotation.current.phi,
      theta: rotation.current.theta,
      diffuse: 1.15,
      mapSamples: 20_000,
      markers: markers(selected.current),
      markerElevation: 0,
      context: { antialias: true, alpha: true, powerPreference: "low-power" },
      ...colours(),
    })
    globe.current = instance

    let frame = 0
    let last = 0
    let running = false
    const tick = (time: number) => {
      if (!running) return
      frame = requestAnimationFrame(tick)
      const delta = last === 0 ? 16 : Math.min(48, time - last)
      last = time
      const state = rotation.current
      if (state.targetPhi !== null) {
        // Critically damped enough to settle, never to overshoot.
        const ease = 1 - Math.exp(-delta / 260)
        state.phi += (state.targetPhi - state.phi) * ease
        state.theta += (state.targetTheta - state.theta) * ease
        if (Math.abs(state.targetPhi - state.phi) < 0.002) state.targetPhi = null
      } else if (state.idle && !state.dragging) {
        state.phi += IDLE_SPEED * (delta / 16)
      }
      instance.update({ phi: state.phi, theta: state.theta })
      placePins()
    }
    const start = () => {
      if (running) return
      running = true
      last = 0
      frame = requestAnimationFrame(tick)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(frame)
    }
    const observer = new IntersectionObserver((entries) => (entries.at(-1)?.isIntersecting && !document.hidden ? start() : stop()), { rootMargin: "120px" })
    observer.observe(element)
    const onVisibility = () => (document.hidden ? stop() : start())
    document.addEventListener("visibilitychange", onVisibility)
    const resize = new ResizeObserver(() => {
      if (element.offsetWidth === size || element.offsetWidth === 0) return
      size = element.offsetWidth
      instance.update({ width: size, height: size })
    })
    resize.observe(element)
    // The customizer changes the preset and the mode on <html>: the globe reads the tokens again, once.
    const themes = new MutationObserver(() => instance.update(colours()))
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-preset"] })
    // Fades in only once there's a first frame, over the still map: never a blank box.
    instance.update({})
    requestAnimationFrame(() => element.setAttribute("data-ready", ""))
    return () => {
      stop()
      observer.disconnect()
      document.removeEventListener("visibilitychange", onVisibility)
      resize.disconnect()
      themes.disconnect()
      instance.destroy()
      globe.current = null
    }
  }, [hasCanvas, markers])

  // Drag to turn. `touch-action: pan-y` and no wheel listener: the page still scrolls over the globe, so it can't trap anyone.
  const drag = useRef<{ x: number; y: number; phi: number; theta: number } | null>(null)
  const down = (event: React.PointerEvent) => {
    if ((event.target as HTMLElement).closest("button, a")) return
    drag.current = { x: event.clientX, y: event.clientY, phi: rotation.current.phi, theta: rotation.current.theta }
    rotation.current.dragging = true
    rotation.current.targetPhi = null
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }
  const move = (event: React.PointerEvent) => {
    if (!drag.current) return
    const state = rotation.current
    state.phi = drag.current.phi + (event.clientX - drag.current.x) * 0.006
    state.theta = Math.max(-0.5, Math.min(0.75, drag.current.theta + (event.clientY - drag.current.y) * 0.004))
  }
  const up = () => {
    drag.current = null
    rotation.current.dragging = false
    rotation.current.idle = true
  }

  const flyTo = (place: ShellDestination) => {
    if (place.region !== region) onRegion(place.region)
    const face = faceOf(place.lat, place.lng)
    const state = rotation.current
    const delta = ((face.phi - state.phi + Math.PI) % TAU + TAU) % TAU - Math.PI
    state.targetPhi = state.phi + delta
    state.targetTheta = face.theta
    state.idle = false
    setPreview(place.slug)
  }

  useEffect(() => {
    if (!preview) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreview(null)
    }
    const onPress = (event: PointerEvent) => {
      if (!(event.target as Element).closest("[data-pin], [data-pin-preview]")) setPreview(null)
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("pointerdown", onPress)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("pointerdown", onPress)
    }
  }, [preview])

  const active = places.find((place) => place.slug === preview) ?? null

  const stillPins = mode === "still"
  return createPortal(
    <>
      {mode === "globe" ? (
        <div className="explorer-canvas" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <canvas ref={canvas} data-globe-canvas="" aria-hidden="true" />
        </div>
      ) : null}
      <div ref={pinsBox} data-pins={mode} data-count={places.length} dir="ltr" className={cn("explorer-pins", stillPins && "explorer-pins-still")}>
        {places.map((place) => {
          const on = region === "all" || place.region === region
          return (
            <button
              key={place.slug}
              type="button"
              data-lat={place.lat}
              data-lng={place.lng}
              data-pin={place.slug}
              data-on={on ? "" : undefined}
              data-open={preview === place.slug ? "" : undefined}
              // For a mouse. Kyoto and Tokyo are 6 px apart on this globe, which no keyboard or target-size rule could live with, and every place is a real link in the cards beside it (DECISIONS P4a.1).
              tabIndex={-1}
              aria-hidden="true"
              onClick={() => flyTo(place)}
              onPointerEnter={(event) => event.pointerType === "mouse" && setPreview(place.slug)}
              style={stillPins ? { left: `${mapX(place.lng)}%`, top: `${mapY(place.lat)}%` } : undefined}
              className="explorer-pin"
            >
              <span className="explorer-pin-dot" />
            </button>
          )
        })}
      </div>
      {active ? <PinPreview place={active} open={labels.open} tours={labels.tours(active.tours)} onClose={() => setPreview(null)} /> : <p className="explorer-hint">{labels.hint}</p>}
    </>,
    mount,
  )
}

/** The card a pin opens: at the same spot under the globe, so it never hides the place you pointed at or runs off the screen. */
function PinPreview({ place, open, tours, onClose }: { place: ShellDestination; open: string; tours: string; onClose: () => void }) {
  const t = useTranslations("cards.destination")
  const money = useMoney()
  const currency = useCurrency()
  return (
    <div data-pin-preview={place.slug} className="explorer-preview glass" onPointerLeave={(event) => event.pointerType === "mouse" && onClose()}>
      <KarvanImage id={`dest-${place.slug}-cover`} alt="" sizes="96px" ratio="1 / 1" className="size-16 shrink-0 rounded-control" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="flex min-w-0 items-center gap-1.5 text-sm font-medium">
          <Flag code={place.countryCode} className="shrink-0" />
          <span className="truncate">{place.name}</span>
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {tours}
          {place.from !== null ? ` · ${t("from", { price: money(place.from, { compact: currency === "IRT" }) })}` : ""}
        </p>
        <IntentLink href={`/destinations/${place.slug}`} className="text-[0.8125rem] font-medium text-primary-text underline-offset-4 hover:underline">
          {open}
        </IntentLink>
      </div>
    </div>
  )
}
