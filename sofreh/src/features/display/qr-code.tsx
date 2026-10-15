"use client";

import { create } from "qrcode";
import { useMemo } from "react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/**
 * A QR code drawn as one SVG path (crisp at any size, no canvas). Always dark on a white tile so phones
 * can read it in dark mode too; the Sofreh mark sits in the middle (high error correction covers it).
 */
export function QrCode({ value, size = 220, label, className }: { value: string; size?: number; label: string; className?: string }) {
  const { path, n } = useMemo(() => {
    const qr = create(value, { errorCorrectionLevel: "H" });
    const count = qr.modules.size;
    let d = "";
    for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) if (qr.modules.get(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return { path: d, n: count };
  }, [value]);
  const quiet = 2;
  return (
    <div className={cn("relative inline-grid place-items-center rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5", className)} style={{ width: size, height: size }}>
      <svg viewBox={`${-quiet} ${-quiet} ${n + quiet * 2} ${n + quiet * 2}`} className="size-full" role="img" aria-label={label} shapeRendering="crispEdges">
        <path d={path} fill="#1F1A16" />
      </svg>
      <span className="absolute grid place-items-center rounded-lg bg-white p-1" aria-hidden>
        <LogoMark size={Math.round(size * 0.16)} />
      </span>
    </div>
  );
}
