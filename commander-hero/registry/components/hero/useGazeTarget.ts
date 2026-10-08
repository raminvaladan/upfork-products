"use client";

import { useEffect, useId, useRef } from "react";
import { useOptionalGaze } from "./GazeProvider";

/** How long a tap keeps his attention on touch screens. */
const TAP_HOLD_MS = 1600;

/**
 * Makes an element something the Commander looks at while it is hovered, keyboard-focused (focus anywhere inside
 * counts) or tapped. Returns the ref to put on the element. Outside a hero it does nothing.
 */
export function useGazeTarget<T extends HTMLElement>(name?: string) {
  const ref = useRef<T | null>(null);
  const gaze = useOptionalGaze();
  const reactId = useId();
  const id = name ?? reactId;

  useEffect(() => {
    const el = ref.current;
    if (!el || !gaze) return;
    let hovered = false;
    let focused = false;
    let tapTimer = 0;
    const update = () => {
      if (hovered || focused) gaze.setTarget(id, el);
      else gaze.clearTarget(id);
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      hovered = true;
      update();
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      hovered = false;
      update();
    };
    // Keyboard focus (and typing in a field) holds his attention; a button that was merely clicked does not.
    const onFocusIn = (e: FocusEvent) => {
      if (!(e.target instanceof Element) || !e.target.matches(":focus-visible")) return;
      focused = true;
      update();
    };
    const onFocusOut = (e: FocusEvent) => {
      if (e.relatedTarget instanceof Node && el.contains(e.relatedTarget)) return;
      focused = false;
      update();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      gaze.setTarget(id, el);
      window.clearTimeout(tapTimer);
      tapTimer = window.setTimeout(() => {
        if (!focused) gaze.clearTarget(id);
      }, TAP_HOLD_MS);
    };
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("focusin", onFocusIn);
    el.addEventListener("focusout", onFocusOut);
    el.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      window.clearTimeout(tapTimer);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("focusin", onFocusIn);
      el.removeEventListener("focusout", onFocusOut);
      el.removeEventListener("pointerdown", onDown);
      gaze.clearTarget(id);
    };
  }, [gaze, id]);

  return ref;
}
