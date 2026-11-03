/**
 * Coordinates to a picture, with no map library: what the still (the map when tiles fail, or before they arrive) and the PDF's route draw with. Web Mercator, the same projection the
 * live map uses, so a still and the map that fades in over it agree. Pure, so the PDF and a test can use it.
 */
export type LngLat = { lat: number; lng: number }
export type Point = { x: number; y: number }

const RAD = Math.PI / 180
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, lat)) * RAD) / 2)) / RAD

/** A box's worth of projection: the points fill it with `pad` to spare and keep their proportions. A trip inside one town still gets a sensible frame. */
export function fitProjection(points: readonly LngLat[], width: number, height: number, pad: number, minSpanDeg = 0.12) {
  const lngs = points.map((point) => point.lng)
  const ys = points.map((point) => mercY(point.lat))
  let west = Math.min(...lngs)
  let east = Math.max(...lngs)
  let south = Math.min(...ys)
  let north = Math.max(...ys)
  if (east - west < minSpanDeg) {
    const mid = (east + west) / 2
    west = mid - minSpanDeg / 2
    east = mid + minSpanDeg / 2
  }
  if (north - south < minSpanDeg) {
    const mid = (north + south) / 2
    south = mid - minSpanDeg / 2
    north = mid + minSpanDeg / 2
  }
  const scale = Math.min((width - pad * 2) / (east - west), (height - pad * 2) / (north - south))
  const offsetX = (width - (east - west) * scale) / 2
  const offsetY = (height - (north - south) * scale) / 2
  return (point: LngLat): Point => ({
    x: offsetX + (point.lng - west) * scale,
    y: offsetY + (north - mercY(point.lat)) * scale,
  })
}

/** A route through points as a soft curve: straight lines between stops read as a wire diagram, and the curve never leaves the stops' own order. */
export function routePath(points: readonly Point[]) {
  if (points.length === 0) return ""
  const first = points[0] as Point
  if (points.length === 1) return `M${first.x.toFixed(1)} ${first.y.toFixed(1)}`
  let path = `M${first.x.toFixed(1)} ${first.y.toFixed(1)}`
  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1] as Point
    const to = points[index] as Point
    const midX = (from.x + to.x) / 2
    const midY = (from.y + to.y) / 2
    // Off to one side of the straight line, by a share of its length: an even, hand-drawn arc.
    const bend = 0.12
    const controlX = midX - (to.y - from.y) * bend
    const controlY = midY + (to.x - from.x) * bend
    path += ` Q${controlX.toFixed(1)} ${controlY.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`
  }
  return path
}

export type Cluster<T> = { items: T[]; x: number; y: number }

/** Greedy clustering on screen distance: small enough to run on every zoom end for 48 points, in order, so it comes out the same each time. */
export function clusterByDistance<T>(items: readonly T[], at: (item: T) => Point, distance: number): Cluster<T>[] {
  const clusters: Cluster<T>[] = []
  const limit = distance * distance
  for (const item of items) {
    const point = at(item)
    const near = clusters.find((cluster) => (cluster.x - point.x) ** 2 + (cluster.y - point.y) ** 2 < limit)
    if (near) {
      near.items.push(item)
      near.x += (point.x - near.x) / near.items.length
      near.y += (point.y - near.y) / near.items.length
    } else clusters.push({ items: [item], x: point.x, y: point.y })
  }
  return clusters
}

/** Three stops can sit in one city: consecutive repeats don't belong in a line. */
export function dedupeRoute<T extends LngLat>(points: readonly T[], minDeg = 0.002) {
  return points.filter((point, index) => {
    const previous = points[index - 1]
    return !previous || Math.abs(previous.lat - point.lat) > minDeg || Math.abs(previous.lng - point.lng) > minDeg
  })
}
