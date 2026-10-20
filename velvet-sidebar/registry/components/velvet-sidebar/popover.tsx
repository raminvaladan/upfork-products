"use client";

import { autoUpdate, flip, offset as offsetMw, shift, useFloating, type Placement, type VirtualElement } from "@floating-ui/react-dom";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { createPortal } from "react-dom";
import { useVelvet } from "./context";
import { useIsClient, useLatest } from "./hooks";

/** Popovers, flyouts and tooltips render here, outside the sidebar, with its theme, accent and direction. */
export function VelvetPortal({ children }: { children: React.ReactNode }) {
  const { portal, dir } = useVelvet();
  const client = useIsClient();
  if (!client) return null;
  return createPortal(
    <div className="vs-portal" data-vs-theme={portal.theme} style={portal.style} dir={dir}>
      {children}
    </div>,
    document.body,
  );
}

/** Where an anchor's element comes from: read only when the layer is placed, never while rendering. */
export type ElementSource = () => HTMLElement | null | undefined;

const EMPTY = { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 };

/** A zero-width anchor on the sidebar's free edge, level with the element: things open just past the glass. */
export function edgeAnchor(shell: ElementSource, el: ElementSource, edge: "left" | "right"): VirtualElement {
  return {
    get contextElement() {
      return el() ?? undefined;
    },
    getBoundingClientRect() {
      const s = shell();
      const node = el();
      if (!s || !node) return EMPTY;
      const sr = s.getBoundingClientRect();
      const r = node.getBoundingClientRect();
      const x = edge === "right" ? sr.right : sr.left;
      return { x, y: r.top, top: r.top, bottom: r.bottom, left: x, right: x, width: 0, height: r.height };
    },
  };
}

/** The element itself, read lazily. */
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

/** Desktop: just past the glass on the free edge. Drawer (phones): under the trigger, kept on screen. */
export function anchorFor(
  ctx: { mode: "frame" | "drawer"; edge: "left" | "right"; getShell: ElementSource },
  el: ElementSource,
  align?: "start" | "end",
): { anchor: VirtualElement; placement: Placement; offset: number } {
  if (ctx.mode === "drawer") return { anchor: elementAnchor(el), placement: "bottom", offset: 8 };
  return { anchor: edgeAnchor(ctx.getShell, el, ctx.edge), placement: sidePlacement(ctx.edge, align), offset: 14 };
}

export function sidePlacement(edge: "left" | "right", align?: "start" | "end"): Placement {
  return (align ? `${edge}-${align}` : edge) as Placement;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type FloatingProps = {
  anchor: VirtualElement | null;
  placement: Placement;
  offset?: number;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
  /** Motion for the glass itself (opacity and transform on the same element as its blur, never on a parent). */
  enter?: "slide" | "drop";
  /** A callback ref for the positioned wrapper. */
  boxRef?: (node: HTMLDivElement | null) => void;
  wrapperProps?: React.HTMLAttributes<HTMLDivElement> & { [key: `data-${string}`]: string | undefined };
};

function FloatingBox({ anchor, placement, offset = 12, className, style, children, enter = "slide", boxRef, wrapperProps }: FloatingProps) {
  const { refs, floatingStyles, placement: finalPlacement } = useFloating({
    placement,
    strategy: "fixed",
    elements: { reference: anchor },
    middleware: [offsetMw(offset), flip({ padding: 12 }), shift({ padding: 12 })],
    whileElementsMounted: autoUpdate,
  });
  const setFloating = refs.setFloating;
  const setRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      setFloating(node);
      boxRef?.(node);
    },
    [setFloating, boxRef],
  );
  const side = finalPlacement.split("-")[0];
  const dx = side === "right" ? -8 : side === "left" ? 8 : 0;
  const dy = side === "bottom" ? -6 : side === "top" ? 6 : 0;
  const origin =
    side === "right" ? "left center" : side === "left" ? "right center" : side === "bottom" ? "top center" : "bottom center";
  return (
    <div ref={setRef} style={{ ...floatingStyles, zIndex: 80 }} {...wrapperProps}>
      <motion.div
        className={className}
        style={{ ...style, transformOrigin: origin }}
        initial={enter === "slide" ? { opacity: 0, x: dx, y: dy, scale: 0.98 } : { opacity: 0, y: dy || -6, scale: 0.98 }}
        animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
        exit={{ opacity: 0, x: dx * 0.5, y: dy * 0.5, scale: 0.985, transition: { duration: 0.12, ease: [0.4, 0, 1, 1] } }}
        transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.8 }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/** A floating layer with no behaviour: tooltips and flyouts. */
export function Floating(props: FloatingProps & { open: boolean }) {
  const { open, ...rest } = props;
  return (
    <VelvetPortal>
      <AnimatePresence>{open && rest.anchor ? <FloatingBox {...rest} /> : null}</AnimatePresence>
    </VelvetPortal>
  );
}

type PopoverProps = Omit<FloatingProps, "children" | "boxRef"> & {
  open: boolean;
  onClose: (reason: "escape" | "outside") => void;
  /** Elements whose clicks don't count as "outside" (the trigger). */
  ignore?: React.RefObject<HTMLElement | null>[];
  /** Dialog semantics: focus moves in, Tab stays inside, focus returns to `returnFocus` on close. */
  dialog?: boolean;
  label?: string;
  labelledBy?: string;
  initialFocus?: React.RefObject<HTMLElement | null>;
  returnFocus?: React.RefObject<HTMLElement | null>;
  id?: string;
  children: React.ReactNode;
};

function PopoverInner({ onClose, ignore, dialog, label, labelledBy, initialFocus, returnFocus, id, children, ...floating }: Omit<PopoverProps, "open">) {
  const boxRef = React.useRef<HTMLDivElement | null>(null);
  const setBox = React.useCallback((node: HTMLDivElement | null) => {
    boxRef.current = node;
  }, []);
  const onCloseRef = useLatest(onClose);
  const ignoreRef = useLatest(ignore);

  React.useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (boxRef.current?.contains(t)) return;
      if (ignoreRef.current?.some((r) => r.current?.contains(t))) return;
      onCloseRef.current("outside");
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current("escape");
      }
    };
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [onCloseRef, ignoreRef]);

  React.useEffect(() => {
    if (!dialog) return;
    const box = boxRef.current;
    const ret = returnFocus?.current ?? (document.activeElement as HTMLElement | null);
    const raf = requestAnimationFrame(() => {
      const target = initialFocus?.current ?? box?.querySelector<HTMLElement>(FOCUSABLE) ?? box;
      target?.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(raf);
      const active = document.activeElement;
      // Only take focus back if it was inside the popover (or got lost): never steal it from where the user went.
      if (!active || active === document.body || box?.contains(active)) ret?.focus({ preventScroll: true });
    };
  }, [dialog, initialFocus, returnFocus]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!dialog || e.key !== "Tab" || !boxRef.current) return;
    const items = [...boxRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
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

  return (
    <FloatingBox
      {...floating}
      boxRef={setBox}
      wrapperProps={{
        id,
        role: dialog ? "dialog" : label ? "region" : undefined,
        "aria-label": label,
        "aria-labelledby": labelledBy,
        onKeyDown,
        tabIndex: dialog ? -1 : undefined,
      }}
    >
      {children}
    </FloatingBox>
  );
}

export function Popover({ open, ...rest }: PopoverProps) {
  return (
    <VelvetPortal>
      <AnimatePresence>{open && rest.anchor ? <PopoverInner {...rest} /> : null}</AnimatePresence>
    </VelvetPortal>
  );
}
