"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type KeyboardEvent, type MouseEvent } from "react";
import { Content } from "./content";
import { ids, useDesktop, useWm, WinContext, type Plan } from "./context";
import { MOUTH, SLOTS, THUMB } from "./engine/grid";
import { hashSeed, mulberry32 } from "./engine/prng";
import type { Placement, Size } from "./engine/scatter";
import type { Box } from "./engine/separate";
import { winKey } from "./engine/windowManager";
import { keepOnStage, useDraggableWindow } from "./hooks/useDraggableWindow";
import type { SavedWindow } from "./hooks/usePersistedLayout";
import { FADE, FLY_BACK, GENIE, SPRING } from "./springs";
import type { MediaItem, RenderImage, Theme } from "./types";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;


export type ShellProps = {
  wkey: string;
  item: MediaItem;
  folder: string;
  label: string;
  natural: Size;
  target: Placement | null;
  /** Order in the folder (Tidy staggers by it). */
  index: number;
  /** The folder icon's box on the stage; null for a free-standing window. */
  box: Box | null;
  /** Which thumbnail this item is while its folder is closed, or -1. */
  peekIndex: number;
  plan?: Plan;
  saved?: SavedWindow;
  onMoved?: (item: MediaItem, centre: { x: number; y: number }) => void;
  onItemOpen?: (item: MediaItem) => void;
  renderImage?: RenderImage;
  theme?: Theme;
  standalone?: boolean;
  /** Called when the red light (or Cmd/Ctrl+W) closes the window. */
  onClosed?: () => void;
};

const GLYPH = {
  close: "M4.5 4.5l5 5m0-5-5 5",
  min: "M4 7h6",
  max: "M4.6 9.4V5.5h3.9M9.4 4.6v3.9H5.5",
};

/**
 * One window: mac chrome with working traffic lights, focus and z-order from the window manager, drag, and the
 * choreography of coming out of its folder, going back, minimizing into it and expanding. All motion is
 * MotionValues; React renders only when the window's state changes.
 */
