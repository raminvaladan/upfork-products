"use client";

import { AnimatePresence, motion, useAnimate } from "motion/react";
import * as React from "react";

const ROLL = { type: "spring", stiffness: 520, damping: 38, mass: 0.7 } as const;

const rollVariants = {
  enter: (dir: number) => ({ y: dir > 0 ? "105%" : "-105%", opacity: 0 }),
  center: { y: "0%", opacity: 1 },
  exit: (dir: number) => ({ y: dir > 0 ? "-105%" : "105%", opacity: 0 }),
};

export function formatCount(value: number, max = 99): string {
  return value > max ? `${max}+` : String(Math.max(0, Math.round(value)));
}

/** Digits that roll: each column keeps its place counted from the right, so only the digits that change move. */
export function RollingNumber({ value, max = 99 }: { value: number; max?: number }) {
  const text = formatCount(value, max);
  const [prev, setPrev] = React.useState(value);
  const [dir, setDir] = React.useState(1);
  if (prev !== value) {
    setPrev(value);
    setDir(value > prev ? 1 : -1);
  }
  const chars = text.split("");
  return (
    <span className="vs-roll" aria-hidden="true">
      {chars.map((c, i) => {
        const place = chars.length - 1 - i;
        return (
          <span className="vs-roll__col" key={`p${place}`}>
            <AnimatePresence initial={false} mode="popLayout" custom={dir}>
              <motion.span
                key={c}
                className="vs-roll__digit"
                custom={dir}
                variants={rollVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={ROLL}
              >
                {c}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}

function badgeWidth(text: string, size: "sm" | "md"): number {
  const unit = size === "sm" ? 6.1 : 6.8;
  const min = size === "sm" ? 16 : 18;
  return text.length <= 1 ? min : Math.round(text.length * unit + (size === "sm" ? 8 : 10));
}

/**
 * A red count that pops when it goes up and rolls its digits. Width follows the digits with a spring,
 * so 9 → 10 widens the pill instead of jumping.
 */
export function CountBadge({
  value,
  size = "md",
  className,
  reduced,
}: {
  value: number;
  size?: "sm" | "md";
  className?: string;
  reduced?: boolean;
}) {
  const [scope, animateEl] = useAnimate<HTMLSpanElement>();
  const prev = React.useRef(value);
  React.useEffect(() => {
    if (value > prev.current && scope.current && !reduced) {
      animateEl(scope.current, { scale: [0.6, 1.14, 1] }, { duration: 0.46, ease: [0.2, 0.9, 0.3, 1.2], times: [0, 0.55, 1] });
    }
    prev.current = value;
  }, [value, reduced, animateEl, scope]);
  const text = formatCount(value);
  return (
    <motion.span
      ref={scope}
      className={["vs-badge", size === "sm" ? "vs-badge--sm" : "", className].filter(Boolean).join(" ")}
      initial={false}
      animate={{ width: badgeWidth(text, size) }}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      aria-hidden="true"
    >
      <RollingNumber value={value} />
    </motion.span>
  );
}
