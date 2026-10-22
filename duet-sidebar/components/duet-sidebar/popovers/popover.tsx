"use client";

import { autoUpdate, flip, offset as offsetMw, shift, useFloating, type Placement, type VirtualElement } from "@floating-ui/react-dom";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { useLatest } from "../hooks/use-controllable";
import { POP } from "../springs";
import { DuetPortal } from "./portal";

export type ElementSource = () => HTMLElement | null | undefined;

const EMPTY = { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 };

/** An element as an anchor, read only when the layer is placed (never while rendering). */
/**
 * A zero-width anchor on the dock's outer edge, level with an item in it: layers opened from the dock sit just past
 * the glass (like the tooltips), not on top of it.
 */
export function besideDock(dock: ElementSource, el: ElementSource, edge: "left" | "right"): VirtualElement {
  return {
    get contextElement() {
      return el() ?? undefined;
    },
    getBoundingClientRect() {
      const d = dock();
      const node = el();
      if (!d || !node) return EMPTY;
      const dr = d.getBoundingClientRect();
      const r = node.getBoundingClientRect();
      const x = edge === "left" ? dr.right : dr.left;
      return { x, y: r.top, top: r.top, bottom: r.bottom, left: x, right: x, width: 0, height: r.height };
    },
  };
}

export function elementAnchor(el: ElementSource): VirtualElement {
  return {
    get contextElement() {
      return el() ?? undefined;
    },
    getBoundingClientRect() {
      return el()?.getBoundingClientRect() ?? EMPTY;
    },
  };
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type PopoverProps = {
  open: boolean;
  /** The element the layer is anchored to, read when it is placed (never while rendering). */
  anchor: ElementSource;
  /** Place it beside the dock's outer edge (level with `anchor`) instead of beside `anchor` itself. */
  dock?: { el: ElementSource; edge: "left" | "right" };
  placement: Placement;
  offset?: number;
  className?: string;
  onClose: (reason: "escape" | "outside") => void;
  /** Elements whose clicks don't count as "outside" (the trigger). */
  ignore?: ElementSource[];
  /** Dialog semantics: focus moves in, Tab stays inside, focus returns on close. */
  dialog?: boolean;
  role?: "dialog" | "listbox" | "alertdialog";
  label?: string;
  labelledBy?: string;
  initialFocus?: React.RefObject<HTMLElement | null>;
  returnFocus?: ElementSource;
  id?: string;
  children: React.ReactNode;
  boxProps?: React.HTMLAttributes<HTMLDivElement>;
};

function Floating({
  anchor,
  dock,
  placement,
  offset = 12,
  className,
  onClose,
  ignore,
  dialog,
  role,
  label,
  labelledBy,
  initialFocus,
  returnFocus,
  id,
  children,
  boxProps,
}: Omit<PopoverProps, "open">) {
  const latestAnchor = useLatest({ anchor, dock });
  const [reference] = React.useState<VirtualElement>(() => {
    const el = () => latestAnchor.current.anchor();
    const d = latestAnchor.current.dock;
    return d ? besideDock(() => latestAnchor.current.dock?.el(), el, d.edge) : elementAnchor(el);
  });
  const { refs, floatingStyles, placement: final } = useFloating({
    placement,
    strategy: "fixed",
    elements: { reference },
    middleware: [offsetMw(offset), flip({ padding: 12 }), shift({ padding: 12 })],
    whileElementsMounted: autoUpdate,
  });
  const boxRef = React.useRef<HTMLDivElement | null>(null);
  const setFloating = refs.setFloating;
  const setRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      boxRef.current = node;
      setFloating(node);
    },
    [setFloating],
  );
  const onCloseRef = useLatest(onClose);
  const ignoreRef = useLatest(ignore);

  React.useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (boxRef.current?.contains(t)) return;
      if (ignoreRef.current?.some((get) => get()?.contains(t))) return;
      onCloseRef.current("outside");
    };
    // Capture: the popover answers Esc before the sidebar does (which would go back or close the panel).
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current("escape");
      }
    };
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [onCloseRef, ignoreRef]);

  React.useEffect(() => {
    if (!dialog) return;
    const box = boxRef.current;
    const ret = returnFocus?.() ?? (document.activeElement as HTMLElement | null);
    const raf = requestAnimationFrame(() => {
      const target = initialFocus?.current ?? box?.querySelector<HTMLElement>(FOCUSABLE) ?? box;
      target?.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(raf);
      const active = document.activeElement;
      // Take focus back only if it was inside (or got lost): never steal it from where the user went.
      if (!active || active === document.body || box?.contains(active)) ret?.focus({ preventScroll: true });
    };
  }, [dialog, initialFocus, returnFocus]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!dialog || e.key !== "Tab" || !boxRef.current) return;
    const items = [...boxRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
    if (items.length === 0) return;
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

  const side = final.split("-")[0];
  const dx = side === "right" ? -8 : side === "left" ? 8 : 0;
  const dy = side === "bottom" ? -6 : side === "top" ? 6 : 0;
  const origin = side === "right" ? "left center" : side === "left" ? "right center" : side === "bottom" ? "top center" : "bottom center";

  return (
    <div
      ref={setRef}
      id={id}
      role={role ?? (dialog ? "dialog" : label ? "region" : undefined)}
      aria-modal={dialog ? false : undefined}
      aria-label={label}
      aria-labelledby={labelledBy}
      tabIndex={dialog ? -1 : undefined}
      style={{ ...floatingStyles, zIndex: 92, outline: "none" }}
      onKeyDown={onKeyDown}
      {...boxProps}
    >
      <motion.div
        className={className ? `duet-pop ${className}` : "duet-pop"}
        style={{ transformOrigin: origin }}
        initial={{ opacity: 0, x: dx, y: dy, scale: 0.98 }}
        animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
        exit={{ opacity: 0, x: dx * 0.5, y: dy * 0.5, scale: 0.985, transition: { duration: 0.12, ease: [0.4, 0, 1, 1] } }}
        transition={POP}
      >
        {children}
      </motion.div>
    </div>
  );
}

/** A glass layer anchored to an element: outside clicks and Esc close it; as a dialog it holds and returns focus. */
export function Popover({ open, ...rest }: PopoverProps) {
  return (
    <DuetPortal>
      <AnimatePresence>{open ? <Floating {...rest} /> : null}</AnimatePresence>
    </DuetPortal>
  );
}
