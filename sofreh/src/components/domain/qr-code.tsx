/**
 * A real, scannable QR code drawn as one SVG path (no canvas, no async): payment QR on the POS and the
 * customer display, the review QR on receipts, table QR codes. Black on white with a quiet zone, so it
 * scans in dark mode too.
 */
import { create } from "qrcode";
import { useMemo } from "react";
import { cn } from "@/lib/utils";

export function qrPath(value: string, level: "L" | "M" | "Q" | "H" = "M"): { size: number; d: string } {
  const { modules } = create(value, { errorCorrectionLevel: level });
  const size = modules.size;
  let d = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) if (modules.get(y, x)) d += `M${x} ${y}h1v1h-1z`;
  }
  return { size, d };
}

export function QrCode({ value, size = 160, className, title, level = "M", quiet = 2 }: { value: string; size?: number; className?: string; title?: string; level?: "L" | "M" | "Q" | "H"; quiet?: number }) {
  const qr = useMemo(() => qrPath(value, level), [value, level]);
  const box = qr.size + quiet * 2;
  return (
    <svg width={size} height={size} viewBox={`${-quiet} ${-quiet} ${box} ${box}`} shapeRendering="crispEdges" className={cn("shrink-0 rounded-md", className)} role="img" aria-label={title ?? value}>
      <rect x={-quiet} y={-quiet} width={box} height={box} fill="#FFFFFF" />
      <path d={qr.d} fill="#1F1A16" />
    </svg>
  );
}
