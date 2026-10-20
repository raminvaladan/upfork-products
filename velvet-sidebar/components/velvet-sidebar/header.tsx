"use client";

import { Bell } from "lucide-react";
import { motion, useAnimate } from "motion/react";
import * as React from "react";
import { CountBadge } from "./badge";
import { useVelvet } from "./context";

type Lights = { close?: () => void; minimize?: () => void; zoom?: () => void };

/** macOS window dots. A dot is a button only when it does something; then hovering the group shows its glyph. */
export function TrafficLights({ actions }: { actions: Lights }) {
  const { labels } = useVelvet();
  const dots: { key: keyof Lights; label: string; glyph: React.ReactNode }[] = [
    {
      key: "close",
      label: labels.windowClose,
      glyph: <path d="M3.2 3.2l4.6 4.6M7.8 3.2L3.2 7.8" />,
    },
    { key: "minimize", label: labels.windowMinimize, glyph: <path d="M2.6 5.5h5.8" /> },
    {
      key: "zoom",
      label: labels.windowZoom,
      glyph: <path d="M3.4 7.6V3.4h4.2M7.6 3.4L3.4 7.6" transform="rotate(0)" />,
    },
  ];
  return (
    <div className="vs-lights" role="group" aria-label="Window">
      {dots.map((d) => {
        const fn = actions[d.key];
        const cls = `vs-light vs-light--${d.key}`;
        const svg = (
          <svg viewBox="0 0 11 11" className="vs-light__glyph" aria-hidden="true">
            {d.glyph}
          </svg>
        );
        return fn ? (
          <button key={d.key} type="button" className={cls} aria-label={d.label} onClick={fn}>
            {svg}
          </button>
        ) : (
          <span key={d.key} className={`${cls} vs-light--still`} aria-hidden="true" />
        );
      })}
    </div>
  );
}

/**
 * The title folds into its first letter: the letter stays put and grows, the rest fades out behind a mask.
 * Offsets are measured, so any wordmark lands centred on the rail.
 */
export function Wordmark({ name, monogram, logo }: { name: string; monogram?: string; logo?: React.ReactNode }) {
  const { collapsed, dir } = useVelvet();
  const letterRef = React.useRef<HTMLSpanElement | null>(null);
  const [shift, setShift] = React.useState(0);
  const mono = monogram ?? name.charAt(0);
  // "Kinora" with monogram "K" splits into K + inora; a monogram that isn't the first letter swaps in instead.
  const splits = name.toLowerCase().startsWith(mono.toLowerCase());
  const first = splits ? name.slice(0, mono.length) : mono;
  const rest = splits ? name.slice(mono.length) : name;

  React.useLayoutEffect(() => {
    const el = letterRef.current;
    if (!el) return;
    // The rail is 84px wide with its centre at 42px; the wordmark starts at 20px.
    const w = el.offsetWidth;
    const centre = 42 - 20 - w / 2;
    setShift(dir === "rtl" ? -centre : centre);
  }, [name, monogram, dir]);

  if (logo) {
    return (
      <motion.span className="vs-wordmark vs-wordmark--logo" initial={false} animate={{ opacity: collapsed ? 0 : 1 }}>
        {logo}
      </motion.span>
    );
  }

  return (
    <span className="vs-wordmark" aria-label={name} role="img">
      <motion.span
        ref={letterRef}
        className={splits ? "vs-wordmark__first" : "vs-wordmark__first vs-wordmark__first--swap"}
        aria-hidden="true"
        initial={false}
        animate={{
          x: collapsed ? shift : 0,
          scale: collapsed ? 1.12 : 1,
          opacity: splits || collapsed ? 1 : 0,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 32, opacity: { duration: 0.2, delay: collapsed ? 0.1 : 0 } }}
      >
        {first}
      </motion.span>
      {rest ? (
        <motion.span
          className="vs-wordmark__rest"
          aria-hidden="true"
          initial={false}
          animate={{ opacity: collapsed ? 0 : 1, x: collapsed ? (dir === "rtl" ? -8 : 8) : 0 }}
          transition={collapsed ? { duration: 0.12 } : { duration: 0.26, delay: 0.16 }}
        >
          {rest}
        </motion.span>
      ) : null}
    </span>
  );
}

/** The bell swings when the count goes up; its badge pops and rolls. */
export const BellButton = React.forwardRef<
  HTMLButtonElement,
  { count: number; expanded: boolean; onClick: () => void; controls?: string }
>(function BellButton({ count, expanded, onClick, controls }, ref) {
  const { labels, collapsed, reduced } = useVelvet();
  const [scope, animateEl] = useAnimate<HTMLSpanElement>();
  const prev = React.useRef(count);
  React.useEffect(() => {
    if (count > prev.current && scope.current && !reduced) {
      animateEl(
        scope.current,
        { rotate: [0, 14, -11, 8, -5, 2, 0] },
        { duration: 0.62, ease: "easeOut", times: [0, 0.15, 0.32, 0.5, 0.68, 0.84, 1] },
      );
    }
    prev.current = count;
  }, [count, reduced, animateEl, scope]);

  return (
    <motion.button
      ref={ref}
      type="button"
      className="vs-bell"
      aria-label={count > 0 ? `${labels.notifications}, ${labels.unread(count)}` : labels.notifications}
      aria-haspopup="dialog"
      aria-expanded={expanded}
      aria-controls={expanded ? controls : undefined}
      onClick={onClick}
      tabIndex={collapsed ? -1 : 0}
      initial={false}
      animate={{ opacity: collapsed ? 0 : 1, scale: collapsed ? 0.8 : 1 }}
      transition={collapsed ? { duration: 0.12 } : { duration: 0.24, delay: 0.18 }}
      style={{ pointerEvents: collapsed ? "none" : undefined }}
    >
      <span ref={scope} className="vs-bell__glyph">
        <Bell strokeWidth={2} fill="currentColor" aria-hidden="true" />
      </span>
      {count > 0 ? <CountBadge value={count} size="sm" className="vs-bell__badge" reduced={reduced} /> : null}
    </motion.button>
  );
});
