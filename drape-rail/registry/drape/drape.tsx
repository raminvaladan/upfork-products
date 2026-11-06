"use client";

// Drape: a clothing rail for fashion stores. P1 draws every state still; motion comes in P2.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Hook, HOOK_STEM_OFFSET } from "./hook";
import { defaultFormatPrice, defaultLabels } from "./labels";
import {
  modeFor,
  onWall,
  project,
  queueHook,
  QUEUE_TURN,
  RAIL_ANGLE,
  roomGeometry,
  scaleAt,
  type Mode,
  type RoomGeometry,
  type Vec3,
} from "./layout";
import type { Accessory, BagLine, Colourway, DrapeLabels, DrapeProps, Garment, Size } from "./types";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const RAIL_T = 0.0105; // rail thickness, share of the scene height

type Fmt = (amount: number, currency: string) => string;

export default function Drape(props: DrapeProps & { barExtra?: ReactNode }) {
  const { garments, accessories = [], theme = "auto", accent = "#7A2632", still } = props;
  const labels: DrapeLabels = { ...defaultLabels, ...props.labels };
  const fmt: Fmt = props.formatPrice ?? defaultFormatPrice;
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  const [scene, setScene] = useState<{ w: number; h: number } | null>(null);
  const [index] = useState(still?.index ?? 0);
  const [hover] = useState<number | null>(still?.hover ?? null);
  const [open] = useState(!!still?.open);
  const [view] = useState(still?.view ?? "worn");
  const [category] = useState(still?.category ?? "clothing");
  const [chosen] = useState<number | null>(still?.chosen ?? null);
  const [sizeGuide] = useState(!!still?.sizeGuide);
  const [bagOpen] = useState(!!still?.bag);
  const [pickedSize, setPickedSize] = useState<string | null>(still?.size ?? null);
  const [colour, setColour] = useState(0);

  useIsoLayoutEffect(() => {
    const el = rootRef.current;
    const sc = sceneRef.current;
    if (!el) return;
    const measure = () => {
      setWidth(el.getBoundingClientRect().width);
      if (sceneRef.current) {
        const r = sceneRef.current.getBoundingClientRect();
        setScene({ w: r.width, h: r.height });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (sc) ro.observe(sc);
    return () => ro.disconnect();
  }, []);

  const mode: Mode = width == null ? "wide" : modeFor(width);
  const garment = garments[Math.min(index, garments.length - 1)];
  const cw = garment.colourways[Math.min(colour, garment.colourways.length - 1)];
  const bagLines: BagLine[] = useMemo(() => demoBag(garments, accessories, bagOpen), [garments, accessories, bagOpen]);
  const style = {
    "--dr-accent": accent,
    ...(props.wall?.src ? { "--dr-wall-src": `url(${props.wall.src})` } : {}),
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      className={["dr", props.className].filter(Boolean).join(" ")}
      data-mode={mode}
      data-narrow={width != null && width < 384 ? true : undefined}
      data-theme={theme}
      data-open={open || undefined}
      data-category={category}
      data-bag={bagOpen || undefined}
      dir={props.dir}
      style={style}
    >
      <TopBar
        storeName={props.storeName}
        category={category}
        labels={labels}
        bagCount={bagLines.reduce((n, l) => n + l.quantity, 0)}
        extra={props.barExtra}
      />
      <div className="dr-body">
        {category === "clothing" ? (
          <>
            <section
              ref={sceneRef}
              className="dr-scene"
              aria-roledescription="carousel"
              aria-label={labels.rail}
            >
              {scene && scene.w > 0 ? (
                <Room
                  g={roomBox(scene.w, scene.h, mode)}
                  garments={garments}
                  index={index}
                  hover={hover}
                  open={open}
                  colour={colour}
                  fmt={fmt}
                />
              ) : null}
            </section>
            {open ? (
              <DetailPanel
                garment={garment}
                cw={cw}
                colour={colour}
                setColour={setColour}
                view={view}
                labels={labels}
                fmt={fmt}
                accessories={accessories}
                size={pickedSize}
                setSize={setPickedSize}
                mode={mode}
              />
            ) : (
              <RailPanel
                garment={garment}
                cw={cw}
                colour={colour}
                setColour={setColour}
                index={index}
                total={garments.length}
                labels={labels}
                fmt={fmt}
                heading={props.heading}
                eyebrow={props.eyebrow}
                size={pickedSize}
                setSize={setPickedSize}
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

// ---------------------------------------------------------------- top bar

function TopBar({ storeName, category, labels, bagCount, extra }: {
  storeName?: ReactNode; category: "clothing" | "accessories"; labels: DrapeLabels; bagCount: number; extra?: ReactNode;
}) {
  return (
    <header className="dr-bar">
      <div className="dr-bar-store">{storeName}</div>
      <nav className="dr-switch" aria-label="Category">
        <button type="button" aria-pressed={category === "clothing"} className="dr-switch-item">{labels.clothing}</button>
        <button type="button" aria-pressed={category === "accessories"} className="dr-switch-item">{labels.accessories}</button>
        <span className="dr-switch-line" data-at={category} aria-hidden="true" />
      </nav>
      <div className="dr-bar-end">
        {extra}
        <button type="button" className="dr-bag-button">
          <BagIcon />
          <span>{labels.yourBag}</span>
          {bagCount > 0 ? <span className="dr-bag-count">{bagCount}</span> : null}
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

// ---------------------------------------------------------------- the room

type PieceDraw = {
  key: string;
  garment: Garment;
  cw: Colourway;
  at: Vec3; // on the bar
  turn: number;
  depth: number; // 0 front, 1 the far end of the visible queue
  front: boolean;
  hovered: boolean;
};

function Room({ g, garments, index, hover, open, colour, fmt }: {
  g: RoomGeometry; garments: Garment[]; index: number; hover: number | null; open: boolean; colour: number; fmt: Fmt;
}) {
  const pieces: PieceDraw[] = [];
  const queue = open ? [] : garments.slice(index + 1, index + 1 + g.visible);
  queue.forEach((gm, k) => {
    const shift = hover != null && k > hover ? 0.055 * g.H : 0; // the line parts behind a hovered piece
    const at = queueHook({ ...g, firstGap: g.firstGap + shift / 1 }, k);
    pieces.push({
      key: gm.id, garment: gm, cw: gm.colourways[0], at,
      turn: hover === k ? QUEUE_TURN + 16 : QUEUE_TURN,
      depth: (k + 1) / (g.visible + 1), front: false, hovered: hover === k,
    });
  });
  const fg = garments[index];
  pieces.push({
    key: fg.id, garment: fg, cw: fg.colourways[Math.min(colour, fg.colourways.length - 1)], at: g.front,
    turn: 0, depth: 0, front: true, hovered: false,
  });
  // far to near, so the 3D sort has an easy job and the DOM order matches it
  const drawOrder = [...pieces].sort((a, b) => a.at.z - b.at.z);
  const hovered = pieces.find((p) => p.hovered);
  return (
    <>
      <div className="dr-stage" style={{ perspective: `${g.P}px`, perspectiveOrigin: `${g.ox}px ${g.oy}px` }}>
        <div className="dr-world">
          <Wall g={g} pieces={pieces} />
          <Rail g={g} />
          {drawOrder.map((p) => (
            <Piece key={p.key} g={g} p={p} />
          ))}
        </div>
      </div>
      {hovered ? <HoverTag g={g} p={hovered} fmt={fmt} /> : null}
    </>
  );
}

function pieceSize(g: RoomGeometry, cw: Colourway) {
  return { w: cw.photo.width * g.pxPerSource, h: cw.photo.height * g.pxPerSource };
}

function Piece({ g, p }: { g: RoomGeometry; p: PieceDraw }) {
  const { w, h } = pieceSize(g, p.cw);
  const ph = p.cw.photo;
  const left = HOOK_STEM_OFFSET * g.hookH - ph.hook[0] * w;
  const top = g.hookH - ph.hook[1] * h;
  const tint = p.front ? 0 : 0.03 + 0.1 * p.depth; // aerial perspective, up to about 10% of the wall's tone
  const sizes = p.front ? `${Math.round(w)}px` : `${Math.round(w * 0.6)}px`;
  return (
    <a
      href={p.garment.href}
      className="dr-piece"
      data-front={p.front || undefined}
      data-hovered={p.hovered || undefined}
      tabIndex={p.front ? 0 : -1}
      aria-label={p.garment.name}
      style={{ transform: `translate3d(${p.at.x}px, ${p.at.y}px, ${p.at.z}px) rotateY(${p.turn}deg)` }}
    >
      {!p.front ? (
        // a soft contact shadow just behind the piece: it falls on the piece behind it in the line (V5)
        <img
          className="dr-contact"
          src={ph.shadow.near}
          alt=""
          aria-hidden="true"
          style={{
            left: left - (ph.shadow.pad ?? 0.18) * w,
            top: top - (ph.shadow.pad ?? 0.18) * w,
            width: w * (1 + 2 * (ph.shadow.pad ?? 0.18)),
            height: h + 2 * (ph.shadow.pad ?? 0.18) * w,
            transform: `translate3d(${0.05 * w}px, ${0.015 * h}px, ${-0.07 * w}px)`,
          }}
        />
      ) : null}
      <span className="dr-photo" style={{ left, top, width: w, height: h }}>
        <img src={ph.src} srcSet={ph.srcSet} sizes={sizes} width={ph.width} height={ph.height} alt={ph.alt} draggable={false} decoding="async" />
        {tint > 0 ? (
          <span
            className="dr-tint"
            aria-hidden="true"
            style={{ "--dr-t": tint, WebkitMaskImage: `url(${ph.src})`, maskImage: `url(${ph.src})` } as CSSProperties}
          />
        ) : null}
      </span>
      <Hook height={g.hookH} id={`h-${p.key}`} />
    </a>
  );
}

function Rail({ g }: { g: RoomGeometry }) {
  const t = RAIL_T * g.H;
  const dx = g.railEnd.x - g.railStart.x;
  const dz = g.railEnd.z - g.railStart.z;
  const len = Math.hypot(dx, dz);
  const armLen = g.front.z - g.armRoot.z;
  const capOut = 0.012 * g.H; // the arm runs a little past the front hook
  const curl = (9 / 83) * g.hookH * 0; // the bar passes through the curl, right under its inner top
  return (
    <>
      <div
        className="dr-bar-under"
        style={{ width: len, height: t, transform: `translate3d(${g.railStart.x}px, ${g.railY + t}px, ${g.railStart.z}px) rotateY(${RAIL_ANGLE}deg) rotateX(-90deg)` }}
      />
      <div
        className="dr-bar-steel dr-rail"
        style={{ width: len, height: t, transform: `translate3d(${g.railStart.x}px, ${g.railY + curl}px, ${g.railStart.z}px) rotateY(${RAIL_ANGLE}deg)` }}
      />
      <div
        className="dr-bar-steel dr-arm"
        style={{ width: armLen + capOut, height: t, transform: `translate3d(${g.front.x}px, ${g.railY}px, ${g.front.z + capOut}px) rotateY(90deg)` }}
      />
      <div
        className="dr-bar-under dr-arm-under"
        style={{ width: t, height: armLen + capOut, transform: `translate3d(${g.front.x - t / 2}px, ${g.railY + t}px, ${g.front.z + capOut}px) rotateX(-90deg)` }}
      />
      <div
        className="dr-arm-cap"
        style={{ width: t * 1.05, height: t * 1.05, transform: `translate3d(${g.front.x - t * 0.525}px, ${g.railY - t * 0.025}px, ${g.front.z + capOut}px)` }}
      />
      {/* the wall bracket: a stub from the rail's end to the wall, and a plate */}
      <div
        className="dr-bar-steel dr-stub"
        style={{ width: g.railEnd.z - g.wallZ, height: t, transform: `translate3d(${g.railEnd.x}px, ${g.railY}px, ${g.railEnd.z}px) rotateY(90deg)` }}
      />
    </>
  );
}

function Wall({ g, pieces }: { g: RoomGeometry; pieces: PieceDraw[] }) {
  const s = scaleAt(g, g.wallZ);
  // world area seen at the wall's depth, with a margin
  const x0 = g.ox - g.ox / s - 0.1 * g.stageW;
  const x1 = g.ox + (g.stageW - g.ox) / s + 0.1 * g.stageW;
  const y0 = g.oy - g.oy / s - 0.1 * g.stageH;
  const y1 = g.oy + (g.stageH - g.oy) / s + 0.1 * g.stageH;
  const front = pieces.find((p) => p.front)!;
  const lamp = onWall(g, { x: g.front.x, y: g.front.y + 0.3 * g.H, z: g.front.z });
  const t = RAIL_T * g.H;
  const r0 = onWall(g, g.railStart);
  const r1 = onWall(g, g.railEnd);
  const railShadowLen = Math.hypot(r1.x - r0.x, r1.y - r0.y);
  const railShadowAngle = (Math.atan2(r1.y - r0.y, r1.x - r0.x) * 180) / Math.PI;
  const arm0 = onWall(g, g.armRoot);
  const arm1 = onWall(g, g.front);
  const armLen = Math.hypot(arm1.x - arm0.x, arm1.y - arm0.y);
  const armAngle = (Math.atan2(arm1.y - arm0.y, arm1.x - arm0.x) * 180) / Math.PI;
  return (
    <div
      className="dr-wall"
      style={{ left: x0, top: y0, width: x1 - x0, height: y1 - y0, transform: `translateZ(${g.wallZ}px)` }}
    >
      <div className="dr-wall-relief" />
      <div
        className="dr-wall-light"
        style={{ "--lx": `${((g.W * 0.05 - x0) / (x1 - x0)) * 100}%`, "--ly": `${((-g.H * 0.2 - y0) / (y1 - y0)) * 100}%` } as CSSProperties}
      />
      <div
        className="dr-wall-lamp"
        style={{ "--lx": `${((lamp.x - x0) / (x1 - x0)) * 100}%`, "--ly": `${((lamp.y - y0) / (y1 - y0)) * 100}%` } as CSSProperties}
      />
      {/* the rail's own soft line, and the arm's */}
      <div
        className="dr-shadow-line"
        style={{ left: r0.x - x0, top: r0.y - y0 + t * 0.5, width: railShadowLen, height: t * 1.6, transform: `rotate(${railShadowAngle}deg)` }}
      />
      <div
        className="dr-shadow-line"
        style={{ left: arm0.x - x0, top: arm0.y - y0 + t * 0.5, width: armLen, height: t * 1.8, transform: `rotate(${armAngle}deg)`, filter: "blur(3px)" }}
      />
      {pieces.map((p) => (
        <WallShadow key={p.key} g={g} p={p} x0={x0} y0={y0} far={p === front} />
      ))}
    </div>
  );
}

function WallShadow({ g, p, x0, y0, far }: { g: RoomGeometry; p: PieceDraw; x0: number; y0: number; far: boolean }) {
  const { w, h } = pieceSize(g, p.cw);
  const ph = p.cw.photo;
  const pad = ph.shadow.pad ?? 0.18;
  const hookPoint = { x: p.at.x, y: p.at.y + g.hookH, z: p.at.z };
  const s = onWall(g, hookPoint);
  // the piece's plane, turned on its hook, flattened onto the wall along the light
  // A local x offset on the turned piece lands at x cos(turn) and moves -x sin(turn) towards the viewer;
  // on the wall that depth becomes a further shift along the light. So the shadow of the piece's plane is
  // the photo mask sheared by this matrix about the hook point's shadow.
  const turn = (p.turn * Math.PI) / 180;
  const towardsViewer = -Math.sin(turn);
  const a = Math.cos(turn) + (g.light.x / -g.light.z) * towardsViewer;
  const b = (g.light.y / -g.light.z) * towardsViewer;
  const left = -ph.hook[0] * w - pad * w + HOOK_STEM_OFFSET * g.hookH;
  const top = -ph.hook[1] * h - pad * w;
  return (
    <img
      className="dr-wall-shadow"
      data-far={far || undefined}
      src={far ? ph.shadow.far : ph.shadow.near}
      alt=""
      aria-hidden="true"
      style={{
        left: s.x - x0,
        top: s.y - y0,
        width: w * (1 + 2 * pad),
        height: h + 2 * pad * w,
        transform: `matrix(${a}, ${b}, 0, 1, 0, 0) translate(${left}px, ${top}px)`,
      }}
    />
  );
}

function HoverTag({ g, p, fmt }: { g: RoomGeometry; p: PieceDraw; fmt: Fmt }) {
  // beside the piece, just under its hem, so it never covers the piece it names
  const { h } = pieceSize(g, p.cw);
  const hem = project(g, { x: p.at.x, y: p.at.y + g.hookH + h * (1 - p.cw.photo.hook[1]) * 0.98, z: p.at.z });
  return (
    <div className="dr-tag" style={{ left: hem.x + 0.012 * g.W, top: hem.y + 16 }} role="status">
      <span className="dr-tag-name">{p.garment.name}</span>
      <span className="dr-tag-price">{fmt(p.garment.price, p.garment.currency)}</span>
    </div>
  );
}

// ---------------------------------------------------------------- panels

function Price({ amount, compareAt, currency, fmt }: { amount: number; compareAt?: number; currency: string; fmt: Fmt }) {
  return (
    <p className="dr-price">
      {compareAt ? <s className="dr-price-was">{fmt(compareAt, currency)}</s> : null}
      <span>{fmt(amount, currency)}</span>
    </p>
  );
}

function Swatches({ garment, colour, setColour, labels }: { garment: Garment; colour: number; setColour: (i: number) => void; labels: DrapeLabels }) {
  if (garment.colourways.length < 1) return null;
  return (
    <div className="dr-swatches" role="radiogroup" aria-label={labels.colour}>
      {garment.colourways.map((c, i) => (
        <button
          key={c.name}
          type="button"
          role="radio"
          aria-checked={i === colour}
          className="dr-swatch"
          onClick={() => setColour(i)}
        >
          <span className="dr-swatch-dot" style={{ background: c.swatch }} />
          <span className="dr-swatch-name">{c.name}</span>
        </button>
      ))}
    </div>
  );
}

export function SizeTiles({ sizes, value, onChange, labels }: { sizes: Size[]; value: string | null; onChange: (s: string) => void; labels: DrapeLabels }) {
  const only = sizes.length === 1 ? sizes[0].label : null;
  const current = value ?? only;
  return (
    <div className="dr-sizes" role="radiogroup" aria-label={labels.size}>
      {sizes.map((s) => (
        <button
          key={s.label}
          type="button"
          role="radio"
          aria-checked={current === s.label}
          aria-disabled={s.stock === 0 || undefined}
          className="dr-size"
          data-out={s.stock === 0 || undefined}
          onClick={() => s.stock > 0 && onChange(s.label)}
        >
          <span>{s.label}</span>
          {s.stock === 0 ? <span className="dr-sr">, {labels.soldOut}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function AddToBagPill({ size, labels, state = "idle" }: { size: string | null; labels: DrapeLabels; state?: "idle" | "adding" | "added" | "failed" }) {
  const ready = !!size;
  return (
    <button type="button" className="dr-pill" data-ready={ready || undefined} data-state={state} aria-disabled={!ready || undefined}>
      <span className="dr-pill-label">{state === "added" ? labels.inYourBag : ready ? labels.addToBag : labels.chooseSize}</span>
    </button>
  );
}

function RailPanel({ garment, cw, colour, setColour, index, total, labels, fmt, heading, eyebrow, size, setSize }: {
  garment: Garment; cw: Colourway; colour: number; setColour: (i: number) => void; index: number; total: number;
  labels: DrapeLabels; fmt: Fmt; heading?: ReactNode; eyebrow?: ReactNode; size: string | null; setSize: (s: string) => void;
}) {
  return (
    <aside className="dr-panel" aria-label={garment.name}>
      {eyebrow || heading ? (
        <div className="dr-intro">
          {eyebrow ? <p className="dr-eyebrow">{eyebrow}</p> : null}
          {heading ? <h2 className="dr-heading">{heading}</h2> : null}
        </div>
      ) : null}
      <div className="dr-piece-text">
        <div className="dr-counter-row">
          <p className="dr-counter" aria-hidden="true">
            <span className="dr-num">{labels.counter(index + 1, total)}</span>
          </p>
          <div className="dr-arrows">
            <button type="button" className="dr-arrow" aria-label={labels.previous} disabled={index === 0}>
              <Chevron dir={-1} />
            </button>
            <button type="button" className="dr-arrow" aria-label={labels.next} disabled={index === total - 1}>
              <Chevron dir={1} />
            </button>
          </div>
        </div>
        <h3 className="dr-name">{garment.name}</h3>
        <Price amount={garment.price} compareAt={garment.compareAtPrice} currency={garment.currency} fmt={fmt} />
        <Swatches garment={garment} colour={colour} setColour={setColour} labels={labels} />
        {garment.description ? <p className="dr-line">{garment.description}</p> : null}
        <SizeTiles sizes={cw.sizes} value={size} onChange={setSize} labels={labels} />
        <div className="dr-actions">
          <AddToBagPill size={size} labels={labels} />
          <a className="dr-see" href={garment.href}>
            {labels.seePiece}
            <Chevron dir={1} small />
          </a>
        </div>
      </div>
      <p className="dr-demo-line">{labels.demoLine}</p>
    </aside>
  );
}

function Chevron({ dir, small }: { dir: 1 | -1; small?: boolean }) {
  const s = small ? 12 : 16;
  return (
    <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="dr-chevron">
      <path d={dir === 1 ? "M6 3.5 10.5 8 6 12.5" : "M10 3.5 5.5 8 10 12.5"} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DetailPanel({ garment, cw, colour, setColour, view, labels, fmt, accessories, size, setSize, mode }: {
  garment: Garment; cw: Colourway; colour: number; setColour: (i: number) => void; view: "worn" | "back" | "detail";
  labels: DrapeLabels; fmt: Fmt; accessories: Accessory[]; size: string | null; setSize: (s: string) => void; mode: Mode;
}) {
  const tabs = cw.gallery.map((gi) => ({ gi, label: gi.kind === "worn" ? labels.worn : gi.kind === "back" ? labels.back : labels.upClose }));
  const active = tabs.find((t) => t.gi.kind === view) ?? tabs[0];
  const wear = (garment.wearWith ?? []).map((id) => accessories.find((a) => a.id === id || a.slug === id)).filter(Boolean).slice(0, 3) as Accessory[];
  return (
    <div className="dr-detail" role="dialog" aria-modal="false" aria-label={garment.name}>
      {mode === "phone" ? <span className="dr-handle" aria-hidden="true" /> : null}
      <div className="dr-detail-top">
        <button type="button" className="dr-back">
          <Chevron dir={-1} small />
          {labels.backToRail}
        </button>
      </div>
      <div className="dr-detail-grid">
        <figure className="dr-gallery">
          <div className="dr-gallery-frame" data-kind={active?.gi.kind}>
            {active ? (
              <img src={active.gi.src} srcSet={active.gi.srcSet} sizes="(min-width: 1100px) 30vw, 90vw" width={active.gi.width} height={active.gi.height} alt={active.gi.alt} />
            ) : null}
          </div>
          <div className="dr-tabs" role="tablist" aria-label="Views">
            {tabs.map((t) => (
              <button key={t.gi.kind} type="button" role="tab" aria-selected={t === active} className="dr-tab">
                {t.label}
              </button>
            ))}
          </div>
        </figure>
        <div className="dr-detail-info">
          <h3 className="dr-name">{garment.name}</h3>
          <Price amount={garment.price} compareAt={garment.compareAtPrice} currency={garment.currency} fmt={fmt} />
          {garment.description ? <p className="dr-line">{garment.description}</p> : null}
          <Swatches garment={garment} colour={colour} setColour={setColour} labels={labels} />
          <div className="dr-size-head">
            <span className="dr-label">{labels.size}</span>
            {garment.sizeChart ? <button type="button" className="dr-link">{labels.sizeGuide}</button> : null}
          </div>
          <SizeTiles sizes={cw.sizes} value={size} onChange={setSize} labels={labels} />
          <div className="dr-actions">
            <AddToBagPill size={size} labels={labels} />
            <button type="button" className="dr-save" aria-pressed="false" aria-label={labels.save}>
              <Heart />
            </button>
          </div>
          <dl className="dr-facts">
            {garment.material ? (<><dt>{labels.material}</dt><dd>{garment.material}</dd></>) : null}
            {garment.care ? (<><dt>{labels.care}</dt><dd>{garment.care}</dd></>) : null}
          </dl>
          {wear.length ? (
            <div className="dr-wear">
              <p className="dr-label">{labels.wearItWith}</p>
              <ul>
                {wear.map((a) => (
                  <li key={a.id}>
                    <a href={a.href} className="dr-wear-item">
                      <span className="dr-wear-thumb"><img src={a.photo.src} alt="" width={a.photo.width} height={a.photo.height} /></span>
                      <span className="dr-wear-name">{a.name}</span>
                      <span className="dr-wear-price">{fmt(a.price, a.currency)}</span>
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
  accessories: Accessory[]; chosen: number | null; labels: DrapeLabels; fmt: Fmt; tray?: { src: string }; mode: Mode;
}) {
  const a = chosen != null ? accessories[chosen] : null;
  const [variant, setVariant] = useState<string | null>(null);
  return (
    <>
      <section className="dr-tray-scene" data-chosen={a ? true : undefined} aria-label={labels.accessories}>
        <div className="dr-tray-wrap">
          <div className="dr-tray" style={tray ? ({ "--dr-tray-src": `url(${tray.src})` } as CSSProperties) : undefined}>
            <div className="dr-tray-light" aria-hidden="true" />
            {accessories.map((x, i) => (
              <a
                key={x.id}
                href={x.href}
                className="dr-tray-piece"
                data-chosen={i === chosen || undefined}
                data-dim={a && i !== chosen ? true : undefined}
                style={{ left: `${x.place.x * 100}%`, top: `${x.place.y * 100}%`, "--px": `${x.place.x * 100}%`, "--py": `${x.place.y * 100}%`, "--rot": `${x.place.rotation}deg` } as CSSProperties}
                aria-label={`${x.name}, ${fmt(x.price, x.currency)}`}
              >
                <img className="dr-tray-shadow" src={x.photo.shadow} alt="" aria-hidden="true" />
                <img className="dr-tray-img" src={x.photo.src} srcSet={x.photo.srcSet} sizes="20vw" width={x.photo.width} height={x.photo.height} alt={x.photo.alt} />
              </a>
            ))}
          </div>
        </div>
      </section>
      {a ? (
        <aside className="dr-panel dr-acc-panel" role="dialog" aria-label={a.name}>
          {mode === "phone" ? <span className="dr-handle" aria-hidden="true" /> : null}
          <div className="dr-acc-top">
            <p className="dr-counter"><span className="dr-num">{labels.counter((chosen ?? 0) + 1, accessories.length)}</span></p>
            <button type="button" className="dr-back">{labels.close}<CloseIcon /></button>
          </div>
          <h3 className="dr-name">{a.name}</h3>
          <Price amount={a.price} compareAt={a.compareAtPrice} currency={a.currency} fmt={fmt} />
          {a.description ? <p className="dr-line">{a.description}</p> : null}
          <div className="dr-acc-gallery">
            {a.gallery.map((gi, i) => (
              <span key={i} className="dr-acc-thumb" data-active={i === 0 || undefined}>
                <img src={gi.src} srcSet={gi.srcSet} sizes="200px" width={gi.width} height={gi.height} alt={gi.alt} />
              </span>
            ))}
          </div>
          {a.variants ? (
            <>
              <p className="dr-label">{a.variants.label}</p>
              <SizeTiles sizes={a.variants.options} value={variant} onChange={setVariant} labels={labels} />
            </>
          ) : null}
          <div className="dr-actions">
            <AddToBagPill size={a.variants ? variant : "one"} labels={labels} />
            <button type="button" className="dr-save" aria-pressed="false" aria-label={labels.save}><Heart /></button>
          </div>
          <p className="dr-demo-line">{labels.demoLine}</p>
        </aside>
      ) : (
        <aside className="dr-panel dr-tray-intro">
          <div className="dr-intro">
            <p className="dr-eyebrow">{labels.accessories}</p>
            <h2 className="dr-heading">Finish the look.</h2>
          </div>
          <p className="dr-line">Hats, chains and small bags, laid out on the table beside the rail. Pick one up to see it close.</p>
          <p className="dr-demo-line">{labels.demoLine}</p>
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

export function SizeGuide({ garment, labels }: { garment: Garment; labels: DrapeLabels }) {
  const c = garment.sizeChart!;
  const cols = (["chest", "waist", "length", "sleeve"] as const).filter((k) => c.rows.some((r) => r[k] != null));
  const names: Record<string, string> = { chest: "Chest", waist: "Waist", length: "Length", sleeve: "Sleeve" };
  return (
    <>
      <div className="dr-sheet-head">
        <h3 className="dr-sheet-title">{labels.sizeGuide}</h3>
        <div className="dr-units" role="radiogroup" aria-label="Units">
          <button type="button" role="radio" aria-checked={c.unit === "cm"}>cm</button>
          <button type="button" role="radio" aria-checked={c.unit === "in"}>in</button>
        </div>
      </div>
      <p className="dr-line">{garment.name}. Garment measurements, laid flat and doubled.</p>
      <table className="dr-table">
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
              {cols.map((k) => <td key={k} className="dr-num">{r[k] ?? "–"}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {c.fitNote ? <p className="dr-fit">{c.fitNote}</p> : null}
    </>
  );
}

function SizeGuideSheet({ garment, labels, mode }: { garment: Garment; labels: DrapeLabels; mode: Mode }) {
  return (
    <div className="dr-overlay" data-kind="guide">
      <div className="dr-scrim" />
      <div className="dr-sheet" role="dialog" aria-modal="true" aria-label={labels.sizeGuide}>
        {mode === "phone" ? <span className="dr-handle" aria-hidden="true" /> : null}
        <button type="button" className="dr-sheet-close" aria-label={labels.close}><CloseIcon /></button>
        <SizeGuide garment={garment} labels={labels} />
      </div>
    </div>
  );
}

export function BagDrawer({ lines, labels, fmt }: { lines: BagLine[]; labels: DrapeLabels; fmt: Fmt }) {
  const subtotal = lines.reduce((n, l) => n + l.price * l.quantity, 0);
  const currency = lines[0]?.currency ?? "EUR";
  return (
    <>
      <div className="dr-sheet-head">
        <h3 className="dr-sheet-title">{labels.yourBag}</h3>
      </div>
      {lines.length === 0 ? <p className="dr-line">{labels.bagEmpty}</p> : (
        <ul className="dr-lines">
          {lines.map((l) => (
            <li key={l.key} className="dr-bag-line">
              <span className="dr-bag-thumb"><img src={l.thumb.src} alt="" width={l.thumb.width} height={l.thumb.height} /></span>
              <span className="dr-bag-text">
                <span className="dr-bag-name">{l.name}</span>
                <span className="dr-bag-meta">{[l.colour, l.size].filter(Boolean).join(" · ")}</span>
                <span className="dr-qty" role="group" aria-label={labels.quantity}>
                  <button type="button" aria-label="One less">−</button>
                  <span className="dr-num">{l.quantity}</span>
                  <button type="button" aria-label="One more">+</button>
                </span>
              </span>
              <span className="dr-bag-right">
                <span className="dr-num">{fmt(l.price * l.quantity, l.currency)}</span>
                <button type="button" className="dr-link">{labels.remove}</button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="dr-bag-foot">
        <p className="dr-subtotal"><span>{labels.subtotal}</span><span className="dr-num">{fmt(subtotal, currency)}</span></p>
        <button type="button" className="dr-pill" data-ready><span className="dr-pill-label">{labels.checkout}</span></button>
        <p className="dr-demo-line">{labels.demoLine}</p>
      </div>
    </>
  );
}

function BagSheet({ lines, labels, fmt, mode }: { lines: BagLine[]; labels: DrapeLabels; fmt: Fmt; mode: Mode }) {
  return (
    <div className="dr-overlay" data-kind="bag">
      <div className="dr-scrim" />
      <div className="dr-sheet dr-bag-sheet" role="dialog" aria-modal="true" aria-label={labels.yourBag}>
        {mode === "phone" ? <span className="dr-handle" aria-hidden="true" /> : null}
        <button type="button" className="dr-sheet-close" aria-label={labels.close}><CloseIcon /></button>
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
