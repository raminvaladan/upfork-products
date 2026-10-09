"use client";

import { useEffect } from "react";

/**
 * Locks page scrolling while `active`, without the layout shift a disappearing scrollbar would cause: the
 * scrollbar's width goes back in as padding on <html>, and is exposed as --dc-scrollbar for fixed elements.
 */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const html = document.documentElement;
    const bar = window.innerWidth - html.clientWidth;
    const prev = { overflow: html.style.overflow, paddingRight: html.style.paddingRight };
    html.style.overflow = "hidden";
    if (bar > 0) html.style.paddingRight = `${bar}px`;
    html.style.setProperty("--dc-scrollbar", `${bar}px`);
    return () => {
      html.style.overflow = prev.overflow;
      html.style.paddingRight = prev.paddingRight;
      html.style.removeProperty("--dc-scrollbar");
    };
  }, [active]);
}
