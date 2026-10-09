"use client";

import {
  AnimatePresence,
  animate,
  motion,
  motionValue,
  transformValue,
  useMotionValue,
  type MotionValue,
  type PanInfo,
} from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useFocusTrap } from "./hooks/useFocusTrap";
import { prefersReducedMotion } from "./hooks/useReducedMotion";
import { useScrollLock } from "./hooks/useScrollLock";
import type { PerspectiveCardItem, PerspectiveTheme } from "./types";

/** A rectangle in viewport pixels (a DOMRect works). */
export type RectLike = { x: number; y: number; width: number; height: number };

export type PerspectiveLightboxProps = {
  items: PerspectiveCardItem[];
  /** The open item, or null when closed. */
  index: number | null;
  onIndexChange: (index: number) => void;
  /** Called once the closing animation has finished, with the item it closed on. */
  onClose: (index: number) => void;
  /** Called as the closing animation starts. */
  onCloseStart?: (index: number) => void;
  /** The clicked card's rect: the photo grows out of it. */
  originRect?: RectLike | null;
  /** Where the photo should fly back to on close (null: it fades). */
  returnRect?: (index: number) => RectLike | null;
  theme?: PerspectiveTheme;
  accent?: string;
  /** Defaults to the user's prefers-reduced-motion. */
  reducedMotion?: boolean;
  /** Radius of the cards the photo grows from and returns to. Default 14. */
  cardRadius?: number;
};

const EASE_SLIDE = [0.32, 0.72, 0, 1] as const;
const RADIUS = 18;

type Viewport = { w: number; h: number; fine: boolean };
type Geometry = { regionW: number; regionH: number; cy: number; bw: number; bh: number; navX: number; top: number };
type Rel = { dx: number; dy: number; s: number; r: number };
type Nav = { dir: number; swipe: number };
type SlideHandle = { el: HTMLDivElement; x: MotionValue<number>; y: MotionValue<number>; s: MotionValue<number> };

const readViewport = (): Viewport => ({
  w: window.innerWidth,
  h: window.innerHeight,
  fine: !!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches,
});

/** Where the photo sits: centred in a region that leaves room for the top bar, the caption and the thumbnails. */
function geometry(vp: Viewport, item: PerspectiveCardItem, thumbs: boolean): Geometry {
  const small = vp.w < 640;
  const top = small ? 64 : 76;
  const bottom = thumbs ? 96 : small ? 20 : 32;
  const captionRoom = item.href ? 132 : 96;
  const avail = Math.max(160, vp.h - top - bottom - captionRoom);
  const regionH = Math.min(vp.h * 0.78, avail);
  const regionW = Math.min(vp.w * (small ? 0.92 : 0.88), 1080);
  const fit = Math.min(regionW / Math.max(1, item.width), regionH / Math.max(1, item.height));
  const bw = item.width * fit;
  const bh = item.height * fit;
  const cy = top + (avail - regionH) / 2 + regionH / 2;
  const navX = Math.max(small ? 10 : 16, (vp.w - bw) / 2 - 68);
  return { regionW, regionH, cy, bw, bh, navX, top };
}

function relative(r: RectLike, vp: Viewport, g: Geometry, radius: number): Rel {
  return { dx: r.x + r.width / 2 - vp.w / 2, dy: r.y + r.height / 2 - g.cy, s: r.width / g.bw, r: radius };
}

const IDLE: Rel = { dx: 0, dy: 0, s: 1, r: RADIUS };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Morph = {
  /** 0 = at `from`, 1 = at `to`. */
  t: MotionValue<number>;
  from: MotionValue<Rel>;
  to: MotionValue<Rel>;
  bd: MotionValue<number>;
  ui: MotionValue<number>;
  img: MotionValue<number>;
  transform: MotionValue<string>;
  radius: MotionValue<string>;
};

