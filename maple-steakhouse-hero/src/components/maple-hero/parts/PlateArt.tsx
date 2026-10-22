// A drawn plate: the stand-in for a cut whose photograph has not been made yet (scripts/photos). Porcelain with a
// gold rim and the cut in a seared mahogany crust, drawn from above and stretched to the board's 45° ellipse.

import { useId } from "react";
import type { Cut } from "../hero-settings";

const CRUST = ["#6a3518", "#4a220e", "#2c1207"];

export function PlateArt({ shape, className }: { shape: Cut["shape"]; className?: string }) {
  const id = useId().replace(/:/g, "");
  const g = (name: string) => `${name}-${id}`;
  return (
    <svg className={className} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={g("porcelain")} cx="42%" cy="38%" r="70%">
          <stop offset="0" stopColor="#fffdf8" />
          <stop offset="0.62" stopColor="#f5efe4" />
          <stop offset="0.86" stopColor="#e6dccb" />
          <stop offset="1" stopColor="#d9ccb6" />
        </radialGradient>
        <radialGradient id={g("well")} cx="44%" cy="40%" r="62%">
          <stop offset="0" stopColor="#fbf7ef" />
          <stop offset="1" stopColor="#ece4d6" />
        </radialGradient>
        <linearGradient id={g("gold")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f1d793" />
          <stop offset="0.45" stopColor="#c59a45" />
          <stop offset="1" stopColor="#8f6a2a" />
        </linearGradient>
        <radialGradient id={g("crust")} cx="40%" cy="36%" r="72%">
          <stop offset="0" stopColor={CRUST[0]} />
          <stop offset="0.55" stopColor={CRUST[1]} />
          <stop offset="1" stopColor={CRUST[2]} />
        </radialGradient>
        <radialGradient id={g("inside")} cx="50%" cy="45%" r="65%">
          <stop offset="0" stopColor="#d24a52" />
          <stop offset="0.6" stopColor="#c03a44" />
          <stop offset="0.85" stopColor="#c87768" />
          <stop offset="1" stopColor="#7a4026" />
        </radialGradient>
        <linearGradient id={g("bone")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6eedf" />
          <stop offset="1" stopColor="#cdbb9c" />
        </linearGradient>
        <linearGradient id={g("fat")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f3e2c2" />
          <stop offset="1" stopColor="#d9b98a" />
        </linearGradient>
        <radialGradient id={g("butter")} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset="1" stopColor="#e9c46a" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill={`url(#${g("porcelain")})`} />
      <circle cx="50" cy="50" r="46.6" fill="none" stroke={`url(#${g("gold")})`} strokeWidth="0.9" />
      <circle cx="50" cy="50" r="36.5" fill={`url(#${g("well")})`} />
      <circle cx="50" cy="50" r="36.5" fill="none" stroke="#e1d6c3" strokeWidth="0.5" />
      <CutArt shape={shape} g={g} />
    </svg>
  );
}

function CutArt({ shape, g }: { shape: Cut["shape"]; g: (n: string) => string }) {
  const crust = `url(#${g("crust")})`;
  const inside = `url(#${g("inside")})`;
  switch (shape) {
    case "ribeye":
      return (
        <g>
          <path d="M28 52c0-14 10-24 24-24 12 0 21 8 21 20 0 14-11 24-26 24-12 0-19-8-19-20z" fill={crust} />
          <path d="M30 60c3 7 9 11 17 11 7 0 13-3 18-8-6 3-12 4-18 3-7-1-12-3-17-6z" fill={`url(#${g("fat")})`} opacity="0.85" />
          <path d="M70 40c4 2 6 7 6 12" stroke="#f1e2c4" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <ellipse cx="47" cy="44" rx="6" ry="4.5" fill={`url(#${g("butter")})`} />
          <path d="M39 46l6-2M52 52l7-1M44 57l5 1" stroke="#8a4a22" strokeWidth="0.8" strokeLinecap="round" opacity="0.7" />
          <Salt />
        </g>
      );
    case "porterhouse":
      return (
        <g>
          <path d="M26 50c0-12 8-21 20-22l2 44c-13-1-22-10-22-22z" fill={crust} />
          <path d="M54 30c11 2 19 10 19 21 0 11-8 19-19 21z" fill={crust} />
          <path d="M48.5 27v46M48.5 50h6" stroke={`url(#${g("bone")})`} strokeWidth="4.2" strokeLinecap="round" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={30 + i * 4.2} y={34 + i * 0.6} width="3" height={30 - i * 1.2} rx="1.2" fill={inside} opacity="0.95" />
          ))}
          {[0, 1, 2].map((i) => (
            <rect key={`f${i}`} x={57 + i * 4.6} y={36 + i} width="3.4" height={28 - i * 2} rx="1.3" fill={inside} />
          ))}
          <circle cx="69" cy="69" r="5" fill="#e9d9b8" />
          <circle cx="69" cy="69" r="2.4" fill="#cdb48a" />
          <Salt />
        </g>
      );
    case "strip":
      return (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} transform={`rotate(${-24 + i * 12} 50 66)`}>
              <rect x="45" y="26" width="10" height="34" rx="3" fill={crust} />
              <rect x="46.6" y="28" width="6.8" height="30" rx="2.2" fill={inside} />
            </g>
          ))}
          <g fill="#3f7a3a">
            <circle cx="68" cy="66" r="3" />
            <circle cx="71" cy="62" r="2.4" />
            <circle cx="65" cy="61" r="2.2" fill="#5a9a4a" />
          </g>
          <Salt />
        </g>
      );
    case "filet":
      return (
        <g>
          <circle cx="45" cy="47" r="15" fill={crust} />
          <circle cx="45" cy="47" r="11" fill="#5b2a12" />
          <circle cx="42" cy="44" r="5" fill="#7a3d1c" opacity="0.6" />
          <path d="M60 58c6-3 13 0 13 6s-7 9-13 7-6-10 0-13z" fill="#f2d886" />
          <path d="M62 62c3-1 6 0 7 2" stroke="#fff3c2" strokeWidth="1" fill="none" strokeLinecap="round" />
          <path d="M33 62l4-1M36 65l4-2" stroke="#4f8a46" strokeWidth="1.2" strokeLinecap="round" />
          <Salt />
        </g>
      );
    case "tomahawk":
      return (
        <g>
          <path d="M22 52c0-12 9-20 21-20 11 0 19 8 19 18s-8 19-20 19c-12 0-20-6-20-17z" fill={crust} />
          <path d="M58 46l38-16" stroke={`url(#${g("bone")})`} strokeWidth="6" strokeLinecap="round" />
          <path d="M60 50l36-15" stroke="#cbb89a" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
          <path d="M30 60c4 5 9 8 15 8" stroke="#f1e2c4" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M34 40l8 6M38 37l6 7M42 35l4 7" stroke="#47703c" strokeWidth="1" strokeLinecap="round" />
          <Salt />
        </g>
      );
    case "wagyu":
      return (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(${30 + i * 8.6} ${40 + (i % 2) * 2})`}>
              <rect width="7.6" height="20" rx="2" fill={crust} />
              <rect x="1.1" y="1.4" width="5.4" height="17.2" rx="1.6" fill="#e58a8c" />
              <path d="M1.6 5h4M1.4 9.5h4.6M2 14h3.5" stroke="#fbe9e4" strokeWidth="0.9" strokeLinecap="round" />
            </g>
          ))}
          <path d="M64 64c3-3 8-2 8 2s-5 5-8 3-2-3 0-5z" fill="#9cbf62" />
          <Salt />
        </g>
      );
  }
}

function Salt() {
  return (
    <g fill="#fffaf0" opacity="0.9">
      <rect x="40" y="38" width="1.2" height="1.2" transform="rotate(20 40 38)" />
      <rect x="55" y="45" width="1" height="1" transform="rotate(40 55 45)" />
      <rect x="49" y="59" width="1.1" height="1.1" />
      <rect x="61" y="40" width="0.9" height="0.9" />
    </g>
  );
}
