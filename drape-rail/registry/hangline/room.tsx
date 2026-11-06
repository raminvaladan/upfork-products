"use client";

// The room: wall, rail, arm and every piece, rendered once. Motion never renders React: paint() writes the
// transforms of every piece and its shadows straight to the DOM, from the rail's motion and the geometry.

import { memo, useCallback, useEffect, useImperativeHandle, useRef, type CSSProperties, type Ref } from "react";
import { Hook, HOOK_STEM_OFFSET } from "./hook";
import { onWall, project, QUEUE_TURN, RAIL_ANGLE, scaleAt, type RoomGeometry, type Vec3 } from "./layout";
import type { RailMotion } from "./motion";
import { depthOf, pose } from "./rail";
import type { Colourway, Garment } from "./types";

export const RAIL_T = 0.0105; // the rail's thickness, share of the scene height
const HOVER_ROOM = 0.06; // how far the line parts behind a hovered piece, share of the scene height
const HOVER_TURN = 16; // degrees a hovered piece turns towards you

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
};

export function pieceSize(g: RoomGeometry, cw: Colourway) {
  const ph = cw.photo;
  const h = ph.size != null ? ph.size * g.frontHeight : (ph.height / 900) * g.frontHeight;
  return { w: (h * ph.width) / ph.height, h };
}

