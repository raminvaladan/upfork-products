"use client";

import * as React from "react";
import { useLatest } from "./use-controllable";

/** True while the user is typing somewhere a hotkey must not fire. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") {
    const type = (target as HTMLInputElement).type;
    return !["button", "checkbox", "radio", "range", "submit", "reset", "color", "file"].includes(type);
  }
  return false;
}

export type HotkeyHandlers = {
  /** Ctrl/⌘+B */
  toggle?: () => void;
  /** "/" and Ctrl/⌘+K */
  search?: () => void;
};

/** Ctrl/⌘+B toggles the menu; "/" and Ctrl/⌘+K go to search. Nothing fires while typing in a field. */
export function useHotkeys(handlers: HotkeyHandlers, enabled = true) {
  const ref = useLatest(handlers);
  React.useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || isTypingTarget(e.target)) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && !e.altKey && !e.shiftKey && key === "b" && ref.current.toggle) {
        e.preventDefault();
        ref.current.toggle();
      } else if (ref.current.search && ((mod && !e.altKey && key === "k") || (!mod && !e.altKey && e.key === "/"))) {
        e.preventDefault();
        ref.current.search();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, ref]);
}
