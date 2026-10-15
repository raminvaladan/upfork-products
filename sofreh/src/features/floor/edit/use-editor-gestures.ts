"use client";

/**
 * Pointer gestures on the editor canvas: select (Shift/⌘ toggles), drag to move (8-unit grid + smart
 * alignment guides; Alt moves freely), resize from 8 handles in the item's own rotated frame, rotate in 15°
 * steps, marquee-select on empty floor, and click-to-draw a zone outline. Middle button, Space+drag or a
 * finger on empty floor pans (handled by the pan/zoom hook).
 */
import { useEffect, useRef, useState, type PointerEvent as RPE } from "react";
import type { Point } from "@/mock/types";
import { aabb, alignGuides, intersects, rotate, snap, type Box, type Rect } from "../geometry";
import type { PanZoom } from "../map/use-pan-zoom";
import { itemDraft, itemOf, useEditor, type Key } from "./editor-store";

type Handle = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";
type Gesture =
  | { kind: "move"; start: Point; orig: Map<Key, Point>; box: Rect; others: Rect[]; moved: boolean }
  | { kind: "resize"; key: Key; handle: Handle; start: Point; orig: Box; lock: boolean }
  | { kind: "rotate"; key: Key; center: Point }
  | { kind: "marquee"; start: Point; base: Key[] };

const H: Record<Handle, [number, number]> = { n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0], nw: [-1, -1] };

export function allKeys(l: NonNullable<ReturnType<typeof useEditor.getState>["layout"]>): Key[] {
  return [...Object.keys(l.tables).map((id) => `t:${id}` as Key), ...Object.keys(l.elements).map((id) => `e:${id}` as Key)];
}

