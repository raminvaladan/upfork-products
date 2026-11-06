import type { ReactElement, SVGProps } from "react"

import { cn } from "@/lib/utils"

/**
 * Seven line illustrations for empty states, errors and the feature rows (brief §6.6), drawn in code with the page's own
 * tokens, never a colour of their own: so each one is right in light and in dark, in all six presets, and in Persian
 * (nothing here is lettering, nothing leans left or right on purpose). One stroke weight, one soft fill, one accent.
 *
 *   suitcase   no trips yet            compass   lost, or choosing where     passport     documents, sign-in
 *   map-pin    a place, a search       boarding-pass   a booking             tent         stays, camps
 *   camel-caravan   the Silk Road mood: a hero for a page with nothing else to say
 *   lighthouse      offline: still standing, waiting for the signal (P5b)
 */
export const ILLUSTRATIONS = ["suitcase", "compass", "passport", "map-pin", "boarding-pass", "tent", "camel-caravan", "lighthouse"] as const
export type IllustrationName = (typeof ILLUSTRATIONS)[number]

const INK = "stroke-foreground"
const LINE = "stroke-primary-text"

/** A sparkle and a dotted route: the same two motifs in every picture, moved around, so they read as a set. */
function Motifs({ route, spark }: { route: string; spark: readonly [number, number] }) {
  const [x, y] = spark
  return (
    <>
      <path d={route} fill="none" strokeDasharray="0.1 7" strokeWidth={3} className="stroke-border" />
      <path d={`M${x} ${y - 9} L${x + 2.6} ${y - 2.6} L${x + 9} ${y} L${x + 2.6} ${y + 2.6} L${x} ${y + 9} L${x - 2.6} ${y + 2.6} L${x - 9} ${y} L${x - 2.6} ${y - 2.6} Z`} className="fill-highlight stroke-highlight-text" strokeWidth={1.5} />
    </>
  )
}

const Ground = ({ cx = 120, rx = 80 }: { cx?: number; rx?: number }) => <ellipse cx={cx} cy={162} rx={rx} ry={8} className="fill-muted" stroke="none" />

