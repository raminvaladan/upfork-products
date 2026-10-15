"use client";

/**
 * Soft clay illustrations for empty, error and success states — drawn in code, one style for all twelve:
 * rounded forms lit from the top left, matte saffron / espresso / basil / porcelain with a pomegranate accent,
 * a soft contact shadow and a pale backdrop disc. Gradient ids are per instance (useId), so any number can
 * share a page.
 */
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type IllustrationName =
  | "empty-tray"
  | "sleeping-bell"
  | "empty-plate"
  | "stove"
  | "clipboard"
  | "magnifier"
  | "closed-sign"
  | "unplugged"
  | "padlock"
  | "calendar-bell"
  | "pantry"
  | "receipt-heart";

export const illustrationNames: IllustrationName[] = ["empty-tray", "sleeping-bell", "empty-plate", "stove", "clipboard", "magnifier", "closed-sign", "unplugged", "padlock", "calendar-bell", "pantry", "receipt-heart"];

/** light → base → shade for each clay colour. */
const CLAY = {
  saffron: ["#FFE1A3", "#F2AE45", "#C47A18"],
  espresso: ["#8A6650", "#55392A", "#2C1D15"],
  basil: ["#B5DDB4", "#62A56C", "#356F41"],
  porcelain: ["#FFFFFF", "#FAF2E6", "#DCC8AE"],
  pomegranate: ["#FBA7B0", "#D64B5D", "#962437"],
  steel: ["#F7F9FB", "#CBD3DA", "#8794A1"],
  sky: ["#E8F6F7", "#9FD3D8", "#4F9AA3"],
} as const;
type Clay = keyof typeof CLAY;

type Paint = (c: Clay) => string;

export function Illustration({ name, size = 160, className, title }: { name: IllustrationName; size?: number; className?: string; title?: string }) {
  const id = useId().replace(/:/g, "");
  const paint: Paint = (c) => `url(#${id}-${c})`;
  const Scene = scenes[name];
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" className={cn("shrink-0", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} data-illustration={name}>
      {title ? <title>{title}</title> : null}
      <defs>
        {(Object.keys(CLAY) as Clay[]).map((c) => (
          <radialGradient key={c} id={`${id}-${c}`} cx="34%" cy="28%" r="78%">
            <stop offset="0" stopColor={CLAY[c][0]} />
            <stop offset="0.55" stopColor={CLAY[c][1]} />
            <stop offset="1" stopColor={CLAY[c][2]} />
          </radialGradient>
        ))}
        <filter id={`${id}-blur`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <filter id={`${id}-soft`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
      </defs>
      <circle cx="100" cy="100" r="78" fill="#F2AE45" opacity="0.1" />
      <circle cx="100" cy="100" r="62" fill="#F2AE45" opacity="0.06" />
      <ellipse cx="100" cy="166" rx="58" ry="8" fill="#2C1D15" opacity="0.16" filter={`url(#${id}-blur)`} />
      <Scene p={paint} soft={`url(#${id}-soft)`} />
    </svg>
  );
}

/** A small glossy highlight. */
const Gloss = ({ cx, cy, rx, ry, rotate = -25, o = 0.55 }: { cx: number; cy: number; rx: number; ry: number; rotate?: number; o?: number }) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#fff" opacity={o} transform={`rotate(${rotate} ${cx} ${cy})`} />
);

type SceneProps = { p: Paint; soft: string };

