/**
 * Route-line illustrations for the system pages (404, maintenance). Server-safe SVG, token colours only, so they
 * read correctly in light and Night Ops. The solid line draws in once; dashed segments flow (both stop under
 * reduced motion via globals.css).
 */

const contours = (w: number, h: number, n: number) =>
  Array.from({ length: n }, (_, i) => `M-20 ${30 + i * (h / n)} C ${w * 0.22} ${10 + i * (h / n)}, ${w * 0.42} ${60 + i * (h / n)}, ${w * 0.62} ${25 + i * (h / n)} S ${w * 0.9} ${5 + i * (h / n)}, ${w + 20} ${40 + i * (h / n)}`)

/** A delivery route that runs out: three stops done, then a dashed search into a "?" pin. */
export function LostRouteArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 210" className={className} role="img" aria-label="A route line that ends in a question mark">
      <g fill="none" stroke="var(--foreground)" strokeWidth="1" opacity="0.05">
        {contours(520, 210, 7).map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      {/* Done: warehouse → three delivered stops */}
      <path d="M44 150 C 80 150, 92 92, 132 92 S 196 146, 236 140 S 300 86, 330 96" fill="none" stroke="var(--info-line)" strokeOpacity="0.18" strokeWidth="9" strokeLinecap="round" />
      <path
        d="M44 150 C 80 150, 92 92, 132 92 S 196 146, 236 140 S 300 86, 330 96"
        fill="none"
        stroke="var(--info-line)"
        strokeWidth="3"
        strokeLinecap="round"
        pathLength={1}
        style={{ strokeDasharray: 1, ["--len" as string]: 1, animation: "draw 1.6s var(--ease) both" } as React.CSSProperties}
      />
      {/* Lost: a dashed search that goes nowhere */}
      <path d="M330 96 C 360 104, 372 150, 404 150 S 444 120, 452 92" fill="none" stroke="var(--border-strong)" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 9" style={{ animation: "dash-flow 1.4s linear infinite" }} />
      <g transform="translate(44 150)">
        <rect x="-13" y="-13" width="26" height="26" rx="7" fill="var(--signal)" />
        <path d="M-6 2 L0 -4 L6 2 M-5 1 V6 H5 V1" fill="none" stroke="var(--on-signal)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {[
        [132, 92],
        [236, 140],
        [330, 96],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="9" fill="var(--success-line)" stroke="var(--surface)" strokeWidth="3" />
          <path d="M-3.5 0.2 L-1 2.8 L3.8 -2.4" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
      <g transform="translate(468 66)" className="fade-up" style={{ animationDelay: "1.2s" }}>
        <path d="M0 34 C -4 26, -18 16, -18 2 A 18 18 0 1 1 18 2 C 18 16, 4 26, 0 34 Z" fill="var(--warning-line)" stroke="var(--surface)" strokeWidth="3" />
        <text x="0" y="9" textAnchor="middle" fontSize="20" fontWeight="700" fontFamily="var(--mono)" fill="var(--surface)">
          ?
        </text>
        <ellipse cx="0" cy="44" rx="10" ry="3" fill="var(--foreground)" opacity="0.12" />
      </g>
    </svg>
  )
}

/** A straight route with the middle stop paused, for the maintenance page. */
export function PausedRouteArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 90" className={className} role="img" aria-label="A route line paused at a stop">
      <g fill="none" stroke="var(--foreground)" strokeWidth="1" opacity="0.05">
        {contours(520, 90, 4).map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <path d="M30 45 H 250" stroke="var(--info-line)" strokeWidth="3" strokeLinecap="round" pathLength={1} style={{ strokeDasharray: 1, ["--len" as string]: 1, animation: "draw 1.4s var(--ease) both" } as React.CSSProperties} />
      <path d="M270 45 H 490" stroke="var(--border-strong)" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 9" style={{ animation: "dash-flow 1.6s linear infinite" }} />
      <circle cx="30" cy="45" r="8" fill="var(--success-line)" stroke="var(--surface)" strokeWidth="3" />
      <circle cx="140" cy="45" r="8" fill="var(--success-line)" stroke="var(--surface)" strokeWidth="3" />
      <g transform="translate(260 45)">
        <circle r="17" fill="var(--planned-line)" opacity="0.18" />
        <circle r="12" fill="var(--planned-line)" stroke="var(--surface)" strokeWidth="3" />
        <rect x="-4.5" y="-5" width="3" height="10" rx="1" fill="white" />
        <rect x="1.5" y="-5" width="3" height="10" rx="1" fill="white" />
      </g>
      <circle cx="380" cy="45" r="7" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2" strokeDasharray="3 3" />
      <circle cx="490" cy="45" r="7" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2" strokeDasharray="3 3" />
    </svg>
  )
}