export function useEditorGestures(pz: PanZoom) {
  const g = useRef<Gesture | null>(null);
  const space = useRef(false);
  const [marquee, setMarquee] = useState<Rect | null>(null);
  const [pointer, setPointer] = useState<Point | null>(null);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === " " && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) space.current = true;
    };
    const up = (e: KeyboardEvent) => e.key === " " && (space.current = false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const pt = (e: { clientX: number; clientY: number }) => pz.clientToCanvas(e.clientX, e.clientY);
  const k = () => pz.view.current.k;

  /** Whether a pointerdown should pan instead of edit. */
  const canPan = (e: PointerEvent) => {
    const onItem = !!(e.target as Element).closest?.("[data-key],[data-handle]");
    return e.button === 1 || space.current || (e.pointerType !== "mouse" && !onItem && useEditor.getState().tool.kind === "select");
  };

  const finishZone = () => {
    const s = useEditor.getState();
    if (s.tool.kind !== "zone") return;
    const { zoneId } = s.tool;
    // A double-click also lands two clicks: drop points that repeat the previous one.
    const points = s.tool.points.filter((p, i, a) => i === 0 || Math.hypot(p.x - a[i - 1].x, p.y - a[i - 1].y) > 1);
    if (points.length >= 3)
      s.commit((l) => {
        if (l.zones[zoneId]) l.zones[zoneId].outline = points;
      });
    s.setTool({ kind: "select" });
    setPointer(null);
  };

  const onPointerDown = (e: RPE<SVGSVGElement>) => {
    if (canPan(e.nativeEvent) || (e.pointerType === "mouse" && e.button !== 0)) return;
    const s = useEditor.getState();
    const l = s.layout;
    if (!l) return;
    const p = pt(e);
    if (s.tool.kind === "zone") {
      const q = s.snap ? { x: snap(p.x), y: snap(p.y) } : p;
      const first = s.tool.points[0];
      if (first && s.tool.points.length >= 3 && Math.hypot(first.x - q.x, first.y - q.y) < 12 / k()) return finishZone();
      s.setTool({ ...s.tool, points: [...s.tool.points, q] });
      return;
    }
    const target = e.target as Element;
    const handleEl = target.closest("[data-handle]");
    const keyEl = target.closest("[data-key]");
    e.currentTarget.setPointerCapture(e.pointerId);
    if (handleEl) {
      const key = handleEl.getAttribute("data-key") as Key;
      const handle = handleEl.getAttribute("data-handle")!;
      const it = itemOf(l, key);
      if (!it) return;
      s.checkpoint();
      if (handle === "rot") g.current = { kind: "rotate", key, center: { x: it.x + it.w / 2, y: it.y + it.h / 2 } };
      else g.current = { kind: "resize", key, handle: handle as Handle, start: p, orig: { x: it.x, y: it.y, w: it.w, h: it.h, rotation: it.rotation }, lock: key.startsWith("t:") && ["round", "bar"].includes(l.tables[key.slice(2)]?.shape ?? "") };
      return;
    }
    if (keyEl) {
      const key = keyEl.getAttribute("data-key") as Key;
      const toggle = e.shiftKey || e.metaKey || e.ctrlKey;
      if (toggle) s.select([key], "toggle");
      else if (!s.selection.includes(key)) s.select([key]);
      const sel = useEditor.getState().selection;
      if (!sel.includes(key)) return;
      const boxes = sel.map((x) => itemOf(l, x)).filter(Boolean) as Box[];
      const box = boxes.map(aabb).reduce((a, b) => ({ minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY) }));
      const others = allKeys(l)
        .filter((x) => !sel.includes(x))
        .map((x) => aabb(itemOf(l, x)!));
      s.checkpoint();
      g.current = { kind: "move", start: p, orig: new Map(sel.map((x) => [x, { x: itemOf(l, x)!.x, y: itemOf(l, x)!.y }])), box, others, moved: false };
      return;
    }
    g.current = { kind: "marquee", start: p, base: e.shiftKey || e.metaKey || e.ctrlKey ? s.selection : [] };
    if (!g.current.base.length) s.select([]);
  };

  const onPointerMove = (e: RPE<SVGSVGElement>) => {
    const s = useEditor.getState();
    const p = pt(e);
    if (s.tool.kind === "zone") return setPointer(s.snap ? { x: snap(p.x), y: snap(p.y) } : p);
    const cur = g.current;
    if (!cur || !s.layout) return;
    const free = e.altKey || !s.snap;
    if (cur.kind === "move") {
      let dx = p.x - cur.start.x;
      let dy = p.y - cur.start.y;
      if (!cur.moved && Math.hypot(dx, dy) * k() < 3) return;
      cur.moved = true;
      if (!free) {
        dx = snap(cur.box.minX + dx) - cur.box.minX;
        dy = snap(cur.box.minY + dy) - cur.box.minY;
      }
      const moved = { minX: cur.box.minX + dx, minY: cur.box.minY + dy, maxX: cur.box.maxX + dx, maxY: cur.box.maxY + dy };
      if (!e.altKey) {
        const a = alignGuides(moved, cur.others, 6 / k());
        dx += a.dx;
        dy += a.dy;
        s.setGuides(a.guides);
      } else s.setGuides([]);
      s.live((l) => {
        for (const [key, o] of cur.orig) {
          const it = itemDraft(l, key);
          if (it) {
            it.x = Math.round(o.x + dx);
            it.y = Math.round(o.y + dy);
          }
        }
      });
    } else if (cur.kind === "resize") {
      const [sx, sy] = H[cur.handle];
      const o = cur.orig;
      const local = rotate({ x: p.x - cur.start.x, y: p.y - cur.start.y }, -(o.rotation ?? 0));
      const min = cur.key.startsWith("t:") ? 32 : 8;
      let w = Math.max(min, o.w + sx * local.x);
      let h = Math.max(min, o.h + sy * local.y);
      if (!free) {
        w = Math.max(min, snap(w));
        h = Math.max(min, snap(h));
      }
      if (cur.lock) w = h = sx && sy ? Math.max(w, h) : sx ? w : h;
      const shift = rotate({ x: (sx * (w - o.w)) / 2, y: (sy * (h - o.h)) / 2 }, o.rotation ?? 0);
      const cx = o.x + o.w / 2 + shift.x;
      const cy = o.y + o.h / 2 + shift.y;
      s.live((l) => {
        const it = itemDraft(l, cur.key);
        if (!it) return;
        it.w = Math.round(w);
        it.h = Math.round(h);
        it.x = Math.round(cx - w / 2);
        it.y = Math.round(cy - h / 2);
      });
    } else if (cur.kind === "rotate") {
      const raw = (Math.atan2(p.y - cur.center.y, p.x - cur.center.x) * 180) / Math.PI + 90;
      const step = e.altKey ? 1 : 15;
      const deg = ((Math.round(raw / step) * step) % 360 + 360) % 360;
      s.live((l) => {
        const it = itemDraft(l, cur.key);
        if (it) it.rotation = deg;
      });
    } else if (cur.kind === "marquee") {
      const r = { minX: Math.min(cur.start.x, p.x), minY: Math.min(cur.start.y, p.y), maxX: Math.max(cur.start.x, p.x), maxY: Math.max(cur.start.y, p.y) };
      setMarquee(r);
      const hits = allKeys(s.layout).filter((x) => intersects(aabb(itemOf(s.layout!, x)!), r));
      s.select([...new Set([...cur.base, ...hits])]);
    }
  };

  const onPointerUp = (e: RPE<SVGSVGElement>) => {
    const cur = g.current;
    g.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setMarquee(null);
    if (cur && cur.kind !== "marquee") useEditor.getState().settle();
  };

  return { onPointerDown, onPointerMove, onPointerUp, onDoubleClick: finishZone, finishZone, marquee, pointer, canPan };
}
