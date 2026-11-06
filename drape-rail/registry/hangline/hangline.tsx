"use client";

// Hangline: a clothing rail for fashion stores.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { defaultFormatPrice, defaultLabels } from "./labels";
import { modeFor, roomGeometry, type Mode, type RoomGeometry } from "./layout";
import { RailMotion } from "./motion";
import { Room, type RoomHandle } from "./room";
import type { Accessory, BagLine, Colourway, HanglineLabels, HanglineProps, Garment, Size } from "./types";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Fmt = (amount: number, currency: string) => string;

const prefersReduced = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const isReview = () => typeof window !== "undefined" && !!(window as unknown as { __HL_REVIEW__?: boolean }).__HL_REVIEW__;

export default function Hangline(props: HanglineProps & { barExtra?: ReactNode }) {
  const { garments, accessories = [], theme = "auto", accent = "#7A2632", still, wheel = "page" } = props;
  const labels: HanglineLabels = { ...defaultLabels, ...props.labels };
  const fmt: Fmt = props.formatPrice ?? defaultFormatPrice;
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<RoomHandle>(null);
  const engineRef = useRef<RailMotion | null>(null);
  const [width, setWidth] = useState<number | null>(null);
  const [scene, setScene] = useState<{ w: number; h: number } | null>(null);
  const startIndex = Math.max(0, Math.min(garments.length - 1, still?.index ?? 0));
  const [shown, setShown] = useState(startIndex);
  const [open] = useState(!!still?.open);
  const [view] = useState(still?.view ?? "worn");
  const [category] = useState(still?.category ?? "clothing");
  const [chosen] = useState<number | null>(still?.chosen ?? null);
  const [sizeGuide] = useState(!!still?.sizeGuide);
  const [bagOpen] = useState(!!still?.bag);
  const [sizes, setSizes] = useState<Record<string, string | null>>(() => (still?.size ? { [garments[startIndex].id]: still.size } : {}));
  const [colours, setColours] = useState<Record<string, number>>({});

  useIsoLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      setWidth(el.getBoundingClientRect().width);
      if (sceneRef.current) {
        const r = sceneRef.current.getBoundingClientRect();
        setScene((old) => (old && Math.abs(old.w - r.width) < 0.5 && Math.abs(old.h - r.height) < 0.5 ? old : { w: r.width, h: r.height }));
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (sceneRef.current) ro.observe(sceneRef.current);
    return () => ro.disconnect();
  }, [category]);

  const mode: Mode = width == null ? "wide" : modeFor(width);
  const g = useMemo(() => (scene && scene.w > 0 ? roomBox(scene.w, scene.h, mode) : null), [scene, mode]);

  // the rail's motion: one engine for the component's life
  useEffect(() => {
    const m = new RailMotion(startIndex, {
      count: garments.length,
      reduced: prefersReduced(),
      onFrame: (mm) => roomRef.current?.paint(mm),
      onIndex: (i) => setShown(i),
    });
    if (still?.hover != null) {
      const i = startIndex + 1 + still.hover;
      if (i < garments.length) {
        m.hover[i] = 1;
        m.hoverTarget[i] = 1;
      }
    }
    engineRef.current = m;
    if (isReview()) (window as unknown as { __hl: RailMotion }).__hl = m;
    roomRef.current?.paint(m);
    return () => m.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [garments.length]);

  // paint once whenever the room is laid out again
  useIsoLayoutEffect(() => {
    if (g && engineRef.current) roomRef.current?.paint(engineRef.current);
  }, [g, colours]);

  const colourOf = useCallback((gm: Garment) => gm.colourways[Math.min(colours[gm.id] ?? 0, gm.colourways.length - 1)], [colours]);
  const garment = garments[shown];
  const cw = colourOf(garment);
  const size = sizes[garment.id] ?? null;
  const setSizeFor = useCallback((id: string, s: string) => setSizes((o) => ({ ...o, [id]: s })), []);
  const setColourFor = useCallback((id: string, i: number) => setColours((o) => ({ ...o, [id]: i })), []);
  const setSize = useCallback((s: string) => setSizeFor(garment.id, s), [garment.id, setSizeFor]);
  const setColour = useCallback((i: number) => setColourFor(garment.id, i), [garment.id, setColourFor]);
  const [reduced] = useState(prefersReduced);
  const bagLines: BagLine[] = useMemo(() => demoBag(garments, accessories, bagOpen), [garments, accessories, bagOpen]);

  const go = useCallback((n: number) => engineRef.current?.go(n), []);
  const onPiecePointer = useCallback((i: number | null) => {
    const m = engineRef.current;
    if (!m || m.dragging) return;
    // only queued pieces answer the pointer; the front piece is already in front
    m.setHover(i != null && i - m.target > 0.6 ? i : null);
  }, []);
  const dragged = useRef(false);
  const onPieceClick = useCallback((i: number, e: React.MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // let the browser open the link
    e.preventDefault();
    if (dragged.current) return;
    const m = engineRef.current;
    if (!m) return;
    if (i !== Math.round(m.target)) {
      m.setHover(null);
      m.goTo(i);
    }
  }, []);

  useRailInput(sceneRef, engineRef, dragged, g, wheel, category === "clothing" && !open);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const rtl = props.dir === "rtl";
      if (e.key === "ArrowRight") {
        go(rtl ? -1 : 1);
        e.preventDefault();
      } else if (e.key === "ArrowLeft") {
        go(rtl ? 1 : -1);
        e.preventDefault();
      }
    },
    [go, props.dir],
  );

  const style = {
    "--hl-accent": accent,
    ...(props.wall?.src ? { "--hl-wall-src": `url(${props.wall.src})` } : {}),
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      className={["hl", props.className].filter(Boolean).join(" ")}
      data-mode={mode}
      data-narrow={width != null && width < 384 ? true : undefined}
      data-theme={theme}
      data-open={open || undefined}
      data-category={category}
      data-bag={bagOpen || undefined}
      dir={props.dir}
      style={style}
      onKeyDown={onKeyDown}
    >
      <TopBar storeName={props.storeName} category={category} labels={labels} bagCount={bagLines.reduce((n, l) => n + l.quantity, 0)} extra={props.barExtra} />
      <div className="hl-body">
        {category === "clothing" ? (
          <>
            <section ref={sceneRef} className="hl-scene" aria-roledescription="carousel" aria-label={labels.rail}>
              {g ? (
                <Room
                  g={g}
                  garments={garments}
                  colourOf={colourOf}
                  colourKey={JSON.stringify(colours)}
                  fmt={fmt}
                  handle={roomRef}
                  onPiecePointer={onPiecePointer}
                  onPieceClick={onPieceClick}
                />
              ) : null}
            </section>
            {open ? (
              <DetailPanel garment={garment} cw={cw} colour={colours[garment.id] ?? 0} setColour={setColour} view={view} labels={labels} fmt={fmt} accessories={accessories} size={size} setSize={setSize} mode={mode} />
            ) : (
              <RailPanel
                garments={garments}
                index={shown}
                colourOf={colourOf}
                colours={colours}
                setColourFor={setColourFor}
                sizes={sizes}
                setSizeFor={setSizeFor}
                labels={labels}
                fmt={fmt}
                heading={props.heading}
                eyebrow={props.eyebrow}
                onStep={go}
                reduced={reduced}
              />
            )}
          </>
        ) : (
          <TrayStation accessories={accessories} chosen={chosen} labels={labels} fmt={fmt} tray={props.tray} mode={mode} />
        )}
      </div>
      {sizeGuide && garment.sizeChart ? <SizeGuideSheet garment={garment} labels={labels} mode={mode} /> : null}
      {bagOpen ? <BagSheet lines={bagLines} labels={labels} fmt={fmt} mode={mode} /> : null}
    </div>
  );
}

