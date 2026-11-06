"use client"

import { useQuery } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"

import type { CatalogDestination } from "@/lib/account/catalog"
import { cn } from "@/lib/utils"

type World = { w: number; h: number; north: number; south: number; land: string; countries: Record<string, string> }

/** Starts the fetch when the map is a screen away, not with the page: the outlines are a 32 KB static file, not JavaScript. */
function useNear<T extends Element>() {
  const ref = useRef<T>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node || near) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setNear(true)
    }, { rootMargin: "600px 0px" })
    observer.observe(node)
    return () => observer.disconnect()
  }, [near])
  return [ref, near] as const
}

/**
 * The travel map (§9.1): every country a completed trip went to, filled; the next trip's, outlined; a dot on each place. An SVG of
 * Natural Earth's 1:110m countries (`scripts/build-world-map.mjs`), not MapLibre: no tiles, no WebGL, nothing to fail from Iran
 * (DECISIONS P6a.8). North up and east right in any language, so it's left to right on a Persian page. The frame holds its shape
 * before the outlines arrive, so nothing moves when they do.
 */
export function TravelMap({ visited, ahead, places, label, className }: { visited: readonly string[]; ahead: readonly string[]; places: readonly CatalogDestination[]; label: string; className?: string }) {
  const [ref, near] = useNear<HTMLDivElement>()
  const world = useQuery({ queryKey: ["karvan", "maps", "world"], enabled: near, staleTime: Infinity, queryFn: async () => (await (await fetch("/maps/world.json")).json()) as World })
  const data = world.data
  const project = (lat: number, lng: number) => (data ? [(lng + 180) * (data.w / 360), (data.north - lat) * (data.w / 360)] : [0, 0])
  return (
    <div ref={ref} dir="ltr" role="img" aria-label={label} className={cn("account-map topo", className)} data-travel-map={data ? "ready" : "waiting"}>
      {data ? (
        <svg viewBox={`0 0 ${data.w} ${data.h}`} className="absolute inset-0 size-full" aria-hidden="true">
          <path d={data.land} className="account-map-land" />
          {ahead.map((code) => (data.countries[code] ? <path key={`a-${code}`} d={data.countries[code]} className="account-map-ahead" data-country-ahead={code} /> : null))}
          {visited.map((code) => (data.countries[code] ? <path key={code} d={data.countries[code]} className="account-map-visited" data-country={code} /> : null))}
          {places.map((place) => {
            const [x, y] = project(place.lat, place.lng)
            return <circle key={place.id} cx={x} cy={y} r="4.5" className="account-map-dot" />
          })}
        </svg>
      ) : null}
    </div>
  )
}
