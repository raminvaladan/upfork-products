"use client"

import { useEffect, useState } from "react"
import { useTween } from "@/components/system/kpi"
import { useReducedMotion } from "./auth-ui"

type Pt = readonly [number, number]

/** Catmull-Rom through the points, as cubic Béziers: smooth routes without hand-tuned control points. */
function smooth(points: readonly Pt[]): string {
  if (points.length < 2) return ""
  let d = `M${points[0][0]},${points[0][1]}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`
  }
  return d
}

const HUBS = [
  { code: "WH-NJ-N", label: "Newark", at: [128, 430] as Pt },
  { code: "WH-NY-B", label: "Bronx", at: [404, 196] as Pt },
  { code: "WH-NY-K", label: "Brooklyn", at: [316, 566] as Pt },
  { code: "WH-NY-Q", label: "Queens", at: [472, 478] as Pt },
] as const

/** Routes out of each hub through their stops. `tone` picks the line colour; `dur` the vehicle's loop time. */
const ROUTES: Array<{ id: string; pts: Pt[]; tone: "info" | "signal" | "warning"; dur: number; delay: number }> = [
  { id: "r1", pts: [[404, 196], [436, 132], [500, 104], [548, 158], [566, 232]], tone: "info", dur: 26, delay: 0 },
  { id: "r2", pts: [[404, 196], [352, 252], [334, 318], [292, 362]], tone: "signal", dur: 19, delay: 0.3 },
  { id: "r3", pts: [[128, 430], [88, 344], [148, 282], [206, 330], [212, 392]], tone: "info", dur: 24, delay: 0.6 },
  { id: "r4", pts: [[128, 430], [104, 526], [176, 604], [244, 646]], tone: "info", dur: 22, delay: 0.9 },
  { id: "r5", pts: [[316, 566], [268, 616], [298, 694], [384, 708], [432, 650]], tone: "warning", dur: 28, delay: 1.2 },
  { id: "r6", pts: [[472, 478], [524, 556], [562, 640], [508, 712]], tone: "info", dur: 21, delay: 1.5 },
  { id: "r7", pts: [[472, 478], [424, 404], [378, 430], [360, 488]], tone: "signal", dur: 17, delay: 1.8 },
]

const LANES: Array<[Pt, Pt, Pt]> = [
  [[128, 430], [250, 300], [404, 196]],
  [[404, 196], [470, 330], [472, 478]],
  [[316, 566], [400, 540], [472, 478]],
  [[128, 430], [210, 520], [316, 566]],
]

const TONE = { info: "var(--info-line)", signal: "var(--signal)", warning: "var(--warning-line)" } as const

const EVENTS = [
  ["RT-2026-1384", "dispatched from Newark Hub · 5 stops"],
  ["TRK-208", "stop 4 of 7 delivered · Jackson Heights"],
  ["PO-2026-00333", "checked in at door 1 · Newark Hub"],
  ["VAN-018", "re-sequenced · 2 stops remaining"],
  ["SHP-48211", "proof of delivery captured · signed"],
  ["RFR-301", "temperature back in range · 3.4 °C"],
] as const

/**
 * The right half of the sign-in screens: a dark cartographic panel with route lines drawing in, vehicles gliding
 * along them, dashed transfer lanes between the four hubs and a few gently ticking demo-network counters.
 */
export function BrandPanel() {
  const reduce = useReducedMotion()
  return (
    <div className="dark relative flex h-full min-h-dvh flex-col overflow-hidden bg-background text-foreground">
      <MapArt reduce={reduce} />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_70%_at_50%_100%,var(--background)_8%,transparent_60%)]" />
      <div className="relative flex items-center gap-2 px-10 pt-9">
        <span className="relative flex size-2.5 items-center justify-center" aria-hidden>
          <span className="absolute size-2.5 rounded-full bg-signal opacity-60 motion-safe:animate-[live-ping_2.4s_cubic-bezier(0.2,0.8,0.2,1)_infinite]" />
          <span className="relative size-1.5 rounded-full bg-signal" />
        </span>
        <span className="micro text-muted-foreground">NY/NJ network · live demo</span>
      </div>
      <div className="relative mt-auto px-10 pb-10">
        <p className="max-w-[24ch] text-[30px] leading-[36px] font-semibold tracking-[-0.025em]">Every truck, door and pallet on one calm screen.</p>
        <p className="mt-3 max-w-[46ch] text-[14px] text-muted-foreground">Orders, fleet, routes and stock move together here — linked, live, and sorted by what needs you first.</p>
        <Counters />
        <Ticker reduce={reduce} />
      </div>
    </div>
  )
}

