"use client";

/**
 * The signature "add to ticket" moment: the dish cut-out lifts off its card and flies on a curve into the
 * ticket (or the phone's ticket bar), on the house spring. Nothing flies with reduced motion.
 */
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect } from "react";
import { create } from "zustand";
import { DishImage } from "@/components/media/dish-image";

type Flight = { id: number; itemId: string; from: { x: number; y: number; size: number }; to: { x: number; y: number } };

type FlyStore = { flights: Flight[]; launch: (itemId: string, from: DOMRect) => void; land: (id: number) => void };

let seq = 0;

/** The visible landing spot: the ticket panel on wide screens, the ticket bar on phones. */
function target(): { x: number; y: number } | null {
  for (const el of document.querySelectorAll<HTMLElement>("[data-fly-target]")) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 56) };
  }
  return null;
}

export const useFly = create<FlyStore>((set) => ({
  flights: [],
  launch: (itemId, rect) => {
    const to = target();
    if (!to || rect.width === 0) return;
    const size = Math.min(120, Math.max(64, rect.width));
    const flight: Flight = { id: ++seq, itemId, from: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, size }, to };
    set((s) => ({ flights: [...s.flights.slice(-3), flight] }));
  },
  land: (id) => set((s) => ({ flights: s.flights.filter((f) => f.id !== id) })),
}));

export function FlyLayer() {
  const flights = useFly((s) => s.flights);
  return (
    <div className="pointer-events-none fixed inset-0 z-[70]" aria-hidden>
      {flights.map((f) => (
        <Flyer key={f.id} flight={f} />
      ))}
    </div>
  );
}

function Flyer({ flight }: { flight: Flight }) {
  const land = useFly((s) => s.land);
  const p = useMotionValue(0);
  const { from, to } = flight;
  // A quadratic curve whose control point sits above the higher end: the dish arcs, it doesn't slide.
  const cx = (from.x + to.x) / 2;
  const cy = Math.min(from.y, to.y) - Math.max(80, Math.abs(to.x - from.x) * 0.25);
  const half = from.size / 2;
  const x = useTransform(p, (t) => (1 - t) ** 2 * from.x + 2 * (1 - t) * t * cx + t ** 2 * to.x - half);
  const y = useTransform(p, (t) => (1 - t) ** 2 * from.y + 2 * (1 - t) * t * cy + t ** 2 * to.y - half);
  const scale = useTransform(p, [0, 0.15, 1], [1, 1.08, 0.3]);
  const rotate = useTransform(p, [0, 1], [0, -14]);
  const opacity = useTransform(p, [0, 0.8, 1], [1, 1, 0]);
  useEffect(() => {
    const c = animate(p, 1, { type: "spring", stiffness: 380, damping: 30, restDelta: 0.002, onComplete: () => land(flight.id) });
    const safety = window.setTimeout(() => land(flight.id), 900);
    return () => {
      c.stop();
      window.clearTimeout(safety);
    };
  }, [p, land, flight.id]);
  return (
    // Physical coordinates (from getBoundingClientRect), so the physical `left` is right here, in RTL too.
    <motion.div className="absolute drop-shadow-xl" style={{ x, y, scale, rotate, opacity, width: from.size, height: from.size, left: 0, top: 0 }}>
      <DishImage itemId={flight.itemId} size={from.size} plate={false} />
    </motion.div>
  );
}
