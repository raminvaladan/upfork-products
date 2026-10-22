"use client";

import * as React from "react";
import { useLatest } from "./use-controllable";

const ITEM = "[data-roving]";

function items(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(ITEM)].filter(
    (el) => el.getAttribute("aria-disabled") !== "true" && !el.closest("[hidden], [inert], [aria-hidden='true']"),
  );
}

/** Makes `el` the container's one tab stop. */
export function makeTabStop(container: HTMLElement | null, el: HTMLElement) {
  if (!container) return;
  for (const item of container.querySelectorAll<HTMLElement>(ITEM)) item.tabIndex = item === el ? 0 : -1;
}

export type RovingOptions = {
  orientation?: "vertical" | "horizontal";
  /** Arrow across the orientation, toward the reading-direction end ("→" in LTR). Return true if handled. */
  onForward?: (el: HTMLElement) => boolean | void;
  /** Arrow across the orientation, toward the start ("←" in LTR). Return true if handled. */
  onBackward?: (el: HTMLElement) => boolean | void;
  dir?: "ltr" | "rtl";
};

/**
 * One tab stop, arrows inside: ↑/↓ (or ←/→ when horizontal), Home and End move focus between the container's
 * `[data-roving]` items. Returns the keydown and focus handlers for the container.
 */
export function useRovingFocus(container: () => HTMLElement | null, options: RovingOptions = {}) {
  const opts = useLatest(options);

  const onKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      const box = container();
      if (!box || e.altKey || e.ctrlKey || e.metaKey) return;
      const list = items(box);
      const current = (e.target as HTMLElement).closest<HTMLElement>(ITEM);
      if (!current || !box.contains(current)) return;
      const index = list.indexOf(current);
      const { orientation = "vertical", onForward, onBackward, dir = "ltr" } = opts.current;
      const next = orientation === "vertical" ? "ArrowDown" : dir === "rtl" ? "ArrowLeft" : "ArrowRight";
      const prev = orientation === "vertical" ? "ArrowUp" : dir === "rtl" ? "ArrowRight" : "ArrowLeft";
      const forward = orientation === "vertical" ? (dir === "rtl" ? "ArrowLeft" : "ArrowRight") : null;
      const backward = orientation === "vertical" ? (dir === "rtl" ? "ArrowRight" : "ArrowLeft") : null;

      let target: HTMLElement | undefined;
      if (e.key === next) target = list[Math.min(list.length - 1, index + 1)];
      else if (e.key === prev) target = list[Math.max(0, index - 1)];
      else if (e.key === "Home") target = list[0];
      else if (e.key === "End") target = list[list.length - 1];
      else if (e.key === forward && onForward) {
        if (onForward(current)) e.preventDefault();
        return;
      } else if (e.key === backward && onBackward) {
        if (onBackward(current)) e.preventDefault();
        return;
      } else return;

      e.preventDefault();
      if (target && target !== current) {
        makeTabStop(box, target);
        target.focus();
        target.scrollIntoView?.({ block: "nearest" });
      }
    },
    [container, opts],
  );

  const onFocus = React.useCallback(
    (e: React.FocusEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>(ITEM);
      if (el && el.tabIndex !== 0) makeTabStop(container(), el);
    },
    [container],
  );

  return { onKeyDown, onFocus };
}

/** Focuses the item with `data-duet-id={id}` (or the first) inside a container and makes it the tab stop. */
export function focusItem(container: HTMLElement | null, id?: string | null) {
  if (!container) return false;
  const list = items(container);
  const target = (id ? list.find((el) => el.dataset.duetId === id) : undefined) ?? list[0];
  if (!target) return false;
  makeTabStop(container, target);
  target.focus({ preventScroll: false });
  return true;
}
