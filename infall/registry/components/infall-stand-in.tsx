"use client";

import { useEffect, useId, useRef, useState } from "react";
import { DEFAULT_SETTINGS, type BlackHoleSettings } from "@/components/infall-settings";

const B_CRIT = (3 * Math.sqrt(3)) / 2;

// The same scatter every time (no Math.random), in hole units: the shadow's radius is 100.
function scatter(count: number, seed: number, place: (rnd: () => number) => number[]) {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => place(rnd));
}
// gold dust strung along the band, thickest to the sides of the hole
const DUST = scatter(110, 7, (rnd) => {
  const side = rnd() < 0.5 ? -1 : 1;
  const x = side * (150 + Math.pow(rnd(), 0.75) * 1000);
  const y = (rnd() + rnd() + rnd() - 1.5) * (22 + Math.abs(x) * 0.05);
  return [x, y, 0.8 + rnd() * rnd() * 3.4, 0.25 + rnd() * 0.7];
});
// stars over the whole box, in percent
const STARS = scatter(70, 11, (rnd) => [rnd() * 100, rnd() * 100, 0.4 + rnd() * rnd() * 1.1, 0.2 + rnd() * 0.6]);
// the disk's threads: rings round the hole, seen almost edge on
const RINGS = [190, 250, 320, 400, 490, 590, 700, 820, 950, 1100];

/**
 * A drawing of the black hole, for when it can't be rendered (no WebGL 2) or while it starts again after the GPU took
 * its context away. It is placed and framed like the live one (the same field of view, lens shift, distance and
 * tilt), in the same theme. A page may set --bh-dive (0 to 1) on an ancestor to carry it along a scroll dive.
 */
