"use client";

import { BellPlus, ChevronDown, Monitor, Moon, Sun } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { ACCENT_PRESETS } from "@/components/velvet-sidebar";
import type { DemoTheme } from "./use-demo-theme";

export type DockState = {
  accent: keyof typeof ACCENT_PRESETS;
  collapsed: boolean;
  docked: boolean;
  rtl: boolean;
  peek: boolean;
};

const THEMES: { id: DemoTheme; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "system", label: "System", icon: Monitor },
  { id: "dark", label: "Dark", icon: Moon },
];

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="group flex h-9 w-full items-center justify-between rounded-xl px-2.5 text-[13px] font-medium text-[var(--k-ink)] transition-colors hover:bg-[var(--k-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dock-accent)]"
    >
      <span>{label}</span>
      <span
        className={`relative h-[18px] w-8 rounded-full transition-colors duration-200 ${checked ? "bg-[var(--dock-accent)]" : "bg-[var(--k-track)]"}`}
        aria-hidden="true"
      >
        <motion.span
          className="absolute top-[2px] left-[2px] size-[14px] rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.3)]"
          animate={{ x: checked ? 14 : 0 }}
          transition={{ type: "spring", stiffness: 520, damping: 34 }}
        />
      </span>
    </button>
  );
}

/** The showcase's settings: a small glass card in the corner that folds down to a pill. */
export function ControlDock({
  theme,
  onTheme,
  state,
  onChange,
  onNotify,
  links,
}: {
  theme?: DemoTheme;
  onTheme?: (t: DemoTheme) => void;
  state: DockState;
  onChange: (s: Partial<DockState>) => void;
  onNotify: () => void;
  links?: { href: string; label: string }[];
}) {
  const [open, setOpen] = React.useState(true);
  const accent = ACCENT_PRESETS[state.accent][1];
  return (
    <div
      className="fixed end-4 bottom-4 z-40 w-[260px] max-sm:end-3 max-sm:bottom-3 max-sm:w-[min(260px,calc(100vw-24px))]"
      style={{ ["--dock-accent" as string]: accent }}
    >
      <div className="overflow-hidden rounded-[20px] border border-[var(--k-card-border)] bg-[var(--k-card)] shadow-[0_24px_48px_-20px_var(--k-shadow)] backdrop-blur-2xl backdrop-saturate-150">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex h-11 w-full items-center justify-between px-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--dock-accent)]"
        >
          <span className="flex items-center gap-2">
            <span className="size-2 rounded-full" style={{ background: accent, boxShadow: `0 0 10px ${accent}` }} />
            <span className="text-[13px] font-semibold tracking-[-0.01em] text-[var(--k-ink)]">Velvet Sidebar</span>
          </span>
          <motion.span animate={{ rotate: open ? 0 : 180 }} className="text-[var(--k-ink-2)]">
            <ChevronDown className="size-4" />
          </motion.span>
        </button>
        <AnimatePresence initial={false}>
          {open ? (
            <motion.div
              key="body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
            >
              <div className="space-y-3 px-3 pb-3">
                {onTheme ? (
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--k-soft)] p-1" role="radiogroup" aria-label="Theme">
                  {THEMES.map((t) => {
                    const Icon = t.icon;
                    const on = theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => onTheme(t.id)}
                        className="relative flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12px] font-medium text-[var(--k-ink-2)] focus-visible:outline-2 focus-visible:outline-[var(--dock-accent)] aria-checked:text-[var(--k-ink)]"
                      >
                        {on ? (
                          <motion.span
                            layoutId="dock-theme"
                            className="absolute inset-0 rounded-lg bg-[var(--k-thumb)] shadow-[0_1px_4px_rgb(0_0_0/0.12)]"
                            transition={{ type: "spring", stiffness: 480, damping: 36 }}
                          />
                        ) : null}
                        <Icon className="relative size-3.5" />
                        <span className="relative">{t.label}</span>
                      </button>
                    );
                  })}
                </div>
                ) : null}

                <div className="flex items-center justify-between px-1" role="radiogroup" aria-label="Accent">
                  {(Object.keys(ACCENT_PRESETS) as DockState["accent"][]).map((key) => {
                    const [hi, base] = ACCENT_PRESETS[key];
                    const on = state.accent === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        aria-label={key}
                        title={key}
                        onClick={() => onChange({ accent: key })}
                        className="grid size-9 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-[var(--dock-accent)]"
                      >
                        <span
                          className="size-6 rounded-full transition-transform duration-200"
                          style={{
                            background: `linear-gradient(180deg, ${hi}, ${base})`,
                            boxShadow: on ? `0 0 0 2px var(--k-page), 0 0 0 4px ${base}` : "inset 0 1px 0 rgb(255 255 255 / 0.3)",
                            transform: on ? "scale(1)" : "scale(0.86)",
                          }}
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-0.5">
                  <Switch label="Collapsed" checked={state.collapsed} onChange={(v) => onChange({ collapsed: v })} />
                  <Switch label="Peek on hover" checked={state.peek} onChange={(v) => onChange({ peek: v })} />
                  <Switch label="Docked" checked={state.docked} onChange={(v) => onChange({ docked: v })} />
                  <Switch label="Right to left (فارسی)" checked={state.rtl} onChange={(v) => onChange({ rtl: v })} />
                </div>

                <button
                  type="button"
                  onClick={onNotify}
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-xl text-[13px] font-semibold text-white transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dock-accent)]"
                  style={{ background: `linear-gradient(180deg, ${ACCENT_PRESETS[state.accent][0]}, ${accent})`, color: state.accent === "emerald" || state.accent === "ice" ? "#0b0b0d" : "#fff" }}
                >
                  <BellPlus className="size-4" />
                  Simulate notification
                </button>

                <p className="px-1 text-[11.5px] leading-relaxed text-[var(--k-ink-2)]">
                  <kbd className="rounded bg-[var(--k-soft-2)] px-1 font-mono text-[10.5px]">[</kbd> collapse ·{" "}
                  <kbd className="rounded bg-[var(--k-soft-2)] px-1 font-mono text-[10.5px]">/</kbd> search ·{" "}
                  <kbd className="rounded bg-[var(--k-soft-2)] px-1 font-mono text-[10.5px]">↑ ↓</kbd> move
                </p>

                {links?.length ? (
                  <div className="flex gap-1.5 border-t border-[var(--k-line)] pt-3">
                    {links.map((l) => (
                      <a
                        key={l.href}
                        href={l.href}
                        className="flex h-8 flex-1 items-center justify-center rounded-lg bg-[var(--k-soft)] text-[12px] font-medium text-[var(--k-ink)] transition-colors hover:bg-[var(--k-soft-2)]"
                      >
                        {l.label}
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
