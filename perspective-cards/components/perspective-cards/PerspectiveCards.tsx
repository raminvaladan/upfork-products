"use client";

import "./styles.css";

import { animate, motion, transformValue } from "motion/react";
import {
  Children,
  Suspense,
  cloneElement,
  isValidElement,
  lazy,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import { useIdleFloat, type FloatTarget } from "./hooks/useIdleFloat";
import { usePointerParallax } from "./hooks/usePointerParallax";
import {
  prefersReducedMotion,
  useReducedMotion,
} from "./hooks/useReducedMotion";
import { placeCards } from "./layout";
import { mulberry32 } from "./layout/prng";
import { PerspectiveCard, type CardHandlers } from "./PerspectiveCard";
import type { RectLike } from "./PerspectiveLightbox";
import {
  SPRING,
  createRig,
  createScene,
  engage,
  placeRig,
  type Rig,
} from "./rig";
import type { PerspectiveCardsProps, Placement } from "./types";

/*
 * The lightbox and the phone deck are separate chunks: the first paint carries only the stage. The deck loads on
 * phones only; the lightbox is fetched after the entrance and on the first hover, focus or touch of a card, so it is
 * there before any click.
 */
const loadLightbox = () => import("./PerspectiveLightbox");
const PerspectiveLightbox = lazy(() =>
  loadLightbox().then((m) => ({ default: m.PerspectiveLightbox })),
);
const PerspectiveDeck = lazy(() =>
  import("./PerspectiveDeck").then((m) => ({ default: m.PerspectiveDeck })),
);

type Mode = "desktop" | "tablet" | "mobile";
type Frame = { mode: Mode; placements: Placement[] };
type Box = { index: number; origin: RectLike | null };

/** Splits text into word spans (keeping elements, line breaks and emphasis) for the staggered headline. */
function splitWords(node: ReactNode, counter: { i: number }): ReactNode {
  if (typeof node === "string" || typeof node === "number") {
    return String(node)
      .split(/(\s+)/)
      .map((part, k) =>
        !part || /^\s+$/.test(part) ? (
          part
        ) : (
          <span
            key={k}
            className="pc-word"
            style={{ "--i": counter.i++ } as CSSProperties}
          >
            {part}
          </span>
        ),
      );
  }
  if (Array.isArray(node))
    return Children.map(node, (child) => splitWords(child, counter));
  if (isValidElement<{ children?: ReactNode }>(node)) {
    if (node.props.children === undefined) return node;
    return cloneElement(
      node as ReactElement<{ children?: ReactNode }>,
      undefined,
      splitWords(node.props.children, counter),
    );
  }
  return node;
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * A hero gallery: image cards float in 3D round a centred headline, move with the cursor like a camera, lift and
 * turn to face you on hover, drift when idle, and grow into a lightbox when clicked. Tablets get an arc under the
 * headline, phones a fanned deck over a snap strip. No React renders on pointer moves, float or scroll.
 */
export default function PerspectiveCards({
  items,
  headline,
  subheadline,
  eyebrow,
  cta,
  headingAs: Heading = "h2",
  depth = 0.6,
  parallax = 0.5,
  tilt = 14,
  float = true,
  layout = "orbit",
  seed = 7,
  theme = "auto",
  accent,
  className,
  galleryLabel = "Gallery",
  lightbox = true,
  onCardClick,
  renderImage,
}: PerspectiveCardsProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const headingId = `pc-h-${uid}`;
  const reduced = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const [scene] = useState(createScene);
  const [rigs] = useState(() => new Map<string, Rig>());
  const buttons = useRef(new Map<string, HTMLElement>());
  const hovered = useRef<string | null>(null);
  const deckFloats = useRef<FloatTarget[] | null>(null);
  const entered = useRef(false);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [inView, setInView] = useState(false);
  // Cards mount once the section first reaches the screen: a gallery further down the page costs nothing at load.
  const [near, setNear] = useState(false);
  const [enter, setEnter] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const [stageOpen, setStageOpen] = useState(false);

  const rigFor = useCallback(
    (id: string) => {
      let r = rigs.get(id);
      if (!r) {
        r = createRig(id, scene);
        rigs.set(id, r);
      }
      return r;
    },
    [rigs, scene],
  );

  // Seeded idle drift per card: 4–7 px, ±0.6°, 5–9 s.
  const floats = useMemo(() => {
    const out = new Map<string, Omit<FloatTarget, "y" | "r">>();
    for (const it of items) {
      const rand = mulberry32(hash(it.id) ^ (seed * 2654435761));
      out.set(it.id, {
        amp: 4 + rand() * 3,
        ampR: 0.35 + rand() * 0.25,
        period: 5 + rand() * 4,
        periodR: 6 + rand() * 3,
        phase: rand() * Math.PI * 2,
      });
    }
    return out;
  }, [items, seed]);

  /* ---------------------------------------------------------------- layout */

  const measure = useCallback(() => {
    const st = stage.current;
    const hd = head.current;
    if (!st || !hd || !items.length) return;
    const W = st.clientWidth;
    const H = st.clientHeight;
    const mode: Mode = W >= 1024 ? "desktop" : W >= 640 ? "tablet" : "mobile";
    if (mode === "mobile") {
      setFrame((prev) =>
        prev?.mode === "mobile" ? prev : { mode, placements: [] },
      );
      return;
    }
    const keepOut = {
      x: hd.offsetLeft,
      y: hd.offsetTop,
      w: hd.offsetWidth,
      h: hd.offsetHeight,
    };
    const input = {
      items,
      stage: { w: W, h: H },
      keepOut,
      seed,
      depth,
      side: mode === "tablet" ? ("below" as const) : ("above" as const),
    };
    let placements = placeCards(mode === "tablet" ? "arc" : layout, input);
    if (mode === "tablet") {
      // Fewer cards on tablets: the farthest two or three step out (they stay in the lightbox's sequence).
      const drop =
        items.length >= 9
          ? 3
          : items.length >= 7
            ? 2
            : items.length >= 5
              ? 1
              : 0;
      const far = new Set(
        [...placements]
          .sort((a, b) => a.z - b.z)
          .slice(0, drop)
          .map((p) => p.id),
      );
      const kept = items.filter((it) => !far.has(it.id));
      placements = placeCards("arc", { ...input, items: kept }).map((p) => ({
        ...p,
        index: items.findIndex((it) => it.id === p.id),
      }));
    }
    scene.center.set({
      x: keepOut.x + keepOut.w / 2,
      y: keepOut.y + keepOut.h / 2,
    });
    scene.origin.set({ x: W * 0.5, y: H * 0.45 });
    setFrame({ mode, placements });
  }, [items, seed, depth, layout, scene]);

  // One ResizeObserver (section + headline), re-laid out once per frame at most.
  useLayoutEffect(() => {
    measure();
    const sec = section.current;
    const hd = head.current;
    if (!sec || !hd || typeof ResizeObserver === "undefined") return;
    let queued = 0;
    const ro = new ResizeObserver(() => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        measure();
      });
    });
    ro.observe(sec);
    ro.observe(hd);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(queued);
    };
  }, [measure]);

  const mode = frame?.mode ?? null;

  // Push placements into the rigs: springs once the cards are on stage, jumps before.
  useLayoutEffect(() => {
    if (!frame) return;
    const calm = prefersReducedMotion();
    for (const p of frame.placements) {
      const r = rigFor(p.id);
      const fresh = !r.placed;
      placeRig(r, p, entered.current && !fresh && !calm);
      if (fresh && entered.current) {
        // A card that arrives later (new item, or back from the tablet's hidden set) fades in where it belongs.
        r.enter.jump(1);
        animate(r.fade, 1, { duration: 0.4 });
        animate(r.cap, 1, { duration: 0.3, delay: 0.2 });
      }
    }
  }, [frame, rigFor]);

  /* -------------------------------------------------------- scene settings */

  useEffect(() => {
    scene.parallax.set(reduced ? 0 : Math.max(0, Math.min(1, parallax)));
    scene.tilt.set(reduced ? 0 : tilt * (mode === "tablet" ? 0.6 : 1));
    scene.calm.set(reduced ? 1 : 0);
  }, [scene, parallax, tilt, reduced, mode]);

  /* ------------------------------------------------- view, entrance, scroll */

  // One IntersectionObserver: entrance once ≥35 % is in view; float and scroll only while on screen.
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => {
        setInView(true);
        setNear(true);
        setEnter(true);
      });
      return () => cancelAnimationFrame(id);
    }
    let first = true;
    const io = new IntersectionObserver(
      ([e]) => {
        setInView(e.isIntersecting);
        if (e.isIntersecting) setNear(true);
        const enough =
          e.intersectionRatio >= 0.35 ||
          e.intersectionRect.height >= window.innerHeight * 0.35;
        if (enough) {
          delete el.dataset.pcWait;
          setEnter(true);
        } else if (first && !e.isIntersecting) {
          // Not on screen yet: the headline waits to play its entrance until it is.
          el.dataset.pcWait = "";
        }
        first = false;
      },
      { threshold: [0, 0.35] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!enter || !frame || entered.current) return;
    entered.current = true;
    const el = section.current;
    if (el) el.dataset.pcEntered = "";
    if (frame.mode === "mobile") return;
    const calm = prefersReducedMotion();
    const { x: cx, y: cy } = scene.center.get();
    // Dealt outward: nearest the headline first, 55 ms apart.
    const byDistance = [...frame.placements].sort(
      (a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy),
    );
    if (el && !calm) el.dataset.pcEntering = "";
    const runs = byDistance.map((p, rank) => {
      const r = rigFor(p.id);
      if (calm) {
        r.enter.jump(1);
        animate(r.cap, 1, { duration: 0.2 });
        return animate(r.fade, 1, { duration: 0.2 });
      }
      const delay = 0.16 + rank * 0.055;
      animate(r.fade, 1, { duration: 0.42, ease: [0.22, 1, 0.36, 1], delay });
      animate(r.cap, 1, { duration: 0.2, delay: delay + 0.56 });
      return animate(r.enter, 1, {
        type: "spring",
        ...SPRING.enter,
        delay,
        restDelta: 0.001,
      });
    });
    Promise.all(runs).then(() => {
      if (lightbox) loadLightbox();
      if (el) delete el.dataset.pcEntering;
    });
  }, [enter, frame, rigFor, scene, lightbox]);

  // Scroll reaction: cards drift apart and fade a touch as the section leaves through the top.
  useEffect(() => {
    if (!inView || reduced) {
      if (reduced) scene.scroll.set(0);
      return;
    }
    let queued = 0;
    const update = () => {
      queued = 0;
      const el = section.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      scene.scroll.set(
        Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height))),
      );
    };
    const onScroll = () => {
      if (!queued) queued = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(queued);
    };
  }, [inView, reduced, scene]);

  // Idle float: one loop for every card (and the phone's fan), paused off screen and in hidden tabs.
  const floatTargets = useCallback(() => {
    if (deckFloats.current) return deckFloats.current;
    const list: FloatTarget[] = [];
    for (const p of frame?.placements ?? []) {
      const r = rigs.get(p.id);
      const f = floats.get(p.id);
      if (r && f) list.push({ y: r.fy, r: r.fr, ...f });
    }
    return list;
  }, [frame, rigs, floats]);
  useIdleFloat(floatTargets, float && !reduced && inView && enter);

  /* ---------------------------------------------------------------- pointer */

  usePointerParallax(
    stage,
    {
      enabled: mode !== "mobile" && !reduced && !box,
      onMove: (clientX, clientY, rect) => {
        const r = hovered.current ? rigs.get(hovered.current) : undefined;
        if (!r || !r.screen.w) return;
        // Pointer inside the hovered card, 0 … 1: the card tilts under it (±8°) and the glare follows.
        const u = (clientX - rect.left - r.screen.x) / r.screen.w + 0.5;
        const v = (clientY - rect.top - r.screen.y) / r.screen.h + 0.5;
        r.lry.set(Math.max(-8, Math.min(8, (u - 0.5) * 16)));
        r.lrx.set(Math.max(-8, Math.min(8, -(v - 0.5) * 16)));
        r.gx.set(Math.max(0, Math.min(1, u)));
        r.gy.set(Math.max(0, Math.min(1, v)));
      },
    },
    { x: scene.px, y: scene.py },
  );

  const [headTransform] = useState(() =>
    transformValue(() => {
      const k = scene.dpr;
      const x = Math.round(-scene.px.get() * 6 * k) / k;
      const y = Math.round(-scene.py.get() * 4 * k) / k;
      return `translate3d(${x}px,${y}px,0)`;
    }),
  );

  /* -------------------------------------------------------------- lightbox */

  const open = useCallback(
    (index: number, el: HTMLElement, e: React.MouseEvent) => {
      const item = items[index];
      if (onCardClick && onCardClick(item, index) === false) {
        e.preventDefault();
        return;
      }
      if (!lightbox) {
        if (!item.href) e.preventDefault();
        return;
      }
      e.preventDefault();
      const face = el.querySelector("[data-pc-face]") ?? el;
      setBox({ index, origin: face.getBoundingClientRect() });
      setStageOpen(true);
    },
    [items, lightbox, onCardClick],
  );

  const handlers = useMemo<CardHandlers>(
    () => ({
      enter: (id, e) => {
        if (lightbox) loadLightbox();
        if (e.pointerType === "touch") return;
        hovered.current = id;
        engage(rigFor(id), "hover", true);
      },
      leave: (id) => {
        if (hovered.current === id) hovered.current = null;
        const r = rigFor(id);
        r.press.set(0);
        engage(r, "hover", false);
      },
      down: (id, e) => {
        if (e.button !== 0) return;
        const r = rigFor(id);
        r.press.set(1);
        r.lrx.set(0);
        r.lry.set(0);
      },
      up: (id) => rigFor(id).press.set(0),
      focus: (id, el) => {
        if (lightbox) loadLightbox();
        let visible = true;
        try {
          visible = el.matches(":focus-visible");
        } catch {
          /* older engines: treat focus as keyboard focus */
        }
        if (visible) engage(rigFor(id), "focus", true);
      },
      blur: (id) => engage(rigFor(id), "focus", false),
      open,
    }),
    [open, rigFor, lightbox],
  );

  /** Where the photo should land when the lightbox closes on item `i`: its card, facing the viewer. */
  const returnRect = useCallback(
    (i: number): RectLike | null => {
      const id = items[i]?.id;
      if (!id) return null;
      const onScreen = (r: RectLike) =>
        r.width > 0 &&
        r.x + r.width > 0 &&
        r.x < window.innerWidth &&
        r.y + r.height > 0 &&
        r.y < window.innerHeight;
      if (mode === "mobile") {
        for (const key of [id, `fan:${id}`]) {
          const rect = buttons.current.get(key)?.getBoundingClientRect();
          if (rect && onScreen(rect)) return rect;
        }
        return null;
      }
      const r = rigs.get(id);
      const st = stage.current;
      const sec = section.current;
      if (!r || !st || !sec || !frame?.placements.some((p) => p.id === id))
        return null;
      const sr = sec.getBoundingClientRect();
      const near = 0.4 + r.z;
      const par = scene.parallax.get();
      const cx =
        sr.left +
        st.offsetLeft +
        r.x.get() +
        scene.px.get() * 28 * near * par +
        r.dx * 40 * scene.scroll.get();
      const cy =
        sr.top +
        st.offsetTop +
        r.y.get() +
        scene.py.get() * 20 * near * par +
        r.dy * 40 * scene.scroll.get();
      const w = r.w.get() * r.s.get();
      const h = r.h.get() * r.s.get();
      const rect = { x: cx - w / 2, y: cy - h / 2, width: w, height: h };
      return onScreen(rect) ? rect : null;
    },
    [items, mode, rigs, frame, scene],
  );

  const onCloseStart = useCallback(
    (i: number) => {
      setStageOpen(false);
      const r = rigs.get(items[i]?.id ?? "");
      if (!r || mode === "mobile") return;
      // It lands facing the viewer, then settles back into its orbit.
      r.lift.jump(0);
      r.face.jump(1);
      r.lrx.jump(0);
      r.lry.jump(0);
      engage(r, "land", true);
    },
    [items, mode, rigs],
  );

  const onClose = useCallback(
    (i: number) => {
      setBox(null);
      const id = items[i]?.id;
      if (!id) return;
      requestAnimationFrame(() => {
        buttons.current.get(id)?.focus({ preventScroll: true });
        const r = rigs.get(id);
        if (r) engage(r, "land", false);
      });
    },
    [items, rigs],
  );

  const register = useCallback((key: string, el: HTMLElement | null) => {
    if (el) buttons.current.set(key, el);
    else buttons.current.delete(key);
  }, []);
  const setDeckFloats = useCallback((t: FloatTarget[] | null) => {
    deckFloats.current = t;
  }, []);

  /* ---------------------------------------------------------------- render */

  const hiddenId = box ? (items[box.index]?.id ?? null) : null;
  const words = useMemo(() => splitWords(headline, { i: 0 }), [headline]);
  const placements = useMemo(
    () => [...(frame?.placements ?? [])].sort((a, b) => a.order - b.order),
    [frame],
  );
  const priorities = useMemo(() => {
    const byZ = [...placements].sort((a, b) => b.z - a.z).map((p) => p.id);
    return (id: string) => {
      const rank = byZ.indexOf(id);
      return rank < 3 ? "high" : rank >= byZ.length - 4 ? "lazy" : "auto";
    };
  }, [placements]);
  const effLayout = mode === "tablet" ? "arc" : layout;

  return (
    <section
      ref={section}
      className={className ? `pc-root ${className}` : "pc-root"}
      data-pc-theme={theme}
      data-pc-mode={mode ?? undefined}
      data-pc-layout={effLayout}
      data-pc-open={stageOpen || undefined}
      aria-labelledby={headingId}
      style={
        accent ? ({ "--pc-accent-base": accent } as CSSProperties) : undefined
      }
    >
      <div className="pc-backdrop" aria-hidden="true" />
      <div ref={stage} className="pc-stage">
        <motion.div
          ref={head}
          className="pc-head"
          style={{ transform: headTransform }}
        >
          {eyebrow && (
            <p className="pc-eyebrow">
              <span className="pc-eyebrow-dot" aria-hidden="true" />
              {eyebrow}
            </p>
          )}
          <Heading
            id={headingId}
            className="pc-headline"
          >
            {words}
          </Heading>
          {subheadline && (
            <p className="pc-sub">
              {subheadline}
            </p>
          )}
          {cta && (
            <div className="pc-cta">
              <a className="pc-btn" href={cta.href}>
                {cta.label}
              </a>
              {cta.secondary && (
                <a className="pc-link" href={cta.secondary.href}>
                  {cta.secondary.label}
                  <svg
                    viewBox="0 0 12 12"
                    width="12"
                    height="12"
                    aria-hidden="true"
                  >
                    <path
                      d="M2.5 6h7M6.5 3l3 3-3 3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
              )}
            </div>
          )}
        </motion.div>
        <div className="pc-band" aria-hidden="true" />
        {near && mode !== "mobile" && (
          <div className="pc-cards" role="group" aria-label={galleryLabel}>
            {placements.map((p) => {
              const item = items[p.index];
              return (
                <PerspectiveCard
                  key={p.id}
                  item={item}
                  placement={p}
                  rig={rigFor(p.id)}
                  handlers={handlers}
                  priority={priorities(p.id)}
                  hidden={hiddenId === p.id}
                  as={!lightbox && item.href ? "a" : "button"}
                  zoom={lightbox}
                  renderImage={renderImage}
                  registerButton={register}
                />
              );
            })}
          </div>
        )}
        <div className="pc-mobile">
          {near && mode === "mobile" && (
            <Suspense fallback={null}>
              <PerspectiveDeck
                items={items}
                scene={scene}
                entered={enter}
                reduced={reduced}
                label={galleryLabel}
                hiddenId={hiddenId}
                onOpen={open}
                register={register}
                floats={setDeckFloats}
                renderImage={renderImage}
              />
            </Suspense>
          )}
        </div>
      </div>
      {lightbox && box && (
        <Suspense fallback={null}>
          <PerspectiveLightbox
            items={items}
            index={box.index}
            originRect={box.origin}
            onIndexChange={(index) => setBox((b) => (b ? { ...b, index } : b))}
            onCloseStart={onCloseStart}
            onClose={onClose}
            returnRect={returnRect}
            theme={theme}
            accent={accent}
            reducedMotion={reduced}
            cardRadius={mode === "mobile" ? 12 : 14}
          />
        </Suspense>
      )}
    </section>
  );
}
