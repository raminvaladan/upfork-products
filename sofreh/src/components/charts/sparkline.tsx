"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

/** A tiny area sparkline. Mirrors in RTL so time still reads from the start edge. */
export function Sparkline({
  values,
  className,
  color = "var(--chart-1)",
  height = 32,
  strokeWidth = 1.6,
  fill = true,
  mirror = true,
}: {
  values: number[];
  className?: string;
  color?: string;
  height?: number;
  strokeWidth?: number;
  fill?: boolean;
  mirror?: boolean;
}) {
  const id = useId();
  const w = 100;
  const h = height;
  if (values.length < 2) return <svg className={className} viewBox={`0 0 ${w} ${h}`} aria-hidden />;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 2 - ((v - min) / span) * (h - 4)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={cn("w-full overflow-visible", mirror && "rtl:-scale-x-100", className)} style={{ height }} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill ? <path d={`${line} L${w} ${h} L0 ${h} Z`} fill={`url(#${id})`} /> : null}
      <path d={line} fill="none" stroke={color} strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** A progress ring (0–1). */
export function Ring({ value, size = 48, stroke = 5, color = "var(--primary)", track = "var(--muted)", children, className }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: React.ReactNode; className?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <span className={cn("relative inline-grid place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${v * c} ${c}`} style={{ transition: "stroke-dasharray 600ms cubic-bezier(0.2,0.8,0.2,1)" }} />
      </svg>
      {children ? <span className="absolute inset-0 grid place-items-center">{children}</span> : null}
    </span>
  );
}

/** A half-circle gauge with low/mid/high bands. */
export function Gauge({ value, max, size = 140, label, bands = [0.5, 0.8] }: { value: number; max: number; size?: number; label?: React.ReactNode; bands?: [number, number] }) {
  const v = Math.max(0, Math.min(1, value / (max || 1)));
  const r = size / 2 - 10;
  const cx = size / 2;
  const cy = size / 2;
  const arc = (from: number, to: number) => {
    const a0 = Math.PI * (1 - from);
    const a1 = Math.PI * (1 - to);
    return `M${cx + r * Math.cos(a0)} ${cy - r * Math.sin(a0)} A${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy - r * Math.sin(a1)}`;
  };
  const tone = v < bands[0] ? "var(--success)" : v < bands[1] ? "var(--warning)" : "var(--destructive)";
  const needle = Math.PI * (1 - v);
  return (
    <div className="relative" style={{ width: size, height: size / 2 + 14 }}>
      <svg width={size} height={size / 2 + 12} aria-hidden>
        <path d={arc(0, 1)} fill="none" stroke="var(--muted)" strokeWidth="10" strokeLinecap="round" />
        <path d={arc(0, v || 0.001)} fill="none" stroke={tone} strokeWidth="10" strokeLinecap="round" style={{ transition: "all 600ms cubic-bezier(0.2,0.8,0.2,1)" }} />
        <line x1={cx} y1={cy} x2={cx + (r - 16) * Math.cos(needle)} y2={cy - (r - 16) * Math.sin(needle)} stroke="var(--foreground)" strokeWidth="2.5" strokeLinecap="round" style={{ transition: "all 600ms cubic-bezier(0.2,0.8,0.2,1)" }} />
        <circle cx={cx} cy={cy} r="5" fill="var(--foreground)" />
      </svg>
      {label ? <div className="absolute inset-x-0 bottom-0 text-center">{label}</div> : null}
    </div>
  );
}
