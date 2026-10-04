"use client";

// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { OrbitState } from "@/components/orbit-gallery-store";
import type { OrbitItem } from "@/components/orbit-gallery-types";

// ── from package/src/dom/Overlay.tsx ─────────────────────────────────────────────────────────────────────────────────

/** A new title starts rising this long after the old one starts leaving, so they roll rather than overlap (ms). */
const SWAP_DELAY_MS = 110;
/** A title that leaves is removed after its exit animation (ms). */
const LEAVE_MS = 560;
/** At most this many titles are on screen at once while the carousel spins fast. */
const MAX_TITLES = 3;

export type OverlayLabels = { featured: string; full: string; drag: string };

type TitleEntry = { key: number; item: number; leaving: boolean; animate: boolean };

/**
 * The HTML layer over the stage: the active project's title (a masked character reveal), its index with a progress
 * arc, the subtitle, and the four corners. Decorative text is hidden from assistive technology: the accessible list
 * and the live region carry the same information.
 */
export function Overlay({
  items,
  state,
  accent,
  revealDelay,
  brand,
  nav,
  cta,
  labels,
  onToggleFilter,
  showHint,
}: {
  items: OrbitItem[];
  state: OrbitState;
  /** The active card's accent, for the progress arc. */
  accent: string | null;
  /** Delay before the first title rises (ms): it waits for the cards' intro. */
  revealDelay: number;
  brand?: ReactNode;
  nav?: ReactNode;
  cta?: ReactNode;
  labels: OverlayLabels;
  onToggleFilter: (featured: boolean) => void;
  showHint: boolean;
}) {
  const titles = useTitles(state.index);
  const slot = Math.max(0, state.visible.indexOf(state.index));
  const total = state.visible.length;
  const active = items[state.index];
  const opening = state.mode !== "browse";
  const circumference = 2 * Math.PI * 8;
  const progress = total > 0 ? (slot + 1) / total : 0;

  return (
    <div className="og-overlay" data-og-opening={opening ? "" : undefined}>
      <div className="og-scrim" aria-hidden />
      {brand !== undefined && (
        <div className="og-corner og-tl" data-og-ui>
          {brand}
        </div>
      )}
      {nav !== undefined && (
        <div className="og-corner og-tr" data-og-ui>
          {nav}
        </div>
      )}
      {state.hasFilter && (
        <div className="og-corner og-bl" data-og-ui role="group" aria-label={`${labels.featured} / ${labels.full}`}>
          <button type="button" className="og-toggle" aria-pressed={state.filtered} onClick={() => onToggleFilter(true)}>
            {labels.featured}
          </button>
          <span className="og-slash" aria-hidden>
            /
          </span>
          <button type="button" className="og-toggle" aria-pressed={!state.filtered} onClick={() => onToggleFilter(false)}>
            {labels.full}
          </button>
        </div>
      )}
      {cta !== undefined && (
        <div className="og-corner og-br" data-og-ui>
          {cta}
        </div>
      )}
      <div className="og-hint" aria-hidden data-og-hidden={showHint && !opening ? undefined : ""}>
        <span className="og-hint-line" />
        {labels.drag}
        <span className="og-hint-line" />
      </div>

      <div className="og-meta" aria-hidden>
        <div className="og-index" style={{ "--og-delay": `${titles[0]?.key === 0 ? revealDelay : 0}ms` } as CSSProperties}>
          <svg className="og-progress" viewBox="0 0 20 20" width="20" height="20" style={{ "--og-arc": accent ?? "var(--og-fg)" } as CSSProperties}>
            <circle cx="10" cy="10" r="8" className="og-progress-track" />
            <circle
              cx="10"
              cy="10"
              r="8"
              className="og-progress-value"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - progress)}
            />
          </svg>
          <span className="og-count">
            {String(slot + 1).padStart(2, "0")}
            <span className="og-count-sep"> / </span>
            {String(total).padStart(2, "0")}
          </span>
          {active?.subtitle && (
            <span className="og-subtitle" key={state.index}>
              {active.subtitle}
            </span>
          )}
        </div>
        <div className="og-titles">
          {titles.map((entry) => (
            <Title
              key={entry.key}
              text={items[entry.item]?.title ?? ""}
              leaving={entry.leaving}
              animate={entry.animate}
              delay={entry.key === 0 ? revealDelay : SWAP_DELAY_MS}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/** The titles on screen: the current one, and the ones still animating out. */
function useTitles(index: number) {
  const [titles, setTitles] = useState<TitleEntry[]>(() => [{ key: 0, item: index, leaving: false, animate: true }]);
  const counter = useRef(0);
  useEffect(() => {
    setTitles((list) => {
      const current = list.find((t) => !t.leaving);
      if (current && current.item === index) return list;
      const next = list.map((t) => (t.leaving ? t : { ...t, leaving: true }));
      next.push({ key: ++counter.current, item: index, leaving: false, animate: true });
      return next.slice(-MAX_TITLES);
    });
  }, [index]);
  useEffect(() => {
    if (!titles.some((t) => t.leaving)) return;
    const timer = setTimeout(() => setTitles((list) => list.filter((t) => !t.leaving)), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [titles]);
  return titles;
}

/** One title, split into words (so lines still wrap) and characters (each rising in its own mask). */
function Title({ text, leaving, animate, delay }: { text: string; leaving: boolean; animate: boolean; delay: number }) {
  let i = 0;
  const words = text.split(" ");
  return (
    <p className="og-title" data-og-leaving={leaving ? "" : undefined} data-og-animate={animate ? "" : undefined} style={{ "--og-delay": `${delay}ms` } as CSSProperties}>
      {words.map((word, w) => (
        <Fragment key={w}>
          <span className="og-word">
            {[...word].map((char) => (
              <span className="og-char" key={i} style={{ "--og-i": i++ } as CSSProperties}>
                {char}
              </span>
            ))}
          </span>
          {w < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </p>
  );
}
