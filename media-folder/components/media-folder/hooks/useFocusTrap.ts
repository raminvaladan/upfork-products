"use client";

import { useEffect, type RefObject } from "react";

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps Tab inside `ref` while mounted, focuses its first control on mount and gives focus back on unmount (to
 * `restore()` when given, else to whatever had it before).
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, restore?: () => HTMLElement | null | undefined) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const before = document.activeElement as HTMLElement | null;
    const list = () => [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.closest("[inert]"));
    (list()[0] ?? root).focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const all = list();
      if (!all.length) return e.preventDefault();
      const first = all[0];
      const last = all[all.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === root)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first.focus();
      }
    };
    root.addEventListener("keydown", onKey);
    return () => {
      root.removeEventListener("keydown", onKey);
      const to = restore?.() ?? before;
      if (to?.isConnected) to.focus({ preventScroll: true });
    };
    // Mount-only: the trap lives as long as the dialog.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
