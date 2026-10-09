"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { swatch } from "./gl/palettes";
import type { LightfallPalette } from "./types";

export type PalettePickerProps = {
  palettes: LightfallPalette[];
  value: string;
  onChange: (id: string) => void;
  /** Phones: a single chip that moves to the next palette on each tap. */
  compact?: boolean;
  /** Draw the list's swatches as the light theme's inks. */
  light?: boolean;
  /** The "Reduce effects" switch (lower resolution, no bloom, slower streaks). Hidden when undefined. */
  reduceEffects?: boolean;
  onReduceEffects?: (on: boolean) => void;
  className?: string;
};

const Check = () => (
  <svg className="lf-opt-check" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * The palette chip: a pill with the active palette's gradient, opening a listbox (↑ ↓ Home End to move, Enter or
 * Space to choose, Esc to close). Its swatch reads the --lf-c* variables, so it crossfades with the shader.
 */
export function PalettePicker({ palettes, value, onChange, compact = false, light = false, reduceEffects, onReduceEffects, className }: PalettePickerProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const options = useRef<(HTMLLIElement | null)[]>([]);
  const id = useId();
  const index = Math.max(0, palettes.findIndex((p) => p.id === value));
  const current = palettes[index];
  const [said, setSaid] = useState("");

  const choose = (i: number) => {
    const p = palettes[(i + palettes.length) % palettes.length];
    if (!p) return;
    onChange(p.id);
    setSaid(`Palette: ${p.name}`);
  };

  const close = (focusButton: boolean) => {
    setOpen(false);
    if (focusButton) button.current?.focus();
  };

  // Close on a press outside, or when focus leaves the picker.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open]);

  useEffect(() => {
    if (open) options.current[active]?.focus({ preventScroll: true });
  }, [open, active]);

  const onListKey = (e: KeyboardEvent) => {
    const n = palettes.length;
    const move = (i: number) => {
      e.preventDefault();
      setActive(((i % n) + n) % n);
    };
    if (e.key === "ArrowDown") move(active + 1);
    else if (e.key === "ArrowUp") move(active - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(n - 1);
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(active);
      close(true);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "Tab" && reduceEffects === undefined) close(false);
  };

  const onButtonKey = (e: KeyboardEvent) => {
    if (compact) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive(index);
      setOpen(true);
    }
  };

  return (
    <div
      ref={root}
      className={`lf-picker${className ? ` ${className}` : ""}`}
      onBlur={(e) => {
        if (open && !root.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        className="lf-chip"
        aria-haspopup={compact ? undefined : "listbox"}
        aria-expanded={compact ? undefined : open}
        aria-controls={compact ? undefined : `${id}-list`}
        aria-label={compact ? `Palette: ${current?.name}. Tap for the next one.` : `Palette: ${current?.name}`}
        onClick={() => {
          if (compact) choose(index + 1);
          else {
            setActive(index);
            setOpen((o) => !o);
          }
        }}
        onKeyDown={onButtonKey}
      >
        <span className="lf-swatch" aria-hidden="true" />
        <span className="lf-chip-name">{current?.name}</span>
        {compact ? (
          <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 8h8m-3-3 3 3-3 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <svg className="lf-chevron" width="12" height="12" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>

      {!compact && (
        <div className="lf-pop" data-open={open || undefined} inert={!open}>
          <p className="lf-pop-label" id={`${id}-label`}>
            Palette
          </p>
          <ul id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} className="lf-opts" onKeyDown={onListKey}>
            {palettes.map((p, i) => (
              <li
                key={p.id}
                ref={(el) => void (options.current[i] = el)}
                role="option"
                aria-selected={p.id === value}
                tabIndex={i === active ? 0 : -1}
                className="lf-opt"
                onClick={() => {
                  choose(i);
                  close(true);
                }}
                onMouseMove={() => i !== active && setActive(i)}
              >
                <span className="lf-opt-swatch" style={{ background: swatch(p, light) }} aria-hidden="true" />
                {p.name}
                <Check />
              </li>
            ))}
          </ul>
          {reduceEffects !== undefined && (
            <button
              type="button"
              role="switch"
              aria-checked={reduceEffects}
              className="lf-switch"
              onClick={() => onReduceEffects?.(!reduceEffects)}
              onKeyDown={(e) => e.key === "Escape" && close(true)}
            >
              Reduce effects
              <span className="lf-switch-track" aria-hidden="true">
                <span className="lf-switch-thumb" />
              </span>
            </button>
          )}
        </div>
      )}
      <span className="lf-sr" aria-live="polite">
        {said}
      </span>
    </div>
  );
}
