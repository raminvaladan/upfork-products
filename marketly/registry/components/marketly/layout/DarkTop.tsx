"use client";

import { useEffect } from "react";

/**
 * Marks the document as starting dark (the hero, a sub-page's black band), so the area above the page when the
 * browser overscrolls is black too. Renders nothing.
 */
export function DarkTop() {
  useEffect(() => {
    document.documentElement.setAttribute("data-dark-top", "");
    return () => document.documentElement.removeAttribute("data-dark-top");
  }, []);
  return null;
}