/** The scene covers the whole body on wide and stacked screens, so the panel sits on the same wall with no
 * seam; the rail and its pieces are placed in the room's own share of it. */
function roomBox(w: number, h: number, mode: Mode): RoomGeometry {
  if (mode === "wide") return roomGeometry(w * 0.6, h, mode, w, h);
  if (mode === "stacked") return roomGeometry(w, h * 0.6, mode, w, h);
  return roomGeometry(w, h, mode, w, h);
}

/** Drag and swipe with flick momentum, the horizontal wheel or trackpad, and the vertical wheel when the
 * host asks for it. Touch scrolls the page vertically: the axis is decided in the first 10 px (L-MSWM: the
 * flick is timed with the events' own timeStamp). */
function useRailInput(
  sceneRef: React.RefObject<HTMLDivElement | null>,
  engineRef: React.RefObject<RailMotion | null>,
  dragged: React.RefObject<boolean>,
  g: RoomGeometry | null,
  wheel: "page" | "rail",
  active: boolean,
) {
  useEffect(() => {
    const el = sceneRef.current;
    if (!el || !g || !active) return;
    const perStep = Math.max(90, 0.17 * g.W); // px of drag for one piece
    let id = -1;
    let x0 = 0;
    let y0 = 0;
    let pos0 = 0;
    let axis: "x" | "y" | null = null;
    let samples: { t: number; x: number }[] = [];
    const dirOf = () => (getComputedStyle(el).direction === "rtl" ? -1 : 1);
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || id !== -1) return;
      const m = engineRef.current;
      if (!m) return;
      id = e.pointerId;
      x0 = e.clientX;
      y0 = e.clientY;
      pos0 = m.pos;
      axis = null;
      samples = [{ t: e.timeStamp, x: e.clientX }];
      dragged.current = false;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const m = engineRef.current;
      if (!m) return;
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (!axis) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (axis === "y") {
          id = -1;
          return;
        }
        el.setPointerCapture(e.pointerId);
        m.setHover(null);
        dragged.current = true;
      }
      samples.push({ t: e.timeStamp, x: e.clientX });
      while (samples.length > 2 && e.timeStamp - samples[0].t > 90) samples.shift();
      const first = samples[0];
      const vpx = e.timeStamp > first.t ? ((e.clientX - first.x) / (e.timeStamp - first.t)) * 1000 : 0;
      const d = dirOf();
      m.drag(pos0 - (d * dx) / perStep, (-d * vpx) / perStep);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      const m = engineRef.current;
      if (!m || axis !== "x") return;
      const last = samples[samples.length - 1];
      const first = samples[0];
      const stale = e.timeStamp - last.t > 60; // the finger stopped before it lifted: no flick
      const vpx = !stale && last.t > first.t ? ((last.x - first.x) / (last.t - first.t)) * 1000 : 0;
      m.release((-dirOf() * vpx) / perStep);
      // the click that follows a drag must not choose a piece
      window.setTimeout(() => (dragged.current = false), 0);
    };
    let wheelTimer = 0;
    let wheelPos: number | null = null;
    const onWheel = (e: WheelEvent) => {
      const m = engineRef.current;
      if (!m) return;
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!horizontal && wheel !== "rail") return; // the page scrolls: hijacking it is bad manners
      e.preventDefault();
      const d = horizontal ? e.deltaX : e.deltaY;
      const px = d * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1);
      if (!horizontal && Math.abs(px) >= 50) {
        m.go(Math.sign(px)); // a mouse wheel's notch: one piece per notch, chained into one move
        return;
      }
      if (wheelPos == null) wheelPos = m.pos;
      wheelPos += (dirOf() * px) / (perStep * 1.4);
      m.drag(wheelPos, 0);
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        wheelPos = null;
        m.release(0);
      }, 110);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", onWheel);
      window.clearTimeout(wheelTimer);
    };
  }, [sceneRef, engineRef, dragged, g, wheel, active]);
}

