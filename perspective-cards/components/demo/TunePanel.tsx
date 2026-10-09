"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { PerspectiveLayout } from "@/components/perspective-cards";

export type Tuning = { depth: number; parallax: number; tilt: number; layout: PerspectiveLayout; float: boolean; seed: number };

/** The values the component ships with: what felt best after tuning (see the README's tuning guide). */
export const DEFAULTS: Tuning = { depth: 0.6, parallax: 0.5, tilt: 14, layout: "orbit", float: true, seed: 7 };

function Slider({
  label,
  hint,
  value,
  min,
  max,
  step,
  fallback,
  format,
  onChange,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  step: number;
  fallback: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  const id = useId();
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-ink">
          {label}
        </label>
        <span className="font-mono text-[12px] tabular-nums text-ink-2">
          {format(value)}
          {value !== fallback && (
            <button type="button" onClick={() => onChange(fallback)} className="demo-focus ml-2 rounded text-brand hover:underline">
              reset
            </button>
          )}
        </span>
      </div>
      <input
        id={id}
        type="range"
        className="demo-range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ "--fill": `${fill}%` } as React.CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="m-0 text-[12px] leading-[1.45] text-ink-2">
        {hint}
      </p>
    </div>
  );
}

/** Demo only: a small panel to live-tune the hero. "Copy props" puts the current values on the clipboard as JSX. */
export function TunePanel({ value, onChange }: { value: Tuning; onChange: (t: Tuning) => void }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const set = (patch: Partial<Tuning>) => onChange({ ...value, ...patch });

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !toggle.current?.contains(t)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const props = `depth={${value.depth}} parallax={${value.parallax}} tilt={${value.tilt}} layout="${value.layout}" float={${value.float}} seed={${value.seed}}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(props);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard refused: the props are on screen anyway */
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col items-end gap-3">
      {open && (
        <div
          ref={panel}
          id="tune-panel"
          role="dialog"
          aria-label="Tune the hero"
          className="w-[min(320px,calc(100vw-40px))] rounded-2xl bg-panel p-4 text-ink shadow-[inset_0_0_0_1px_var(--demo-line),0_24px_60px_-24px_rgb(0_0_0/0.45)] backdrop-blur-xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <p className="m-0 text-[14px] font-semibold tracking-[-0.01em]">Tune the hero</p>
            <button
              type="button"
              onClick={() => onChange(DEFAULTS)}
              className="demo-focus rounded-md px-2 py-1 text-[12px] font-medium text-ink-2 hover:bg-[var(--demo-line)] hover:text-ink"
            >
              Reset all
            </button>
          </div>
          <div className="grid gap-4">
            <Slider
              label="Depth"
              hint="Base tilts, depth spread and soft focus on the farthest cards."
              value={value.depth}
              min={0}
              max={1}
              step={0.05}
              fallback={DEFAULTS.depth}
              format={(v) => v.toFixed(2)}
              onChange={(depth) => set({ depth })}
            />
            <Slider
              label="Parallax"
              hint="How far the cursor moves the scene. Near cards travel more."
              value={value.parallax}
              min={0}
              max={1}
              step={0.05}
              fallback={DEFAULTS.parallax}
              format={(v) => v.toFixed(2)}
              onChange={(parallax) => set({ parallax })}
            />
            <Slider
              label="Tilt"
              hint="Degrees the scene leans with the cursor (half each way)."
              value={value.tilt}
              min={0}
              max={30}
              step={1}
              fallback={DEFAULTS.tilt}
              format={(v) => `${v}°`}
              onChange={(tilt) => set({ tilt })}
            />
            <div className="grid gap-1.5">
              <span className="text-[13px] font-medium" id="tune-layout">
                Layout
              </span>
              <div role="radiogroup" aria-labelledby="tune-layout" className="grid grid-cols-3 gap-1 rounded-xl p-1 shadow-[inset_0_0_0_1px_var(--demo-line)]">
                {(["orbit", "scatter", "arc"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    role="radio"
                    aria-checked={value.layout === l}
                    onClick={() => set({ layout: l })}
                    className={`demo-focus h-8 rounded-lg text-[13px] font-medium capitalize transition-colors ${
                      value.layout === l ? "bg-ink text-page" : "text-ink-2 hover:text-ink"
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[13px] font-medium" id="tune-float">
                Idle float
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={value.float}
                aria-labelledby="tune-float"
                onClick={() => set({ float: !value.float })}
                className={`demo-focus relative h-6 w-10 rounded-full transition-colors ${value.float ? "bg-brand" : "bg-[var(--demo-line)]"}`}
              >
                <span
                  className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left] duration-200 ${value.float ? "left-[18px]" : "left-0.5"}`}
                />
              </button>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[13px] font-medium">Seed</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous seed"
                  onClick={() => set({ seed: Math.max(1, value.seed - 1) })}
                  className="demo-focus grid size-8 place-items-center rounded-lg text-ink-2 shadow-[inset_0_0_0_1px_var(--demo-line)] hover:text-ink"
                >
                  −
                </button>
                <span className="w-9 text-center font-mono text-[13px] tabular-nums" aria-live="polite">
                  {value.seed}
                </span>
                <button
                  type="button"
                  aria-label="Next seed"
                  onClick={() => set({ seed: value.seed + 1 })}
                  className="demo-focus grid size-8 place-items-center rounded-lg text-ink-2 shadow-[inset_0_0_0_1px_var(--demo-line)] hover:text-ink"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => set({ seed: 1 + Math.floor(Math.random() * 999) })}
                  className="demo-focus ml-1 h-8 rounded-lg px-2.5 text-[12.5px] font-medium text-ink-2 shadow-[inset_0_0_0_1px_var(--demo-line)] hover:text-ink"
                >
                  Shuffle
                </button>
              </div>
            </div>
          </div>
          <div className="mt-4 rounded-xl bg-[var(--demo-line)] p-2.5">
            <code className="block break-words font-mono text-[11.5px] leading-[1.5] text-ink-2">{props}</code>
          </div>
          <button
            type="button"
            onClick={copy}
            className="demo-focus mt-3 h-9 w-full rounded-xl bg-ink text-[13px] font-medium text-page transition-opacity hover:opacity-90"
          >
            {copied ? "Copied" : "Copy props"}
          </button>
        </div>
      )}
      <button
        ref={toggle}
        type="button"
        aria-expanded={open}
        aria-controls="tune-panel"
        onClick={() => setOpen((o) => !o)}
        className="demo-focus flex h-11 items-center gap-2 rounded-full bg-panel px-4 text-[13.5px] font-medium text-ink shadow-[inset_0_0_0_1px_var(--demo-line),0_12px_30px_-14px_rgb(0_0_0/0.4)] backdrop-blur-xl"
      >
        <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
          <path d="M2 4.5h7M12 4.5h2M2 11.5h2M7 11.5h7" />
          <circle cx="10.5" cy="4.5" r="1.5" />
          <circle cx="5.5" cy="11.5" r="1.5" />
        </svg>
        Tune
      </button>
    </div>
  );
}
