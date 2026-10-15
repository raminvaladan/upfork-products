"use client";

import { useEffect } from "react";
import { bootData } from "@/store/db";

/** Builds the sample restaurant once per tab, right after the first paint (the skeletons show meanwhile). */
export function DataBoot() {
  useEffect(() => {
    const id = window.setTimeout(bootData, 0);
    return () => window.clearTimeout(id);
  }, []);
  return null;
}