const PICTURES: Record<IllustrationName, () => ReactElement> = {
  lighthouse: () => (
    <>
      <Motifs route="M22 60 C 48 40, 70 70, 92 52" spark={[204, 46]} />
      <Ground rx={70} />
      {/* The beam, soft: two wedges of the accent, low opacity, from the lamp to the edges. */}
      <path d="M120 52 L 214 30 L 214 64 Z M120 52 L 26 30 L 26 64 Z" className="fill-accent" stroke="none" fillOpacity={0.18} />
      <path d="M102 156 L 108 72 H 132 L 138 156 Z" className={cn("fill-card", INK)} />
      <path d="M105.5 120 H 134.5 M107 96 H 133" className="stroke-primary-text" strokeWidth={6} strokeOpacity={0.55} />
      <rect x={104} y={60} width={32} height={12} rx={3} className={cn("fill-primary-soft", LINE)} />
      <rect x={110} y={42} width={20} height={18} rx={3} className="fill-highlight stroke-highlight-text" />
      <path d="M106 42 L 120 30 L 134 42 Z" className={cn("fill-primary-soft", LINE)} />
      <circle cx={120} cy={51} r={3.2} className="fill-accent" stroke="none" />
      <path d="M116 156 V 140 a4 4 0 0 1 8 0 V 156" className={cn("fill-muted", INK)} />
      <path d="M60 158 C 72 150, 84 150, 96 158 M144 158 C 156 150, 168 150, 180 158" fill="none" className="stroke-muted-foreground" strokeOpacity={0.5} />
    </>
  ),
  suitcase: () => (
    <>
      <Motifs route="M24 50 C 56 22, 92 56, 128 30 S 196 16, 218 38" spark={[200, 70]} />
      <Ground />
      <path d="M102 54 C 88 56, 80 64, 80 76" fill="none" className="stroke-foreground" strokeOpacity={0.6} />
      <rect x={64} y={68} width={112} height={86} rx={14} className={cn("fill-primary-soft", LINE)} />
      <path d="M100 68 V58 a8 8 0 0 1 8 -8 h24 a8 8 0 0 1 8 8 V68" fill="none" className={LINE} />
      <path d="M92 68 V154 M148 68 V154" className={LINE} strokeOpacity={0.4} />
      <rect x={108} y={100} width={24} height={17} rx={4} className={cn("fill-card", LINE)} />
      <circle cx={120} cy={108} r={2.6} className="fill-primary-text" stroke="none" />
      <rect x={72} y={76} width={16} height={22} rx={3} className="fill-highlight stroke-highlight-text" transform="rotate(-8 80 87)" />
      <circle cx={80} cy={82} r={1.8} className="fill-card" stroke="none" transform="rotate(-8 80 87)" />
      <circle cx={158} cy={124} r={9} className="fill-accent stroke-accent-text" />
      <path d="M154 124 h8 M158 120 v8" className="stroke-accent-foreground" />
      <circle cx={88} cy={158} r={5} className="fill-foreground" stroke="none" />
      <circle cx={152} cy={158} r={5} className="fill-foreground" stroke="none" />
    </>
  ),
  compass: () => (
    <>
      <Motifs route="M20 128 C 50 150, 84 120, 112 146" spark={[196, 52]} />
      <Ground rx={58} />
      <rect x={110} y={24} width={20} height={14} rx={6} fill="none" className={INK} />
      <circle cx={120} cy={90} r={54} className={cn("fill-card", INK)} />
      <circle cx={120} cy={90} r={44} fill="none" strokeDasharray="0.1 6" strokeWidth={3} className="stroke-border" />
      <path d="M120 42 v10 M168 90 h-10 M120 138 v-10 M72 90 h10" className={INK} />
      <path d="M154 56 l-5 5 M154 124 l-5 -5 M86 124 l5 -5 M86 56 l5 5" className="stroke-muted-foreground" strokeOpacity={0.6} />
      <g transform="rotate(38 120 90)">
        <path d="M120 50 L129 90 L111 90 Z" className="fill-accent stroke-accent-text" />
        <path d="M120 130 L129 90 L111 90 Z" className="fill-muted stroke-foreground" strokeOpacity={0.5} />
      </g>
      <circle cx={120} cy={90} r={5} className={cn("fill-card", INK)} />
    </>
  ),
  passport: () => (
    <>
      <Motifs route="M22 138 C 52 112, 86 148, 116 122" spark={[206, 44]} />
      <Ground rx={64} />
      <g transform="rotate(-7 120 92)">
        <rect x={78} y={30} width={88} height={118} rx={9} className="fill-primary stroke-primary-text" />
        <path d="M88 30 V148" className="stroke-primary-text" strokeOpacity={0.5} />
        <circle cx={127} cy={76} r={20} fill="none" className="stroke-primary-foreground" />
        <ellipse cx={127} cy={76} rx={8} ry={20} fill="none" className="stroke-primary-foreground" />
        <path d="M107 76 h40" className="stroke-primary-foreground" />
        <rect x={104} y={112} width={46} height={5} rx={2.5} className="fill-primary-foreground" stroke="none" />
        <rect x={111} y={124} width={32} height={4} rx={2} className="fill-primary-foreground" fillOpacity={0.6} stroke="none" />
      </g>
      <g transform="rotate(-14 172 128)">
        <circle cx={172} cy={128} r={23} className="fill-card stroke-accent" strokeWidth={3} fillOpacity={0.85} />
        <path d="M158 128 h28 M161 120 h22 M161 136 h22" className="stroke-accent" />
      </g>
    </>
  ),
  "map-pin": () => (
    <>
      <Motifs route="M20 60 C 44 30, 70 54, 92 30" spark={[206, 46]} />
      <Ground rx={86} />
      <path d="M46 106 L88 98 V152 L46 160 Z" className={cn("fill-card", INK)} />
      <path d="M88 98 L140 108 V162 L88 152 Z" className={cn("fill-primary-soft", INK)} />
      <path d="M140 108 L194 98 V152 L140 162 Z" className={cn("fill-card", INK)} />
      <path d="M58 142 C 86 116, 118 150, 150 130 S 180 118, 184 124" fill="none" strokeDasharray="0.1 7" strokeWidth={3.5} className="stroke-accent" />
      <ellipse cx={120} cy={116} rx={14} ry={4} className="fill-foreground" fillOpacity={0.15} stroke="none" />
      <path d="M120 112 C 120 112, 92 86, 92 62 a28 28 0 0 1 56 0 C 148 86, 120 112, 120 112 Z" className="fill-accent stroke-accent-text" />
      <circle cx={120} cy={62} r={10} className="fill-card stroke-accent-text" />
    </>
  ),
  "boarding-pass": () => (
    <>
      <Motifs route="M20 40 C 50 18, 86 50, 118 26" spark={[212, 150]} />
      <Ground rx={84} />
      <path d="M52 54 H142 a12 12 0 0 0 24 0 H196 a12 12 0 0 1 12 12 V122 a12 12 0 0 1 -12 12 H166 a12 12 0 0 0 -24 0 H52 a12 12 0 0 1 -12 -12 V66 a12 12 0 0 1 12 -12 Z" className={cn("fill-primary-soft", LINE)} transform="rotate(5 124 94)" />
      <path d="M48 48 H138 a12 12 0 0 0 24 0 H192 a12 12 0 0 1 12 12 V116 a12 12 0 0 1 -12 12 H162 a12 12 0 0 0 -24 0 H48 a12 12 0 0 1 -12 -12 V60 a12 12 0 0 1 12 -12 Z" className={cn("fill-card", INK)} />
      <path d="M150 64 V112" fill="none" strokeDasharray="0.1 6" strokeWidth={3} className="stroke-border" />
      <rect x={52} y={64} width={44} height={6} rx={3} className="fill-foreground" fillOpacity={0.8} stroke="none" />
      <rect x={52} y={77} width={72} height={4} rx={2} className="fill-muted-foreground" fillOpacity={0.35} stroke="none" />
      <circle cx={58} cy={104} r={4.5} fill="none" className={LINE} />
      <path d="M66 104 H112" fill="none" strokeDasharray="0.1 6" strokeWidth={3} className="stroke-accent" />
      <circle cx={122} cy={104} r={4.5} className="fill-accent stroke-accent-text" />
      <path d="M80 98 L100 104 L80 110 L84 104 Z" className="fill-primary-text stroke-primary-text" strokeWidth={1.5} />
      <g className="fill-foreground" stroke="none">
        <rect x={164} y={64} width={2.5} height={40} />
        <rect x={169} y={64} width={1.2} height={40} />
        <rect x={173} y={64} width={3.5} height={40} />
        <rect x={179} y={64} width={1.2} height={40} />
        <rect x={183} y={64} width={2.5} height={40} />
        <rect x={188} y={64} width={1.5} height={40} />
      </g>
    </>
  ),
  tent: () => (
    <>
      <Motifs route="M20 70 C 46 44, 70 68, 90 40" spark={[204, 52]} />
      <circle cx={42} cy={40} r={11} className="fill-highlight-soft stroke-highlight-text" strokeWidth={2} />
      <Ground rx={92} />
      <path d="M72 130 L44 152 M168 130 L196 152" fill="none" strokeDasharray="0.1 6" strokeWidth={2.5} className={INK} strokeOpacity={0.7} />
      <path d="M56 148 L120 52 L184 148 Z" className={cn("fill-primary-soft", LINE)} />
      <path d="M120 86 L98 148 L120 148 Z" className="fill-card stroke-primary-text" />
      <path d="M120 86 L120 148 L148 148 Z" className="fill-foreground" fillOpacity={0.82} stroke="none" />
      <path d="M120 86 L98 148 M120 86 L148 148" fill="none" className={LINE} />
      <path d="M120 52 V36" className={INK} />
      <path d="M120 36 l17 5.5 l-17 5.5 z" className="fill-accent stroke-accent-text" strokeWidth={1.5} />
      <path d="M204 148 c-9 -6 -5 -15 0 -20 c2 5 9 7 7 15 c-1 4 -4 5 -7 5 z" className="fill-highlight stroke-highlight-text" strokeWidth={2} />
      <path d="M194 152 h20" className={INK} strokeWidth={3} />
    </>
  ),
  "camel-caravan": () => (
    <>
      <circle cx={196} cy={42} r={16} className="fill-highlight-soft stroke-highlight-text" strokeWidth={2} />
      <path d="M14 158 C 48 134, 92 140, 124 152 C 160 164, 200 146, 228 158 C 190 168, 58 170, 14 158 Z" className="fill-accent-soft" stroke="none" />
      <path d="M52 164 C 96 154, 150 160, 204 164 C 150 171, 100 171, 52 164 Z" className="fill-highlight-soft" stroke="none" />
      <Camel x={0} y={102} scale={0.55} />
      <Camel x={58} y={80} scale={0.72} />
      <Camel x={126} y={56} scale={0.86} lead />
    </>
  ),
}

