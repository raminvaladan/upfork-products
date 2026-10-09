"use client";

import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import {
  forwardRef,
  lazy,
  Suspense,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ids, useDesktop, useWm, type Plan } from "./context";
import { CELL, cellAt, cellBox, cellStyle, fitCell, MOUTH, nearestFree, phoneBox, SLOTS, THUMB } from "./engine/grid";
import { burstOrder, naturalSize, placeWindows, stackWindows, type Placement } from "./engine/scatter";
import { winKey } from "./engine/windowManager";
import { useFolderHover } from "./hooks/useFolderHover";
import { usePersistedLayout } from "./hooks/usePersistedLayout";
import { visualBox } from "./hooks/useVisibilityPlayback";
import { FLY_BACK, SPRING, STAGGER, STAGGER_PHONE } from "./springs";
import type { FolderIconGlyph, MediaFolderHandle, MediaFolderProps, MediaItem } from "./types";

const FolderWindows = lazy(() => import("./MediaWindow"));
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** Tablets keep at most this many windows out; the rest wait minimized in the folder. */
export const TABLET_MAX = 8;

const GLYPHS: Record<Exclude<FolderIconGlyph, "folder">, string> = {
  "folder-photos": "M46 49h20a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H46a3 3 0 0 1-3-3V52a3 3 0 0 1 3-3Zm-3 14 7-6 5 5 3-2.5 8 6M61.5 54.5h.01",
  "folder-music": "M53 64.5V50.5l11-2.5v14m-11 2.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm11-2.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  "folder-code": "M50 51.5 44 58l6 6.5m12-13 6 6.5-6 6.5M58.5 49.5l-5 17",
};

