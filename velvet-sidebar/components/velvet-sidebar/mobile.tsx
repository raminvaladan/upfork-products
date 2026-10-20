"use client";

import { animate, motion, useMotionValue, useTransform, type PanInfo } from "motion/react";
import * as React from "react";
import { useVelvet } from "./context";
import { VelvetPortal } from "./popover";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** The phone trigger: three lines that fold into an ×. */
export const MenuTrigger = React.forwardRef<HTMLButtonElement, { open: boolean; onClick: () => void; controls: string }>(
  function MenuTrigger({ open, onClick, controls }, ref) {
    const { labels, edge } = useVelvet();
    const t = { type: "spring", stiffness: 420, damping: 30 } as const;
    return (
      <button
        ref={ref}
        type="button"
        className="vs-trigger"
        data-edge={edge}
        aria-label={open ? labels.closeMenu : labels.openMenu}
        aria-expanded={open}
        aria-controls={controls}
        onClick={onClick}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="vs-trigger__glyph">
          <motion.line x1="5" x2="19" y1="7.5" y2="7.5" initial={false} animate={open ? { y1: 12, y2: 12, rotate: 45 } : { y1: 7.5, y2: 7.5, rotate: 0 }} transition={t} style={{ originX: "50%", originY: "50%" }} />
          <motion.line x1="5" x2="19" y1="12" y2="12" initial={false} animate={{ opacity: open ? 0 : 1, scaleX: open ? 0.3 : 1 }} transition={t} style={{ originX: "50%" }} />
          <motion.line x1="5" x2="19" y1="16.5" y2="16.5" initial={false} animate={open ? { y1: 12, y2: 12, rotate: -45 } : { y1: 16.5, y2: 16.5, rotate: 0 }} transition={t} style={{ originX: "50%", originY: "50%" }} />
        </svg>
      </button>
    );
  },
);

/**
 * The off-canvas drawer: slides in on a spring over a scrim, follows the finger when swiped closed, traps focus,
 * locks the page's scroll and closes on Esc.
 */
export function Drawer({
  open,
  onClose,
  returnFocus,
  children,
  id,
}: {
  open: boolean;
  onClose: () => void;
  returnFocus: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
  id: string;
}) {
  const { edge, reduced, labels } = useVelvet();
  // The drawer sits on the side opposite its free edge.
  const fromLeft = edge === "right";
  const panelRef = React.useRef<HTMLDivElement | null>(null);
  const width = React.useRef(320);
  const x = useMotionValue(fromLeft ? -400 : 400);
  const scrim = useTransform(() => {
    const w = width.current || 320;
    return Math.max(0, 1 - Math.abs(x.get()) / w);
  });
  const [mounted, setMounted] = React.useState(open);
  if (open && !mounted) setMounted(true);

  React.useEffect(() => {
    if (!mounted) return;
    const w = panelRef.current?.offsetWidth ?? 320;
    width.current = w;
    const target = open ? 0 : fromLeft ? -w - 24 : w + 24;
    if (open && Math.abs(x.get()) < 1) x.jump(fromLeft ? -w - 24 : w + 24);
    const a = animate(x, target, reduced ? { duration: 0.16 } : { type: "spring", stiffness: 340, damping: 34 });
    if (!open) a.then(() => setMounted(false));
    return () => a.stop();
  }, [open, mounted, fromLeft, reduced, x]);

  React.useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const ret = returnFocus.current;
    const raf = requestAnimationFrame(() => {
      const first =
        panelRef.current?.querySelector<HTMLElement>('[aria-current="page"]') ??
        panelRef.current?.querySelector<HTMLElement>(FOCUSABLE);
      first?.focus({ preventScroll: true });
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      ret?.focus({ preventScroll: true });
    };
  }, [open, onClose, returnFocus]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !panelRef.current) return;
    const items = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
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
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const w = width.current;
    const dist = fromLeft ? -info.offset.x : info.offset.x;
    const vel = fromLeft ? -info.velocity.x : info.velocity.x;
    if (dist > w * 0.4 || vel > 500) onClose();
    else animate(x, 0, { type: "spring", stiffness: 420, damping: 36 });
  };

  if (!mounted) return null;
  return (
    <VelvetPortal>
      <motion.div className="vs-scrim" style={{ opacity: scrim }} onClick={onClose} aria-hidden="true" />
      <motion.div
        ref={panelRef}
        id={id}
        className="vs-drawer"
        data-from={fromLeft ? "left" : "right"}
        role="dialog"
        aria-modal="true"
        aria-label={labels.nav}
        style={{ x }}
        drag="x"
        dragDirectionLock
        dragConstraints={fromLeft ? { left: -480, right: 0 } : { left: 0, right: 480 }}
        dragElastic={{ left: fromLeft ? 0.9 : 0.05, right: fromLeft ? 0.05 : 0.9 }}
        dragMomentum={false}
        onDragEnd={onDragEnd}
        onKeyDown={onKeyDown}
      >
        {children}
      </motion.div>
    </VelvetPortal>
  );
}
