"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { FolderLayout, Theme } from "@/components/media-folder";

export type Tuning = {
  layout: FolderLayout;
  seed: number;
  openOn: "double-click" | "click";
  persistLayout: boolean;
  sound: boolean;
  theme: Theme;
};

export const DEFAULTS: Tuning = { layout: "scatter", seed: 1, openOn: "double-click", persistLayout: false, sound: false, theme: "auto" };

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-1.5">
      <span className="text-[12px] font-medium text-ink-2">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex gap-0.5 rounded-[10px] p-0.5 shadow-[inset_0_0_0_1px_var(--demo-line)]">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={value === o}
            onClick={() => onChange(o)}
            className={`demo-focus h-7 flex-1 rounded-[8px] px-2 text-[12.5px] font-medium transition-colors ${value === o ? "bg-ink text-page" : "text-ink-2 hover:text-ink"}`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

function Switch({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="demo-focus flex items-center justify-between gap-4 rounded-lg text-left">
      <span>
        <span className="block text-[13px] font-medium text-ink">{label}</span>
        <span className="block text-[12px] leading-[1.4] text-ink-2">{hint}</span>
      </span>
      <span className={`relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors ${checked ? "bg-brand" : "bg-[var(--demo-line)] shadow-[inset_0_0_0_1px_var(--demo-line)]"}`}>
        <span className={`absolute top-[3px] size-4 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-[19px]" : "translate-x-[3px]"}`} />
      </span>
    </button>
  );
}

/** Demo only: tunes the first desktop's "My World" folder live. */
export function TunePanel({ value, onChange, onReset, children }: { value: Tuning; onChange: (t: Tuning) => void; onReset: () => void; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const set = (patch: Partial<Tuning>) => onChange({ ...value, ...patch });
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !toggle.current?.contains(t)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && (setOpen(false), toggle.current?.focus());
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="fixed bottom-4 right-4 z-[2147483500] flex flex-col items-end gap-2">
      {open && (
        <div
          ref={panel}
          role="dialog"
          aria-label="Tune My World"
          className="grid w-[288px] gap-4 rounded-2xl bg-panel p-4 shadow-[0_0_0_1px_var(--demo-line),0_24px_60px_-24px_rgb(0_0_0/0.45)] backdrop-blur-xl"
        >
          <p className="m-0 text-[13px] font-semibold text-ink">Tune “My World”</p>
          <Segmented label="layout" value={value.layout} options={["scatter", "grid", "ring"] as const} onChange={(layout) => set({ layout })} />
          <div className="grid gap-1.5">
            <span className="text-[12px] font-medium text-ink-2">seed</span>
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Previous seed" onClick={() => set({ seed: Math.max(1, value.seed - 1) })} className="demo-focus grid size-7 place-items-center rounded-lg text-ink-2 shadow-[inset_0_0_0_1px_var(--demo-line)] hover:text-ink">
                −
              </button>
              <output className="w-10 text-center font-mono text-[13px] tabular-nums text-ink">{value.seed}</output>
              <button type="button" aria-label="Next seed" onClick={() => set({ seed: value.seed + 1 })} className="demo-focus grid size-7 place-items-center rounded-lg text-ink-2 shadow-[inset_0_0_0_1px_var(--demo-line)] hover:text-ink">
                +
              </button>
              <span className="text-[12px] leading-[1.35] text-ink-2">a new scatter, same windows</span>
            </div>
          </div>
          <Segmented label="openOn" value={value.openOn} options={["double-click", "click"] as const} onChange={(openOn) => set({ openOn })} />
          <Segmented label="theme" value={value.theme} options={["light", "auto", "dark"] as const} onChange={(theme) => set({ theme })} />
          <Switch label="persistLayout" hint="Dragged windows come back where you left them after a reload." checked={value.persistLayout} onChange={(persistLayout) => set({ persistLayout })} />
          <Switch label="sound" hint="A soft whoosh when the folder opens." checked={value.sound} onChange={(sound) => set({ sound })} />
          <div className="flex gap-2">
            <button type="button" onClick={onReset} className="demo-focus h-8 flex-1 rounded-lg bg-ink text-[12.5px] font-medium text-page">
              Reset layout
            </button>
            <button type="button" onClick={() => onChange(DEFAULTS)} className="demo-focus h-8 flex-1 rounded-lg text-[12.5px] font-medium text-ink shadow-[inset_0_0_0_1px_var(--demo-line)]">
              Defaults
            </button>
          </div>
          {children}
        </div>
      )}
      <button
        ref={toggle}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="demo-focus flex h-10 items-center gap-2 rounded-full bg-panel px-4 text-[13px] font-medium text-ink shadow-[0_0_0_1px_var(--demo-line),0_10px_30px_-12px_rgb(0_0_0/0.4)] backdrop-blur-xl"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
          <path d="M2.5 4.5h7M12.5 4.5h1M2.5 11.5h1M6.5 11.5h7" />
          <circle cx="11" cy="4.5" r="1.5" />
          <circle cx="5" cy="11.5" r="1.5" />
        </svg>
        Tune
      </button>
    </div>
  );
}
