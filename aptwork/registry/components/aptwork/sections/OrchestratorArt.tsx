import { Database, Globe, Search, Sparkles } from "lucide-react";
import { cn } from "@/lib/aptwork/cn";

const SPARK =
  "M15.5 6.5C16.25 12.6 19 15.25 25 16 19 16.75 16.25 19.4 15.5 25.5 14.75 19.4 12 16.75 6 16 12 15.25 14.75 12.6 15.5 6.5Z";

/**
 * The agent console in the AI grid, drawn in SVG: a laptop running the orchestrator, four tools wired
 * to it, an antenna that pings, and data pulses running in along the wires.
 */
export function OrchestratorArt({ className }: { className?: string }) {
  const tools = [
    { Icon: Search, x: 44, y: 168, side: -1 },
    { Icon: Database, x: 44, y: 216, side: -1 },
    { Icon: Sparkles, x: 328, y: 168, side: 1 },
    { Icon: Globe, x: 328, y: 216, side: 1 },
  ];
  return (
    <svg viewBox="0 0 372 368" className={cn("block", className)} role="img" aria-label="An agent orchestrator wired to four tools">
      <defs>
        <linearGradient id="oa-shell" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#2f2848" />
          <stop offset="1" stopColor="#1b1629" />
        </linearGradient>
        <radialGradient id="oa-screen" cx="0.45" cy="0.35" r="0.85">
          <stop stopColor="#3f3366" />
          <stop offset="0.55" stopColor="#251e3c" />
          <stop offset="1" stopColor="#17132a" />
        </radialGradient>
        <linearGradient id="oa-base" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#2a2340" />
          <stop offset="1" stopColor="#14111f" />
        </linearGradient>
        <linearGradient id="oa-btn" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#2c2542" />
          <stop offset="1" stopColor="#18142a" />
        </linearGradient>
        <linearGradient id="oa-spark" x1="6" y1="6" x2="25" y2="26" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffd29a" />
          <stop offset="0.42" stopColor="#ff7a1f" />
          <stop offset="1" stopColor="#e61416" />
        </linearGradient>
        <linearGradient id="oa-wire" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.28" />
        </linearGradient>
        <filter id="oa-shadow" filterUnits="userSpaceOnUse" x="0" y="0" width="372" height="368">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <filter id="oa-glow" filterUnits="userSpaceOnUse" x="0" y="0" width="372" height="368">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>

      {/* soft floor shadow */}
      <ellipse cx="186" cy="262" rx="132" ry="18" fill="#000" opacity="0.55" filter="url(#oa-shadow)" />

      {/* antenna */}
      <line x1="186" y1="98" x2="186" y2="58" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1.5" />
      <circle cx="186" cy="54" r="9" fill="#ff8a3d" opacity="0.5" filter="url(#oa-glow)" className="oa-ping" />
      <circle cx="186" cy="54" r="3.6" fill="#ffffff" />

      {/* wires and their pulses */}
      {tools.map(({ x, y, side }, i) => {
        const x1 = x + side * -17;
        const x2 = side < 0 ? 96 : 276;
        const d = `M ${x1} ${y} H ${x2}`;
        return (
          <g key={i}>
            <path d={d} stroke="url(#oa-wire)" strokeWidth="1.5" fill="none" />
            <circle r="2.6" fill="#ffd2a6" opacity="0">
              <animateMotion dur="3.6s" begin={`${i * 0.9}s`} repeatCount="indefinite" path={side < 0 ? d : `M ${x1} ${y} H ${x2}`} keyPoints="0;1" keyTimes="0;1" calcMode="linear" />
              <animate attributeName="opacity" dur="3.6s" begin={`${i * 0.9}s`} repeatCount="indefinite" values="0;1;1;0;0" keyTimes="0;0.08;0.32;0.4;1" />
            </circle>
          </g>
        );
      })}

      {/* laptop */}
      <rect x="96" y="98" width="180" height="134" rx="18" fill="url(#oa-shell)" stroke="#ffffff" strokeOpacity="0.12" />
      <rect x="108" y="110" width="156" height="110" rx="11" fill="url(#oa-screen)" stroke="#000" strokeOpacity="0.35" />
      <g transform="translate(130 141) scale(1.45)">
        <path d="M7.01 24.49A12 12 0 1 1 24.69 8.29" fill="none" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="2.1" strokeLinecap="round" />
        <circle cx="24.69" cy="8.29" r="2.45" fill="#ffffff" />
        <path d={SPARK} fill="url(#oa-spark)" />
      </g>
      <rect x="188" y="156" width="56" height="7" rx="3.5" fill="#ffffff" opacity="0.38" />
      <rect x="188" y="170" width="36" height="7" rx="3.5" fill="#ffffff" opacity="0.18" />
      <path d="M78 232h216a0 0 0 0 1 0 0v4a12 12 0 0 1-12 12H90a12 12 0 0 1-12-12v-4a0 0 0 0 1 0 0Z" fill="url(#oa-base)" stroke="#ffffff" strokeOpacity="0.1" />
      <rect x="164" y="232" width="44" height="5" rx="2.5" fill="#000" opacity="0.35" />

      {/* tools */}
      {tools.map(({ Icon, x, y }, i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="17" fill="url(#oa-btn)" stroke="#ffffff" strokeOpacity="0.14" />
          <Icon x={x - 8.5} y={y - 8.5} width={17} height={17} color="#e7e2f0" strokeWidth={1.7} />
        </g>
      ))}

      {/* label (the status pills take its place on wide screens) */}
      <g className="lg:hidden">
        <rect x="128" y="270" width="116" height="24" rx="12" fill="#14111f" stroke="#ffffff" strokeOpacity="0.16" />
        <text x="186" y="286" textAnchor="middle" fontSize="10" letterSpacing="2.4" fill="#cfc9da" fontFamily="var(--font-code)">
          ORCHESTRATOR
        </text>
      </g>
    </svg>
  );
}