function createMorph(): Morph {
  const t = motionValue(1);
  const m = { t, from: motionValue(IDLE), to: motionValue(IDLE), bd: motionValue(0), ui: motionValue(0), img: motionValue(1) } as Morph;
  const at = () => {
    const v = t.get();
    const a = m.from.get();
    const b = m.to.get();
    return { dx: lerp(a.dx, b.dx, v), dy: lerp(a.dy, b.dy, v), s: Math.max(0.02, lerp(a.s, b.s, v)), r: lerp(a.r, b.r, v) };
  };
  // `from` and `to` are set as a morph starts; `t` runs between them.
  m.transform = transformValue(() => {
    t.get();
    const k = at();
    return `translate3d(${k.dx.toFixed(2)}px,${k.dy.toFixed(2)}px,0) scale(${k.s.toFixed(5)})`;
  });
  // The visible radius goes 14 → 18 while the box scales: divide by the scale so corners never smear.
  m.radius = transformValue(() => {
    t.get();
    const k = at();
    return `${(k.r / k.s).toFixed(2)}px`;
  });
  return m;
}

/**
 * A cinematic lightbox: the clicked card's photo grows into place, prev/next slide in the direction of travel,
 * swipe sideways to browse and down to dismiss, thumbnails on desktop, a focus trap, scroll lock and live
 * announcements. Rendered in a portal on document.body.
 */
export function PerspectiveLightbox(props: PerspectiveLightboxProps) {
  if (props.index === null || typeof document === "undefined") return null;
  return createPortal(<Dialog {...props} index={props.index} />, document.body);
}