/** The folder drawn in layers: back panel with its tab, the inside shadow, then (from the parent) photos, then the front. */
function Back({ uid }: { uid: string }) {
  return (
    <svg className="md-back" viewBox="0 0 112 88" aria-hidden>
      <defs>
        <linearGradient id={`${uid}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--mdf-back-hi)" }} />
          <stop offset="1" style={{ stopColor: "var(--mdf-back)" }} />
        </linearGradient>
      </defs>
      <path d="M4 15.5Q4 9 10.5 9h28q3.5 0 5.8 2.4l2.6 2.8q1.8 1.8 4.6 1.8H101.5q6.5 0 6.5 6.5V79.5q0 6.5-6.5 6.5h-91Q4 86 4 79.5Z" fill={`url(#${uid}b)`} />
    </svg>
  );
}

function Front({ uid, glyph }: { uid: string; glyph: FolderIconGlyph }) {
  const d = glyph === "folder" ? null : GLYPHS[glyph];
  return (
    <svg viewBox="2 26 108 60" aria-hidden>
      <defs>
        <linearGradient id={`${uid}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--mdf-hi)" }} />
          <stop offset="1" style={{ stopColor: "var(--mdf)" }} />
        </linearGradient>
      </defs>
      <path d="M2 32.5Q2 26 8.5 26h95q6.5 0 6.5 6.5v47q0 6.5-6.5 6.5h-95Q2 86 2 79.5Z" fill={`url(#${uid}f)`} />
      <path d="M8.5 26.6h95" className="md-front-rim" />
      {d && (
        <>
          <path d={d} className="md-glyph-hi" transform="translate(0 0.9)" />
          <path d={d} className="md-glyph" />
        </>
      )}
    </svg>
  );
}

/** What a thumbnail shows for each kind of item. */
function ThumbArt({ item }: { item: MediaItem }) {
  switch (item.kind) {
    case "image":
    case "video":
    case "audio": {
      const src = item.kind === "image" ? item.src : item.kind === "video" ? item.poster : item.cover;
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={src} srcSet={item.kind === "image" ? item.srcSet : undefined} sizes="44px" alt="" decoding="async" draggable={false} />;
    }
    case "palette": {
      const n = item.colors.length || 1;
      const stops = item.colors.map((c, i) => `${c} ${(i / n) * 100}% ${((i + 1) / n) * 100}%`).join(", ");
      return <i style={{ background: `linear-gradient(90deg, ${stops})` }} />;
    }
    case "note":
      return <i className="md-thumb-note" data-paper={item.paper ?? "yellow"} />;
    case "weather":
      return <i className="md-thumb-weather" />;
    case "link":
      return <i className="md-thumb-link">{item.domain.charAt(0).toUpperCase()}</i>;
    default:
      return <i className="md-thumb-custom" />;
  }
}

function Thumb({ item, slot, hover, state, delay }: { item: MediaItem; slot: number; hover: MotionValue<number>; state: "peek" | "min"; delay: number }) {
  const s = SLOTS[slot];
  const y = useTransform(hover, (h) => -6 * h);
  const rotate = useTransform(hover, (h) => s.r + Math.sign(s.r) * 3 * h);
  return (
    <motion.span
      className="md-thumb"
      data-thumb={item.id}
      data-state={state}
      title={state === "min" ? `Restore ${item.title}` : undefined}
      style={{ left: s.cx - THUMB / 2, top: s.cy - THUMB / 2, y, rotate, animationDelay: `${delay}s` }}
    >
      <ThumbArt item={item} />
    </motion.span>
  );
}

const STATUS_LABEL = { open: "Open", minimized: "Minimized", closed: "Closed" } as const;

/** The badge's glass menu: every item with an open / minimized / closed dot; pick one to bring it back or forward. */
function FolderMenu({ folder, label, items, up, onPick, onClose }: { folder: string; label: string; items: MediaItem[]; up: boolean; onPick: (item: MediaItem) => void; onClose: (refocus: boolean) => void }) {
  const d = useDesktop();
  const statuses = useWm(d.wm, (s) => items.map((i) => s.wins[winKey(folder, i.id)]?.status ?? "closed").join(",")).split(",") as (keyof typeof STATUS_LABEL)[];
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true });
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node) && !(e.target as Element).closest?.("[data-md-badge]")) onClose(false);
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [onClose]);
  const onKeyDown = (e: KeyboardEvent) => {
    const list = [...(ref.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const i = list.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length]?.focus();
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      list[e.key === "Home" ? 0 : list.length - 1]?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose(true);
    } else if (e.key === "Tab") onClose(false);
  };
  return (
    <div ref={ref} className="md-menu" data-up={up || undefined} role="menu" id={ids(d.id, folder).menu} aria-label={`${label}: windows`} onKeyDown={onKeyDown}>
      {items.map((item, i) => (
        <button key={item.id} type="button" role="menuitem" className="md-menu-item" tabIndex={i === 0 ? 0 : -1} onClick={() => onPick(item)}>
          <span className="md-menu-thumb" aria-hidden>
            <ThumbArt item={item} />
          </span>
          <span className="md-menu-title">{item.title}</span>
          <span className="md-menu-status" data-status={statuses[i]}>
            <i aria-hidden />
            {STATUS_LABEL[statuses[i]] ?? ""}
          </span>
        </button>
      ))}
    </div>
  );
}

/**
 * A folder on the desktop. Hover it and the front panel hinges forward while it tilts toward the cursor; click to
 * select it (or click once more, double-click, press Enter, or long-press on touch to open). Its items burst out as
 * windows nearest-first, the three peeking photos growing into theirs; click it again (or Esc) and they fly back,
 * farthest first, before the lid closes.
 */
