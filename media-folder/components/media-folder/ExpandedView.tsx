"use client";

import { animate, motion, useMotionValue } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { Content } from "./content";
import { useDesktop, useWm, WinContext, type WinEntry } from "./context";
import { TITLE_BAR } from "./engine/scatter";
import { useFocusTrap } from "./hooks/useFocusTrap";
import { visualBox } from "./hooks/useVisibilityPlayback";
import { SPRING } from "./springs";

/** The expanded size: media at their aspect, everything else scaled up whole; min(92vw, 1100px) × 86vh at most. */
export function fitExpanded(entry: WinEntry, vw: number, vh: number, phone: boolean) {
  const { item, natural } = entry;
  const maxW = phone ? vw : Math.min(vw * 0.92, 1100);
  const maxH = phone ? vh - 40 : vh * 0.86;
  if (item.kind === "image" || item.kind === "video") {
    const a = item.width / item.height;
    const w = Math.min(maxW, (maxH - TITLE_BAR) * a);
    return { w, h: w / a + TITLE_BAR, s: 0 };
  }
  const body = natural.h - TITLE_BAR;
  const s = Math.min(maxW / natural.w, (maxH - TITLE_BAR) / body, phone ? 1.5 : 2.4);
  return { w: natural.w * s, h: body * s + TITLE_BAR, s };
}

const ARROW = { prev: "M10 3.5 5.5 8l4.5 4.5", next: "M6 3.5 10.5 8 6 12.5" };

/** The window being expanded, if any (portalled to <body> so no ancestor clips it). */
export default function ExpandedView() {
  const d = useDesktop();
  const key = useWm(d.wm, (s) => s.expanded);
  const [dir, setDir] = useState(0);
  useEffect(() => {
    d.videos.hold(!!key);
    return () => d.videos.hold(false);
  }, [key, d.videos]);
  const entry = key ? d.entries.get(key) : undefined;
  if (!key || !entry || typeof document === "undefined") return null;
  return createPortal(<Panel key={key} wkey={key} entry={entry} dir={dir} setDir={setDir} />, document.body);
}