export function BlackHoleStandIn({ settings }: { settings?: Partial<BlackHoleSettings> }) {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const id = useId().replace(/:/g, "");

  useEffect(() => {
    const box = ref.current?.parentElement;
    if (!box) return;
    const ro = new ResizeObserver(() => setSize({ w: box.clientWidth, h: box.clientHeight }));
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const s = { ...DEFAULT_SETTINGS, ...settings };
  const light = s.theme === "light";
  const w = size?.w ?? 1;
  const h = size?.h ?? 1;
  // where the live picture puts the hole, and how big its shadow is there
  const d = Math.max(s.distance, 2);
  const shadow = Math.asin(Math.min((B_CRIT / d) * Math.sqrt(1 - 1 / d), 0.999));
  const radius = ((h / 2) * Math.tan(shadow)) / Math.tan((s.fov * Math.PI) / 360);
  const cx = ((1 + s.shiftX) / 2) * w;
  const cy = ((1 - s.shiftY) / 2) * h;

  const ink = light ? ["#4a1f0b", "#a07a5e"] : ["#fff4e4", "#ec8a46"];
  const glow = light ? "rgb(160 90 40 / 0.12)" : "rgb(255 160 80 / 0.28)";
  const dust = light ? "#5a2a10" : "#ffa53a";
  const star = light ? "#4a1f0b" : "#fff";
  const ring = (r: number, half?: "near") =>
    half === "near"
      ? `M ${-r} 0 A ${r} ${r * 0.09} 0 0 0 ${r} 0`
      : `M ${-r} 0 A ${r} ${r * 0.09} 0 1 1 ${r} 0 A ${r} ${r * 0.09} 0 1 1 ${-r} 0`;

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      aria-hidden
      style={{ position: "absolute", inset: 0, zIndex: 0, width: "100%", height: "100%", visibility: size ? "visible" : "hidden" }}
    >
      <defs>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor={glow} />
          <stop offset="1" stopColor={glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}b`} x1="-1100" x2="1100" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={ink[1]} stopOpacity="0" />
          <stop offset="0.3" stopColor={ink[1]} stopOpacity="0.55" />
          <stop offset="0.5" stopColor={ink[0]} />
          <stop offset="0.7" stopColor={ink[1]} stopOpacity="0.55" />
          <stop offset="1" stopColor={ink[1]} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}a`} x1="0" y1="-150" x2="0" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={ink[0]} />
          <stop offset="0.55" stopColor={ink[1]} stopOpacity="0.7" />
          <stop offset="1" stopColor={ink[1]} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}n`} x1="-100" x2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ec8a46" />
          <stop offset="0.5" stopColor="#fff4e4" />
          <stop offset="1" stopColor="#ec8a46" />
        </linearGradient>
        <filter id={`${id}s`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <filter id={`${id}w`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <clipPath id={`${id}c`}>
          <circle r="100" />
        </clipPath>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="4000" height="4000">
          <rect x="-2000" y="-2000" width="4000" height="4000" fill="#fff" />
          <circle r="101" fill="#000" />
        </mask>
      </defs>

      {STARS.map(([x, y, r, o], i) => (
        <circle key={i} cx={`${x}%`} cy={`${y}%`} r={r} fill={star} opacity={o * (light ? 0.5 : 1)} />
      ))}

      {/* carried along a scroll dive: it grows and fades, as the live one falls in */}
      <g
        style={{
          transformOrigin: `${cx}px ${cy}px`,
          transform: "scale(calc(1 + 7 * var(--bh-dive, 0) * var(--bh-dive, 0)))",
          opacity: "calc(1 - var(--bh-dive, 0))",
        }}
      >
        <g transform={`translate(${cx} ${cy}) rotate(${s.roll}) scale(${radius / 100})`}>
          <ellipse rx="1300" ry="300" fill={`url(#${id}g)`} />
          {/* the far side of the disk, behind the hole */}
          <g filter={`url(#${id}s)`} fill="none" stroke={`url(#${id}b)`} opacity="0.75">
            {RINGS.map((r) => (
              <path key={r} d={ring(r)} strokeWidth={2.4 + r / 260} />
            ))}
          </g>
          {/* the arch: the far side again, bent up and over the top by the hole */}
          <ellipse cy="-6" rx="150" ry="134" fill="none" stroke={`url(#${id}a)`} strokeWidth="30" filter={`url(#${id}w)`} />
          <ellipse cy="-4" rx="114" ry="108" fill="none" stroke={ink[0]} strokeOpacity="0.85" strokeWidth="5" filter={`url(#${id}s)`} />
          <circle r="100" fill={light ? "#0a0706" : "#000"} />
          {/* the near side, in front: threads either side of the hole, and across it the inner disk, one bright band
              that glows as on a night sky (in the light theme too) */}
          <g mask={`url(#${id}m)`}>
            <g filter={`url(#${id}s)`} fill="none" stroke={`url(#${id}b)`}>
              {RINGS.map((r) => (
                <path key={r} d={ring(r, "near")} strokeWidth={2.4 + r / 260} />
              ))}
            </g>
          </g>
          <g clipPath={`url(#${id}c)`}>
            <path d="M -104 12 Q 0 30 104 12" fill="none" stroke={`url(#${id}n)`} strokeWidth="26" opacity="0.35" filter={`url(#${id}w)`} />
            <path d="M -104 12 Q 0 30 104 12" fill="none" stroke={`url(#${id}n)`} strokeWidth="11" filter={`url(#${id}s)`} />
          </g>
          {/* the crescent under the shadow */}
          <path d="M 93 44 A 103 103 0 0 1 -93 44" fill="none" stroke="#ec8a46" strokeWidth="14" opacity="0.35" filter={`url(#${id}w)`} />
          <path d="M 93 44 A 103 103 0 0 1 -93 44" fill="none" stroke="#ffb27a" strokeWidth="4" filter={`url(#${id}s)`} />
          {DUST.map(([x, y, r, o], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill={dust} opacity={o} />
          ))}
        </g>
      </g>
    </svg>
  );
}