function Dialog({
  items,
  index,
  onIndexChange,
  onClose,
  onCloseStart,
  originRect,
  returnRect,
  theme = "auto",
  accent,
  reducedMotion,
  cardRadius = 14,
}: PerspectiveLightboxProps & { index: number }) {
  const [reduced] = useState(() => reducedMotion ?? prefersReducedMotion());
  const n = items.length;
  const item = items[index];
  const root = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const slides = useRef(new Map<string, SlideHandle>());
  const closing = useRef(false);
  const [vp, setVp] = useState(readViewport);
  const [nav, setNav] = useState<Nav>({ dir: 1, swipe: 0 });
  const [m] = useState(createMorph);
  const thumbs = vp.w >= 768 && vp.fine && n > 1;
  const g = geometry(vp, item, thumbs);

  useScrollLock(true);
  useFocusTrap(root, true, closeButton);

  useEffect(() => {
    const onResize = () => setVp(readViewport());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Opening: the photo starts exactly over the card it came from.
  useLayoutEffect(() => {
    const geo = geometry(readViewport(), items[index], thumbs);
    if (originRect && !reduced) {
      m.from.set(relative(originRect, readViewport(), geo, cardRadius));
      m.to.set(IDLE);
      m.t.jump(0);
      animate(m.t, 1, { type: "spring", stiffness: 190, damping: 27, mass: 1, restDelta: 0.0005, restSpeed: 0.001 });
    } else {
      m.t.jump(1);
      m.img.jump(0);
      animate(m.img, 1, { duration: reduced ? 0.2 : 0.3, ease: "easeOut" });
    }
    animate(m.bd, 1, { duration: reduced ? 0.2 : 0.26, ease: "easeOut" });
    animate(m.ui, 1, { duration: reduced ? 0.2 : 0.3, delay: reduced ? 0 : 0.16, ease: "easeOut" });
    // Mount only: the morph belongs to the moment the lightbox opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Neighbours load ahead of time.
  useEffect(() => {
    for (const j of [index - 1, index + 1]) {
      const it = items[(j + n) % n];
      const im = new Image();
      im.decoding = "async";
      if (it.srcSet) {
        im.sizes = "min(88vw, 1080px)";
        im.srcset = it.srcSet;
      }
      im.src = it.src;
    }
  }, [index, items, n]);

  // Keep the current thumbnail in view (scrolling the strip itself, never the page).
  useEffect(() => {
    const strip = thumbsRef.current;
    const el = strip?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!strip || !el) return;
    strip.scrollTo?.({ left: el.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2, behavior: reduced ? "auto" : "smooth" });
  }, [index, reduced]);

  const go = useCallback(
    (to: number, dir: number, swipe = 0) => {
      if (closing.current || n < 2) return;
      setNav({ dir, swipe });
      onIndexChange(((to % n) + n) % n);
    },
    [n, onIndexChange],
  );

  const requestClose = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    onCloseStart?.(index);
    const now = readViewport();
    const geo = geometry(now, items[index], thumbs);
    const handle = slides.current.get(items[index].id);
    const seen = handle?.el.getBoundingClientRect() ?? { x: now.w / 2 - geo.bw / 2, y: geo.cy - geo.bh / 2, width: geo.bw, height: geo.bh };
    const back = reduced ? null : (returnRect?.(index) ?? null);
    // Hand the drag over to the morph: the photo stays exactly where the finger left it.
    handle?.x.jump(0);
    handle?.y.jump(0);
    handle?.s.jump(1);
    const to = relative(seen, now, geo, RADIUS);
    m.to.set(to);
    m.from.set(back ? relative(back, now, geo, cardRadius) : { ...to, s: to.s * 0.94 });
    m.t.jump(1);
    const done = () => onClose(index);
    if (back) {
      animate(m.t, 0, { type: "spring", stiffness: 210, damping: 28, restDelta: 0.0005, restSpeed: 0.001 }).then(done);
    } else {
      animate(m.t, 0, { duration: 0.22, ease: "easeOut" });
      animate(m.img, 0, { duration: 0.2, ease: "easeOut" }).then(done);
    }
    animate(m.bd, 0, { duration: 0.28, delay: back ? 0.05 : 0, ease: "easeOut" });
    animate(m.ui, 0, { duration: 0.14, ease: "easeOut" });
  }, [cardRadius, index, items, m, onClose, onCloseStart, reduced, returnRect, thumbs]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") go(index + 1, 1);
    else if (e.key === "ArrowLeft") go(index - 1, -1);
    else if (e.key === "Home") go(0, -1);
    else if (e.key === "End") go(n - 1, 1);
    else if (e.key === "Escape") requestClose();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  const style = {
    "--pc-accent-base": accent,
  } as CSSProperties;

  return (
    <div
      ref={root}
      className="pc-lb"
      data-pc-theme={theme}
      data-pc-fine={vp.fine || undefined}
      style={accent ? style : undefined}
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      aria-describedby="pc-lb-caption"
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <motion.div className="pc-lb-backdrop" style={{ opacity: m.bd }} onClick={requestClose} aria-hidden="true" />
      <div
        className="pc-lb-stage"
        style={{ top: g.cy - g.regionH / 2, height: g.regionH }}
        onClick={(e) => e.target === e.currentTarget && requestClose()}
      >
        <motion.div className="pc-lb-morph" style={{ width: g.regionW, height: g.regionH, transform: m.transform, opacity: m.img }}>
          <AnimatePresence initial={false} custom={nav}>
            <Slide
              key={item.id}
              item={item}
              g={g}
              nav={nav}
              radius={m.radius}
              reduced={reduced}
              register={(h) => (h ? slides.current.set(item.id, h) : slides.current.delete(item.id))}
              onDrag={(info) => {
                if (closing.current) return;
                const handle = slides.current.get(item.id);
                const down = info.offset.y > 0 && Math.abs(info.offset.y) > Math.abs(info.offset.x);
                m.bd.set(down ? 1 - Math.min(0.65, info.offset.y / 420) : 1);
                handle?.s.set(down ? 1 - Math.min(0.16, info.offset.y / 1400) : 1);
              }}
              onDragEnd={(info) => {
                const { offset: o, velocity: v } = info;
                const handle = slides.current.get(item.id);
                if (Math.abs(o.x) >= Math.abs(o.y) && (o.x < -80 || v.x < -500)) go(index + 1, 1, handle?.x.get() ?? 0);
                else if (Math.abs(o.x) >= Math.abs(o.y) && (o.x > 80 || v.x > 500)) go(index - 1, -1, handle?.x.get() ?? 0);
                else if (o.y > 120 || v.y > 600) requestClose();
                else {
                  animate(m.bd, 1, { duration: 0.2 });
                  if (handle) animate(handle.s, 1, { type: "spring", stiffness: 400, damping: 34 });
                }
              }}
            />
          </AnimatePresence>
        </motion.div>
      </div>

      <motion.div className="pc-lb-ui" style={{ opacity: m.ui }}>
        <div className="pc-lb-top" style={{ height: g.top }}>
          <span className="pc-lb-count" aria-hidden="true">
            {index + 1} <span>/</span> {n}
          </span>
          <button ref={closeButton} type="button" className="pc-lb-btn pc-lb-close" aria-label="Close" onClick={requestClose}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {n > 1 && (
          <>
            <button type="button" className="pc-lb-btn pc-lb-nav" style={{ top: g.cy, left: g.navX }} aria-label="Previous image" onClick={() => go(index - 1, -1)}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path d="M10 3.5L5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button type="button" className="pc-lb-btn pc-lb-nav" style={{ top: g.cy, right: g.navX }} aria-label="Next image" onClick={() => go(index + 1, 1)}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </>
        )}
        <motion.div
          id="pc-lb-caption"
          className="pc-lb-caption"
          initial={false}
          animate={{ y: g.cy + g.bh / 2 + 20 }}
          transition={reduced ? { duration: 0 } : { duration: 0.32, ease: EASE_SLIDE }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              key={item.id}
              className="pc-lb-caption-in"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.24, delay: 0.06 } }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
            >
              <p className="pc-lb-title">{item.title}</p>
              {item.description && <p className="pc-lb-desc">{item.description}</p>}
              {item.href && (
                <a className="pc-lb-cta" href={item.href}>
                  {item.hrefLabel ?? "Open"}
                  <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                    <path d="M3.5 8.5l5-5M4.5 3.5h4v4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
        {thumbs && (
          <div className="pc-lb-thumbs-wrap">
            <div ref={thumbsRef} className="pc-lb-thumbs" role="group" aria-label="All images">
              {items.map((it, j) => (
                <button
                  key={it.id}
                  type="button"
                  className="pc-lb-thumb"
                  aria-label={`Show image ${j + 1} of ${n}: ${it.title}`}
                  aria-current={j === index || undefined}
                  onClick={() => j !== index && go(j, j > index ? 1 : -1)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.src} srcSet={it.srcSet} sizes="48px" alt="" loading="lazy" decoding="async" draggable={false} />
                </button>
              ))}
            </div>
          </div>
        )}
      </motion.div>
      <div className="pc-sr" aria-live="polite" aria-atomic="true">
        {`Image ${index + 1} of ${n}, ${item.title}`}
      </div>
    </div>
  );
}

const SLIDE = {
  enter: (nav: Nav) => ({ x: nav.dir * (nav.swipe ? 80 : 40), opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { duration: 0.32, ease: EASE_SLIDE } },
  exit: (nav: Nav) => ({
    x: nav.swipe ? nav.swipe - nav.dir * 60 : -nav.dir * 40,
    opacity: 0,
    transition: { duration: 0.32, ease: EASE_SLIDE },
  }),
};
const FADE = {
  enter: { opacity: 0 },
  center: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

function Slide({
  item,
  g,
  nav,
  radius,
  reduced,
  register,
  onDrag,
  onDragEnd,
}: {
  item: PerspectiveCardItem;
  g: Geometry;
  nav: Nav;
  radius: MotionValue<string>;
  reduced: boolean;
  register: (h: SlideHandle | null) => void;
  onDrag: (info: PanInfo) => void;
  onDragEnd: (info: PanInfo) => void;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const s = useMotionValue(1);
  const ref = useCallback(
    (el: HTMLDivElement | null) => {
      register(el ? { el, x, y, s } : null);
    },
    // The handle belongs to this slide for its whole life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  return (
    <motion.div
      ref={ref}
      className="pc-lb-slide"
      custom={nav}
      variants={reduced ? FADE : SLIDE}
      initial="enter"
      animate="center"
      exit="exit"
      style={{ width: g.bw, height: g.bh, marginLeft: -g.bw / 2, marginTop: -g.bh / 2, x, y, scale: s, borderRadius: radius }}
      drag
      dragDirectionLock
      dragSnapToOrigin
      dragElastic={0.55}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      onDrag={(_, info) => onDrag(info)}
      onDragEnd={(_, info) => onDragEnd(info)}
    >
      {/* The card's small file is already cached: it fills the frame at once, the full photo fades in over it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="pc-lb-low" src={item.src} srcSet={item.srcSet} sizes="240px" alt="" aria-hidden="true" draggable={false} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="pc-lb-img"
        src={item.src}
        srcSet={item.srcSet}
        sizes={`${Math.round(g.bw)}px`}
        alt={item.alt}
        decoding="async"
        draggable={false}
        onLoad={(e) => (e.currentTarget.dataset.loaded = "true")}
        ref={(el) => {
          if (el?.complete && el.naturalWidth) el.dataset.loaded = "true";
        }}
      />
    </motion.div>
  );
}
