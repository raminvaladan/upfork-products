import type { RegionId } from "@/lib/schemas/common"
import type { ShellDestination } from "@/lib/site/shell-data"
import { cn } from "@/lib/utils"

/** Longitude and latitude to the 2:1 map, in per cent. A map keeps east on the right in Persian too (DECISIONS P3.3), so it's LTR whatever the page. */
export const mapX = (lng: number) => ((lng + 180) / 360) * 100
export const mapY = (lat: number) => ((90 - lat) / 180) * 100

/**
 * The still map: the land as dots, a mask over `public/textures/world-dots.svg` (made from the globe's own texture by scripts/build-world-dots.mjs), in the page's colour, so every preset and both modes work with no
 * second file. It's what the server draws, what stays without WebGL or under reduced motion, and what the globe fades in over. The pins here are drawn, not buttons: the island adds the real ones.
 */
export function WorldDots({ places, region, className }: { places: readonly ShellDestination[]; region: RegionId | "all"; className?: string }) {
  return (
    <div dir="ltr" className={cn("world-dots", className)} aria-hidden="true">
      <span className="world-dots-land" />
      {places.map((place) => (
        <span key={place.slug} className="world-dots-pin" data-on={region === "all" || place.region === region ? "" : undefined} style={{ left: `${mapX(place.lng)}%`, top: `${mapY(place.lat)}%` }} />
      ))}
    </div>
  )
}
