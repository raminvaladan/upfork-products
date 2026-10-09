"use client";

import { useState } from "react";

export type Tuning = {
  depth: number;
  tilt: number;
  parallax: number;
  gap: number;
  cardWidth: number;
  interval: number;
};

export const DEFAULT_TUNING: Tuning = { depth: 0.55, tilt: 0.6, parallax: 0.5, gap: 24, cardWidth: 400, interval: 4500 };

const FIELDS: { key: keyof Tuning; label: string; min: number; max: number; step: number; unit?: string }[] = [
  { key: "depth", label: "Depth", min: 0, max: 1, step: 0.01 },
  { key: "tilt", label: "Tilt", min: 0, max: 1, step: 0.01 },
  { key: "parallax", label: "Parallax", min: 0, max: 1, step: 0.01 },
  { key: "gap", label: "Gap", min: 0, max: 64, step: 1, unit: "px" },
  { key: "cardWidth", label: "Card width", min: 260, max: 520, step: 2, unit: "px" },
  { key: "interval", label: "Autoplay", min: 2000, max: 9000, step: 100, unit: "ms" },
];

/** Live sliders for the first carousel's feel; "Copy props" puts the current values on the clipboard. */
export function TunePanel({ value, onChange }: { value: Tuning; onChange: (t: Tuning) => void }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const props = `depth={${value.depth}} tilt={${value.tilt}} parallax={${value.parallax}} gap={${value.gap}} cardWidth={${value.cardWidth}} autoplay={{ interval: ${value.interval} }}`;
  return (
    <aside
      aria-label="Tune the first carousel"
      className="fixed right-4 bottom-4 z-50 w-[min(300px,calc(100vw-32px))] rounded-2xl border border-white/10 bg-[#111113]/92 p-4 text-[13px] text-[#f2f1ed] shadow-[0_24px_60px_-20px_rgb(0_0_0/0.6)] backdrop-blur-xl"
    >
      <div className="flex items-center justify-between">
        <p style={{ fontFamily: "var(--dc-font-mono)" }} className="text-[11px] tracking-[0.14em] uppercase text-white/60">Tune · first carousel</p>
        <button type="button" onClick={() => setOpen((v) => !v)} className="rounded-full px-2 py-1 text-white/60 hover:text-white" aria-expanded={open}>
          {open ? "Hide" : "Show"}
        </button>
      </div>
      {open && (
        <div className="mt-3 flex flex-col gap-3">
          {FIELDS.map((f) => (
            <label key={f.key} className="grid grid-cols-[84px_1fr_52px] items-center gap-2">
              <span className="text-white/75">{f.label}</span>
              <input
                type="range"
                min={f.min}
                max={f.max}
                step={f.step}
                value={value[f.key]}
                onChange={(e) => onChange({ ...value, [f.key]: Number(e.target.value) })}
                className="accent-[#ef5a2a]"
              />
              <span style={{ fontFamily: "var(--dc-font-mono)" }} className="text-right text-[12px] text-white/60 tabular-nums">
                {value[f.key]}
                {f.unit ?? ""}
              </span>
            </label>
          ))}
          <div className="mt-1 flex gap-2">
            <button
              type="button"
              onClick={() => onChange(DEFAULT_TUNING)}
              className="h-8 flex-1 rounded-full border border-white/15 text-white/80 hover:bg-white/5"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(props).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1400);
                });
              }}
              className="h-8 flex-1 rounded-full bg-[#f2f1ed] font-medium text-[#111] hover:bg-white"
            >
              {copied ? "Copied" : "Copy props"}
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
