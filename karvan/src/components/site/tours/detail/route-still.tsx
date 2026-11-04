"use client"

import { useLocale } from "next-intl"
import { useMemo } from "react"

import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { dedupeRoute, fitProjection, routePath, type LngLat, type Point } from "@/lib/site/map-geometry"
import type { DayStop } from "@/lib/site/tour-page"

const WIDTH = 640
const HEIGHT = 480
const LABEL_H = 20

type Mark = { point: Point; name: string; day: number | null }

/** Labels that wouldn't sit on one another, first come first served: a real map hides them the same way. */
function placeLabels(marks: readonly Mark[], rtl: boolean) {
  const taken: { x: number; y: number; w: number }[] = []
  return marks.flatMap((mark) => {
    const width = Math.min(170, mark.name.length * (rtl ? 6.8 : 6.6) + 12)
    const side = mark.point.x + width + 16 > WIDTH ? -1 : 1
    const x = side === 1 ? mark.point.x + 15 : mark.point.x - 15 - width
    const y = mark.point.y - LABEL_H / 2
    if (taken.some((box) => x < box.x + box.w && x + width > box.x && y < box.y + LABEL_H && y + LABEL_H > box.y))
      return []
    taken.push({ x, y, w: width })
    return [{ ...mark, side, width }]
  })
}

/**
 * The route, drawn from real coordinates in SVG, in the page's colours: what shows before the live map arrives, and what stays when tiles or WebGL fail (from Iran, that's often). It's a designed
 * picture rather than a grey box with an apology: contour texture, a graticule, the day numbers and the line. A map keeps east on the right in Persian too.
 */
export function RouteStill({
  stops,
  days,
  activeDay,
  drawn,
  inView,
  label,
  onSelect,
  line = true,
}: {
  stops: readonly DayStop[]
  days?: readonly { day: number | null; stop: DayStop | undefined }[]
  activeDay?: number
  drawn?: boolean
  inView?: boolean
  label: string
  onSelect?: (day: number) => void
  /** False for a set of places with no order to them: the destination page's map. */
  line?: boolean
}) {
  const locale = useLocale() as Locale
  const geometry = useMemo(() => {
    const route = dedupeRoute(stops)
    const project = fitProjection(route.length ? route : [{ lat: 0, lng: 0 } as LngLat], WIDTH, HEIGHT, 70)
    const path = routePath(route.map(project))
    const marks: Mark[] = days?.length
      ? days.flatMap(({ day, stop }) => (stop ? [{ point: project(stop), name: stop.name, day }] : []))
      : route.map((stop, index) => ({
          point: project(stop),
          name: stop.name,
          day: index === 0 || index === route.length - 1 ? index + 1 : null,
        }))
    // Two days in the same town are one mark that says the first day.
    const seen = new Map<string, Mark>()
    for (const mark of marks) {
      const key = `${Math.round(mark.point.x / 14)}:${Math.round(mark.point.y / 14)}`
      if (!seen.has(key)) seen.set(key, mark)
    }
    return { path, marks: [...seen.values()] }
  }, [stops, days])
  const labels = placeLabels(geometry.marks, locale === "fa")
  return (
    <div
      className="route-still topo"
      dir="ltr"
      data-route-still=""
      data-drawn={drawn ? "" : undefined}
      data-in-view={inView ? "" : undefined}
      onClick={
        onSelect
          ? (event) => {
              const day = (event.target as Element).closest("[data-mark-day]")?.getAttribute("data-mark-day")
              if (day) onSelect(Number(day))
            }
          : undefined
      }
    >
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label} preserveAspectRatio="xMidYMid slice">
        <g className="route-still-grid">
          {[1, 2, 3, 4, 5].map((index) => (
            <line key={`v${index}`} x1={(WIDTH / 6) * index} x2={(WIDTH / 6) * index} y1="0" y2={HEIGHT} />
          ))}
          {[1, 2, 3].map((index) => (
            <line key={`h${index}`} y1={(HEIGHT / 4) * index} y2={(HEIGHT / 4) * index} x1="0" x2={WIDTH} />
          ))}
        </g>
        {geometry.path && line ? (
          <>
            <path d={geometry.path} className="route-still-track" fill="none" />
            <path d={geometry.path} className="route-still-line" fill="none" pathLength={1} />
          </>
        ) : null}
        {geometry.marks.map((mark, index) => {
          const on = mark.day !== null && mark.day === activeDay
          const body = (
            <>
              <circle
                cx={mark.point.x}
                cy={mark.point.y}
                r={mark.day === null ? 5 : 11}
                className="route-still-dot"
                data-on={on ? "" : undefined}
              />
              {mark.day !== null ? (
                <text
                  x={mark.point.x}
                  y={mark.point.y}
                  className="route-still-number"
                  data-on={on ? "" : undefined}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {formatNumber(locale, mark.day)}
                </text>
              ) : null}
            </>
          )
          return (
            <g
              key={index}
              data-mark-day={mark.day ?? undefined}
              className={onSelect && mark.day !== null ? "cursor-pointer" : undefined}
            >
              {body}
            </g>
          )
        })}
        {labels.map((label_, index) => (
          <text
            key={index}
            x={label_.side === 1 ? label_.point.x + 15 : label_.point.x - 15}
            y={label_.point.y}
            textAnchor={label_.side === 1 ? "start" : "end"}
            dominantBaseline="central"
            className="route-still-label"
          >
            {label_.name}
          </text>
        ))}
      </svg>
    </div>
  )
}
