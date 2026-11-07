import type { MapBounds } from "@/components/maps/karvan-map"

/**
 * The bounds that hold every place, the short way round: places in the Americas and in East Asia sit closer across the Pacific than across
 * Europe, so when that box is narrower its western longitudes go past 180 instead (the antimeridian, LESSONS P6a.1 for the still).
 */
export function boundsOf(points: readonly { lat: number; lng: number }[]): MapBounds {
  if (points.length === 0) return [[-150, -45], [160, 65]]
  const lats = points.map((point) => point.lat)
  const plain = points.map((point) => point.lng)
  const wrapped = plain.map((lng) => (lng < 0 ? lng + 360 : lng))
  const span = (values: number[]) => Math.max(...values) - Math.min(...values)
  const lngs = span(wrapped) < span(plain) ? wrapped : plain
  const pad = 6
  return [
    [Math.min(...lngs) - pad, Math.max(-75, Math.min(...lats) - pad)],
    [Math.max(...lngs) + pad, Math.min(80, Math.max(...lats) + pad)],
  ]
}