export const Room = memo(function Room({ g, garments, colourOf, fmt, handle, onPiecePointer, onPieceClick }: Props) {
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
  const wall = wallBox(g);

  const paint = useCallback(
    (m: RailMotion) => {
      const painted: PaintedPiece[] = [];
      // the line parts behind a hovered piece: each piece moves back by the hover of every piece ahead of it
      let ahead = 0;
      let tag = -1;
      let tagHover = 0;
      for (let i = 0; i < garments.length; i++) {
        const u = i - m.pos;
        const hv = u > 0.6 ? m.hover[i] : 0;
        const p = pose(g, u, ahead * HOVER_ROOM * g.H);
        ahead += hv;
        if (hv > tagHover) {
          tagHover = hv;
          tag = i;
        }
        const turn = p.turn + HOVER_TURN * hv;
        const swing = m.swingOf(i);
        const el = pieceEls.current[i];
        const vis = p.visible;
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
        painted.push({ i, u, at: p.at, turn, swing, visible: vis, onArm: p.onArm });
        paintShadow(g, wall, garments[i], colourOf(garments[i]), p.at, turn, u, vis, nearEls.current[i], farEls.current[i]);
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
          tg.style.transform = `translate3d(${(hem.x + 0.07 * g.W).toFixed(1)}px, ${(hem.y + 18 + (1 - tagHover) * 6).toFixed(1)}px, 0)`;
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
    [g, garments, colourOf, fmt, wall],
  );

  useImperativeHandle(handle, () => ({ paint }), [paint]);

  return (
    <>
      <div className="hl-stage" style={{ perspective: `${g.P}px`, perspectiveOrigin: `${g.ox}px ${g.oy}px` }}>
        <div className="hl-world">
          <div className="hl-wall" style={{ left: wall.x0, top: wall.y0, width: wall.x1 - wall.x0, height: wall.y1 - wall.y0, transform: `translateZ(${g.wallZ}px)` }}>
            <div className="hl-wall-relief" />
            <div className="hl-wall-light" style={{ "--lx": `${((g.W * 0.05 - wall.x0) / (wall.x1 - wall.x0)) * 100}%`, "--ly": `${((-g.H * 0.2 - wall.y0) / (wall.y1 - wall.y0)) * 100}%` } as CSSProperties} />
            <WallLamp g={g} wall={wall} />
            <RailShadows g={g} wall={wall} />
            {garments.map((gm, i) => {
              const cw = colourOf(gm);
              return (
                <span key={gm.id} className="hl-shadow-pair" aria-hidden="true">
                  <img ref={(el) => { nearEls.current[i] = el; }} className="hl-wall-shadow" src={cw.photo.shadow.near} alt="" />
                  <img ref={(el) => { farEls.current[i] = el; }} className="hl-wall-shadow" data-far="" src={cw.photo.shadow.far} alt="" />
                </span>
              );
            })}
          </div>
          <RailBars g={g} />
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

function Piece({ g, garment, cw, i, elRef, tintRef, contactRef, onPointer, onClick }: {
  g: RoomGeometry; garment: Garment; cw: Colourway; i: number;
  elRef: (el: HTMLAnchorElement | null) => void; tintRef: (el: HTMLSpanElement | null) => void; contactRef: (el: HTMLImageElement | null) => void;
  onPointer: (i: number | null) => void; onClick: (i: number, e: React.MouseEvent) => void;
}) {
  const { w, h } = pieceSize(g, cw);
  const ph = cw.photo;
  const left = HOOK_STEM_OFFSET * g.hookH - ph.hook[0] * w;
  const top = g.hookH - ph.hook[1] * h;
  const pad = ph.shadow.pad ?? 0.18;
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
      <img
        ref={contactRef}
        className="hl-contact"
        src={ph.shadow.near}
        alt=""
        aria-hidden="true"
        draggable={false}
        style={{ left: left - pad * w, top: top - pad * w, width: w * (1 + 2 * pad), height: h + 2 * pad * w, transform: `translate3d(${0.05 * w}px, ${0.015 * h}px, ${-0.07 * w}px)` }}
      />
      <span className="hl-photo" style={{ left, top, width: w, height: h }} onPointerEnter={() => onPointer(i)} onPointerLeave={() => onPointer(null)}>
        <img src={ph.src} srcSet={ph.srcSet} sizes={`${Math.round(w)}px`} width={ph.width} height={ph.height} alt={ph.alt} draggable={false} decoding="async" />
        <span ref={tintRef} className="hl-tint" aria-hidden="true" style={{ WebkitMaskImage: `url(${ph.src})`, maskImage: `url(${ph.src})` } as CSSProperties} />
      </span>
      <Hook height={g.hookH} id={`h-${garment.id}`} />
    </a>
  );
}

function RailBars({ g }: { g: RoomGeometry }) {
  const t = RAIL_T * g.H;
  const dx = g.railEnd.x - g.railStart.x;
  const dz = g.railEnd.z - g.railStart.z;
  const len = Math.hypot(dx, dz);
  const armLen = g.front.z - g.armRoot.z;
  const capOut = 0.012 * g.H;
  return (
    <>
      <div className="hl-bar-under" style={{ width: len, height: t, transform: `translate3d(${g.railStart.x}px, ${g.railY + t}px, ${g.railStart.z}px) rotateY(${RAIL_ANGLE}deg) rotateX(-90deg)` }} />
      <div className="hl-bar-steel hl-rail" style={{ width: len, height: t, transform: `translate3d(${g.railStart.x}px, ${g.railY}px, ${g.railStart.z}px) rotateY(${RAIL_ANGLE}deg)` }} />
      <div className="hl-bar-steel hl-arm" style={{ width: armLen + capOut, height: t, transform: `translate3d(${g.front.x}px, ${g.railY}px, ${g.front.z + capOut}px) rotateY(90deg)` }} />
      <div className="hl-bar-under hl-arm-under" style={{ width: t, height: armLen + capOut, transform: `translate3d(${g.front.x - t / 2}px, ${g.railY + t}px, ${g.front.z + capOut}px) rotateX(-90deg)` }} />
      <div className="hl-arm-cap" style={{ width: t * 1.05, height: t * 1.05, transform: `translate3d(${g.front.x - t * 0.525}px, ${g.railY - t * 0.025}px, ${g.front.z + capOut}px)` }} />
      <div className="hl-bar-steel hl-stub" style={{ width: g.railEnd.z - g.wallZ, height: t, transform: `translate3d(${g.railEnd.x}px, ${g.railY}px, ${g.railEnd.z}px) rotateY(90deg)` }} />
    </>
  );
}

function WallLamp({ g, wall }: { g: RoomGeometry; wall: WallBox }) {
  const lamp = onWall(g, { x: g.front.x, y: g.front.y + 0.3 * g.H, z: g.front.z });
  return <div className="hl-wall-lamp" style={{ "--lx": `${((lamp.x - wall.x0) / (wall.x1 - wall.x0)) * 100}%`, "--ly": `${((lamp.y - wall.y0) / (wall.y1 - wall.y0)) * 100}%` } as CSSProperties} />;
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
