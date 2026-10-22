"use client";

import * as React from "react";
import { DuetGlyphs, TINTS } from "@/components/duet-sidebar";
import type { DemoState, DemoTheme, DemoTint } from "./use-demo";

const THEMES: { value: DemoTheme; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: "light", label: "Light", icon: DuetGlyphs.Sun },
  { value: "system", label: "System", icon: DuetGlyphs.Monitor },
  { value: "dark", label: "Dark", icon: DuetGlyphs.Moon },
];
const TINT_LIST: DemoTint[] = ["crimson", "ocean", "violet", "graphite", "clear"];

/** The showcase's options: everything here sets a real prop on the sidebar. Local demo only. */
export function ControlDock({ demo }: { demo: DemoState }) {
  const choice = demo.themeChoice;
  const setChoice = demo.setThemeChoice;
  const [open, setOpen] = React.useState(true);
  const toggles: [string, boolean, (v: boolean) => void][] = [
    ["Pinned", demo.pinned, demo.setPinned],
    ["Search", demo.search, demo.setSearch],
    ["Window dots", demo.chrome, demo.setChrome],
    ["Right to left", demo.rtl, demo.setRtl],
  ];
  return (
    <aside
      aria-label="Showcase options"
      className="fixed end-4 bottom-4 z-50 w-[min(300px,calc(100vw-32px))] rounded-[22px] border border-[var(--p-glass-border)] bg-[var(--p-glass)] p-3 text-[12.5px] text-[var(--p-ink)] shadow-[0_24px_60px_-24px_var(--p-shadow)] backdrop-blur-2xl"
    >
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-semibold tracking-[0.14em] text-[var(--p-ink-2)] uppercase">Options</span>
        <button
          type="button"
          className="p-focus rounded-full px-2 py-1 text-[11.5px] font-medium text-[var(--p-ink-2)] hover:bg-[var(--p-chip)]"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Hide" : "Show"}
        </button>
      </div>
      {open ? (
        <div className="mt-2 flex flex-col gap-3">
          <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-1 rounded-[14px] bg-[var(--p-chip)] p-1">
            {THEMES.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={choice === t.value}
                onClick={() => setChoice(t.value)}
                className="p-focus flex h-9 items-center justify-center gap-1.5 rounded-[10px] font-medium text-[var(--p-ink-2)] transition-colors aria-checked:bg-[var(--p-chip-on)] aria-checked:text-[var(--p-chip-on-ink)]"
              >
                <t.icon className="size-3.5" />
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between px-1">
            <span className="font-medium text-[var(--p-ink-2)]">Glass</span>
            <div role="radiogroup" aria-label="Glass tint" className="flex gap-2">
              {TINT_LIST.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={demo.tint === t}
                  aria-label={t[0].toUpperCase() + t.slice(1)}
                  onClick={() => demo.setTint(t)}
                  className="p-focus relative size-7 rounded-full shadow-[inset_0_0_0_1px_rgb(255_255_255/0.3)] transition-transform hover:scale-110 aria-checked:ring-2 aria-checked:ring-[var(--p-ink)] aria-checked:ring-offset-2 aria-checked:ring-offset-transparent"
                  style={{
                    background:
                      t === "clear"
                        ? "linear-gradient(135deg, transparent 46%, var(--p-ink-2) 46% 54%, transparent 54%), var(--p-chip)"
                        : TINTS[t],
                  }}
                />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {toggles.map(([label, on, set]) => (
              <button
                key={label}
                type="button"
                role="switch"
                aria-checked={on}
                onClick={() => set(!on)}
                className="p-focus flex h-9 items-center justify-between rounded-[11px] bg-[var(--p-chip)] px-3 font-medium transition-colors hover:bg-[var(--p-chip-hover)]"
              >
                {label}
                <span
                  aria-hidden="true"
                  className={`relative h-[18px] w-[30px] rounded-full transition-colors ${on ? "bg-[var(--p-chip-on)]" : "bg-[var(--p-chip-hover)]"}`}
                >
                  <span
                    className={`absolute top-[3px] size-3 rounded-full transition-[inset-inline-start] ${on ? "bg-[var(--p-chip-on-ink)] [inset-inline-start:15px]" : "bg-[var(--p-ink-2)] [inset-inline-start:3px]"}`}
                  />
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => demo.setDot(true)}
            disabled={demo.dot}
            className="p-focus flex h-10 items-center justify-center gap-2 rounded-[12px] bg-[var(--p-chip-on)] font-semibold text-[var(--p-chip-on-ink)] transition-opacity disabled:opacity-45"
          >
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
            {demo.dot ? "New uploads waiting" : "New uploads"}
          </button>
        </div>
      ) : null}
    </aside>
  );
}