function MapArt({ reduce }: { reduce: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
      <defs>
        {ROUTES.map((r) => (
          <path key={r.id} id={`auth-${r.id}`} d={smooth(r.pts)} />
        ))}
        <pattern id="auth-dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill="var(--foreground)" opacity="0.06" />
        </pattern>
      </defs>
      <rect width="600" height="800" fill="url(#auth-dots)" />
      {/* Topographic contours */}
      <g fill="none" stroke="var(--foreground)" strokeWidth="1" opacity="0.045">
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d={`M-40 ${40 + i * 52} C 90 ${10 + i * 50}, 170 ${90 + i * 46}, 300 ${50 + i * 52} S 520 ${20 + i * 54}, 660 ${70 + i * 48}`} />
        ))}
        {[70, 110, 150].map((r) => (
          <ellipse key={r} cx="520" cy="330" rx={r} ry={r * 0.62} />
        ))}
      </g>
      {/* Water: the river between the hubs and the bay */}
      <g fill="var(--info-line)" stroke="var(--info-line)" strokeWidth="1">
        <path d="M262 -10 C 250 120, 238 230, 246 330 S 232 480, 214 560 C 200 620, 150 680, 120 820 L 330 820 C 300 720, 268 660, 262 600 S 274 440, 272 330 S 286 120, 292 -10 Z" fillOpacity="0.06" strokeOpacity="0.1" />
        <path d="M336 250 C 330 320, 318 400, 300 470 S 282 540, 276 580 L 290 584 C 300 540, 318 470, 334 400 S 350 300, 352 250 Z" fillOpacity="0.05" strokeOpacity="0.08" />
      </g>
      {/* Planned transfer lanes */}
      <g fill="none" stroke="var(--planned-line)" strokeWidth="1.4" strokeDasharray="4 7" opacity="0.55">
        {LANES.map(([a, c, b], i) => (
          <path key={i} d={`M${a[0]},${a[1]} Q${c[0]},${c[1]} ${b[0]},${b[1]}`} style={{ animation: `dash-flow ${2.2 + i * 0.3}s linear infinite` }} />
        ))}
      </g>
      {/* Routes drawing in */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {ROUTES.map((r) => (
          <g key={r.id}>
            <use href={`#auth-${r.id}`} stroke={TONE[r.tone]} strokeOpacity="0.16" strokeWidth="7" />
            <path
              d={smooth(r.pts)}
              stroke={TONE[r.tone]}
              strokeWidth="2"
              pathLength={1}
              style={{ strokeDasharray: 1, ["--len" as string]: 1, animation: `draw 2.6s var(--ease) ${r.delay}s both` } as React.CSSProperties}
            />
          </g>
        ))}
      </g>
      {/* Stops */}
      <g>
        {ROUTES.flatMap((r) =>
          r.pts.slice(1).map((p, i) => <circle key={`${r.id}-${i}`} cx={p[0]} cy={p[1]} r="3.4" fill="var(--background)" stroke={TONE[r.tone]} strokeWidth="1.6" />),
        )}
      </g>
      {/* Vehicles */}
      <g>
        {ROUTES.map((r, i) => {
          const rest = r.pts[Math.min(2, r.pts.length - 1)]
          return (
            <g key={r.id}>
              {reduce ? (
                <g transform={`translate(${rest[0]} ${rest[1]})`}>
                  <circle r="9" fill={TONE[r.tone]} opacity="0.18" />
                  <circle r="4.5" fill={TONE[r.tone]} stroke="var(--background)" strokeWidth="1.5" />
                </g>
              ) : (
                <g>
                  <circle r="9" fill={TONE[r.tone]} opacity="0.18" />
                  <circle r="4.5" fill={TONE[r.tone]} stroke="var(--background)" strokeWidth="1.5" />
                  {/* A negative begin starts each vehicle part-way along its loop, so none waits at the origin. */}
                  <animateMotion dur={`${r.dur}s`} begin={`-${((i * 3.7) % r.dur).toFixed(1)}s`} repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear">
                    <mpath href={`#auth-${r.id}`} />
                  </animateMotion>
                </g>
              )}
            </g>
          )
        })}
      </g>
      {/* Hubs */}
      <g>
        {HUBS.map((h) => (
          <g key={h.code} transform={`translate(${h.at[0]} ${h.at[1]})`}>
            <rect x="-11" y="-11" width="22" height="22" rx="6" fill="var(--signal)" />
            <path d="M-5 2 L0 -3 L5 2 M-4 1 V5 H4 V1" fill="none" stroke="var(--on-signal)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            <text x="16" y="4" fill="var(--muted-foreground)" fontSize="11" fontFamily="var(--mono)" letterSpacing="0.06em">
              {h.label.toUpperCase()}
            </text>
          </g>
        ))}
      </g>
    </svg>
  )
}

