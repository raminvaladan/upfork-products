"use client";

// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createOrbitStore, type OrbitState, type OrbitStore, type OrbitStoreConfig } from "@/components/orbit-gallery-store";

// ── from package/src/hooks/useOrbitGallery.ts ────────────────────────────────────────────────────────────────────────

export type UseOrbitGalleryOptions = Omit<OrbitStoreConfig, "now">;

/**
 * The store's actions and motion, plus the current discrete state (which re-renders when it changes). `store` is the
 * same object for the life of the component: pass it to effects and to the scene, so they don't re-run on every change.
 */
export type OrbitGalleryController = OrbitStore & { state: OrbitState; store: OrbitStore };

/**
 * The headless OrbitGallery: all interaction state and physics, no rendering. `OrbitGallery` is built on it, and so
 * can a skin of your own: render `state` however you like, call `step(dt)` from your frame loop (or let the scene
 * do it), read `motion` there, and wire input to the actions (`useInertialDrag` does that for a DOM element).
 *
 * ```tsx
 * const gallery = useOrbitGallery({ items });
 * gallery.state.index;      // the active item
 * gallery.next();           // spring to the next card
 * gallery.motion.position;  // fractional position, read every frame
 * ```
 */
export function useOrbitGallery(options: UseOrbitGalleryOptions): OrbitGalleryController {
  const [store] = useState(() => createOrbitStore(options));
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);

  // Options apply after every render; configure() compares them (items by id, the filter by what it picks), so an
  // inline `items` array or `filter` arrow costs nothing when it hasn't really changed.
  useEffect(() => {
    store.configure(options);
  });

  useEffect(() => () => store.destroy(), [store]);

  return useMemo(() => ({ ...store, store, state }), [store, state]);
}
