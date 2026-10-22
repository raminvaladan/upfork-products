"use client";

import { motion, type MotionStyle, type MotionValue } from "motion/react";
import * as React from "react";
import type { Sheen } from "./hooks/use-sheen";

type SlabProps = {
  className: string;
  sheen?: Sheen;
  /** The panel's unfurl: one clip for the glass and the face, so the blur and the content open together. */
  clip?: MotionValue<string>;
  glassOpacity?: MotionValue<number>;
  shadowOpacity?: MotionValue<number>;
  style?: MotionStyle;
  children: React.ReactNode;
  /** Rendered beside the face, outside its clip: things that straddle the edge (the indicator). */
  after?: React.ReactNode;
  ref?: React.Ref<HTMLDivElement>;
} & Omit<React.HTMLAttributes<HTMLDivElement>, "style" | "className" | "children" | "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd">;

/**
 * One slab of glass, bottom to top: its shadow (a separate layer, so no clip ever cuts it), the glass (the only
 * backdrop blur, carrying veil, tint and body as its own backgrounds), then the face: grain, the pointer sheen, the
 * specular top line, a 1.5 px gradient border drawn as an SVG stroke (never thins at the corners), and the content.
 */
export function Slab({ className, sheen, clip, glassOpacity, shadowOpacity, style, children, after, ref, ...rest }: SlabProps) {
  const raw = React.useId();
  const id = `duet-border-${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <motion.div ref={ref} className={`duet-slab ${className}`} style={style} {...rest}>
      <motion.div className="duet-shadow" aria-hidden="true" style={{ opacity: shadowOpacity }} />
      <motion.div className="duet-glass" aria-hidden="true" style={{ clipPath: clip, opacity: glassOpacity }} />
      <motion.div className="duet-face" style={{ clipPath: clip }}>
        <div className="duet-grain" aria-hidden="true" />
        {sheen ? (
          <div className="duet-sheen" aria-hidden="true">
            <motion.div
              className="duet-sheen-spot"
              style={{ "--duet-mx": sheen.mx, "--duet-my": sheen.my, opacity: sheen.opacity } as MotionStyle}
            />
          </div>
        ) : null}
        <motion.svg className="duet-border" aria-hidden="true" focusable="false" style={{ opacity: glassOpacity }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" style={{ stopColor: "var(--duet-border-hi)" }} />
              <stop offset="0.45" style={{ stopColor: "color-mix(in oklab, var(--duet-border-hi) 40%, var(--duet-border-lo))" }} />
              <stop offset="1" style={{ stopColor: "var(--duet-border-lo)" }} />
            </linearGradient>
          </defs>
          <rect stroke={`url(#${id})`} />
        </motion.svg>
        {children}
      </motion.div>
      {after}
    </motion.div>
  );
}

/** The divider line, brightest in the middle. */
export function Divider({ className }: { className?: string }) {
  return <div className={className ? `duet-divider ${className}` : "duet-divider"} aria-hidden="true" />;
}