function Panel({ wkey, entry, dir, setDir }: { wkey: string; entry: WinEntry; dir: number; setDir: (n: number) => void }) {
  const d = useDesktop();
  const { wm } = d;
  const phone = d.mode === "phone";
  const root = useRef<HTMLDivElement>(null);
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const sx = useMotionValue(1);
  const sy = useMotionValue(1);
  const rot = useMotionValue(0);
  const op = useMotionValue(1);
  const dim = useMotionValue(0);
  const sheet = useMotionValue(0);
  const [calm, setCalm] = useState(false);
  const [view] = useState(() => ({ w: innerWidth, h: innerHeight }));
  const busy = useRef(false);
  const size = fitExpanded(entry, view.w, view.h, phone);
  const siblings = useWm(wm, (s) => (s.folders[entry.folder]?.keys ?? []).filter((k) => s.wins[k]?.status === "open").join("\n"))
    .split("\n")
    .filter(Boolean);
  const at = siblings.indexOf(wkey);
  useFocusTrap(root, () => d.geo.get(wkey)?.el);

  /** The transform that lays the panel exactly over its window on the desktop. */
  const overWindow = () => {
    const g = d.geo.get(wkey);
    const st = d.stageRef.current?.getBoundingClientRect();
    if (!g || !st) return null;
    const b = visualBox(g);
    const to = { x: (view.w - size.w) / 2, y: (view.h - size.h) / 2 };
    return {
      x: st.left + b.x + b.w / 2 - (to.x + size.w / 2),
      y: st.top + b.y + b.h / 2 - (to.y + size.h / 2),
      sx: b.w / size.w,
      sy: b.h / size.h,
      r: g.rotate.get(),
    };
  };

  useLayoutEffect(() => {
    const g = d.geo.get(wkey);
    if (phone) {
      sheet.set(view.h);
      animate(sheet, 0, SPRING.morph);
      animate(dim, 1, { duration: 0.25 });
    } else if (dir !== 0 || d.reduced) {
      if (dir !== 0) dim.set(1);
      else animate(dim, 1, { duration: 0.18 });
      tx.set(dir * 48);
      op.set(0);
      animate(tx, 0, { duration: d.reduced ? 0 : 0.3, ease: [0.2, 0.7, 0.2, 1] });
      animate(op, 1, { duration: 0.2 });
    } else {
      const t = overWindow();
      if (t) {
        tx.set(t.x);
        ty.set(t.y);
        sx.set(t.sx);
        sy.set(t.sy);
        rot.set(t.r);
      }
      for (const [v, to] of [[tx, 0], [ty, 0], [sx, 1], [sy, 1], [rot, 0]] as const) animate(v, to, SPRING.morph);
      animate(dim, 1, { duration: 0.25 });
    }
    g?.vis.set("hidden");
    // The dim layer blurs the desktop only once nothing is moving.
    const t = window.setTimeout(() => setCalm(true), 450);
    return () => {
      clearTimeout(t);
      g?.vis.set("visible");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the entrance runs once per panel
  }, []);

  const finish = (after?: () => void) => {
    setDir(0);
    wm.collapse();
    after?.();
  };
  const close = (after?: () => void) => {
    if (busy.current) return;
    busy.current = true;
    setCalm(false);
    animate(dim, 0, { duration: 0.22 });
    if (phone) {
      animate(sheet, view.h, { duration: 0.28, ease: [0.4, 0, 1, 1] }).then(() => finish(after));
      return;
    }
    const t = d.reduced ? null : overWindow();
    if (!t) {
      animate(op, 0, { duration: 0.16 }).then(() => finish(after));
      return;
    }
    animate(tx, t.x, SPRING.morph);
    animate(ty, t.y, SPRING.morph);
    animate(sx, t.sx, SPRING.morph);
    animate(sy, t.sy, SPRING.morph);
    animate(rot, t.r, { ...SPRING.morph, restDelta: 0.5 }).then(() => finish(after));
  };
  const go = (step: 1 | -1) => {
    if (busy.current || siblings.length < 2) return;
    const next = siblings[(at + step + siblings.length) % siblings.length];
    setDir(step);
    wm.expand(next);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && !(e.target as Element).closest("input")) {
      e.preventDefault();
      go(e.key === "ArrowRight" ? 1 : -1);
    }
  };

  // Phones: drag the sheet down to dismiss it.
  const onSheetDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!phone || (e.target as Element).closest("button, a, input")) return;
    const el = e.currentTarget;
    const y0 = e.clientY;
    let last = { y: y0, t: e.timeStamp };
    let v = 0;
    el.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      sheet.set(Math.max(0, ev.clientY - y0));
      if (ev.timeStamp > last.t) v = ((ev.clientY - last.y) / (ev.timeStamp - last.t)) * 1000;
      last = { y: ev.clientY, t: ev.timeStamp };
    };
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      if (sheet.get() > 120 || v > 800) close();
      else animate(sheet, 0, SPRING.morph);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };

  const { item, natural } = entry;
  const lights = (
    <div className="md-lights">
      <button type="button" className="md-light" data-light="close" aria-label={`Close ${item.title}`} onClick={() => close(() => wm.close(wkey))}>
        <i>
          <svg viewBox="0 0 14 14" aria-hidden>
            <path d="M4.5 4.5l5 5m0-5-5 5" />
          </svg>
        </i>
      </button>
      <button
        type="button"
        className="md-light"
        data-light="min"
        disabled={entry.folder.startsWith("free-")}
        aria-label={`Minimize ${item.title}`}
        onClick={() => close(() => wm.minimize(wkey))}
      >
        <i>
          <svg viewBox="0 0 14 14" aria-hidden>
            <path d="M4 7h6" />
          </svg>
        </i>
      </button>
      <button type="button" className="md-light" data-light="max" aria-label={`Return ${item.title} to the desktop`} onClick={() => close()}>
        <i>
          <svg viewBox="0 0 14 14" aria-hidden>
            <path d="M9.4 4.6v3.9H5.5M4.6 9.4V5.5h3.9" />
          </svg>
        </i>
      </button>
    </div>
  );

  return (
    <div ref={root} className="md-x md-theme" data-theme={entry.theme ?? d.theme} data-phone={phone || undefined} onKeyDown={onKeyDown} onPointerDown={(e) => e.stopPropagation()}>
      <motion.div className="md-x-dim" data-calm={calm || undefined} style={{ opacity: dim }} onClick={() => close()} aria-hidden />
      <motion.div
        className="md-x-panel md-win"
        data-active=""
        data-kind={item.kind}
        role="dialog"
        aria-modal="true"
        aria-label={item.title}
        style={phone ? { y: sheet, height: size.h } : { width: size.w, height: size.h, x: tx, y: ty, scaleX: sx, scaleY: sy, rotate: rot, opacity: op }}
        onPointerDown={onSheetDown}
      >
        <div className="md-shadow md-shadow--deep" aria-hidden />
        <div className="md-frame">
          <div className="md-bar">
            {phone && <span className="md-grab" aria-hidden />}
            {lights}
            <p className="md-title">{item.title}</p>
            {siblings.length > 1 && (
              <span className="md-x-count">
                {at + 1} / {siblings.length}
              </span>
            )}
          </div>
          <div className="md-body">
            <WinContext.Provider value={{ wkey, active: true, shown: true, expanded: true, eager: true, natural, renderImage: entry.renderImage }}>
              {size.s ? (
                <div className="md-x-scaled" style={{ width: natural.w, height: natural.h - TITLE_BAR, transform: `scale(${size.s})` }}>
                  <Content item={item} />
                </div>
              ) : (
                <Content item={item} />
              )}
            </WinContext.Provider>
          </div>
        </div>
        {siblings.length > 1 && !phone && (
          <>
            <button type="button" className="md-x-nav" data-dir="prev" data-calm={calm || undefined} aria-label="Previous window" onClick={() => go(-1)}>
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d={ARROW.prev} />
              </svg>
            </button>
            <button type="button" className="md-x-nav" data-dir="next" data-calm={calm || undefined} aria-label="Next window" onClick={() => go(1)}>
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d={ARROW.next} />
              </svg>
            </button>
          </>
        )}
      </motion.div>
    </div>
  );
}
