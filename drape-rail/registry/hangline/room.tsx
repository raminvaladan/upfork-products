"use client";

// The room: rail, arm, every piece and their shadows on the wall, rendered once. The wall's own surface
// (tone, relief, light) is one flat layer behind both stations, so the pan between rail and tray has no seam. Motion never renders React: paint() writes the
// transforms of every piece and its shadows straight to the DOM, from the rail's motion and the geometry.

import { memo, useCallback, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from "react";
import { Hook, HOOK_STEM_OFFSET } from "./hook";
import { onWall, project, QUEUE_TURN, RAIL_ANGLE, scaleAt, type RoomGeometry, type Vec3 } from "./layout";
import { wrapU, type RailMotion } from "./motion";
import { depthOf, pose } from "./rail";
import type { Colourway, Garment } from "./types";

export const RAIL_T = 0.0105; // the rail's thickness, share of the scene height
const HOVER_ROOM = 0.06; // how far the line parts behind a hovered piece, share of the scene height
const HOVER_TURN = 16; // degrees a hovered piece turns towards you
// What a piece's picture costs the first view (P8, LESSONS 75). A queued piece is turned edge on and stands back
// (about 0.7 of its size at the first place), so its picture is asked for at 0.75 of its width: at 1x that is the
// 480 px file, still sharper than the screen there. It asks for its full size once it starts towards the front,
// and keeps it. A piece beyond the far end of the line loads nothing until it is half a step from coming into
// view, where it is still nearly the wall's tone (LESSONS 75).
const QUEUE_SIZES = 0.75;
const REACH = 0.75; // past the last place drawn (visible + 0.25), in steps

type Fmt = (amount: number, currency: string) => string;

export type RoomHandle = { paint: (m: RailMotion) => void };

export type PaintedPiece = { i: number; u: number; at: Vec3; turn: number; swing: number; visible: boolean; onArm: boolean };

type Props = {
  g: RoomGeometry;
  garments: Garment[];
  colourOf: (g: Garment) => Colourway;
  colourKey: string; // changes when a colour choice changes, so the room re-renders only then
  fmt: Fmt;
  handle: Ref<RoomHandle>;
  onPiecePointer: (i: number | null) => void;
  onPieceClick: (i: number, e: React.MouseEvent) => void;
  /** right to left: the whole room is mirrored, so the rail runs to the back left */
  rtl?: boolean;
  /** the piece in front when the room first draws: the pictures it and the line need are asked for at once */
  start?: number;
  /** an endless rail: places wrap round the seam (motion.ts) */
  loop?: boolean;
  /** when the rest of an endless rail loads: "load", once the page has loaded (a laptop: about 200 KB), or "move",
   * when the rail first moves (a phone: about 790 KB at 3x, which a visitor who only looks never pays) */
  rest?: "load" | "move";
};

export function pieceSize(g: RoomGeometry, cw: Colourway) {
  const ph = cw.photo;
  const h = ph.size != null ? ph.size * g.frontHeight : (ph.height / 900) * g.frontHeight;
  return { w: (h * ph.width) / ph.height, h };
}

export const Room = memo(function Room({ g, garments, colourOf, fmt, handle, onPiecePointer, onPieceClick, rtl, start = 0, loop = false, rest = "load" }: Props) {
  const pieceEls = useRef<(HTMLAnchorElement | null)[]>([]);
  const tintEls = useRef<(HTMLSpanElement | null)[]>([]);
  const contactEls = useRef<(HTMLImageElement | null)[]>([]);
  const nearEls = useRef<(HTMLImageElement | null)[]>([]);
  const farEls = useRef<(HTMLImageElement | null)[]>([]);
  const tagEl = useRef<HTMLDivElement>(null);
  const tagName = useRef<HTMLSpanElement>(null);
  const tagPrice = useRef<HTMLSpanElement>(null);
  const shown = useRef<boolean[]>([]);
  const tagFor = useRef<number>(-1);
  // A piece, its contact shadow and its wall shadows are drawn only once its photograph is decoded: while the
  // page loaded, the small shadow masks arrived first and showed as dark smudges where the pieces would be.
  const ready = useRef<boolean[]>([]);
  const lastMotion = useRef<RailMotion | null>(null);
  const wall = wallBox(g);
  // Which pieces load their pictures, and which ask for the full size. Each only ever turns on: a file once
  // asked for is in the cache.
  // On an endless rail a piece's place is wrapped (motion.ts), and every piece comes round sooner or later. The rest
  // of the rail loads too (seam, below): a fast chain of steps found a piece entering before its picture was
  // decoded, and it appeared mid-rail. On a laptop once the page has loaded; on a phone when the rail first moves,
  // since it costs about 790 KB at 3x (polish, LESSONS 83). None of it is in the first view's pictures.
  const n = garments.length;
  const inReach = (u: number) => u >= -1 && u <= g.visible + REACH;
  const [load, setLoad] = useState<boolean[]>(() => garments.map((_, i) => inReach(loop ? wrapU(i - start, n) : i - start)));
  const [full, setFull] = useState<boolean[]>(() => garments.map((_, i) => i - start >= -1 && i - start <= 0));
  const loadNow = useRef(load);
  const fullNow = useRef(full);
  const [seam, setSeam] = useState(false);
  useEffect(() => {
    if (!loop) return;
    // review pages (motion.mjs and the other checks) load it at once, as if the shopper had already moved
    const review = (window as unknown as { __HL_REVIEW__?: boolean }).__HL_REVIEW__;
    if (rest === "move" && !review) return;
    let t = 0;
    const later = () => {
      t = window.setTimeout(() => setSeam(true), review ? 0 : 1200);
    };
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });
    return () => {
      window.removeEventListener("load", later);
      window.clearTimeout(t);
    };
  }, [loop, rest]);
  const seamRef = useRef(seam);
  seamRef.current = seam;

  const paint = useCallback(
    (m: RailMotion) => {
      lastMotion.current = m;
      // the line parts behind a hovered piece: each piece moves back by the hover of every piece ahead of it.
      // The parting closes again towards the far end, so the last piece never moves: moved back, a wide
      // piece's shadow reached the panel's words (P8, LESSONS 74).
      let ahead = 0;
      let aheadU = 0;
      const end = g.visible + 0.25;
      let tag = -1;
      let tagHover = 0;
      let upgrade = false;
      // pieces in the order they hang along the rail, front first: on an endless rail that is not index order
      const us = garments.map((_, i) => m.uOf(i));
      const order = us.map((_, i) => i).sort((a, b) => us[a] - us[b]);
      const painted: PaintedPiece[] = new Array(garments.length);
      for (const i of order) {
        const u = us[i];
        const hv = u > 0.6 ? m.hover[i] : 0;
        const from = ahead > 0 ? aheadU / ahead + 1 : u;
        const close = ahead > 0 ? Math.min(1, Math.max(0, (end - u) / Math.max(0.5, end - from))) : 0;
        const p = pose(g, u, ahead * HOVER_ROOM * g.H * close, m.aside);
        ahead += hv;
        aheadU += hv * u;
        if (hv > tagHover) {
          tagHover = hv;
          tag = i;
        }
        const turn = p.turn + HOVER_TURN * hv;
        const swing = m.swingOf(i);
        const el = pieceEls.current[i];
        const vis = p.visible && !!ready.current[i];
        if (el) {
          if (shown.current[i] !== vis) {
            el.style.visibility = vis ? "" : "hidden";
            shown.current[i] = vis;
          }
          if (vis) {
            el.style.transform = `translate3d(${p.at.x.toFixed(2)}px, ${p.at.y.toFixed(2)}px, ${p.at.z.toFixed(2)}px) rotateY(${turn.toFixed(3)}deg) rotateZ(${swing.toFixed(3)}deg)`;
            const depth = depthOf(g, u);
            // aerial perspective: up to about 10% of the wall's tone, and at the far end of the line the piece
            // takes the wall's tone completely, so it leaves the view without ever being see-through
            const tint = u <= 0.25 ? 0 : depth <= 1 ? 0.03 + 0.1 * depth : Math.min(1, 0.13 + (depth - 1) * 0.87 * 1.0001);
            const t = tintEls.current[i];
            if (t) t.style.setProperty("--hl-t", tint.toFixed(3));
            const c = contactEls.current[i];
            if (c) c.style.opacity = u > 0.7 ? "" : "0";
          }
        }
        painted[i] = { i, u, at: p.at, turn, swing, visible: vis, onArm: p.onArm };
        // the rail's first move (a phone) brings the rest of an endless rail in
        if (loop && !seamRef.current && (m.dragging || m.target !== start || Math.abs(m.pos - start) > 0.001)) {
          seamRef.current = true;
          setSeam(true);
        }
        if (!loadNow.current[i] && (inReach(u) || (loop && seamRef.current))) {
          loadNow.current = loadNow.current.slice();
          loadNow.current[i] = true;
          upgrade = true;
        }
        if (!fullNow.current[i] && u < 1) {
          fullNow.current = fullNow.current.slice();
          fullNow.current[i] = true;
          upgrade = true;
        }
        paintShadow(g, wall, garments[i], colourOf(garments[i]), p.at, turn, u, vis, nearEls.current[i], farEls.current[i]);
      }
      if (upgrade) {
        setLoad(loadNow.current);
        setFull(fullNow.current);
      }
      // the hover tag: beside the hovered piece, under its hem, clear of the front piece
      const tg = tagEl.current;
      if (tg) {
        if (tag >= 0 && tagHover > 0.02) {
          if (tagFor.current !== tag) {
            tagFor.current = tag;
            if (tagName.current) tagName.current.textContent = garments[tag].name;
            if (tagPrice.current) tagPrice.current.textContent = fmt(garments[tag].price, garments[tag].currency);
          }
          const pp = painted[tag];
          const { h } = pieceSize(g, colourOf(garments[tag]));
          const hem = project(g, { x: pp.at.x, y: pp.at.y + g.hookH + h * 0.97, z: pp.at.z });
          // the tag is outside the mirrored stage: in right to left it goes on the mirrored side
          const tx = rtl ? g.stageW - hem.x - 0.07 * g.W - tg.offsetWidth : hem.x + 0.07 * g.W;
          tg.style.transform = `translate3d(${tx.toFixed(1)}px, ${(hem.y + 18 + (1 - tagHover) * 6).toFixed(1)}px, 0)`;
          tg.style.opacity = Math.min(1, tagHover * 1.4).toFixed(3);
          tg.style.visibility = "";
        } else {
          tg.style.visibility = "hidden";
          tagFor.current = -1;
        }
      }
      if (typeof window !== "undefined" && (window as unknown as { __HL_REVIEW__?: boolean }).__HL_REVIEW__) {
        (window as unknown as { __hlPainted: PaintedPiece[]; __hlG: RoomGeometry }).__hlPainted = painted;
        (window as unknown as { __hlG: RoomGeometry }).__hlG = g;
      }
    },
    [g, garments, colourOf, fmt, wall, rtl, loop, n],
  );
  // once the page has loaded, the rest of an endless rail loads too
  useEffect(() => {
    if (seam && lastMotion.current) paintRef.current(lastMotion.current);
  }, [seam]);

  useImperativeHandle(handle, () => ({ paint }), [paint]);
  // The decode of each photograph ends long after its first render, so the callback must reach the paint of
  // the room as it is then, not as it was: a stale paint from before the phone's layout (a scene 0 px tall)
  // drew every piece at one point when the pictures arrived (LESSONS 40).
  const paintRef = useRef(paint);
  paintRef.current = paint;
  const onReady = useCallback((i: number) => {
    if (ready.current[i]) return;
    ready.current[i] = true;
    if (lastMotion.current) paintRef.current(lastMotion.current);
  }, []);

  return (
    <>
      <div className="hl-stage" data-mirror={rtl || undefined} style={{ perspective: `${g.P}px`, perspectiveOrigin: `${g.ox}px ${g.oy}px` }}>
        {/* Drawn back to front: the wall with its shadows (3D), the steel (flat, smooth edges), then the pieces (3D). */}
        <div className="hl-world">
          <div className="hl-wall" style={{ left: wall.x0, top: wall.y0, width: wall.x1 - wall.x0, height: wall.y1 - wall.y0, transform: `translateZ(${g.wallZ}px)` }}>
            <RailShadows g={g} wall={wall} />
            {garments.map((gm, i) => {
              const cw = colourOf(gm);
              return (
                <span key={gm.id} className="hl-shadow-pair" aria-hidden="true">
                  {(load[i] ?? true) ? (
                    <>
                      <img ref={(el) => { nearEls.current[i] = el; }} className="hl-wall-shadow" src={cw.photo.shadow.near} alt="" />
                      <img ref={(el) => { farEls.current[i] = el; }} className="hl-wall-shadow" data-far="" src={cw.photo.shadow.far} alt="" />
                    </>
                  ) : null}
                </span>
              );
            })}
          </div>
        </div>
        <Steel g={g} />
        <div className="hl-world">
          <ArmCap g={g} />
          {garments.map((gm, i) => (
            <Piece
              key={gm.id}
              g={g}
              garment={gm}
              cw={colourOf(gm)}
              i={i}
              elRef={(el) => { pieceEls.current[i] = el; }}
              tintRef={(el) => { tintEls.current[i] = el; }}
              contactRef={(el) => { contactEls.current[i] = el; }}
              onReady={onReady}
              load={load[i] ?? true}
              full={full[i] ?? true}
              priority={i < 5 ? "high" : "low"}
              onPointer={onPiecePointer}
              onClick={onPieceClick}
            />
          ))}
        </div>
      </div>
      <div ref={tagEl} className="hl-tag" style={{ visibility: "hidden" }} aria-hidden="true">
        <span ref={tagName} className="hl-tag-name" />
        <span ref={tagPrice} className="hl-tag-price" />
      </div>
    </>
  );
});

