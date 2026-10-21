"use client";

// The probe rail: a brass probe knob that springs between six doneness detents on a track coloured as one
// continuous gradient. Drag it, click a stop, or use the arrow keys, Home and End. While dragging, the readout and
// the lens follow the nearest stop; letting go (or a click, or a key) commits it.

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useMemo, useRef, type KeyboardEvent, type PointerEvent } from "react";
import type { Doneness, Units } from "../hero-settings";
import { railGradient } from "./gradient";
import { PillRing } from "./PillRing";

export interface ProbeRailProps {
  stops: Doneness[];
  value: number;
  chefIndex: number;
  units: Units;
  chefLabel: string;
  reduced: boolean;
  onPreview: (index: number) => void;
  onCommit: (index: number) => void;
}

const SPRING = { type: "spring", stiffness: 520, damping: 34, mass: 0.7 } as const;

export function ProbeRail({ stops, value, chefIndex, units, chefLabel, reduced, onPreview, onCommit }: ProbeRailProps) {
  const last = stops.length - 1;
  const track = useRef<HTMLDivElement | null>(null);
  const pos = useMotionValue(value / last);
  const left = useTransform(pos, (p) => `${(p * 100).toFixed(3)}%`);
  const drag = useRef<{ id: number; moved: boolean; x0: number; preview: number } | null>(null);
  const gradient = useMemo(() => railGradient(stops.map((s) => s.rail)), [stops]);

  // The knob springs to the committed value (unless a finger or mouse is holding it).
  useEffect(() => {
    if (drag.current) return;
    const controls = reduced ? (pos.set(value / last), null) : animate(pos, value / last, SPRING);
    return () => controls?.stop();
  }, [value, last, pos, reduced]);

  const fractionAt = (clientX: number) => {
    const r = track.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, moved: false, x0: e.clientX, preview: value };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved && Math.abs(e.clientX - d.x0) < 4) return;
    d.moved = true;
    const f = fractionAt(e.clientX);
    pos.set(f);
    const nearest = Math.round(f * last);
    if (nearest !== d.preview) {
      d.preview = nearest;
      onPreview(nearest);
    }
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const index = Math.round(fractionAt(e.clientX) * last);
    if (reduced) pos.set(index / last);
    else animate(pos, index / last, SPRING);
    onCommit(index);
  };
  const onPointerCancel = () => {
    drag.current = null;
    animate(pos, value / last, SPRING);
    onPreview(value);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = {
      ArrowLeft: value - 1,
      ArrowDown: value - 1,
      ArrowRight: value + 1,
      ArrowUp: value + 1,
      PageDown: value - 1,
      PageUp: value + 1,
      Home: 0,
      End: last,
    };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const next = Math.min(last, Math.max(0, keys[e.key]));
    if (next !== value) onCommit(next);
  };

  const current = stops[value];
  const temp = units === "F" ? `${current.f} degrees Fahrenheit` : `${current.c} degrees Celsius`;
  return (
    <div className="mh-rail-wrap">
      <div
        className="mh-probe"
        role="slider"
        tabIndex={0}
        aria-label="Doneness"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={value}
        aria-valuetext={`${current.label}, ${temp}`}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <PillRing />
        <div className="mh-track" ref={track}>
          <span className="mh-track-fill" style={{ backgroundImage: gradient }} />
          {stops.map((s, i) => (
            <span key={s.key} className="mh-detent" style={{ left: `${(i / last) * 100}%` }} aria-hidden="true" />
          ))}
          <span className="mh-chef" style={{ left: `${(chefIndex / last) * 100}%` }} aria-hidden="true">
            <svg viewBox="0 0 12 12" className="mh-chef-mark">
              <path d="M6 1.2l1.4 2.9 3.2.4-2.3 2.2.6 3.1L6 8.3 3.1 9.8l.6-3.1L1.4 4.5l3.2-.4z" />
            </svg>
            <span className="mh-chef-label">{chefLabel}</span>
          </span>
          <motion.span className="mh-knob" style={{ left }} aria-hidden="true">
            <span className="mh-knob-needle" />
          </motion.span>
        </div>
      </div>
      <ol className="mh-stops" aria-hidden="true">
        {stops.map((s, i) => (
          <li key={s.key} data-on={i === value ? "" : undefined} style={{ left: `${(i / last) * 100}%` }}>
            <button
              type="button"
              tabIndex={-1}
              // A click on a label must not move focus into this aria-hidden list: the slider has it.
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => onCommit(i)}
            >
              {s.short}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
