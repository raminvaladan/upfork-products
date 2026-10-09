"use client";

import { useLayoutEffect } from "react";

/** Locks page scrolling while `active`, padding the body by the scrollbar's width so nothing shifts. */
export function useScrollLock(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    const html = document.documentElement;
    const body = document.body;
    const gap = window.innerWidth - html.clientWidth;
    const before = { overflow: html.style.overflow, padding: body.style.paddingRight };
    html.style.overflow = "hidden";
    // A classic scrollbar is 0–20 px wide; anything else is a measuring quirk, not a gutter to fill.
    if (gap > 0 && gap < 40) body.style.paddingRight = `${(parseFloat(getComputedStyle(body).paddingRight) || 0) + gap}px`;
    return () => {
      html.style.overflow = before.overflow;
      body.style.paddingRight = before.padding;
    };
  }, [active]);
}
