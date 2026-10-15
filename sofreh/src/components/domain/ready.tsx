"use client";

import type { ReactNode } from "react";
import { useHistory, useReady } from "@/store/hooks";

/**
 * Renders `children` once the restaurant data is built in this tab (a few hundred ms after the first paint);
 * until then the page's own skeleton. Children should be components that read the store themselves.
 */
export function Ready({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  return useReady() ? children : fallback;
}

/** Same, for views that need the 120-day history (built once, in a background worker). */
export function HistoryReady({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const ready = useReady();
  const history = useHistory(true);
  return ready && history === "ready" ? children : fallback;
}