export const MediaFolder = forwardRef<MediaFolderHandle, MediaFolderProps>(function MediaFolder(props, ref) {
  const {
    id,
    label,
    items,
    color,
    icon = "folder",
    peek = 3,
    openOn = "double-click",
    layout = "scatter",
    seed = 1,
    persistLayout = false,
    sound = false,
    theme,
    cell,
    defaultOpen = false,
    onOpenChange,
    onItemOpen,
    renderImage,
    className,
  } = props;
  const d = useDesktop();
  const { wm, stage, mode } = d;
  const I = ids(d.id, id);
  const uid = useId().replace(/[^\w-]/g, "");
  const phone = mode === "phone";
  const itemKey = items.map((i) => i.id).join("\n");

  // Window manager: register the items; read what this folder looks like.
  useIso(() => {
    wm.register(id, itemKey.split("\n").filter(Boolean));
  }, [wm, id, itemKey]);
  useEffect(() => () => wm.unregister(id), [wm, id]);
  const open = useWm(wm, (s) => !!s.folders[id]?.open);
  const empty = useWm(wm, () => wm.isEmpty(id));
  const count = useWm(wm, () => wm.count(id));
  const selected = useWm(wm, (s) => s.selected === id);
  const minimized = useWm(wm, () => wm.minimized(id).join("\n"));

  // Where the folder sits: its grid cell (claimed once the stage is known), or the top row on phones.
  const cells = useSyncExternalStore(d.cells.subscribe, d.cells.getSnapshot, d.cells.getSnapshot);
  const wantCol = cell?.col ?? 0;
  const wantRow = cell?.row ?? 0;
  useEffect(() => {
    if (!stage) return;
    const all = d.cells.getSnapshot();
    const others = Object.entries(all)
      .filter(([k]) => k !== id)
      .map(([, c]) => c);
    const base = all[id] ?? { col: wantCol, row: wantRow };
    d.cells.set(id, d.grid ? nearestFree(base, others, stage) : fitCell(base, stage));
  }, [stage, id, d.cells, d.grid, wantCol, wantRow]);
  useEffect(() => () => d.cells.remove(id), [d.cells, id]);
  const myCell = cells[id] ?? { col: wantCol, row: wantRow };
  const order = Object.keys(cells);

  const box = useMemo(() => {
    if (!stage) return null;
    return phone ? phoneBox(Math.max(0, order.indexOf(id)), Math.max(1, order.length), stage.w) : cellBox(myCell, stage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, phone, cells, id]);

  // Where the windows go.
  const sizes = useMemo(() => items.map((i) => naturalSize(i, seed)), [items, seed]);
  const ids_ = useMemo(() => items.map((i) => i.id), [items]);
  const { placements, deck } = useMemo((): { placements: (Placement | null)[]; deck: number } => {
    if (!stage || !box) return { placements: sizes.map(() => null), deck: 0 };
    if (phone) {
      const s = stackWindows(sizes, stage.w, box.y + CELL.h + 18);
      return { placements: s.placements, deck: s.height };
    }
    const tablet = mode === "tablet";
    const n = tablet ? Math.min(TABLET_MAX, sizes.length) : sizes.length;
    const avoid = Object.entries(cells)
      .filter(([k]) => k !== id)
      .map(([, c]) => cellBox(c, stage));
    const main = placeWindows({
      sizes: sizes.slice(0, n),
      ids: ids_.slice(0, n),
      stage,
      folder: box,
      avoid,
      seed,
      layout: tablet ? "grid" : layout,
      baseScale: tablet ? 0.85 : 1,
    });
    // Past the tablet limit, restored windows cascade over the first ones like an OS would.
    const extra = sizes.slice(n).map((s, k) => {
      const b = main[k % n];
      const step = 28 * (1 + Math.floor(k / n));
      const w = s.w * b.scale;
      const h = s.h * b.scale;
      return { ...b, w, h, x: Math.min(b.x + step, stage.w - w - 16), y: Math.min(b.y + step, stage.h - h - 16) };
    });
    return { placements: [...main, ...extra], deck: 0 };
  }, [stage, box, phone, mode, sizes, ids_, cells, id, seed, layout]);

  // Remembered positions.
  const store = usePersistedLayout(persistLayout === true ? `media-folder:${id}` : persistLayout || null);
  const [saved] = useState(() => (typeof window === "undefined" ? {} : store.read()));
  useEffect(() => {
    for (const itemId of Object.keys(saved)) wm.pin(winKey(id, itemId));
  }, [saved, wm, id, itemKey]);

  // Phones: the stage grows to fit the deck while open, and shrinks back once everything has flown home.
  useEffect(() => {
    if (!phone) return d.deck(id, 0);
    if (open) return d.deck(id, deck);
    const t = window.setTimeout(() => d.deck(id, 0), 900);
    return () => clearTimeout(t);
  }, [phone, open, deck, id, d]);

  const [mounted, setMounted] = useState(defaultOpen);
  const [menu, setMenu] = useState(false);
  const [badgeDelay, setBadgeDelay] = useState(0.5);
  const [openSeq, setOpenSeq] = useState(0);
  const [backDelay, setBackDelay] = useState(-1);
  const plan = useRef<Map<string, number>>(new Map());
  const hinge = useMotionValue(0);
  const fx = useMotionValue(0);
  const fy = useMotionValue(0);
  const hover = useFolderHover(!d.reduced);
  const front = useTransform(() => hinge.get() + hover.hover.get() * (open ? -4 : -14));
  const inside = useTransform(() => Math.min(1, -front.get() / 40));

  const stagger = phone ? STAGGER_PHONE : STAGGER;
  const mouth = () => (box ? { x: box.x + MOUTH.x, y: box.y + MOUTH.y } : { x: 0, y: 0 });

  const doOpen = () => {
    setMounted(true);
    const s = wm.getState();
    if (phone) for (const [fid, f] of Object.entries(s.folders)) if (fid !== id && f.open) d.folderApi.get(fid)?.close();
    const max = mode === "tablet" ? TABLET_MAX : Infinity;
    const keys = items.map((i) => winKey(id, i.id)).slice(0, max);
    const boxes = keys.map((_, i) => placements[i] ?? { x: 0, y: 0, w: 0, h: 0 });
    const rank = burstOrder(boxes, mouth());
    plan.current = new Map(keys.map((k, i) => [k, rank[i] * stagger]));
    wm.openFolder(id, max);
    if (d.reduced) hinge.set(-55);
    else animate(hinge, -55, SPRING.hinge);
    setBadgeDelay(d.reduced ? 0 : (keys.length - 1) * stagger + 0.45);
    setOpenSeq((n) => n + 1);
    d.announce(`Opened ${label}, ${keys.length} windows`);
    onOpenChange?.(true);
    if (sound) void import("./sound").then((m) => m.whoosh());
  };
  const doClose = () => {
    setMenu(false);
    const keys = wm.order().filter((k) => wm.getState().wins[k].folder === id);
    const boxes = keys.map((k) => {
      const g = d.geo.get(k);
      return g ? visualBox(g) : { x: 0, y: 0, w: 0, h: 0 };
    });
    const rank = burstOrder(boxes, mouth());
    plan.current = new Map(keys.map((k, i) => [k, (keys.length - 1 - rank[i]) * STAGGER]));
    const total = keys.length ? (keys.length - 1) * STAGGER + FLY_BACK.duration + 0.15 : 0.05;
    for (const item of items) if (item.kind === "audio") d.audio.pause(winKey(id, item.id));
    wm.closeFolder(id);
    if (d.reduced) hinge.set(0);
    else animate(hinge, 0, { ...SPRING.hinge, delay: total });
    setBackDelay(d.reduced ? 0 : total);
    d.announce(`Closed ${label}`);
    onOpenChange?.(false);
  };
  const isOpen = () => !!wm.getState().folders[id]?.open && !wm.isEmpty(id);
  const toggle = () => (isOpen() ? doClose() : doOpen());
  const tidy = () => {
    store.clear();
    wm.tidy(id);
  };
  const restore = (itemId: string) => {
    const key = winKey(id, itemId);
    const item = items.find((i) => i.id === itemId);
    if (!wm.isVisible(key)) {
      wm.restore(key);
      if (item) d.announce(`Restored ${item.title}`);
    } else wm.focus(key);
    if (item) onItemOpen?.(item);
    requestAnimationFrame(() => d.geo.get(key)?.el?.focus({ preventScroll: true }));
  };

  // An empty folder (every window closed one by one) lies a little flatter.
  useEffect(() => {
    if (!wm.getState().folders[id]?.open) return;
    const to = empty ? -10 : -55;
    if (d.reduced) hinge.set(to);
    else animate(hinge, to, SPRING.hinge);
  }, [empty, id, wm, hinge, d.reduced]);

  // The desktop's Esc and other folders on a phone close this one through here, with its choreography.
  useEffect(() => {
    d.folderApi.set(id, { open: doOpen, close: doClose, tidy });
    return () => void d.folderApi.delete(id);
  });

  // defaultOpen: burst open once the desktop has been measured.
  const autoOpened = useRef(false);
  useEffect(() => {
    if (!defaultOpen || !box || autoOpened.current) return;
    autoOpened.current = true;
    doOpen();
  });

  useImperativeHandle(ref, () => ({
    open: () => !isOpen() && doOpen(),
    close: () => wm.getState().folders[id]?.open && doClose(),
    toggle,
    focus: (itemId: string) => {
      if (!wm.getState().folders[id]?.open) doOpen();
      restore(itemId);
    },
    tidy,
  }));

  // Pointer: select, open, long-press, drag between grid cells.
  const wasSelected = useRef(false);
  const suppress = useRef(false);
  const dropped = useRef(false);
  const bx = box?.x ?? 0;
  const by = box?.y ?? 0;
  const prevBox = useRef({ x: bx, y: by });
  useIso(() => {
    const a = prevBox.current;
    prevBox.current = { x: bx, y: by };
    if (!dropped.current) return;
    dropped.current = false;
    fx.set(fx.get() + a.x - bx);
    fy.set(fy.get() + a.y - by);
    animate(fx, 0, SPRING.settle);
    animate(fy, 0, SPRING.settle);
  }, [bx, by]);

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    setMounted(true);
    wasSelected.current = wm.getState().selected === id;
    d.cycle.set(null);
    if (e.button !== 0) return;
    const el = e.currentTarget;
    const sx = e.clientX;
    const sy = e.clientY;
    let dragging = false;
    let long = false;
    const timer = e.pointerType === "touch" ? window.setTimeout(() => ((long = true), (suppress.current = true), doOpen()), 400) : 0;
    d.capture({
      move(ev) {
        const dx = ev.clientX - sx;
        const dy = ev.clientY - sy;
        if (!dragging) {
          if (Math.hypot(dx, dy) < 5) return;
          clearTimeout(timer);
          if (phone || long || !stage) return;
          dragging = true;
          el.setPointerCapture?.(ev.pointerId);
          el.dataset.dragging = "";
        }
        fx.set(dx);
        fy.set(dy);
      },
      up(ev) {
        clearTimeout(timer);
        d.capture(null);
        if (!dragging || !stage || !box) return;
        delete el.dataset.dragging;
        suppress.current = true;
        if (el.hasPointerCapture?.(ev.pointerId)) el.releasePointerCapture(ev.pointerId);
        const all = d.cells.getSnapshot();
        const others = Object.entries(all)
          .filter(([k]) => k !== id)
          .map(([, c]) => c);
        const want = cellAt(box.x + fx.get(), box.y + fy.get(), stage, d.grid);
        const dest = d.grid ? nearestFree(want, others, stage) : fitCell(want, stage);
        const now = all[id];
        if (now && now.col === dest.col && now.row === dest.row) {
          animate(fx, 0, SPRING.settle);
          animate(fy, 0, SPRING.settle);
        } else {
          dropped.current = true;
          d.cells.set(id, dest);
        }
      },
    });
  };

  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (suppress.current) {
      suppress.current = false;
      return;
    }
    const thumb = (e.target as Element).closest<HTMLElement>("[data-thumb]");
    if (thumb?.dataset.state === "min") return restore(thumb.dataset.thumb!);
    if (e.detail === 0) return toggle();
    if (isOpen()) {
      if (e.detail === 1) doClose();
      return;
    }
    if (openOn === "click" || wasSelected.current || e.detail > 1) doOpen();
    else wm.select(id);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    if (wm.getState().folders[id]?.open) doClose();
    else wm.select(null);
  };

  // The thumbnails: the first items while closed, minimized windows while open.
  const minKeys = minimized ? minimized.split("\n") : [];
  const thumbs: { item: MediaItem; state: "peek" | "min" }[] = open
    ? minKeys
        .slice(-SLOTS.length)
        .map((k) => items.find((i) => winKey(id, i.id) === k))
        .filter((i): i is MediaItem => !!i)
        .map((item) => ({ item, state: "min" as const }))
    : items.slice(0, Math.min(peek, SLOTS.length)).map((item) => ({ item, state: "peek" as const }));

  const face = !open ? "closed" : empty ? "empty" : "open";
  const pos = phone && box ? { left: box.x, top: box.y } : cellStyle(myCell);
  const up = !!stage && !!box && box.y > stage.h / 2;
  const themed = theme ? "md-theme" : "";
  const onMenuClose = useMemo(
    () => (refocus: boolean) => {
      setMenu(false);
      if (refocus) document.getElementById(`${I.button}-badge`)?.focus();
    },
    [I.button],
  );

  return (
    <>
      <motion.div
        className={`md-folder ${themed} ${className ?? ""}`}
        data-theme={theme}
        data-state={face}
        data-selected={selected || undefined}
        data-menu={(menu && open) || undefined}
        style={{ ...pos, x: fx, y: fy, ...(color ? { "--md-folder": color } : null) }}
      >
        <button
          id={I.button}
          type="button"
          className="md-fbtn"
          aria-expanded={open}
          aria-controls={I.windows}
          aria-label={`${label} folder, ${items.length} items`}
          onPointerDown={onPointerDown}
          onPointerEnter={hover.onPointerEnter}
          onPointerLeave={hover.onPointerLeave}
          onFocus={() => {
            setMounted(true);
            wm.select(id);
          }}
          onClick={onClick}
          onKeyDown={onKeyDown}
          onContextMenu={(e) => (e.nativeEvent as PointerEvent).pointerType === "touch" && e.preventDefault()}
        >
          <span className="md-sel" aria-hidden />
          <motion.span className="md-icon" style={{ rotateX: hover.tiltX, rotateY: hover.tiltY, transformPerspective: 600 }} aria-hidden>
            <span className="md-contact" />
            <Back uid={uid} />
            <motion.span className="md-inside" style={{ opacity: inside }} />
            <span className="md-thumbs" data-back={backDelay > 0 || undefined}>
              {thumbs.map(({ item, state }, i) => (
                <Thumb key={`${state}-${item.id}`} item={item} slot={i} hover={hover.hover} state={state} delay={state === "min" ? 0.4 : Math.max(0, backDelay) + i * 0.05} />
              ))}
            </span>
            <motion.span className="md-front" style={{ rotateX: front, transformPerspective: 600 }}>
              <Front uid={uid} glyph={icon} />
            </motion.span>
          </motion.span>
          <span className="md-label">
            {open && <i className="md-open-dot" aria-hidden />}
            <span className="md-label-text">{label}</span>
          </span>
        </button>
        {open && count > 0 && (
          <motion.button
            key={openSeq}
            id={`${I.button}-badge`}
            data-md-badge=""
            type="button"
            className="md-badge"
            aria-haspopup="menu"
            aria-expanded={menu}
            aria-controls={menu ? I.menu : undefined}
            aria-label={`${count} ${count === 1 ? "window" : "windows"} from ${label}. Show the list`}
            initial={{ scale: d.reduced ? 1 : 0 }}
            animate={{ scale: 1 }}
            transition={{ ...SPRING.badge, delay: badgeDelay }}
            onClick={() => setMenu((m) => !m)}
          >
            <span key={count}>{count}</span>
          </motion.button>
        )}
        {menu && open && <FolderMenu folder={id} label={label} items={items} up={up} onPick={(item) => (setMenu(false), restore(item.id))} onClose={onMenuClose} />}
      </motion.div>
      <div id={I.windows} className={`md-group ${themed}`} data-theme={theme} role="group" aria-label={`${label} windows`}>
        {mounted && (
          <Suspense fallback={null}>
            <FolderWindows
              folder={id}
              label={label}
              items={items}
              sizes={sizes}
              placements={placements}
              box={box}
              peek={Math.min(peek, SLOTS.length)}
              plan={plan as Plan}
              saved={saved}
              onMoved={(item, c) => store.save(item.id, { x: c.x, y: c.y, z: wm.getState().wins[winKey(id, item.id)]?.z ?? 0 })}
              onItemOpen={onItemOpen}
              renderImage={renderImage}
              theme={theme}
            />
          </Suspense>
        )}
      </div>
    </>
  );
});
