"use client";

import { ChevronLeft, Pin } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { useVelvet } from "./context";

/**
 * The round control on the panel's free edge, half outside the glass. Its "Collapse" pill shows on hover and
 * focus (and once, briefly, on first visit), with the `[` hotkey beside it.
 */
export function EdgeToggle({
  collapsed,
  peeking,
  hint,
  controls,
  onToggle,
  onPin,
  unread,
}: {
  collapsed: boolean;
  peeking: boolean;
  hint: boolean;
  controls: string;
  onToggle: () => void;
  onPin: () => void;
  unread: number;
}) {
  const { labels, edge, reduced } = useVelvet();
  const [hover, setHover] = React.useState(false);
  const [focus, setFocus] = React.useState(false);
  const show = hover || focus || hint;
  // The chevron points the way the panel will move: toward the page edge to collapse, away from it to expand.
  const towardEdge = edge === "right" ? 0 : 180;
  const rotate = collapsed && !peeking ? towardEdge + 180 : towardEdge;
  const label = peeking ? labels.keepOpen : collapsed ? labels.expand : labels.collapse;
  const aria = peeking
    ? labels.keepOpen
    : collapsed
      ? unread > 0
        ? `${labels.expandSidebar}, ${labels.notifications.toLowerCase()}: ${labels.unread(unread)}`
        : labels.expandSidebar
      : labels.collapseSidebar;

  return (
    <div className="vs-toggle-wrap" data-edge={edge}>
      <motion.button
        type="button"
        className="vs-toggle"
        aria-label={aria}
        aria-expanded={!collapsed || peeking}
        aria-controls={controls}
        aria-keyshortcuts="["
        onClick={peeking ? onPin : onToggle}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        onFocus={(e) => {
          try {
            setFocus(e.currentTarget.matches(":focus-visible"));
          } catch {
            setFocus(true);
          }
        }}
        onBlur={() => setFocus(false)}
        whileHover={reduced ? undefined : { scale: 1.06 }}
        whileTap={reduced ? undefined : { scale: 0.94 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {peeking ? (
            <motion.span
              key="pin"
              className="vs-toggle__glyph"
              initial={{ opacity: 0, scale: 0.6, rotate: -30 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.6 }}
            >
              <Pin strokeWidth={2.4} aria-hidden="true" />
            </motion.span>
          ) : (
            <motion.span
              key="chev"
              className="vs-toggle__glyph"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1, rotate }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            >
              <ChevronLeft strokeWidth={2.8} aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
        {collapsed && !peeking && unread > 0 ? <span className="vs-toggle__dot" aria-hidden="true" /> : null}
      </motion.button>
      <AnimatePresence>
        {show ? (
          <motion.span
            className="vs-toggle-pill"
            aria-hidden="true"
            initial={{ opacity: 0, x: edge === "right" ? -6 : 6, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: edge === "right" ? -4 : 4, transition: { duration: 0.14 } }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
          >
            <span>{label}</span>
            {!peeking ? <kbd className="vs-toggle-pill__kbd">[</kbd> : null}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