type WallBox = { x0: number; x1: number; y0: number; y1: number };

function wallBox(g: RoomGeometry): WallBox {
  const s = scaleAt(g, g.wallZ);
  return {
    x0: g.ox - g.ox / s - 0.1 * g.stageW,
    x1: g.ox + (g.stageW - g.ox) / s + 0.1 * g.stageW,
    y0: g.oy - g.oy / s - 0.1 * g.stageH,
    y1: g.oy + (g.stageH - g.oy) / s + 0.1 * g.stageH,
  };
}

function paintShadow(g: RoomGeometry, wall: WallBox, gm: Garment, cw: Colourway, at: Vec3, turn: number, u: number, vis: boolean,
  near: HTMLImageElement | null, far: HTMLImageElement | null) {
  if (!near || !far) return;
  if (!vis) {
    near.style.visibility = far.style.visibility = "hidden";
    return;
  }
  near.style.visibility = far.style.visibility = "";
  const { w, h } = pieceSize(g, cw);
  const ph = cw.photo;
  const pad = ph.shadow.pad ?? 0.18;
  const s = onWall(g, { x: at.x, y: at.y + g.hookH, z: at.z });
  // A local x offset on the turned piece lands at x cos(turn) and moves -x sin(turn) towards the viewer; on
  // the wall that depth becomes a further shift along the light, so the shadow is the mask sheared about
  // the hook point's own shadow.
  const r = (turn * Math.PI) / 180;
  const towards = -Math.sin(r);
  const a = Math.cos(r) + (g.light.x / -g.light.z) * towards;
  const b = (g.light.y / -g.light.z) * towards;
  const left = -ph.hook[0] * w - pad * w + HOOK_STEM_OFFSET * g.hookH;
  const top = -ph.hook[1] * h - pad * w;
  const tf = `translate(${(s.x - wall.x0).toFixed(1)}px, ${(s.y - wall.y0).toFixed(1)}px) matrix(${a.toFixed(4)}, ${b.toFixed(4)}, 0, 1, 0, 0) translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
  const width = `${(w * (1 + 2 * pad)).toFixed(1)}px`;
  const height = `${(h + 2 * pad * w).toFixed(1)}px`;
  // far from the wall the shadow is the softer, wider mask; the two cross over with the distance
  const farShare = Math.max(0, Math.min(1, 1 - Math.max(0, u) / 0.6));
  // a piece leaving through the frame's left edge takes its shadow with it: without this its wide soft
  // shadow stayed on the wall as a grey patch after the piece had gone (LESSONS 30)
  const leaving = u < -0.25 ? Math.max(0, 1 - (-u - 0.25) / 0.2) : 1;
  for (const [el, k] of [[near, (1 - farShare) * leaving], [far, farShare * leaving]] as const) {
    el.style.transform = tf;
    el.style.width = width;
    el.style.height = height;
    el.style.setProperty("--hl-k", k.toFixed(3));
  }
  void gm;
}

function Piece({ g, garment, cw, i, elRef, tintRef, contactRef, onReady, load, full, priority, onPointer, onClick }: {
  g: RoomGeometry; garment: Garment; cw: Colourway; i: number;
  elRef: (el: HTMLAnchorElement | null) => void; tintRef: (el: HTMLSpanElement | null) => void; contactRef: (el: HTMLImageElement | null) => void;
  onReady: (i: number) => void; load: boolean; full: boolean; priority: "high" | "low";
  onPointer: (i: number | null) => void; onClick: (i: number, e: React.MouseEvent) => void;
}) {
  const { w, h } = pieceSize(g, cw);
  const ph = cw.photo;
  const left = HOOK_STEM_OFFSET * g.hookH - ph.hook[0] * w;
  const top = g.hookH - ph.hook[1] * h;
  const pad = ph.shadow.pad ?? 0.18;
  // the tint is masked by the very file the picture chose from its srcset, so no second, larger copy loads.
  // When the piece later takes its full size, the mask keeps the smaller file: the same shape, already loaded.
  const tintEl = useRef<HTMLSpanElement | null>(null);
  const setMask = useCallback((url: string) => {
    const t = tintEl.current;
    if (!t) return;
    const v = `url("${url}")`;
    t.style.setProperty("-webkit-mask-image", v);
    t.style.setProperty("mask-image", v);
  }, []);
  return (
    <a
      ref={elRef}
      href={garment.href}
      className="hl-piece"
      data-i={i}
      tabIndex={-1}
      aria-label={garment.name}
      draggable={false}
      onClick={(e) => onClick(i, e)}
      style={{ visibility: "hidden" }}
    >
      {load ? (
        <img
          ref={contactRef}
          className="hl-contact"
          src={ph.shadow.near}
          alt=""
          aria-hidden="true"
          draggable={false}
          style={{ left: left - pad * w, top: top - pad * w, width: w * (1 + 2 * pad), height: h + 2 * pad * w, transform: `translate3d(${0.05 * w}px, ${0.015 * h}px, ${-0.07 * w}px)` }}
        />
      ) : null}
      <span className="hl-photo" data-hit={ph.outline ? "" : undefined} style={{ left, top, width: w, height: h }} onPointerEnter={() => onPointer(i)} onPointerLeave={() => onPointer(null)}>
        {load ? <PhotoLayers ph={ph} w={full ? w : w * QUEUE_SIZES} onReady={() => onReady(i)} onSrc={setMask} priority={priority} /> : null}
        <span
          ref={(el) => {
            tintEl.current = el;
            tintRef(el);
          }}
          className="hl-tint"
          aria-hidden="true"
        />
        {ph.outline ? <span className="hl-hit" aria-hidden="true" style={{ clipPath: `polygon(${ph.outline})` }} /> : null}
      </span>
      <Hook height={g.hookH} id={`h-${garment.id}`} />
    </a>
  );
}

/** Whether a picture is ready to show: true once decoded. decode() can also reject for a picture that did load
 * (a window of 0 x 0, L-G4HZ), so a rejection is checked against the picture itself, and one still loading is
 * waited for. False only when it really failed. */
export function settle(img: HTMLImageElement): Promise<boolean> {
  return img.decode().then(
    () => true,
    () =>
      img.complete
        ? img.naturalWidth > 0
        : new Promise<boolean>((resolve) => {
            img.addEventListener("load", () => resolve(img.naturalWidth > 0), { once: true });
            img.addEventListener("error", () => resolve(false), { once: true });
          }),
  );
}

/** onError for a picture rendered in the browser: hidden by hangline.css, so the plate tone shows (P7). */
export const markFailed = (e: { currentTarget: HTMLImageElement }) => e.currentTarget.setAttribute("data-failed", "");

/** A colour change is a crossfade between two opaque, aligned pictures: the new one is decoded first, then
 * fades in on top of the old one, which stays fully opaque underneath until it is covered. */
function PhotoLayers({ ph, w, onReady, onSrc, priority }: { ph: Colourway["photo"]; w: number; onReady: () => void; onSrc: (url: string) => void; priority: "high" | "low" }) {
  const first = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = first.current;
    if (!el) return;
    let live = true;
    // decode() rather than the load event: a picture already in the cache before hydration never fires onLoad
    // (L-NK3G), and a decoded picture never shows half drawn (L-G4HZ). A picture that fails keeps its piece out
    // of sight: never a broken-image icon hanging on the rail (P7, LESSONS 67).
    settle(el).then((ok) => {
      if (!live || !ok) return;
      onSrc(el.currentSrc || el.src);
      onReady();
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [layers, setLayers] = useState<{ src: string; srcSet?: string; alt: string; fade?: boolean }[]>([{ src: ph.src, srcSet: ph.srcSet, alt: ph.alt }]);
  const sizes = `${Math.round(w)}px`;
  useEffect(() => {
    if (layers[layers.length - 1].src === ph.src) return;
    let live = true;
    const im = new Image();
    im.sizes = sizes;
    if (ph.srcSet) im.srcset = ph.srcSet;
    im.src = ph.src;
    let t = 0;
    // a colour whose picture fails is not swapped in: the piece keeps the one it shows
    settle(im).then((ok) => {
      if (!live || !ok) return;
      onSrc(im.currentSrc || ph.src);
      setLayers((l) => [l[l.length - 1], { src: ph.src, srcSet: ph.srcSet, alt: ph.alt, fade: true }]);
      t = window.setTimeout(() => live && setLayers((l) => l.slice(-1)), 320);
    });
    return () => {
      live = false;
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ph.src]);
  return (
    <>
      {layers.map((l, k) => (
        <img
          key={l.src}
          ref={k === 0 ? first : undefined}
          className="hl-photo-img"
          fetchPriority={priority}
          data-fade={l.fade || undefined}
          src={l.src}
          srcSet={l.srcSet}
          sizes={sizes}
          width={ph.width}
          height={ph.height}
          alt={k === layers.length - 1 ? l.alt : ""}
          aria-hidden={k === layers.length - 1 ? undefined : true}
          draggable={false}
          decoding="async"
        />
      ))}
    </>
  );
}

/** The steel, drawn flat. Chrome draws the edges of a 3D-turned box without smoothing them, in one world or in its
 * own, with or without a clear margin, so the turned bars showed stair steps at device pixel ratios 1 to 1.5
 * (polish, LESSONS 76). Each bar is drawn instead as a round tube, projected: its two edges are straight lines that
 * meet at the bar's vanishing point, so a band of the tube's shading is a wedge through that point. The bands are
 * stacked from the shaded side to the lit side, each spilling past the tube, and one smooth clip cuts the tube's
 * outline. The steel is a flat layer between the wall and the pieces: every hook is drawn in front of it, and a
 * hook's tip ends where it would pass behind the bar (hook.tsx). */
const STEEL_BANDS: [number, string][] = [
  // [far edge of the band across the tube, 0 = lit edge, 1 = shaded edge; its colour]
  [1.5, "var(--hl-steel-dark)"],
  [0.9, "color-mix(in srgb, var(--hl-steel-mid) 22%, var(--hl-steel-dark))"],
  [0.78, "color-mix(in srgb, var(--hl-steel-mid) 48%, var(--hl-steel-dark))"],
  [0.66, "color-mix(in srgb, var(--hl-steel-mid) 74%, var(--hl-steel-dark))"],
  [0.54, "var(--hl-steel-mid)"],
  [0.42, "color-mix(in srgb, var(--hl-steel-light) 40%, var(--hl-steel-mid))"],
  [0.31, "color-mix(in srgb, var(--hl-steel-light) 72%, var(--hl-steel-mid))"],
  [0.2, "var(--hl-steel-light)"],
  [0.09, "color-mix(in srgb, var(--hl-steel-light) 45%, var(--hl-steel-mid))"],
];

type Pt = { x: number; y: number };

function Tube({ g, a, b, r, className }: { g: RoomGeometry; a: Vec3; b: Vec3; r: number; className: string }) {
  const pa = project(g, a);
  const pb = project(g, b);
  const len = Math.hypot(pb.x - pa.x, pb.y - pa.y) || 1;
  // across the tube in the picture, towards the light (it comes from the upper left)
  let n = { x: -(pb.y - pa.y) / len, y: (pb.x - pa.x) / len };
  if (n.x + n.y > 0) n = { x: -n.x, y: -n.y };
  const at = (p: { x: number; y: number; s: number }, f: number): Pt => ({ x: p.x + n.x * r * p.s * (1 - 2 * f), y: p.y + n.y * r * p.s * (1 - 2 * f) });
  const outline = [at(pa, 0), at(pb, 0), at(pb, 1), at(pa, 1)];
  const xs = outline.map((p) => p.x);
  const ys = outline.map((p) => p.y);
  const pad = 2 + r * Math.max(pa.s, pb.s);
  const x0 = Math.floor(Math.min(...xs) - pad);
  const y0 = Math.floor(Math.min(...ys) - pad);
  const w = Math.ceil(Math.max(...xs) + pad) - x0;
  const h = Math.ceil(Math.max(...ys) + pad) - y0;
  const pt = (p: Pt) => `${(p.x - x0).toFixed(2)} ${(p.y - y0).toFixed(2)}`;
  const clip = `polygon(${outline.map((p) => `${(p.x - x0).toFixed(2)}px ${(p.y - y0).toFixed(2)}px`).join(", ")})`;
  return (
    <div className={`hl-steel ${className}`} style={{ left: x0, top: y0, width: w, height: h, clipPath: clip }} aria-hidden="true">
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} focusable="false">
        {STEEL_BANDS.map(([f, fill]) => (
          <polygon key={f} points={[at(pa, -0.5), at(pb, -0.5), at(pb, f), at(pa, f)].map(pt).join(" ")} style={{ fill }} />
        ))}
      </svg>
    </div>
  );
}

function Steel({ g }: { g: RoomGeometry }) {
  const t = RAIL_T * g.H;
  const r = t / 2;
  const y = g.railY + r;
  const capOut = 0.012 * g.H;
  const d = { x: g.railEnd.x - g.railStart.x, z: g.railEnd.z - g.railStart.z };
  const dl = Math.hypot(d.x, d.z);
  // the rail runs a radius past its bracket, so its end covers the bracket's joint
  const past = { x: g.railEnd.x + (d.x / dl) * r, y, z: g.railEnd.z + (d.z / dl) * r };
  return (
    <>
      <Tube g={g} className="hl-stub" r={r} a={{ x: g.railEnd.x, y, z: g.railEnd.z }} b={{ x: g.railEnd.x, y, z: g.wallZ }} />
      <Tube g={g} className="hl-rail" r={r} a={{ x: g.railStart.x, y, z: g.railStart.z }} b={past} />
      <Tube g={g} className="hl-arm" r={r} a={{ x: g.front.x, y, z: g.front.z + capOut }} b={{ x: g.armRoot.x, y, z: g.armRoot.z }} />
    </>
  );
}

/** The arm's end faces the viewer, so its cap is never turned: it stays with the pieces, in front of the front
 * piece's hook, which curls round it. */
function ArmCap({ g }: { g: RoomGeometry }) {
  const t = RAIL_T * g.H;
  const capOut = 0.012 * g.H;
  return <div className="hl-arm-cap" style={{ width: t * 1.05, height: t * 1.05, transform: `translate3d(${g.front.x - t * 0.525}px, ${g.railY - t * 0.025}px, ${g.front.z + capOut}px)` }} />;
}

/** Where the evening lamp's pool sits, in the scene's own pixels: on the wall behind the front piece. */
export function lampAt(g: RoomGeometry) {
  return project(g, onWall(g, { x: g.front.x, y: g.front.y + 0.3 * g.H, z: g.front.z }));
}

function RailShadows({ g, wall }: { g: RoomGeometry; wall: WallBox }) {
  const t = RAIL_T * g.H;
  const r0 = onWall(g, g.railStart);
  const r1 = onWall(g, g.railEnd);
  const a0 = onWall(g, g.armRoot);
  const a1 = onWall(g, g.front);
  const line = (p: Vec3, q: Vec3, k: number, blur?: number) => (
    <div
      className="hl-shadow-line"
      style={{ left: p.x - wall.x0, top: p.y - wall.y0 + t * 0.5, width: Math.hypot(q.x - p.x, q.y - p.y), height: t * k, transform: `rotate(${(Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI}deg)`, ...(blur ? { filter: `blur(${blur}px)` } : {}) }}
    />
  );
  return (
    <>
      {line(r0, r1, 1.6)}
      {line(a0, a1, 1.8, 3)}
    </>
  );
}

export { QUEUE_TURN };
