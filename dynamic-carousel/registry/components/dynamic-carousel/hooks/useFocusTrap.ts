"use client";

import { useEffect, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps Tab and Shift+Tab inside `ref` while `active`, focuses `initial` (or the first focusable element) when it
 * starts, and hands focus to `restore()` when it ends.
 */
export function useFocusTrap(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  options: { initial?: RefObject<HTMLElement | null>; restore?: () => HTMLElement | null | undefined },
) {
  const { initial, restore } = options;
  useEffect(() => {
    const box = ref.current;
    if (!active || !box) return;
    const first = initial?.current ?? box.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!items.length) return e.preventDefault();
      const head = items[0];
      const tail = items[items.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === head || !box.contains(at))) {
        e.preventDefault();
        tail.focus();
      } else if (!e.shiftKey && (at === tail || !box.contains(at))) {
        e.preventDefault();
        head.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      restore?.()?.focus({ preventScroll: true });
    };
    // `initial` and `restore` are read when the trap starts and ends; changing them mid-way changes nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, ref]);
}
