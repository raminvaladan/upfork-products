"use client";

import { useMotionValue, useSpring } from "motion/react";
import { useEffect, type RefObject } from "react";

/**
 * A button whose icon leans towards the pointer: up to `strength` px when the pointer is within `radius` px of
 * the button's centre. The listener sits on `area` (the controls row), so the pull starts before the pointer
 * reaches the button. Returns spring-smoothed x/y for the icon.
 */
export function useMagnetic(
  button: RefObject<HTMLElement | null>,
  area: RefObject<HTMLElement | null>,
  { radius = 60, strength = 3, enabled = true } = {},
) {
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const x = useSpring(tx, { stiffness: 300, damping: 20, mass: 0.6 });
  const y = useSpring(ty, { stiffness: 300, damping: 20, mass: 0.6 });

  useEffect(() => {
    const zone = area.current;
    if (!zone || !enabled) return;
    const move = (e: PointerEvent) => {
      const el = button.current;
      if (!el || e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const dist = Math.hypot(dx, dy);
      if (dist > radius || dist === 0) {
        tx.set(0);
        ty.set(0);
        return;
      }
      const pull = strength * (1 - dist / radius) ** 0.5;
      tx.set((dx / dist) * pull);
      ty.set((dy / dist) * pull);
    };
    const leave = () => {
      tx.set(0);
      ty.set(0);
    };
    zone.addEventListener("pointermove", move);
    zone.addEventListener("pointerleave", leave);
    return () => {
      zone.removeEventListener("pointermove", move);
      zone.removeEventListener("pointerleave", leave);
    };
  }, [area, button, radius, strength, enabled, tx, ty]);

  return { x, y };
}
