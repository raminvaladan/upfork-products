"use client";

import { motion } from "motion/react";
import { useMemo } from "react";

const tones = ["var(--primary)", "var(--chart-1)", "color-mix(in oklch, var(--primary) 60%, white)", "var(--primary-edge)"];

/** A light fall of saffron flakes (threads and petals) over the success screen. Not rendered with reduced motion. */
export function Confetti({ count = 34 }: { count?: number }) {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        // Deterministic spread (no Math.random in render): a golden-ratio walk across the width.
        const x = ((i * 0.618034) % 1) * 100;
        const thread = i % 3 === 0;
        return { id: i, x, delay: (i % 9) * 0.06, dur: 1.6 + ((i * 7) % 10) / 10, drift: ((i % 5) - 2) * 18, spin: (i % 2 ? 1 : -1) * (180 + (i % 4) * 90), w: thread ? 3 : 8, h: thread ? 14 : 8, tone: tones[i % tones.length], radius: thread ? 2 : "40% 60% 50% 50%" };
      }),
    [count],
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {flakes.map((f) => (
        <motion.span
          key={f.id}
          className="absolute top-0"
          style={{ left: `${f.x}%`, width: f.w, height: f.h, background: f.tone, borderRadius: f.radius }}
          initial={{ y: -30, x: 0, rotate: 0, opacity: 0 }}
          animate={{ y: "70vh", x: f.drift, rotate: f.spin, opacity: [0, 1, 1, 0] }}
          transition={{ duration: f.dur, delay: f.delay, ease: [0.2, 0.6, 0.4, 1] }}
        />
      ))}
    </div>
  );
}
