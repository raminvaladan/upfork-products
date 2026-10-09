"use client";

import { useMotionValue, useSpring, useTransform } from "motion/react";
import type { PointerEvent } from "react";
import { useDesktop } from "../context";
import { SPRING } from "../springs";

const clamp = (v: number) => Math.max(-1, Math.min(1, v));
const { stiffness, damping } = SPRING.hinge;

/**
 * Hovering a folder with a mouse or pen: `hover` springs 0 → 1 (the lid hinges, the photos rise) and the icon
 * tilts up to 6° toward the cursor, read from the desktop's single pointer listener. Touch never hovers.
 */
export function useFolderHover(enabled: boolean) {
  const d = useDesktop();
  const target = useMotionValue(0);
  const cx = useMotionValue(0);
  const cy = useMotionValue(0);
  const hover = useSpring(target, { stiffness, damping });
  const rx = useTransform(() => target.get() * clamp((cy.get() - d.pointer.y.get()) / 70) * 6);
  const ry = useTransform(() => target.get() * clamp((d.pointer.x.get() - cx.get()) / 70) * 6);
  const tiltX = useSpring(rx, { stiffness, damping });
  const tiltY = useSpring(ry, { stiffness, damping });
  return {
    hover,
    tiltX,
    tiltY,
    onPointerEnter(e: PointerEvent<HTMLElement>) {
      if (!enabled || e.pointerType === "touch") return;
      const r = e.currentTarget.getBoundingClientRect();
      cx.set(r.left + r.width / 2);
      cy.set(r.top + 44);
      target.set(1);
    },
    onPointerLeave() {
      target.set(0);
    },
  };
}
