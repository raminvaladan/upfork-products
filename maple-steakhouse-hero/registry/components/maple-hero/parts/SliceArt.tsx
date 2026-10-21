// A drawn steak cross-section for the doneness lens: the stand-in until the photographed slices exist.
// Crust, a cooked band whose width grows with doneness, and the inside in the doneness's colour.

import { useId } from "react";
import type { DonenessKey } from "../hero-settings";

const LOOK: Record<DonenessKey, { core: string; edge: string; band: number }> = {
  blue: { core: "#7a1730", edge: "#8e2a3a", band: 1.2 },
  rare: { core: "#b8202c", edge: "#cc4a52", band: 2.4 },
  "medium-rare": { core: "#cf3c47", edge: "#de7a78", band: 4 },
  medium: { core: "#de7c80", edge: "#c99c8c", band: 6.5 },
  "medium-well": { core: "#c4968a", edge: "#a98a78", band: 9 },
  "well-done": { core: "#94755f", edge: "#86694f", band: 12 },
};

export function SliceArt({ doneness, className }: { doneness: DonenessKey; className?: string }) {
  const id = useId().replace(/:/g, "");
  const l = LOOK[doneness];
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`slate-${id}`} cx="35%" cy="30%" r="90%">
          <stop offset="0" stopColor="#2b2826" />
          <stop offset="1" stopColor="#0d0c0b" />
        </radialGradient>
        <radialGradient id={`core-${id}`} cx="46%" cy="50%" r="60%">
          <stop offset="0" stopColor={l.core} />
          <stop offset="0.7" stopColor={l.core} />
          <stop offset="1" stopColor={l.edge} />
        </radialGradient>
        <linearGradient id={`gloss-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.32" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#slate-${id})`} />
      <rect x="12" y="26" width="76" height="50" rx="16" fill="#3a1a0c" />
      <rect x="14.5" y="28.5" width="71" height="45" rx="14" fill="#8a6e5c" />
      <rect
        x={14.5 + l.band}
        y={28.5 + l.band * 0.8}
        width={71 - l.band * 2}
        height={45 - l.band * 1.6}
        rx={Math.max(6, 14 - l.band * 0.6)}
        fill={`url(#core-${id})`}
      />
      <path d="M20 40c6-6 18-9 30-8" stroke="#fff" strokeOpacity="0.18" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <rect x="12" y="26" width="76" height="50" rx="16" fill={`url(#gloss-${id})`} />
    </svg>
  );
}