// ---------------------------------------------------------------- top bar

function TopBar({ storeName, category, labels, bagCount, extra }: {
  storeName?: ReactNode; category: "clothing" | "accessories"; labels: HanglineLabels; bagCount: number; extra?: ReactNode;
}) {
  return (
    <header className="hl-bar">
      <div className="hl-bar-store">{storeName}</div>
      <nav className="hl-switch" aria-label="Category">
        <button type="button" aria-pressed={category === "clothing"} className="hl-switch-item">{labels.clothing}</button>
        <button type="button" aria-pressed={category === "accessories"} className="hl-switch-item">{labels.accessories}</button>
        <span className="hl-switch-line" data-at={category} aria-hidden="true" />
      </nav>
      <div className="hl-bar-end">
        {extra}
        <button type="button" className="hl-bag-button">
          <BagIcon />
          <span>{labels.yourBag}</span>
          {bagCount > 0 ? <span className="hl-bag-count">{bagCount}</span> : null}
        </button>
      </div>
    </header>
  );
}

function BagIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
      <path d="M3.5 6.5h11l-.8 9h-9.4z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M6.5 6.5V5a2.5 2.5 0 0 1 5 0v1.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

// ---------------------------------------------------------------- panels

function Price({ amount, compareAt, currency, fmt }: { amount: number; compareAt?: number; currency: string; fmt: Fmt }) {
  return (
    <p className="hl-price">
      {compareAt ? <s className="hl-price-was">{fmt(compareAt, currency)}</s> : null}
      <span>{fmt(amount, currency)}</span>
    </p>
  );
}

