"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { useDuet } from "./context";
import { Close, Expand, Minus } from "./marks";

/** Window dots in macOS order. On the panel they are real buttons: close, minimise (a fold with a squash), pin. */
export function Dots({ interactive = false }: { interactive?: boolean }) {
  const ctx = useDuet();
  if (!interactive) {
    return (
      <div className="duet-dots" aria-hidden="true">
        <span className="duet-dot" data-c="red" />
        <span className="duet-dot" data-c="yellow" />
        <span className="duet-dot" data-c="green" />
      </div>
    );
  }
  const { labels } = ctx;
  return (
    <div className="duet-dots">
      <button type="button" className="duet-dot" data-c="red" aria-label={labels.closeDot} onClick={() => ctx.setOpen(false, { focus: "logo" })}>
        <Close />
      </button>
      <button
        type="button"
        className="duet-dot"
        data-c="yellow"
        aria-label={labels.minimizeDot}
        onClick={() => ctx.setOpen(false, { focus: "logo", squash: true })}
      >
        <Minus />
      </button>
      <button
        type="button"
        className="duet-dot"
        data-c="green"
        aria-label={ctx.pinned ? labels.unpinDot : labels.pinDot}
        aria-pressed={ctx.canPin ? ctx.pinned : undefined}
        aria-disabled={ctx.canPin ? undefined : true}
        onClick={() => ctx.canPin && ctx.setPinned(!ctx.pinned)}
      >
        <Expand />
      </button>
    </div>
  );
}

/** A round photo with an initials fallback. Changing `src` wipes the new face in with a circle. */
export function Avatar({ src, name, className, eager }: { src: string; name: string; className?: string; eager?: boolean }) {
  const ctx = useDuet();
  const [failed, setFailed] = React.useState<string | null>(null);
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span className={className ? `duet-avatar ${className}` : "duet-avatar"}>
      <AnimatePresence initial={false}>
        <motion.span
          key={src}
          style={{ position: "absolute", inset: 0 }}
          initial={ctx.reduced ? { opacity: 0, zIndex: 1 } : { clipPath: "circle(0% at 50% 50%)", zIndex: 1 }}
          animate={ctx.reduced ? { opacity: 1, zIndex: 1 } : { clipPath: "circle(75% at 50% 50%)", zIndex: 1 }}
          exit={{ zIndex: 0, transition: { duration: 0.5 } }}
          transition={ctx.reduced ? { duration: 0.12 } : { duration: 0.5, ease: [0.3, 0.7, 0.2, 1] }}
        >
          {failed === src ? (
            <span className="duet-avatar-initials">{initials}</span>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" width={96} height={96} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(src)} />
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Text that rolls up when it changes (the account name on a switch). */
export function Roll({ text }: { text: string }) {
  const { reduced } = useDuet();
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        key={text}
        initial={reduced ? { opacity: 0 } : { y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={reduced ? { opacity: 0 } : { y: "-100%", opacity: 0 }}
        transition={reduced ? { duration: 0.12 } : { type: "spring", stiffness: 420, damping: 34 }}
      >
        {text}
      </motion.span>
    </AnimatePresence>
  );
}

/** A count that rolls its digits (99+ above 99). */
export function Badge({ count, className = "duet-badge" }: { count: number; className?: string }) {
  const { reduced } = useDuet();
  const text = count > 99 ? "99+" : String(count);
  // The previous count, kept in state (adjusted during render): it decides which way the digits roll.
  const [prev, setPrev] = React.useState(count);
  const [up, setUp] = React.useState(true);
  if (count !== prev) {
    setPrev(count);
    setUp(count >= prev);
  }
  return (
    <span className={className} aria-hidden="true">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={text}
          className="duet-badge-roll"
          initial={reduced ? { opacity: 0 } : { y: up ? 10 : -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { y: up ? -10 : 10, opacity: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 34 }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Loads images ahead of need (the panel's avatars on logo hover intent). */
const preloaded = new Set<string>();
export function preloadImages(srcs: (string | undefined)[]) {
  for (const src of srcs) {
    if (!src || preloaded.has(src)) continue;
    preloaded.add(src);
    const img = new Image();
    img.decoding = "async";
    img.src = src;
  }
}

/** Warms the lazily loaded parts (the panel, account popover, sign-out confirm) on hover intent, so they open at once. */
export function preloadLayers() {
  void import("./panel");
  void import("./popovers/account-popover");
  void import("./popovers/logout-confirm");
}
