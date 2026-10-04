"use client";

// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import type { OrbitMotion, OrbitState } from "@/components/orbit-gallery-store";
import type { OrbitItem } from "@/components/orbit-gallery-types";

// ── from package/src/dom/DetailView.tsx ──────────────────────────────────────────────────────────────────────────────

export type DetailLabels = { close: string; visit: string };

/**
 * The open project, over the card that has flown to fill the viewport. Its opacity follows the store's transition
 * value frame by frame, so it fades in at the end of the dolly and out at the start of the way back, wherever a
 * reversal happens. A modal dialog: focus moves into it, Tab stays in it, Escape closes it, and focus goes back to
 * the gallery after.
 */
export function DetailView({
  item,
  index,
  total,
  state,
  motion,
  labels,
  renderDetail,
  onClose,
  returnFocus,
}: {
  item: OrbitItem;
  index: number;
  total: number;
  state: OrbitState;
  motion: OrbitMotion;
  labels: DetailLabels;
  renderDetail?: ((item: OrbitItem, close: () => void) => ReactNode) | undefined;
  onClose: () => void;
  returnFocus: RefObject<HTMLElement | null>;
}) {
  const root = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const titleId = `og-detail-${item.id}`;
  const open = state.mode === "open" || state.mode === "opening";

  // Opacity from the transition value, every frame while anything is moving.
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const el = root.current;
      if (el) el.style.setProperty("--og-detail", motion.detail.toFixed(4));
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [motion]);

  // Focus in on open, back to the gallery on close.
  useEffect(() => {
    if (state.mode === "open") {
      const target = root.current?.querySelector<HTMLElement>("[data-og-autofocus]") ?? closeButton.current ?? root.current;
      target?.focus({ preventScroll: true });
    }
  }, [state.mode]);
  useEffect(() => {
    const back = returnFocus.current;
    const dialog = root.current;
    return () => {
      const active = document.activeElement;
      if (back && (active === null || active === document.body || dialog?.contains(active))) back.focus({ preventScroll: true });
    };
  }, [returnFocus]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Tab" || !root.current) return;
    const focusable = [...root.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(
      (el) => el.offsetParent !== null,
    );
    if (focusable.length === 0) return;
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      ref={root}
      className="og-detail"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-og-ui
      data-og-open={open ? "" : undefined}
      onKeyDown={onKeyDown}
      tabIndex={-1}
      style={{ "--og-detail": 0 } as CSSProperties}
    >
      {renderDetail ? (
        <div className="og-detail-custom">
          <span id={titleId} className="og-sr">
            {item.title}
          </span>
          {renderDetail(item, onClose)}
        </div>
      ) : (
        <>
          <div className="og-detail-shade" aria-hidden />
          <div className="og-detail-top">
            <span className="og-detail-count">
              {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
            <button ref={closeButton} type="button" className="og-detail-close" onClick={onClose} data-og-magnetic>
              {labels.close}
              <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden>
                <path d="M1.5 1.5l9 9m0-9l-9 9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="og-detail-body">
            {item.subtitle && <p className="og-detail-subtitle">{item.subtitle}</p>}
            <h2 id={titleId} className="og-detail-title">
              {item.title}
            </h2>
            {item.description && <p className="og-detail-description">{item.description}</p>}
            <div className="og-detail-foot">
              {item.tags && item.tags.length > 0 && (
                <ul className="og-detail-tags" aria-label="Tags">
                  {item.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              )}
              {item.href && (
                <a className="og-detail-visit" href={item.href} data-og-magnetic>
                  {labels.visit}
                  <span aria-hidden> ↗</span>
                </a>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
