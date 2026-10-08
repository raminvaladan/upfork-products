"use client";

import { BadgeCheck } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";

const SHOW_MS = 2600;

/**
 * The confirmation after adding to the cart. The live region is always in the page, so screen readers announce
 * each message politely; the pill is what sighted visitors see.
 */
export function Toast({ toast, onDone }: { toast: { id: number; message: string } | null; onDone: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(onDone, SHOW_MS);
    return () => window.clearTimeout(t);
  }, [toast, onDone]);

  return (
    <div
      aria-live="polite"
      role="status"
      className="pointer-events-none fixed inset-x-0 top-[72px] z-[90] flex justify-center px-4 lg:top-[84px] lg:justify-end lg:px-[max(clamp(20px,3.4vw,48px),calc((100vw-1360px)/2+clamp(20px,3.4vw,48px)))]"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-3 rounded-full border border-glass-border bg-[var(--cmd-glass-strong)] py-3 pl-3.5 pr-5 text-[14.5px] font-semibold text-ink shadow-[var(--cmd-shadow)] backdrop-blur-xl"
          >
            <span className="grid size-7 place-items-center rounded-full bg-accent text-accent-ink">
              <BadgeCheck size={17} strokeWidth={2.4} aria-hidden="true" />
            </span>
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
