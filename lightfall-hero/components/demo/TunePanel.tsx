"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from "react";
import { PALETTES, useAdaptiveQuality, type LightfallHandle, type LightfallQuality } from "@/components/lightfall-hero";

export type Tuning = {
  intensity: number;
  density: number;
  speed: number;
  horizon: number;
  columnWidth: number;
  blockInterval: number;
  quality: LightfallQuality;
};

/** The values the component ships with: what felt best after tuning (README, "Tuning"). */
export const DEFAULTS: Tuning = { intensity: 0.7, density: 0.6, speed: 1, horizon: 0.57, columnWidth: 0.34, blockInterval: 12, quality: "auto" };

function Slider({ label, value, min, max, step, fallback, digits = 2, onChange }: { label: string; value: number; min: number; max: number; step: number; fallback: number; digits?: number; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <div className="grid gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[12.5px] font-medium text-ink">
          {label}
        </label>
        <span className="font-mono text-[11.5px] tabular-nums text-ink-2">
          {value.toFixed(digits)}
          {value !== fallback && (
            <button type="button" onClick={() => onChange(fallback)} className="demo-focus ml-2 rounded text-brand hover:underline">
              reset
            </button>
          )}
        </span>
      </div>
      <input id={id} type="range" className="demo-range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

function Segments<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; name: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-1.5">
      <span className="text-[12.5px] font-medium text-ink">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            onClick={() => onChange(o.id)}
            className={`demo-focus h-7 rounded-full px-2.5 text-[12px] transition-colors ${value === o.id ? "bg-ink text-page" : "text-ink-2 shadow-[inset_0_0_0_1px_var(--demo-line)] hover:text-ink"}`}
          >
            {o.name}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Demo only (development, or ?tune): live-tune the top hero, fire pulses and blocks, watch the frame budget. */
export function TunePanel({ hero, value, onChange, palette, onPalette }: { hero: RefObject<LightfallHandle | null>; value: Tuning; onChange: (t: Tuning) => void; palette: string; onPalette: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const stats = useAdaptiveQuality(hero, 400);
  const set = (patch: Partial<Tuning>) => onChange({ ...value, ...patch });

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !toggle.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  return (
    <div className="fixed bottom-4 left-4 z-50 font-sans" style={{ "--demo-w": "300px" } as CSSProperties}>
      <div
        ref={panel}
        hidden={!open}
        className="mb-2 max-h-[min(640px,calc(100svh-96px))] w-[var(--demo-w)] overflow-y-auto rounded-2xl bg-panel p-4 shadow-[inset_0_0_0_1px_var(--demo-line),0_24px_60px_-24px_rgb(0_0_0/0.5)] backdrop-blur-xl"
      >
        <div className="mb-3 flex items-center justify-between font-mono text-[11.5px] tabular-nums text-ink-2">
          <span>{stats.fps ? `${stats.fps.toFixed(0)} fps` : "—"}</span>
          <span>scene {stats.scale ? `${stats.scale.toFixed(2)}×` : "—"}</span>
          <span>{stats.gpuMs ? `GPU ${stats.gpuMs.toFixed(1)} ms` : "GPU —"}</span>
        </div>
        <div className="grid gap-3.5">
          <Slider label="Intensity" value={value.intensity} min={0} max={1} step={0.01} fallback={DEFAULTS.intensity} onChange={(v) => set({ intensity: v })} />
          <Slider label="Density" value={value.density} min={0} max={1} step={0.01} fallback={DEFAULTS.density} onChange={(v) => set({ density: v })} />
          <Slider label="Speed" value={value.speed} min={0.25} max={2} step={0.05} fallback={DEFAULTS.speed} onChange={(v) => set({ speed: v })} />
          <Slider label="Horizon" value={value.horizon} min={0.4} max={0.7} step={0.01} fallback={DEFAULTS.horizon} onChange={(v) => set({ horizon: v })} />
          <Slider label="Column width" value={value.columnWidth} min={0.2} max={0.6} step={0.01} fallback={DEFAULTS.columnWidth} onChange={(v) => set({ columnWidth: v })} />
          <Slider label="Block interval (s)" value={value.blockInterval} min={0} max={30} step={1} digits={0} fallback={DEFAULTS.blockInterval} onChange={(v) => set({ blockInterval: v })} />
          <Segments
            label="Quality"
            value={value.quality}
            options={(["auto", "low", "medium", "high"] as const).map((q) => ({ id: q, name: q }))}
            onChange={(q) => set({ quality: q })}
          />
          <Segments label="Palette" value={palette} options={PALETTES.map((p) => ({ id: p.id, name: p.name }))} onChange={onPalette} />
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => hero.current?.pulse(1)} className="demo-focus h-8 flex-1 rounded-full bg-ink text-[12.5px] font-medium text-page">
              pulse()
            </button>
            <button type="button" onClick={() => hero.current?.block()} className="demo-focus h-8 flex-1 rounded-full text-[12.5px] font-medium text-ink shadow-[inset_0_0_0_1px_var(--demo-line)]">
              block()
            </button>
          </div>
        </div>
      </div>
      <button
        ref={toggle}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="demo-focus flex h-9 items-center gap-2 rounded-full bg-panel px-3.5 text-[13px] font-medium text-ink shadow-[inset_0_0_0_1px_var(--demo-line),0_10px_30px_-12px_rgb(0_0_0/0.45)] backdrop-blur-xl"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2 4.5h7M12 4.5h2M2 11.5h2M7 11.5h7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="10.5" cy="4.5" r="1.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="5.5" cy="11.5" r="1.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
        Tune
      </button>
    </div>
  );
}