const scenes: Record<IllustrationName, (props: SceneProps) => ReactNode> = {
  "empty-tray": ({ p, soft }) => (
    <g>
      <ellipse cx="100" cy="138" rx="66" ry="20" fill={p("espresso")} />
      <ellipse cx="100" cy="132" rx="66" ry="20" fill={p("saffron")} />
      <ellipse cx="100" cy="131" rx="56" ry="14.5" fill={p("porcelain")} />
      <ellipse cx="100" cy="133" rx="56" ry="14.5" fill="none" stroke="#C47A18" strokeOpacity="0.25" strokeWidth="1.5" />
      <path d="M58 98 q4 -26 42 -30 q38 4 42 30 z" fill={p("steel")} opacity="0.92" transform="translate(0 -8) rotate(-14 100 90)" />
      <rect x="94" y="56" width="12" height="7" rx="3.5" fill={p("steel")} transform="rotate(-14 100 90)" />
      <Gloss cx={76} cy={74} rx={10} ry={4} />
      <circle cx="82" cy="128" r="2.2" fill={p("saffron")} />
      <circle cx="118" cy="132" r="1.8" fill={p("saffron")} />
      <circle cx="104" cy="126" r="1.5" fill={p("basil")} />
      <path d="M120 120 q8 -2 14 3" stroke="#C47A18" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.5" filter={soft} />
    </g>
  ),
  "sleeping-bell": ({ p }) => (
    <g>
      <rect x="54" y="132" width="92" height="16" rx="8" fill={p("espresso")} />
      <path d="M62 132 a38 38 0 0 1 76 0 z" fill={p("saffron")} />
      <rect x="95" y="84" width="10" height="12" rx="4" fill={p("saffron")} />
      <circle cx="100" cy="82" r="6" fill={p("espresso")} />
      <Gloss cx={80} cy={110} rx={12} ry={5} rotate={-40} />
      <path d="M86 122 q6 5 12 0" stroke="#2C1D15" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path d="M104 122 q6 5 12 0" stroke="#2C1D15" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <g fill={p("pomegranate")} fontFamily="ui-rounded, system-ui" fontWeight="800">
        <text x="134" y="78" fontSize="18">z</text>
        <text x="148" y="62" fontSize="13">z</text>
        <text x="158" y="50" fontSize="9">z</text>
      </g>
    </g>
  ),
  "empty-plate": ({ p }) => (
    <g>
      <ellipse cx="100" cy="122" rx="56" ry="30" fill={p("porcelain")} />
      <ellipse cx="100" cy="120" rx="38" ry="19" fill="#DCC8AE" opacity="0.35" />
      <ellipse cx="100" cy="118" rx="36" ry="17" fill={p("porcelain")} />
      <Gloss cx={72} cy={106} rx={12} ry={4} o={0.8} />
      <g transform="rotate(-8 38 118)">
        <rect x="34" y="78" width="6" height="74" rx="3" fill={p("steel")} />
        <path d="M30 70 v18 a7 7 0 0 0 14 0 v-18" fill="none" stroke="#8794A1" strokeWidth="3" strokeLinecap="round" />
        <path d="M37 70 v14" stroke="#8794A1" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g transform="rotate(8 162 118)">
        <rect x="159" y="96" width="7" height="56" rx="3.5" fill={p("steel")} />
        <path d="M159 100 q-6 -22 7 -34 v34 z" fill={p("steel")} />
      </g>
      <path d="M102 112 q10 -14 22 -8 q-8 12 -22 8 z" fill={p("basil")} />
      <path d="M103 112 q9 -6 18 -7" stroke="#356F41" strokeWidth="1" fill="none" />
    </g>
  ),
  stove: ({ p, soft }) => (
    <g>
      <rect x="48" y="124" width="104" height="32" rx="12" fill={p("espresso")} />
      <rect x="56" y="118" width="88" height="10" rx="5" fill={p("steel")} />
      <circle cx="70" cy="141" r="5" fill={p("saffron")} />
      <circle cx="130" cy="141" r="5" fill={p("saffron")} />
      <rect x="92" y="137" width="16" height="8" rx="4" fill="#2C1D15" opacity="0.6" />
      {[84, 100, 116].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i === 1 ? 104 : 108})`}>
          <path d="M0 14 c-6 -4 -6 -12 0 -18 c6 6 6 14 0 18 z" fill={p("saffron")} />
          <path d="M0 14 c-3 -2 -3 -7 0 -10 c3 3 3 8 0 10 z" fill={p("pomegranate")} />
        </g>
      ))}
      <path d="M62 78 h76 v14 a12 12 0 0 1 -12 12 h-52 a12 12 0 0 1 -12 -12 z" fill={p("pomegranate")} />
      <rect x="56" y="72" width="88" height="10" rx="5" fill={p("pomegranate")} />
      <rect x="90" y="64" width="20" height="9" rx="4.5" fill={p("espresso")} />
      <Gloss cx={76} cy={86} rx={9} ry={3.5} />
      <g fill="#8794A1" opacity="0.35" filter={soft}>
        <circle cx="84" cy="48" r="9" />
        <circle cx="100" cy="38" r="12" />
        <circle cx="117" cy="46" r="8" />
        <circle cx="130" cy="32" r="6" />
      </g>
    </g>
  ),
  clipboard: ({ p }) => (
    <g>
      <rect x="58" y="46" width="84" height="112" rx="12" fill={p("espresso")} />
      <rect x="66" y="58" width="68" height="92" rx="7" fill={p("porcelain")} />
      <rect x="80" y="40" width="40" height="18" rx="7" fill={p("saffron")} />
      <circle cx="100" cy="46" r="3.2" fill="#C47A18" />
      {[78, 98, 118].map((y, i) => (
        <g key={y}>
          <rect x="76" y={y} width="12" height="12" rx="3.5" fill={i < 2 ? p("basil") : "#E8D6BE"} />
          {i < 2 ? <path d={`M79 ${y + 6} l3 3 l5 -6`} stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
          <rect x="94" y={y + 3} width={i === 1 ? 26 : 32} height="6" rx="3" fill="#DCC8AE" />
        </g>
      ))}
      <Gloss cx={72} cy={66} rx={4} ry={10} rotate={0} o={0.5} />
    </g>
  ),
  magnifier: ({ p }) => (
    <g>
      <path d="M58 140 q-4 -18 14 -24 q18 -4 22 12 q-8 18 -36 12 z" fill={p("basil")} opacity="0.95" />
      <path d="M64 136 q12 -8 26 -12" stroke="#356F41" strokeWidth="1.2" fill="none" />
      <g transform="rotate(-38 132 132)">
        <rect x="122" y="122" width="20" height="54" rx="10" fill={p("espresso")} />
      </g>
      <circle cx="104" cy="94" r="40" fill={p("steel")} />
      <circle cx="104" cy="94" r="31" fill={p("sky")} opacity="0.85" />
      <Gloss cx={90} cy={80} rx={12} ry={6} o={0.7} />
      <circle cx="118" cy="104" r="3" fill="#fff" opacity="0.6" />
      <text x="96" y="104" fontSize="26" fontWeight="800" fill="#2C1D15" opacity="0.55" fontFamily="ui-rounded, system-ui">?</text>
    </g>
  ),
  "closed-sign": ({ p }) => (
    <g>
      <circle cx="100" cy="44" r="5" fill={p("espresso")} />
      <path d="M100 46 L66 92 M100 46 L134 92" stroke="#55392A" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="48" y="88" width="104" height="58" rx="14" fill={p("espresso")} />
      <rect x="56" y="96" width="88" height="42" rx="9" fill={p("saffron")} />
      <circle cx="66" cy="96" r="3" fill="#2C1D15" opacity="0.5" />
      <circle cx="134" cy="96" r="3" fill="#2C1D15" opacity="0.5" />
      <path d="M104 104 a13 13 0 1 0 12 19 a10 10 0 1 1 -12 -19 z" fill={p("porcelain")} />
      <circle cx="82" cy="110" r="2.2" fill="#FFF8EE" />
      <circle cx="88" cy="124" r="1.6" fill="#FFF8EE" />
      <circle cx="76" cy="124" r="1.3" fill="#FFF8EE" />
      <Gloss cx={68} cy={104} rx={8} ry={3} />
    </g>
  ),
  unplugged: ({ p }) => (
    <g>
      <path d="M34 128 q22 0 30 -12" stroke="#2C1D15" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.75" />
      <rect x="56" y="96" width="34" height="30" rx="9" fill={p("saffron")} transform="rotate(-20 73 111)" />
      <g transform="rotate(-20 73 111)" fill={p("steel")}>
        <rect x="88" y="101" width="14" height="5" rx="2.5" />
        <rect x="88" y="115" width="14" height="5" rx="2.5" />
      </g>
      <rect x="116" y="84" width="46" height="52" rx="12" fill={p("porcelain")} />
      <rect x="126" y="96" width="5" height="12" rx="2.5" fill="#55392A" />
      <rect x="146" y="96" width="5" height="12" rx="2.5" fill="#55392A" />
      <path d="M131 120 q8 6 15 0" stroke="#55392A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <Gloss cx={126} cy={90} rx={8} ry={3} rotate={-10} />
      <path d="M104 82 l-6 12 h8 l-6 12" stroke={p("pomegranate")} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" fill="none" />
    </g>
  ),
  padlock: ({ p }) => (
    <g>
      <path d="M74 98 v-18 a26 26 0 0 1 52 0 v18" stroke={p("steel")} strokeWidth="13" fill="none" strokeLinecap="round" />
      <rect x="56" y="92" width="88" height="68" rx="18" fill={p("saffron")} />
      <circle cx="100" cy="120" r="9" fill={p("espresso")} />
      <rect x="96" y="124" width="8" height="18" rx="4" fill={p("espresso")} />
      <Gloss cx={72} cy={104} rx={10} ry={4} />
      <circle cx="144" cy="150" r="13" fill={p("pomegranate")} />
      <path d="M139 145 l10 10 M149 145 l-10 10" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  "calendar-bell": ({ p }) => (
    <g>
      <rect x="44" y="56" width="96" height="96" rx="16" fill={p("porcelain")} />
      <path d="M44 72 a16 16 0 0 1 16 -16 h64 a16 16 0 0 1 16 16 v10 h-96 z" fill={p("pomegranate")} />
      <rect x="64" y="46" width="8" height="20" rx="4" fill={p("espresso")} />
      <rect x="112" y="46" width="8" height="20" rx="4" fill={p("espresso")} />
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3].map((c) => <rect key={`${r}-${c}`} x={56 + c * 19} y={94 + r * 17} width="12" height="10" rx="3" fill={r === 1 && c === 2 ? "#F2AE45" : "#E8D6BE"} />),
      )}
      <g transform="translate(118 106)">
        <path d="M6 40 a22 22 0 0 1 44 0 z" fill={p("saffron")} />
        <rect x="2" y="40" width="52" height="9" rx="4.5" fill={p("espresso")} />
        <circle cx="28" cy="16" r="4.5" fill={p("espresso")} />
        <Gloss cx={18} cy={28} rx={6} ry={3} rotate={-40} />
      </g>
    </g>
  ),
  pantry: ({ p }) => (
    <g>
      <rect x="40" y="48" width="120" height="112" rx="12" fill={p("espresso")} />
      <rect x="48" y="56" width="104" height="96" rx="7" fill="#2C1D15" opacity="0.55" />
      <rect x="46" y="100" width="108" height="7" rx="3.5" fill={p("saffron")} />
      <rect x="46" y="146" width="108" height="7" rx="3.5" fill={p("saffron")} />
      <g>
        <rect x="58" y="74" width="20" height="26" rx="6" fill={p("basil")} />
        <rect x="60" y="68" width="16" height="8" rx="3" fill={p("espresso")} />
        <rect x="84" y="80" width="18" height="20" rx="6" fill={p("saffron")} />
        <rect x="86" y="75" width="14" height="6" rx="3" fill={p("espresso")} />
        <rect x="122" y="70" width="20" height="30" rx="7" fill={p("porcelain")} opacity="0.95" />
        <rect x="124" y="64" width="16" height="8" rx="3" fill={p("pomegranate")} />
        <Gloss cx={64} cy={82} rx={2.5} ry={7} rotate={0} o={0.5} />
      </g>
      <g>
        <rect x="60" y="126" width="22" height="20" rx="6" fill={p("pomegranate")} />
        <rect x="62" y="121" width="18" height="6" rx="3" fill={p("espresso")} />
        <rect x="98" y="122" width="22" height="24" rx="6" fill="none" stroke="#F2AE45" strokeOpacity="0.7" strokeWidth="1.6" strokeDasharray="3.5 3" />
        <rect x="126" y="122" width="20" height="24" rx="6" fill="none" stroke="#F2AE45" strokeOpacity="0.7" strokeWidth="1.6" strokeDasharray="3.5 3" />
      </g>
    </g>
  ),
  "receipt-heart": ({ p }) => (
    <g>
      <path d="M62 40 h76 v112 l-9.5 -7 l-9.5 7 l-9.5 -7 l-9.5 7 l-9.5 -7 l-9.5 7 l-9.5 -7 l-9.5 7 z" fill={p("porcelain")} />
      {[58, 70, 82].map((y, i) => (
        <rect key={y} x="74" y={y} width={i === 2 ? 30 : 52} height="5" rx="2.5" fill="#DCC8AE" />
      ))}
      <rect x="74" y="96" width="52" height="2" rx="1" fill="#DCC8AE" opacity="0.7" />
      <rect x="74" y="104" width="22" height="6" rx="3" fill="#C47A18" opacity="0.7" />
      <rect x="108" y="104" width="18" height="6" rx="3" fill="#C47A18" opacity="0.7" />
      <path d="M124 150 c-14 -10 -26 -18 -26 -30 a12 12 0 0 1 26 -6 a12 12 0 0 1 26 6 c0 12 -12 20 -26 30 z" fill={p("pomegranate")} />
      <Gloss cx={110} cy={120} rx={6} ry={3} rotate={-30} o={0.6} />
    </g>
  ),
};