export function WindowShell(p: ShellProps) {
  const d = useDesktop();
  const { wm } = d;
  const { wkey, item } = p;
  const W = p.natural.w;
  const H = p.natural.h;
  const status = useWm(wm, (s) => s.wins[wkey]?.status ?? "closed");
  const folderOpen = useWm(wm, (s) => !!s.folders[p.folder]?.open);
  const z = useWm(wm, (s) => s.wins[wkey]?.z ?? 0);
  const active = useWm(wm, (s) => s.focused === wkey);
  const tabStop = useWm(wm, (s) => s.focused === wkey || (!s.focused && wm.order()[0] === wkey));
  const pinned = useWm(wm, (s) => !!s.wins[wkey]?.pinned);
  const playing = useSyncExternalStore(d.audio.subscribe, () => item.kind === "audio" && d.audio.playing() === wkey, () => false);
  const visible = folderOpen && status === "open";
  const phone = d.mode === "phone";

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const lift = useMotionValue(0);
  const scale = useMotionValue(0.2);
  const sx = useMotionValue(1);
  const sy = useMotionValue(1);
  const rotate = useMotionValue(0);
  const opacity = useMotionValue(0);
  const deep = useMotionValue(0);
  const vis = useMotionValue("hidden");
  const ty = useTransform(() => y.get() + lift.get());
  const el = useRef<HTMLDivElement>(null);

  const latest = useRef(p);
  const rest = useRef({ scale: 1, rotate: 0 });
  const restPos = useRef<{ x: number; y: number } | null>(p.saved ? { x: p.saved.x - W / 2, y: p.saved.y - H / 2 } : null);
  const slot = useRef(-1);
  const was = useRef({ visible: false, folderOpen: false, target: null as Placement | null, pinned: false });
  useIso(() => {
    latest.current = p;
  });

  const seeded = (salt: string, a: number, b: number) => a + (b - a) * mulberry32(hashSeed(17, wkey + salt))();
  const mouth = () => {
    const b = latest.current.box;
    return b ? { x: b.x + MOUTH.x, y: b.y + MOUTH.y } : null;
  };
  const slotAt = (i: number) => {
    const b = latest.current.box;
    const s = SLOTS[Math.max(0, Math.min(2, i))];
    return b ? { cx: b.x + s.cx, cy: b.y + s.cy, r: s.r } : null;
  };
  /** Where the window rests now: where the user left it, or its place in the layout. */
  const resting = () => {
    const t = latest.current.target;
    const pin = wm.getState().wins[wkey]?.pinned ? restPos.current : null;
    const s = t?.scale ?? 1;
    const r = t?.rotate ?? 0;
    if (pin && d.stage) return { ...keepOnStage(pin.x, pin.y, W, H, s, d.stage), scale: s, rotate: r };
    if (!t) return null;
    return { x: t.x + t.w / 2 - W / 2, y: t.y + t.h / 2 - H / 2, scale: s, rotate: r };
  };
  const delayOf = () => {
    const plan = latest.current.plan?.current;
    const v = plan?.get(wkey) ?? 0;
    plan?.delete(wkey);
    return v;
  };
  const hide = () => {
    if (!wm.isVisible(wkey)) vis.set("hidden");
  };
  /**
   * While a window flies it is drawn as one cached bitmap (will-change) and its title bar skips the backdrop blur;
   * both come back when it lands, so a burst of twelve stays on the compositor.
   */
  const flyTimer = useRef(0);
  const flying = (seconds: number) => {
    const node = el.current;
    if (!node) return;
    node.dataset.moving = "";
    clearTimeout(flyTimer.current);
    flyTimer.current = window.setTimeout(() => delete node.dataset.moving, seconds * 1000);
  };

  /** Opened before the desktop was measured: come out as soon as there is a layout. */
  const pending = useRef(false);
  const enter = (fromFolder: boolean) => {
    const r = resting();
    pending.current = !r;
    if (!r) return;
    rest.current = { scale: r.scale, rotate: r.rotate };
    vis.set("visible");
    lift.set(0);
    sx.set(1);
    sy.set(1);
    if (d.reduced) {
      x.set(r.x);
      y.set(r.y);
      scale.set(r.scale);
      rotate.set(r.rotate);
      opacity.set(0);
      animate(opacity, 1, FADE);
      return;
    }
    const delay = delayOf();
    // A thumbnail grows into its window (the folder's peeking photos, or a minimized window coming back).
    const thumbIndex = fromFolder ? latest.current.peekIndex : slot.current;
    const from = thumbIndex >= 0 ? slotAt(thumbIndex) : null;
    const m = mouth();
    if (from) {
      x.set(from.cx - W / 2);
      y.set(from.cy - H / 2);
      scale.set(THUMB / W);
      rotate.set(from.r);
      opacity.set(1);
    } else if (m) {
      x.set(m.x - W / 2);
      y.set(m.y - H / 2);
      scale.set(0.2 * r.scale);
      rotate.set(seeded("in", -14, 14));
      opacity.set(0);
      animate(opacity, 1, { duration: 0.12, delay, ease: "linear" });
    } else {
      x.set(r.x);
      y.set(r.y + 12);
      scale.set(r.scale * 0.92);
      rotate.set(r.rotate);
      opacity.set(0);
      animate(opacity, 1, { duration: 0.2, delay });
    }
    slot.current = -1;
    flying(delay + (phone ? 0.7 : 0.95));
    const spring = { ...(phone ? SPRING.burstPhone : SPRING.burst), delay };
    animate(x, r.x, spring);
    animate(y, r.y, spring);
    animate(scale, r.scale, spring);
    animate(rotate, r.rotate, spring);
    if (m) animate(lift, [0, -24, 0], { duration: phone ? 0.42 : 0.56, times: [0, 0.4, 1], ease: "easeOut", delay });
    window.setTimeout(() => d.videos.schedule(), (delay + 0.75) * 1000);
  };

  const leave = (kind: "minimize" | "close" | "folder") => {
    if (d.reduced) {
      animate(opacity, 0, FADE).then(hide);
      return;
    }
    const s = scale.get();
    if (kind === "minimize") {
      const minimized = wm.minimized(p.folder);
      slot.current = Math.min(minimized.length, SLOTS.length) - 1;
      const t = slotAt(slot.current);
      if (!t) return void animate(opacity, 0, FADE).then(hide);
      const end = THUMB / W;
      const k = { ...GENIE, times: [0, 0.45, 1] };
      flying(GENIE.duration + 0.05);
      animate(x, t.cx - W / 2, GENIE);
      animate(y, t.cy - H / 2, GENIE);
      animate(scale, [s, s * 0.7, end], k);
      animate(sx, [1, 0.86, 1], k);
      animate(sy, [1, 0.29, 1], k);
      animate(rotate, t.r, GENIE);
      animate(opacity, [1, 1, 0], { ...GENIE, times: [0, 0.82, 1] }).then(hide);
      return;
    }
    const delay = kind === "folder" ? delayOf() : 0;
    const m = mouth();
    if (!m) {
      animate(scale, s * 0.92, { duration: 0.2, delay });
      animate(opacity, 0, { duration: 0.2, delay }).then(hide);
      return;
    }
    const t = { ...FLY_BACK, delay };
    flying(delay + FLY_BACK.duration + 0.05);
    animate(x, m.x - W / 2, t);
    animate(y, m.y - H / 2, t);
    animate(scale, 0.2 * rest.current.scale, t);
    animate(rotate, seeded("out", -10, 10), t);
    animate(opacity, [1, 1, 0], { ...t, times: [0, 0.7, 1] }).then(hide);
  };

  // Windows mount while their folder is only hovered, focused or selected. Each is drawn once, at 1% opacity, at
  // its resting size: the GPU uploads its pictures now instead of on the first frame of the burst.
  useIso(() => {
    if (visible || d.reduced) return;
    const r = resting();
    if (!r) return;
    x.set(r.x);
    y.set(r.y);
    scale.set(r.scale);
    rotate.set(r.rotate);
    opacity.set(0.01);
    vis.set("visible");
    const t = window.setTimeout(() => {
      if (wm.isVisible(wkey)) return;
      vis.set("hidden");
      opacity.set(0);
    }, 300);
    return () => clearTimeout(t);
  }, []);

  // Come out, go back, minimize: driven by the window manager's state.
  useIso(() => {
    const node = el.current;
    if (node) node.inert = !visible;
    const before = was.current;
    was.current = { ...before, visible, folderOpen };
    if (visible === before.visible) return;
    if (visible) {
      was.current.target = latest.current.target;
      was.current.pinned = pinned;
      enter(folderOpen && !before.folderOpen);
    } else leave(status === "minimized" ? "minimize" : status === "closed" ? "close" : "folder");
  }, [visible]);

  // A new layout (resize, Tidy) moves windows that the user has not placed; placed ones are only kept on stage.
  useEffect(() => {
    const before = was.current;
    if (visible && pending.current && p.target) {
      was.current = { ...before, target: p.target, pinned };
      enter(true);
      return;
    }
    if (!visible || (before.target === p.target && before.pinned === pinned)) return;
    const tidied = before.pinned && !pinned;
    was.current = { ...before, target: p.target, pinned };
    if (!pinned) restPos.current = null;
    const r = resting();
    if (!r) return;
    rest.current = { scale: r.scale, rotate: r.rotate };
    if (d.reduced) {
      x.set(r.x);
      y.set(r.y);
      scale.set(r.scale);
      rotate.set(r.rotate);
      return;
    }
    const t = { ...SPRING.settle, delay: tidied ? p.index * 0.02 : 0 };
    flying(t.delay + 0.9);
    animate(x, r.x, t);
    animate(y, r.y, t);
    animate(scale, r.scale, t);
    animate(rotate, r.rotate, t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.target, pinned, visible]);

  // The deep shadow marks the active window.
  useEffect(() => {
    if (!el.current?.dataset.dragging) animate(deep, active ? 1 : 0, { duration: 0.2 });
  }, [active, deep]);

  // Geometry for the video arbiter, the expanded view and Tab cycling; the item for the expanded view.
  useIso(() => {
    d.geo.set(wkey, { x, y, scale, rotate, vis, w: W, h: H, el: el.current });
    return () => void d.geo.delete(wkey);
  }, [wkey, W, H]);
  useEffect(() => {
    d.entries.set(wkey, { item, folder: p.folder, label: p.label, natural: p.natural, renderImage: p.renderImage, theme: p.theme });
    return () => void d.entries.delete(wkey);
  }, [d.entries, wkey, item, p.folder, p.label, p.natural, p.renderImage, p.theme]);

  const drag = useDraggableWindow({
    x,
    y,
    scale,
    rotate,
    deep,
    w: W,
    h: H,
    rest: () => rest.current,
    enabled: !phone,
    onMoved: (to) => {
      restPos.current = to;
      wm.pin(wkey);
      p.onMoved?.(item, { x: to.x + W / 2, y: to.y + H / 2 });
    },
  });

  /** After this window goes away, focus follows the window manager (next window, or the folder). */
  const handOff = () => {
    if (!el.current?.contains(document.activeElement)) return;
    const next = wm.getState().focused;
    const target = next ? d.geo.get(next)?.el : document.getElementById(ids(d.id, p.folder).button);
    target?.focus({ preventScroll: true });
  };
  const close = () => {
    if (item.kind === "audio") d.audio.pause(wkey);
    wm.close(wkey);
    d.announce(`Closed ${item.title}`);
    handOff();
    p.onClosed?.();
  };
  const minimize = () => {
    wm.minimize(wkey);
    d.announce(`Minimized ${item.title}`);
    handOff();
  };
  const expand = () => {
    wm.expand(wkey);
    p.onItemOpen?.(item);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      wm.blur();
      document.getElementById(ids(d.id, p.folder).button)?.focus({ preventScroll: true });
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "w") {
      e.preventDefault();
      return close();
    }
    if (e.target !== e.currentTarget) return;
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      close();
    } else if (e.key === "Enter") {
      e.preventDefault();
      expand();
    } else if (e.key.startsWith("Arrow") && !phone) {
      e.preventDefault();
      const step = e.shiftKey ? 32 : 8;
      const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
      drag.nudge(dx, dy);
    }
  };

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    if (phone && !(e.target as Element).closest("button, a, input")) expand();
  };

  const tab = active ? 0 : -1;
  const lights = (
    <div className="md-lights">
      <button type="button" className="md-light" data-light="close" tabIndex={tab} aria-label={`Close ${item.title}`} onClick={close}>
        <i>
          <svg viewBox="0 0 14 14" aria-hidden>
            <path d={GLYPH.close} />
          </svg>
        </i>
      </button>
      <button
        type="button"
        className="md-light"
        data-light="min"
        tabIndex={tab}
        disabled={p.standalone}
        aria-label={`Minimize ${item.title}`}
        onClick={minimize}
      >
        <i>
          <svg viewBox="0 0 14 14" aria-hidden>
            <path d={GLYPH.min} />
          </svg>
        </i>
      </button>
      <button type="button" className="md-light" data-light="max" tabIndex={tab} aria-label={`Expand ${item.title}`} onClick={expand}>
        <i>
          <svg viewBox="0 0 14 14" aria-hidden>
            <path d={GLYPH.max} />
          </svg>
        </i>
      </button>
    </div>
  );

  return (
    <motion.div
      ref={el}
      className="md-win"
      data-md-win={wkey}
      data-active={active || undefined}
      data-kind={item.kind}
      data-phone={phone || undefined}
      role="group"
      aria-roledescription="window"
      aria-label={item.title}
      tabIndex={tabStop ? 0 : -1}
      style={{ x, y: ty, scale, scaleX: sx, scaleY: sy, rotate, opacity, visibility: vis, zIndex: 10 + z, width: W, height: H }}
      onPointerDown={(e) => {
        wm.focus(wkey);
        drag.onPointerDown(e);
      }}
      onFocus={() => wm.focus(wkey)}
      onKeyDown={onKeyDown}
      onClick={onClick}
    >
      <div className="md-shadow" aria-hidden />
      <motion.div className="md-shadow md-shadow--deep" style={{ opacity: deep }} aria-hidden />
      <div className="md-frame">
        <div className="md-bar" onDoubleClick={(e) => !phone && !(e.target as Element).closest("button") && expand()}>
          {lights}
          <p className="md-title">{item.title}</p>
          {playing && (
            <span className="md-eq" aria-hidden>
              <i />
              <i />
              <i />
            </span>
          )}
        </div>
        <div className="md-body">
          <WinContext.Provider
            value={{ wkey, active, shown: visible, expanded: false, eager: p.peekIndex >= 0, natural: p.natural, renderImage: p.renderImage }}
          >
            <Content item={item} />
          </WinContext.Provider>
        </div>
      </div>
    </motion.div>
  );
}

export type FolderWindowsProps = {
  folder: string;
  label: string;
  items: MediaItem[];
  sizes: Size[];
  placements: (Placement | null)[];
  box: Box | null;
  peek: number;
  plan: Plan;
  saved: Record<string, SavedWindow>;
  onMoved: (item: MediaItem, centre: { x: number; y: number }) => void;
  onItemOpen?: (item: MediaItem) => void;
  renderImage?: RenderImage;
  theme?: Theme;
};

/** A folder's windows (its own chunk: it loads when the folder is first hovered, focused or touched). */
export default function FolderWindows(p: FolderWindowsProps) {
  return p.items.map((item, i) => (
    <WindowShell
      key={item.id}
      wkey={winKey(p.folder, item.id)}
      item={item}
      folder={p.folder}
      label={p.label}
      natural={p.sizes[i]}
      target={p.placements[i]}
      index={i}
      box={p.box}
      peekIndex={i < p.peek ? i : -1}
      plan={p.plan}
      saved={p.saved[item.id]}
      onMoved={p.onMoved}
      onItemOpen={p.onItemOpen}
      renderImage={p.renderImage}
      theme={p.theme}
    />
  ));
}