function Swatches({ garment, colour, setColour, labels }: { garment: Garment; colour: number; setColour: (i: number) => void; labels: HanglineLabels }) {
  if (garment.colourways.length < 1) return null;
  return (
    <div className="hl-swatches" role="radiogroup" aria-label={labels.colour}>
      {garment.colourways.map((c, i) => (
        <button
          key={c.name}
          type="button"
          role="radio"
          aria-checked={i === colour}
          className="hl-swatch"
          onClick={() => setColour(i)}
        >
          <span className="hl-swatch-dot" style={{ background: c.swatch }} />
          <span className="hl-swatch-name">{c.name}</span>
        </button>
      ))}
    </div>
  );
}

export function SizeTiles({ sizes, value, onChange, labels }: { sizes: Size[]; value: string | null; onChange: (s: string) => void; labels: HanglineLabels }) {
  const only = sizes.length === 1 ? sizes[0].label : null;
  const current = value ?? only;
  return (
    <div className="hl-sizes" role="radiogroup" aria-label={labels.size}>
      {sizes.map((s) => (
        <button
          key={s.label}
          type="button"
          role="radio"
          aria-checked={current === s.label}
          aria-disabled={s.stock === 0 || undefined}
          className="hl-size"
          data-out={s.stock === 0 || undefined}
          onClick={() => s.stock > 0 && onChange(s.label)}
        >
          <span>{s.label}</span>
          {s.stock === 0 ? <span className="hl-sr">, {labels.soldOut}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function AddToBagPill({ size, labels, state = "idle" }: { size: string | null; labels: HanglineLabels; state?: "idle" | "adding" | "added" | "failed" }) {
  const ready = !!size;
  return (
    <button type="button" className="hl-pill" data-ready={ready || undefined} data-state={state} aria-disabled={!ready || undefined}>
      <span className="hl-pill-label">{state === "added" ? labels.inYourBag : ready ? labels.addToBag : labels.chooseSize}</span>
    </button>
  );
}

function RailPanel({ garments, index, colourOf, colours, setColourFor, sizes, setSizeFor, labels, fmt, heading, eyebrow, onStep, reduced }: {
  garments: Garment[]; index: number; colourOf: (g: Garment) => Colourway; colours: Record<string, number>;
  setColourFor: (id: string, i: number) => void; sizes: Record<string, string | null>; setSizeFor: (id: string, s: string) => void;
  labels: HanglineLabels; fmt: Fmt; heading?: ReactNode; eyebrow?: ReactNode; onStep: (n: number) => void; reduced: boolean;
}) {
  // The words change when the move passes its middle: the old ones go up and out in 120 ms, the new ones come
  // up in 180 ms. The block keeps its size (fixed in the styles), so nothing reflows while it changes.
  const [displayed, setDisplayed] = useState(index);
  const want = useRef(index);
  want.current = index;
  const swapRef = useRef<HTMLDivElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const busy = useRef(false);
  useEffect(() => {
    if (index === displayed || busy.current) return;
    const el = swapRef.current;
    if (!el || reduced || typeof el.animate !== "function") {
      setDisplayed(index);
      return;
    }
    busy.current = true;
    const up = index > displayed ? 1 : -1;
    const out = el.animate([{ transform: "none", opacity: 1 }, { transform: `translateY(${-10 * up}px)`, opacity: 0 }], { duration: 120, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
    numRef.current?.animate([{ transform: "none", opacity: 1 }, { transform: `translateY(${-8 * up}px)`, opacity: 0 }], { duration: 120, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
    out.onfinish = () => {
      setDisplayed(want.current);
      requestAnimationFrame(() => {
        el.animate([{ transform: `translateY(${12 * up}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 180, easing: "cubic-bezier(0,0,.2,1)" });
        numRef.current?.getAnimations().forEach((x) => x.cancel());
        numRef.current?.animate([{ transform: `translateY(${10 * up}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 180, easing: "cubic-bezier(0,0,.2,1)" });
        out.cancel();
        busy.current = false;
        if (want.current !== displayedRef.current) setTick((t) => t + 1);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, displayed]);
  const displayedRef = useRef(displayed);
  displayedRef.current = displayed;
  const [, setTick] = useState(0);
  const garment = garments[displayed];
  const cw = colourOf(garment);
  const total = garments.length;
  return (
    <aside className="hl-panel" aria-label={garment.name}>
      {eyebrow || heading ? (
        <div className="hl-intro">
          {eyebrow ? <p className="hl-eyebrow">{eyebrow}</p> : null}
          {heading ? <h2 className="hl-heading">{heading}</h2> : null}
        </div>
      ) : null}
      <div className="hl-piece-text">
        {total > 1 ? (
          <div className="hl-counter-row">
            <p className="hl-counter" aria-hidden="true">
              <span ref={numRef} className="hl-num hl-roll">{labels.counter(displayed + 1, total)}</span>
            </p>
            <div className="hl-arrows">
              <button type="button" className="hl-arrow" aria-label={labels.previous} disabled={index === 0} onClick={() => onStep(-1)}>
                <Chevron dir={-1} />
              </button>
              <button type="button" className="hl-arrow" aria-label={labels.next} disabled={index === total - 1} onClick={() => onStep(1)}>
                <Chevron dir={1} />
              </button>
            </div>
          </div>
        ) : null}
        <div ref={swapRef} className="hl-swap">
          <h3 className="hl-name">{garment.name}</h3>
          <Price amount={garment.price} compareAt={garment.compareAtPrice} currency={garment.currency} fmt={fmt} />
          <Swatches garment={garment} colour={colours[garment.id] ?? 0} setColour={(i) => setColourFor(garment.id, i)} labels={labels} />
          {garment.description ? <p className="hl-line hl-line-wide">{garment.description}</p> : null}
          <SizeTiles key={garment.id} sizes={cw.sizes} value={sizes[garment.id] ?? null} onChange={(v) => setSizeFor(garment.id, v)} labels={labels} />
        </div>
        <div className="hl-actions">
          <AddToBagPill key={garment.id} size={sizes[garment.id] ?? (cw.sizes.length === 1 ? cw.sizes[0].label : null)} labels={labels} />
          <a className="hl-see" href={garment.href}>
            {labels.seePiece}
            <Chevron dir={1} small />
          </a>
        </div>
        {garment.description ? <p className="hl-line hl-line-phone">{garment.description}</p> : null}
      </div>
      <p className="hl-demo-line">{labels.demoLine}</p>
    </aside>
  );
}

function Chevron({ dir, small }: { dir: 1 | -1; small?: boolean }) {
  const s = small ? 12 : 16;
  return (
    <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="hl-chevron">
      <path d={dir === 1 ? "M6 3.5 10.5 8 6 12.5" : "M10 3.5 5.5 8 10 12.5"} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DetailPanel({ garment, cw, colour, setColour, view, labels, fmt, accessories, size, setSize, mode }: {
  garment: Garment; cw: Colourway; colour: number; setColour: (i: number) => void; view: "worn" | "back" | "detail";
  labels: HanglineLabels; fmt: Fmt; accessories: Accessory[]; size: string | null; setSize: (s: string) => void; mode: Mode;
}) {
  const tabs = cw.gallery.map((gi) => ({ gi, label: gi.kind === "worn" ? labels.worn : gi.kind === "back" ? labels.back : labels.upClose }));
  const active = tabs.find((t) => t.gi.kind === view) ?? tabs[0];
  const wear = (garment.wearWith ?? []).map((id) => accessories.find((a) => a.id === id || a.slug === id)).filter(Boolean).slice(0, 3) as Accessory[];
  return (
    <div className="hl-detail" role="dialog" aria-modal="false" aria-label={garment.name}>
      {mode === "phone" ? <span className="hl-handle" aria-hidden="true" /> : null}
      <div className="hl-detail-top">
        <button type="button" className="hl-back">
          <Chevron dir={-1} small />
          {labels.backToRail}
        </button>
      </div>
      <div className="hl-detail-grid">
        <figure className="hl-gallery">
          <div className="hl-gallery-frame" data-kind={active?.gi.kind}>
            {active ? (
              <img src={active.gi.src} srcSet={active.gi.srcSet} sizes="(min-width: 1100px) 30vw, 90vw" width={active.gi.width} height={active.gi.height} alt={active.gi.alt} />
            ) : null}
          </div>
          <div className="hl-tabs" role="tablist" aria-label="Views">
            {tabs.map((t) => (
              <button key={t.gi.kind} type="button" role="tab" aria-selected={t === active} className="hl-tab">
                {t.label}
              </button>
            ))}
          </div>
        </figure>
        <div className="hl-detail-info">
          <h3 className="hl-name">{garment.name}</h3>
          <Price amount={garment.price} compareAt={garment.compareAtPrice} currency={garment.currency} fmt={fmt} />
          {garment.description ? <p className="hl-line">{garment.description}</p> : null}
          <Swatches garment={garment} colour={colour} setColour={setColour} labels={labels} />
          <div className="hl-size-head">
            <span className="hl-label">{labels.size}</span>
            {garment.sizeChart ? <button type="button" className="hl-link">{labels.sizeGuide}</button> : null}
          </div>
          <SizeTiles sizes={cw.sizes} value={size} onChange={setSize} labels={labels} />
          <div className="hl-actions">
            <AddToBagPill size={size} labels={labels} />
            <button type="button" className="hl-save" aria-pressed="false" aria-label={labels.save}>
              <Heart />
            </button>
          </div>
          <dl className="hl-facts">
            {garment.material ? (<><dt>{labels.material}</dt><dd>{garment.material}</dd></>) : null}
            {garment.care ? (<><dt>{labels.care}</dt><dd>{garment.care}</dd></>) : null}
          </dl>
          {wear.length ? (
            <div className="hl-wear">
              <p className="hl-label">{labels.wearItWith}</p>
              <ul>
                {wear.map((a) => (
                  <li key={a.id}>
                    <a href={a.href} className="hl-wear-item">
                      <span className="hl-wear-thumb"><img src={a.photo.src} alt="" width={a.photo.width} height={a.photo.height} /></span>
                      <span className="hl-wear-name">{a.name}</span>
                      <span className="hl-wear-price">{fmt(a.price, a.currency)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Heart() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
      <path d="M9 15.2s-5.8-3.5-5.8-7.6A3.1 3.1 0 0 1 9 5.8a3.1 3.1 0 0 1 5.8 1.8c0 4.1-5.8 7.6-5.8 7.6z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

// ---------------------------------------------------------------- tray

function TrayStation({ accessories, chosen, labels, fmt, tray, mode }: {
  accessories: Accessory[]; chosen: number | null; labels: HanglineLabels; fmt: Fmt; tray?: { src: string }; mode: Mode;
}) {
  const a = chosen != null ? accessories[chosen] : null;
  const [variant, setVariant] = useState<string | null>(null);
  return (
    <>
      <section className="hl-tray-scene" data-chosen={a ? true : undefined} aria-label={labels.accessories}>
        <div className="hl-tray-wrap">
          <div className="hl-tray" style={tray ? ({ "--hl-tray-src": `url(${tray.src})` } as CSSProperties) : undefined}>
            <div className="hl-tray-light" aria-hidden="true" />
            {accessories.map((x, i) => (
              <a
                key={x.id}
                href={x.href}
                className="hl-tray-piece"
                data-chosen={i === chosen || undefined}
                data-dim={a && i !== chosen ? true : undefined}
                style={{ left: `${x.place.x * 100}%`, top: `${x.place.y * 100}%`, "--px": `${x.place.x * 100}%`, "--py": `${x.place.y * 100}%`, "--rot": `${x.place.rotation}deg` } as CSSProperties}
                aria-label={`${x.name}, ${fmt(x.price, x.currency)}`}
              >
                <img className="hl-tray-shadow" src={x.photo.shadow} alt="" aria-hidden="true" />
                <img className="hl-tray-img" src={x.photo.src} srcSet={x.photo.srcSet} sizes="20vw" width={x.photo.width} height={x.photo.height} alt={x.photo.alt} />
              </a>
            ))}
          </div>
        </div>
      </section>
      {a ? (
        <aside className="hl-panel hl-acc-panel" role="dialog" aria-label={a.name}>
          {mode === "phone" ? <span className="hl-handle" aria-hidden="true" /> : null}
          <div className="hl-acc-top">
            <p className="hl-counter"><span className="hl-num">{labels.counter((chosen ?? 0) + 1, accessories.length)}</span></p>
            <button type="button" className="hl-back">{labels.close}<CloseIcon /></button>
          </div>
          <h3 className="hl-name">{a.name}</h3>
          <Price amount={a.price} compareAt={a.compareAtPrice} currency={a.currency} fmt={fmt} />
          {a.description ? <p className="hl-line">{a.description}</p> : null}
          <div className="hl-acc-gallery">
            {a.gallery.map((gi, i) => (
              <span key={i} className="hl-acc-thumb" data-active={i === 0 || undefined}>
                <img src={gi.src} srcSet={gi.srcSet} sizes="200px" width={gi.width} height={gi.height} alt={gi.alt} />
              </span>
            ))}
          </div>
          {a.variants ? (
            <>
              <p className="hl-label">{a.variants.label}</p>
              <SizeTiles sizes={a.variants.options} value={variant} onChange={setVariant} labels={labels} />
            </>
          ) : null}
          <div className="hl-actions">
            <AddToBagPill size={a.variants ? variant : "one"} labels={labels} />
            <button type="button" className="hl-save" aria-pressed="false" aria-label={labels.save}><Heart /></button>
          </div>
          <p className="hl-demo-line">{labels.demoLine}</p>
        </aside>
      ) : (
        <aside className="hl-panel hl-tray-intro">
          <div className="hl-intro">
            <p className="hl-eyebrow">{labels.accessories}</p>
            <h2 className="hl-heading">Finish the look.</h2>
          </div>
          <p className="hl-line">Hats, chains and small bags, laid out on the table beside the rail. Pick one up to see it close.</p>
          <p className="hl-demo-line">{labels.demoLine}</p>
        </aside>
      )}
    </>
  );
}

function CloseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
      <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

// ---------------------------------------------------------------- sheets

export function SizeGuide({ garment, labels }: { garment: Garment; labels: HanglineLabels }) {
  const c = garment.sizeChart!;
  const cols = (["chest", "waist", "length", "sleeve"] as const).filter((k) => c.rows.some((r) => r[k] != null));
  const names: Record<string, string> = { chest: "Chest", waist: "Waist", length: "Length", sleeve: "Sleeve" };
  return (
    <>
      <div className="hl-sheet-head">
        <h3 className="hl-sheet-title">{labels.sizeGuide}</h3>
        <div className="hl-units" role="radiogroup" aria-label="Units">
          <button type="button" role="radio" aria-checked={c.unit === "cm"}>cm</button>
          <button type="button" role="radio" aria-checked={c.unit === "in"}>in</button>
        </div>
      </div>
      <p className="hl-line">{garment.name}. Garment measurements, laid flat and doubled.</p>
      <table className="hl-table">
        <thead>
          <tr>
            <th scope="col">{labels.size}</th>
            {cols.map((k) => <th key={k} scope="col">{names[k]}</th>)}
          </tr>
        </thead>
        <tbody>
          {c.rows.map((r) => (
            <tr key={r.size}>
              <th scope="row">{r.size}</th>
              {cols.map((k) => <td key={k} className="hl-num">{r[k] ?? "–"}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {c.fitNote ? <p className="hl-fit">{c.fitNote}</p> : null}
    </>
  );
}

function SizeGuideSheet({ garment, labels, mode }: { garment: Garment; labels: HanglineLabels; mode: Mode }) {
  return (
    <div className="hl-overlay" data-kind="guide">
      <div className="hl-scrim" />
      <div className="hl-sheet" role="dialog" aria-modal="true" aria-label={labels.sizeGuide}>
        {mode === "phone" ? <span className="hl-handle" aria-hidden="true" /> : null}
        <button type="button" className="hl-sheet-close" aria-label={labels.close}><CloseIcon /></button>
        <SizeGuide garment={garment} labels={labels} />
      </div>
    </div>
  );
}

export function BagDrawer({ lines, labels, fmt }: { lines: BagLine[]; labels: HanglineLabels; fmt: Fmt }) {
  const subtotal = lines.reduce((n, l) => n + l.price * l.quantity, 0);
  const currency = lines[0]?.currency ?? "EUR";
  return (
    <>
      <div className="hl-sheet-head">
        <h3 className="hl-sheet-title">{labels.yourBag}</h3>
      </div>
      {lines.length === 0 ? <p className="hl-line">{labels.bagEmpty}</p> : (
        <ul className="hl-lines">
          {lines.map((l) => (
            <li key={l.key} className="hl-bag-line">
              <span className="hl-bag-thumb"><img src={l.thumb.src} alt="" width={l.thumb.width} height={l.thumb.height} /></span>
              <span className="hl-bag-text">
                <span className="hl-bag-name">{l.name}</span>
                <span className="hl-bag-meta">{[l.colour, l.size].filter(Boolean).join(" · ")}</span>
                <span className="hl-qty" role="group" aria-label={labels.quantity}>
                  <button type="button" aria-label="One less">−</button>
                  <span className="hl-num">{l.quantity}</span>
                  <button type="button" aria-label="One more">+</button>
                </span>
              </span>
              <span className="hl-bag-right">
                <span className="hl-num">{fmt(l.price * l.quantity, l.currency)}</span>
                <button type="button" className="hl-link">{labels.remove}</button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="hl-bag-foot">
        <p className="hl-subtotal"><span>{labels.subtotal}</span><span className="hl-num">{fmt(subtotal, currency)}</span></p>
        <button type="button" className="hl-pill" data-ready><span className="hl-pill-label">{labels.checkout}</span></button>
        <p className="hl-demo-line">{labels.demoLine}</p>
      </div>
    </>
  );
}

function BagSheet({ lines, labels, fmt, mode }: { lines: BagLine[]; labels: HanglineLabels; fmt: Fmt; mode: Mode }) {
  return (
    <div className="hl-overlay" data-kind="bag">
      <div className="hl-scrim" />
      <div className="hl-sheet hl-bag-sheet" role="dialog" aria-modal="true" aria-label={labels.yourBag}>
        {mode === "phone" ? <span className="hl-handle" aria-hidden="true" /> : null}
        <button type="button" className="hl-sheet-close" aria-label={labels.close}><CloseIcon /></button>
        <BagDrawer lines={lines} labels={labels} fmt={fmt} />
      </div>
    </div>
  );
}

function demoBag(garments: Garment[], accessories: Accessory[], on: boolean): BagLine[] {
  if (!on) return [];
  const out: BagLine[] = [];
  const g0 = garments[0];
  const g2 = garments[2];
  if (g0) out.push({ key: "a", kind: "garment", slug: g0.slug, name: g0.name, price: g0.price, currency: g0.currency, colour: g0.colourways[0].name, size: "S", quantity: 1, thumb: g0.colourways[0].photo });
  if (g2) out.push({ key: "b", kind: "garment", slug: g2.slug, name: g2.name, price: g2.price, currency: g2.currency, colour: g2.colourways[0].name, size: "M", quantity: 1, thumb: g2.colourways[0].photo });
  const a = accessories[1];
  if (a) out.push({ key: "c", kind: "accessory", slug: a.slug, name: a.name, price: a.price, currency: a.currency, size: a.variants?.options[0]?.label, quantity: 1, thumb: a.photo });
  return out;
}
