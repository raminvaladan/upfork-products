"use client";

import { useEffect } from "react";
import { useUi } from "@/store/ui";

/** Mirrors the customizer's choices onto <html> data attributes (the boot script did it before paint). */
export function LookSync() {
  const { preset, radius, density, font, motion, sidebarStyle, width } = useUi();
  useEffect(() => {
    const h = document.documentElement;
    const set = (k: string, v: string | null) => (v === null ? delete h.dataset[k] : (h.dataset[k] = v));
    set("preset", preset === "saffron" ? null : preset);
    set("radius", radius === "14" ? null : radius);
    set("density", density);
    set("uiFont", font === "geist" ? null : font);
    set("motion", motion === "reduced" ? "reduced" : null);
    set("sidebar", sidebarStyle);
    set("width", width);
  }, [preset, radius, density, font, motion, sidebarStyle, width]);
  return null;
}
