"use client";

// A sheet: from the right on wide screens, from the bottom on a phone. It enters with its content in place
// (L-KEX9), never in one frame, keeps focus inside while it is open and gives it back when it closes. On a
// phone the page behind is locked with its scrollbar's gutter kept (L-VVST).

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CloseIcon } from "./icons";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const EXIT_MS = 340;

export function usePresence(open: boolean, exitMs = EXIT_MS): { present: boolean; shown: boolean } {
  const [present, setPresent] = useState(open);
  const [shown, setShown] = useState(open);
  useIsoLayoutEffect(() => {
    if (open) {
      setPresent(true);
      // one frame closed, then open: the transition always runs
      let raf2 = 0;
      const raf = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setShown(true));
      });
      return () => {
        cancelAnimationFrame(raf);
        cancelAnimationFrame(raf2);
      };
    }
    setShown(false);
    const t = window.setTimeout(() => setPresent(false), exitMs);
    return () => window.clearTimeout(t);
  }, [open, exitMs]);
  return { present, shown };
}

export function usePageLock(locked: boolean) {
  useEffect(() => {
    if (!locked || typeof document === "undefined") return;
    const html = document.documentElement;
    const before = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter, overscroll: html.style.overscrollBehavior };
    const bar = window.innerWidth - html.clientWidth;
    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    if (bar > 0) html.style.scrollbarGutter = "stable";
    return () => {
      html.style.overflow = before.overflow;
      html.style.scrollbarGutter = before.gutter;
      html.style.overscrollBehavior = before.overscroll;
    };
  }, [locked]);
}

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** Tab and Shift+Tab stay inside the box while it is active. */
export function trapTab(e: React.KeyboardEvent, box: HTMLElement | null) {
  if (e.key !== "Tab" || !box) return;
  const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

export function Sheet({ open, onClose, label, kind, phone, closeLabel, children }: {
  open: boolean; onClose: () => void; label: string; kind: "guide" | "bag"; phone: boolean; closeLabel: string; children: ReactNode;
}) {
  const { present, shown } = usePresence(open);
  const box = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);
  usePageLock(open && phone);
  useEffect(() => {
    if (!shown) return;
    back.current = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>(".hl-sheet-close")?.focus({ preventScroll: true });
    return () => {
      const el = back.current;
      if (el && document.contains(el)) el.focus({ preventScroll: true });
    };
  }, [shown]);
  if (!present) return null;
  return (
    <div className="hl-overlay" data-kind={kind} data-shown={shown || undefined}>
      <div className="hl-scrim" onClick={onClose} aria-hidden="true" />
      <div
        ref={box}
        className="hl-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onKeyDown={(e) => {
          trapTab(e, box.current);
        }}
      >
        {phone ? <SheetHandle onClose={onClose} /> : null}
        <button type="button" className="hl-sheet-close" aria-label={closeLabel} onClick={onClose}>
          <CloseIcon />
        </button>
        <div className="hl-sheet-body">{children}</div>
      </div>
    </div>
  );
}

/** The handle on a phone sheet: a swipe down on it closes the sheet. */
export function SheetHandle({ onClose }: { onClose: () => void }) {
  const start = useRef<{ y: number; t: number } | null>(null);
  return (
    <span
      className="hl-handle-zone"
      aria-hidden="true"
      onPointerDown={(e) => {
        start.current = { y: e.clientY, t: e.timeStamp };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerUp={(e) => {
        const s = start.current;
        start.current = null;
        if (!s) return;
        const dy = e.clientY - s.y;
        const dt = e.timeStamp - s.t; // the event's own clock (L-MSWM)
        if (dy > 60 || (dy > 24 && dt < 250)) onClose();
      }}
    >
      <span className="hl-handle" />
    </span>
  );
}
