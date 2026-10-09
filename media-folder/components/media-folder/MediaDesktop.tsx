"use client";

import { AnimatePresence, motion, useMotionValue } from "motion/react";
import {
  lazy,
  Suspense,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createCellStore, DesktopContext, useWm, type Desktop, type Gesture, type Mode, type WinEntry, type WinGeo } from "./context";
import { createAudioController } from "./engine/audioController";
import { cellBox } from "./engine/grid";
import { intersects } from "./engine/separate";
import { createWindowManager } from "./engine/windowManager";
import { useReducedMotion } from "./hooks/useReducedMotion";
import { createVideoArbiter } from "./hooks/useVisibilityPlayback";
import type { MediaDesktopProps } from "./types";

const ExpandedView = lazy(() => import("./ExpandedView"));
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * The desktop: a clipped stage with a wallpaper, Finder's icon grid, a marquee on empty space, one z-order and one
 * audio player shared by every folder on it, and the expanded view. It owns the only pointermove listener, the only
 * ResizeObserver and the only IntersectionObserver (through the video arbiter).
 */
export function MediaDesktop({ children, wallpaper, grid = true, height = "min(92vh, 960px)", theme = "auto", label = "Desktop", className }: MediaDesktopProps) {
  const id = "md" + useId().replace(/[^\w-]/g, "");
  const [wm] = useState(createWindowManager);
  const [audio] = useState(() => createAudioController());
  const [geo] = useState(() => new Map<string, WinGeo>());
  const [entries] = useState(() => new Map<string, WinEntry>());
  const [videos] = useState(() => createVideoArbiter(wm, geo));
  const [cells] = useState(createCellStore);
  const [cycle] = useState(() => {
    let order: string[] | null = null;
    return { get: () => order, set: (o: string[] | null) => void (order = o) };
  });
  const [folderApi] = useState(() => new Map<string, { open(): void; close(): void; tidy(): void }>());
  const stageRef = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLDivElement>(null);
  const marquee = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [stage, setStage] = useState<{ w: number; h: number } | null>(null);
  const [decks, setDecks] = useState<Record<string, number>>({});
  const reduced = useReducedMotion();
  const px = useMotionValue(-1e4);
  const py = useMotionValue(-1e4);
  const cellMap = useSyncExternalStore(cells.subscribe, cells.getSnapshot, cells.getSnapshot);
  const expandedEver = useWm(wm, (s) => !!s.expanded);
  const [xLoaded, setXLoaded] = useState(false);
  const pinned = useWm(wm, (s) => Object.values(s.wins).some((w) => w.pinned && w.status === "open" && s.folders[w.folder]?.open));

  // One ResizeObserver, coalesced to a frame.
  useIso(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let raf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const w = Math.round(el.clientWidth);
        const h = Math.round(el.clientHeight);
        setStage((s) => (s && s.w === w && s.h === h ? s : { w, h }));
      });
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  useEffect(
    () => () => {
      videos.unsubscribe();
      videos.dispose();
      audio.dispose();
    },
    [videos, audio],
  );

  // The expanded view's chunk loads after the first open, so the first expand does not wait for it.
  const anyOpen = useWm(wm, (s) => Object.values(s.folders).some((f) => f.open));
  useEffect(() => {
    if (!anyOpen || xLoaded) return;
    const t = window.setTimeout(() => void import("./ExpandedView").then(() => setXLoaded(true)), 900);
    return () => clearTimeout(t);
  }, [anyOpen, xLoaded]);

  // The mesh wallpaper drifts only while its desktop is on screen.
  const meshWall = wallpaper === "mesh";
  useEffect(() => {
    const el = stageRef.current;
    if (!meshWall || !el) return;
    return videos.watch(el, (on) => {
      if (on) delete el.dataset.away;
      else el.dataset.away = "";
    });
  }, [meshWall, videos]);

  const mode: Mode = !stage ? "desktop" : stage.w < 640 ? "phone" : stage.w < 1024 ? "tablet" : "desktop";
  const deckH = mode === "phone" ? Math.max(0, ...Object.values(decks)) : 0;

  const value = useMemo<Desktop>(
    () => ({
      id,
      wm,
      audio,
      videos,
      cells,
      geo,
      entries,
      stageRef,
      stage,
      mode,
      reduced,
      theme,
      grid,
      pointer: { x: px, y: py },
      capture: (g) => void (gesture.current = g),
      announce: (message) => {
        const el = live.current;
        if (!el) return;
        el.textContent = "";
        window.setTimeout(() => (el.textContent = message), 40);
      },
      deck: (folder, h) => setDecks((m) => (m[folder] === h ? m : { ...m, [folder]: h })),
      folderIds: Object.keys(cellMap),
      cycle,
      folderApi,
    }),
    [id, wm, audio, videos, cells, geo, entries, stage, mode, reduced, theme, grid, px, py, cellMap, cycle, folderApi],
  );

  // Empty desktop: deselect, defocus, and draw a marquee while dragging (it selects the folders it touches).
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    cycle.set(null);
    const t = e.target as HTMLElement;
    if (t !== e.currentTarget && t.dataset.mdBg === undefined) return;
    wm.select(null);
    wm.blur();
    if (stageRef.current?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    if (e.button !== 0 || e.pointerType === "touch" || !stage) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x0 = e.clientX - r.left;
    const y0 = e.clientY - r.top;
    const m = marquee.current;
    let box = { x: x0, y: y0, w: 0, h: 0 };
    gesture.current = {
      move(ev) {
        if (ev.buttons === 0) return this.up(ev);
        const x1 = Math.max(0, Math.min(r.width, ev.clientX - r.left));
        const y1 = Math.max(0, Math.min(r.height, ev.clientY - r.top));
        box = { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
        if (!m || box.w + box.h < 6) return;
        m.style.cssText = `display:block;transform:translate(${box.x}px,${box.y}px);width:${box.w}px;height:${box.h}px`;
      },
      up() {
        gesture.current = null;
        if (m) m.style.display = "none";
        if (box.w + box.h < 6) return;
        const hit = Object.entries(cells.getSnapshot()).find(([, c]) => intersects(cellBox(c, stage), box));
        if (hit) wm.select(hit[0]);
      },
    };
  };

  // Tab walks windows in z-order (topmost first) and leaves the desktop after the last; Esc closes the selected folder.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Tab") {
      const win = (e.target as HTMLElement).closest<HTMLElement>("[data-md-win]");
      if (!win) return;
      const key = win.dataset.mdWin!;
      const inner = [...win.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.tabIndex >= 0);
      const atStart = e.target === win;
      const atEnd = inner.length ? e.target === inner[inner.length - 1] : atStart;
      if (e.shiftKey ? !atStart : !atEnd) return;
      const snapshot = cycle.get() ?? wm.order();
      cycle.set(snapshot);
      const next = wm.step(snapshot, key, e.shiftKey ? -1 : 1);
      if (!next) {
        cycle.set(null);
        return;
      }
      e.preventDefault();
      wm.focus(next);
      geo.get(next)?.el?.focus({ preventScroll: true });
      return;
    }
    if (e.key !== "Shift") cycle.set(null);
    if (e.key === "Escape" && !e.defaultPrevented) {
      const s = wm.getState();
      if (!s.focused && s.selected && s.folders[s.selected]?.open) folderApi.get(s.selected)?.close();
    }
  };

  const wall = wallpaper === "mesh" ? "mesh" : wallpaper ? "custom" : "default";
  const style: CSSProperties & Record<string, string> = {
    height: deckH ? `max(${height}, ${Math.ceil(deckH)}px)` : height,
  };
  if (wallpaper && wallpaper !== "mesh") style["--md-wallpaper"] = typeof wallpaper === "string" ? wallpaper : `linear-gradient(160deg, ${wallpaper.from}, ${wallpaper.to})`;

  return (
    <DesktopContext.Provider value={value}>
      <div
        ref={stageRef}
        id={id}
        className={`md-root md-theme ${className ?? ""}`}
        data-theme={theme}
        data-wall={wall}
        data-mode={mode}
        role="region"
        aria-label={label}
        style={style}
        onPointerDown={onPointerDown}
        onPointerMove={(e) => {
          px.set(e.clientX);
          py.set(e.clientY);
          gesture.current?.move(e.nativeEvent);
        }}
        onPointerUp={(e) => gesture.current?.up(e.nativeEvent)}
        onPointerCancel={(e) => gesture.current?.up(e.nativeEvent)}
        onKeyDown={onKeyDown}
      >
        <div className="md-wall" data-md-bg="" aria-hidden>
          {wall === "mesh" && (
            <>
              <i className="md-blob" data-md-bg="" />
              <i className="md-blob" data-md-bg="" />
              <i className="md-blob" data-md-bg="" />
            </>
          )}
          <i className="md-grain" data-md-bg="" />
        </div>
        {children}
        <div ref={marquee} className="md-marquee" aria-hidden />
        <AnimatePresence>
          {pinned && (
            <motion.button
              type="button"
              className="md-tidy"
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: reduced ? 0 : 0.2 }}
              onClick={() => {
                for (const f of folderApi.values()) f.tidy();
                wm.tidy();
              }}
            >
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M3 3h4v4H3zM9 3h4v4H9zM3 9h4v4H3zM9 9h4v4H9z" />
              </svg>
              Tidy
            </motion.button>
          )}
        </AnimatePresence>
        <div ref={live} className="md-sr" aria-live="polite" />
        {(expandedEver || xLoaded) && (
          <Suspense fallback={null}>
            <ExpandedView />
          </Suspense>
        )}
      </div>
    </DesktopContext.Provider>
  );
}
