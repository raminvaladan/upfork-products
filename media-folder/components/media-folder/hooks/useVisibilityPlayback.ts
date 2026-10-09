"use client";

import { useEffect, type RefObject } from "react";
import type { WindowManager } from "../engine/windowManager";
import { useDesktop, type WinGeo } from "../context";

/** A window's box on the stage as it looks now (scale about its centre, tilt ignored). */
export function visualBox(g: WinGeo) {
  const s = g.scale.get();
  const cx = g.x.get() + g.w / 2;
  const cy = g.y.get() + g.h / 2;
  return { x: cx - (g.w * s) / 2, y: cy - (g.h * s) / 2, w: g.w * s, h: g.h * s };
}

export type VideoArbiter = ReturnType<typeof createVideoArbiter>;

/**
 * Decides which videos play. A video plays only while it is on screen (one IntersectionObserver per desktop), its
 * window is open, landed and not expanded, and its centre is not under a higher window; of those, the two topmost
 * play (one while a window is being dragged) and the rest pause, so no more than two ever decode at once.
 * Re-checked on window-manager changes and whenever a window comes to rest.
 */
export function createVideoArbiter(wm: WindowManager, geo: Map<string, WinGeo>, max = 2) {
  const vids = new Map<string, { el: HTMLVideoElement; seen: boolean }>();
  const watchers = new Map<Element, (visible: boolean) => void>();
  let io: IntersectionObserver | null = null;
  let frame = 0;
  let hold = false;
  let busy = false;

  const run = () => {
    frame = 0;
    const s = wm.getState();
    const order = wm.order();
    const boxes = new Map(order.map((k) => [k, geo.get(k) ? visualBox(geo.get(k)!) : null]));
    const covered = (key: string) => {
      const b = boxes.get(key);
      if (!b) return false;
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      for (const k of order) {
        if (k === key) return false;
        const o = boxes.get(k);
        if (o && cx > o.x && cx < o.x + o.w && cy > o.y && cy < o.y + o.h) return true;
      }
      return false;
    };
    // Windows still flying in wait: decoding starts once they land (they schedule another check then).
    const eligible = order.filter((k) => {
      const v = vids.get(k);
      return v && v.seen && !hold && !s.expanded && geo.get(k)?.el?.dataset.moving === undefined && !covered(k);
    });
    // While a window is dragged, one video keeps playing: two at once halve the frame rate on many laptop GPUs.
    const playing = new Set(eligible.slice(0, busy ? 1 : max));
    for (const [k, v] of vids) {
      if (playing.has(k)) {
        if (v.el.paused) v.el.play()?.catch(() => {});
      } else if (!v.el.paused) v.el.pause();
    }
  };

  const api = {
    schedule() {
      if (!frame && typeof requestAnimationFrame !== "undefined") frame = requestAnimationFrame(run);
    },
    /** A drag in progress: keep a single video playing until it ends. */
    busy(on: boolean) {
      if (busy === on) return;
      busy = on;
      api.schedule();
    },
    /** Pause everything (an expanded video is playing) or let the rules decide again. */
    hold(on: boolean) {
      hold = on;
      api.schedule();
    },
    /** The same observer, for anything else that should rest off screen (the mesh wallpaper). */
    watch(el: Element, fn: (visible: boolean) => void) {
      api.observer();
      watchers.set(el, fn);
      io?.observe(el);
      return () => {
        io?.unobserve(el);
        watchers.delete(el);
      };
    },
    observer() {
      if (!io && typeof IntersectionObserver !== "undefined") {
        io = new IntersectionObserver(
          (entries) => {
            for (const e of entries) {
              const w = watchers.get(e.target);
              if (w) {
                w(e.isIntersecting);
                continue;
              }
              const k = (e.target as HTMLElement).dataset.mdVideo;
              const v = k ? vids.get(k) : undefined;
              if (v) v.seen = e.isIntersecting;
            }
            api.schedule();
          },
          { threshold: 0.25 },
        );
      }
      return io;
    },
    add(key: string, el: HTMLVideoElement) {
      api.observer();
      el.dataset.mdVideo = key;
      vids.set(key, { el, seen: !io });
      io?.observe(el);
      api.schedule();
      return () => {
        io?.unobserve(el);
        el.pause();
        vids.delete(key);
      };
    },
    get: (key: string) => vids.get(key)?.el ?? null,
    dispose() {
      if (frame) cancelAnimationFrame(frame);
      io?.disconnect();
      io = null;
      for (const v of vids.values()) v.el.pause();
      vids.clear();
      watchers.clear();
    },
    unsubscribe: wm.subscribe(() => api.schedule()),
  };
  return api;
}

/** Hands a window's <video> to the desktop's arbiter for as long as it is mounted (and `enabled`). */
export function useVisibilityPlayback(key: string, ref: RefObject<HTMLVideoElement | null>, enabled = true) {
  const { videos } = useDesktop();
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    return videos.add(key, el);
  }, [key, ref, videos, enabled]);
}
