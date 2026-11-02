import type { ShellDestination } from "@/lib/site/shell-data"

/**
 * A mini map: real coordinates on the topographic texture, with no tiles and no WebGL starting up while a menu opens. A map keeps north up
 * and east to the right in any language, so it stays LTR on a Persian page.
 */
export function RegionMap({ destinations, highlighted, name }: { destinations: ShellDestination[]; highlighted: string | null; name: string }) {
  const lats = destinations.map((item) => item.lat)
  const lngs = destinations.map((item) => item.lng)
  const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)]
  const x = (lng: number) => 12 + ((lng - minLng) / Math.max(1, maxLng - minLng)) * 76
  const y = (lat: number) => 10 + (1 - (lat - minLat) / Math.max(1, maxLat - minLat)) * 40
  const ordered = [...destinations].sort((a, b) => a.lng - b.lng)
  return (
    <div dir="ltr" role="img" aria-label={name} className="topo relative aspect-[10/6] shrink-0 overflow-hidden rounded-base bg-muted text-primary-text">
      <svg viewBox="0 0 100 60" className="absolute inset-0 size-full" aria-hidden="true">
        <polyline points={ordered.map((item) => `${x(item.lng)},${y(item.lat)}`).join(" ")} fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="0.5" strokeDasharray="0.1 1.6" strokeLinecap="round" />
        {ordered.map((item) => (
          <circle key={item.slug} cx={x(item.lng)} cy={y(item.lat)} r={highlighted === item.slug ? 2.2 : 1.2} fill={highlighted === item.slug ? "var(--accent)" : "currentColor"} className="transition-[r,fill] duration-200" />
        ))}
      </svg>
    </div>
  )
}
