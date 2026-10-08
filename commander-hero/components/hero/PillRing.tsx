/** Dashes in the comet: more layers, a smoother tail. */
const LAYERS = 14;
/** How much of the perimeter the comet's tail covers, in percent. */
const TAIL = 24;
/** The soft glow round the comet's head, in percent of the perimeter. */
const HEAD = 6;

/**
 * The border of a pill-shaped control, drawn as an SVG stroke so it keeps one width all the way round (a masked 1px
 * ring thins out on the round ends). Optionally a comet of light that runs round it: dashes that share one leading
 * edge and get longer layer by layer, so the tail fades smoothly. CSS decides when the comet shows (hover, focus).
 *
 * `radius` is only the fallback for browsers without CSS geometry properties; the stylesheet sets ry: 50%.
 */
export function PillRing({ id, radius, comet = false }: { id: string; radius: number; comet?: boolean }) {
  const geom = { width: "100%", height: "100%", rx: radius, ry: radius };
  return (
    <svg className="cmd-ring" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-rest`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="cmd-ring-top" />
          <stop offset="0.52" className="cmd-ring-mid" />
          <stop offset="1" className="cmd-ring-bot" />
        </linearGradient>
      </defs>
      <rect className="cmd-ring-rest" stroke={`url(#${id}-rest)`} {...geom} />
      {comet && (
        <>
          <rect className="cmd-ring-warm" {...geom} />
          <g className="cmd-ring-comet">
            <rect className="cmd-ring-glow" pathLength={100} strokeDasharray={`0 ${TAIL - HEAD} ${HEAD} ${100 - TAIL}`} {...geom} />
            {Array.from({ length: LAYERS }, (_, k) => {
              const len = (TAIL * (k + 1)) / LAYERS;
              return (
                <rect
                  key={k}
                  pathLength={100}
                  strokeDasharray={`0 ${(TAIL - len).toFixed(3)} ${len.toFixed(3)} ${100 - TAIL}`}
                  {...geom}
                />
              );
            })}
          </g>
        </>
      )}
    </svg>
  );
}