/** One camel, facing right, 128 wide at scale 1. The leader carries a blanket in the accent colour. */
function Camel({ x, y, scale, lead }: { x: number; y: number; scale: number; lead?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} strokeWidth={2.5 / scale}>
      <g className={cn("fill-primary-soft", LINE)}>
        <rect x={20} y={64} width={10} height={50} rx={4} />
        <rect x={36} y={64} width={10} height={46} rx={4} />
        <rect x={76} y={64} width={10} height={50} rx={4} />
        <rect x={92} y={64} width={10} height={46} rx={4} />
        <path d="M18 54 C 16 36, 28 28, 38 34 C 44 38, 46 44, 52 44 C 60 44, 62 26, 72 30 C 80 34, 78 46, 86 46 C 96 44, 98 26, 104 20 C 108 12, 118 12, 124 20 C 128 25, 126 30, 120 32 C 112 34, 108 36, 106 42 C 102 50, 102 58, 102 66 L 98 74 C 90 78, 60 80, 36 78 C 24 76, 18 66, 18 54 Z" />
      </g>
      <path d="M14 56 C 8 62, 8 72, 14 80" fill="none" className={LINE} />
      <path d="M44 46 C 52 56, 70 56, 80 46 L82 64 C 70 70, 52 70, 42 64 Z" className={lead ? "fill-accent stroke-accent-text" : "fill-card stroke-primary-text"} />
      <circle cx={117} cy={21} r={1.8} className="fill-foreground" stroke="none" />
      <path d="M123 26 h-3" className={INK} />
    </g>
  )
}

export function Illustration({ name, title, className, ...props }: { name: IllustrationName; title?: string } & Omit<SVGProps<SVGSVGElement>, "name">) {
  const Picture = PICTURES[name]
  return (
    <svg
      viewBox="0 0 240 180"
      fill="none"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn("h-auto w-full", className)}
      {...props}
    >
      <Picture />
    </svg>
  )
}