/** Demo counters scaled to the demo day: they drift the way a real network does, never jump. */
function Counters() {
  const [v, setV] = useState({ moving: 22, delivered: 64, onTime: 0.962 })
  useEffect(() => {
    // Start from a plausible point for the time of day in New York.
    const nyMinutes = (() => {
      const p = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date())
      const h = Number(p.find((x) => x.type === "hour")?.value ?? 11)
      const m = Number(p.find((x) => x.type === "minute")?.value ?? 20)
      return h * 60 + m
    })()
    const since = Math.max(40, Math.min(720, nyMinutes - 7.5 * 60))
    setV({ moving: 21 + (since % 5), delivered: Math.round(since * 0.15), onTime: 0.955 + (since % 9) / 1000 })
    const t = setInterval(() => {
      setV((s) => {
        const r = Math.random()
        return {
          moving: Math.max(19, Math.min(27, s.moving + (r < 0.15 ? -1 : r > 0.85 ? 1 : 0))),
          delivered: s.delivered + (r > 0.55 ? 1 : 0),
          onTime: Math.max(0.948, Math.min(0.974, s.onTime + (Math.random() - 0.5) * 0.002)),
        }
      })
    }, 3200)
    return () => clearInterval(t)
  }, [])
  const moving = useTween(v.moving)
  const delivered = useTween(v.delivered)
  const onTime = useTween(v.onTime)
  const items = [
    ["Vehicles moving", Math.round(moving).toLocaleString("en-US"), "of 34"],
    ["Stops delivered", Math.round(delivered).toLocaleString("en-US"), "today"],
    ["On-time", `${(onTime * 100).toFixed(1)}%`, "target 95%"],
  ] as const
  return (
    <dl className="glass mt-7 grid grid-cols-3 divide-x divide-border overflow-hidden rounded-[var(--radius)] border rtl:divide-x-reverse" aria-label="Demo network right now">
      {items.map(([k, val, sub]) => (
        <div key={k} className="px-4 py-3.5">
          <dt className="text-[12px] text-muted-foreground">{k}</dt>
          <dd className="num mt-1 text-[22px] leading-7 font-semibold tracking-[-0.02em]">{val}</dd>
          <dd className="text-[11.5px] text-faint-foreground">{sub}</dd>
        </div>
      ))}
    </dl>
  )
}

function Ticker({ reduce }: { reduce: boolean }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (reduce) return
    const t = setInterval(() => setI((x) => (x + 1) % EVENTS.length), 3600)
    return () => clearInterval(t)
  }, [reduce])
  const [id, text] = EVENTS[i]
  return (
    <p className="mt-4 flex h-5 items-center gap-2 overflow-hidden text-[12.5px] text-muted-foreground" aria-live="off">
      <span className="micro shrink-0 text-faint-foreground">Now</span>
      <span key={i} className="fade-up truncate">
        <span className="num font-medium text-signal-ink">{id}</span> {text}
      </span>
    </p>
  )
}
