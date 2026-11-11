"use client";

// A piece up close: the gallery (worn, back, up close), the zoom on the close-up, and buying.
// Every image is decoded before it is shown; views slide in the direction of travel, colours crossfade
// between opaque images, and nothing ever shows a half-loaded picture.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AddToBagPill, nudgeSizes, Price, SizeTiles, Swatches } from "./buy";
import { Chevron, Heart } from "./icons";
import { markFailed } from "./room";
import type { Accessory, Colourway, GalleryImage, Garment, HanglineLabels } from "./types";

type Fmt = (amount: number, currency: string) => string;
export type View = GalleryImage["kind"];

const ORDER: View[] = ["worn", "back", "detail", "colour"];

export function viewLabel(kind: View, labels: HanglineLabels) {
  return kind === "worn" ? labels.worn : kind === "back" ? labels.back : kind === "detail" ? labels.upClose : labels.colour;
}

function decode(src: string, srcSet?: string, sizes?: string): Promise<void> {
  if (typeof Image === "undefined") return Promise.resolve();
  const im = new Image();
  if (sizes) im.sizes = sizes;
  if (srcSet) im.srcset = srcSet;
  im.src = src;
  return im.decode().catch(() => undefined);
}

// a picture that fails is hidden over the plate tone (hangline.css), never shown as a broken icon (P7). The
// detail mounts in the browser, after hydration, so its error events always arrive (L-NK3G).
const failed = markFailed;

type Shown = { img: GalleryImage; key: string };

export function Gallery({ cw, view, setView, labels, zoom, setZoom, reduced }: {
  cw: Colourway; view: View; setView: (v: View) => void; labels: HanglineLabels; zoom: boolean; setZoom: (z: boolean) => void; reduced: boolean;
}) {
  const tabs = ORDER.map((k) => cw.gallery.find((g) => g.kind === k)).filter(Boolean) as GalleryImage[];
  const target = tabs.find((t) => t.kind === view) ?? tabs[0];
  const sizes = "(min-width: 1100px) 30vw, 92vw";
  const [shown, setShown] = useState<Shown | null>(target ? { img: target, key: target.src } : null);
  const [leaving, setLeaving] = useState<{ img: GalleryImage; key: string; dir: number } | null>(null);
  const [dir, setDir] = useState(0);
  const seq = useRef(0);
  useEffect(() => {
    if (!target || (shown && shown.key === target.src)) return;
    const my = ++seq.current;
    const from = shown ? ORDER.indexOf(shown.img.kind) : 0;
    const to = ORDER.indexOf(target.kind);
    const d = shown && shown.img.kind === target.kind ? 0 : Math.sign(to - from);
    decode(target.src, target.srcSet, sizes).then(() => {
      if (my !== seq.current) return;
      setLeaving(shown ? { ...shown, dir: d } : null);
      setDir(d);
      setShown({ img: target, key: target.src });
      window.setTimeout(() => my === seq.current && setLeaving(null), reduced ? 180 : 320);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.src]);

  // the zoom lens: on a close-up, a click zooms in and the picture follows the pointer; on touch, pinch
  const frame = useRef<HTMLDivElement>(null);
  const [origin, setOrigin] = useState("50% 50%");
  const [scale, setScale] = useState(2.4);
  const pinch = useRef<{ d0: number; s0: number; pts: Map<number, { x: number; y: number }> }>({ d0: 0, s0: 1, pts: new Map() });
  useEffect(() => {
    if (!zoom) setScale(2.4);
  }, [zoom]);
  const canZoom = shown?.img.kind === "detail";
  const follow = (x: number, y: number) => {
    const r = frame.current?.getBoundingClientRect();
    if (!r) return;
    setOrigin(`${(((x - r.left) / r.width) * 100).toFixed(1)}% ${(((y - r.top) / r.height) * 100).toFixed(1)}%`);
  };

  return (
    <figure className="hl-gallery">
      <div
        ref={frame}
        className="hl-gallery-frame"
        data-kind={shown?.img.kind}
        data-zoom={zoom || undefined}
        data-can-zoom={canZoom || undefined}
        onClick={(e) => {
          if (!canZoom || (e.nativeEvent as PointerEvent).pointerType === "touch") return;
          follow(e.clientX, e.clientY);
          setZoom(!zoom);
        }}
        onPointerMove={(e) => {
          if (zoom && e.pointerType !== "touch") follow(e.clientX, e.clientY);
          const p = pinch.current;
          if (e.pointerType === "touch" && p.pts.has(e.pointerId)) {
            p.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (p.pts.size === 2) {
              const [a, b] = [...p.pts.values()];
              const d = Math.hypot(a.x - b.x, a.y - b.y);
              const s = Math.max(1, Math.min(3, (p.s0 * d) / Math.max(1, p.d0)));
              follow((a.x + b.x) / 2, (a.y + b.y) / 2);
              setScale(s);
              setZoom(s > 1.05);
            }
          }
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== "touch" || !canZoom) return;
          const p = pinch.current;
          p.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (p.pts.size === 2) {
            const [a, b] = [...p.pts.values()];
            p.d0 = Math.hypot(a.x - b.x, a.y - b.y);
            p.s0 = zoom ? scale : 1;
          }
        }}
        onPointerUp={(e) => pinch.current.pts.delete(e.pointerId)}
        onPointerCancel={(e) => pinch.current.pts.delete(e.pointerId)}
        role="group"
        aria-label={shown ? `${shown.img.alt}${canZoom ? `. ${zoom ? "Click to zoom out" : "Click to zoom in"}` : ""}` : undefined}
      >
        {leaving ? (
          <img key={`out-${leaving.key}`} className="hl-g-img" data-out={leaving.dir > 0 ? "next" : leaving.dir < 0 ? "prev" : "fade"} src={leaving.img.src} srcSet={leaving.img.srcSet} sizes={sizes} width={leaving.img.width} height={leaving.img.height} alt="" aria-hidden="true" onError={failed} />
        ) : null}
        {shown ? (
          <img
            key={`in-${shown.key}`}
            className="hl-g-img"
            data-in={leaving ? (dir > 0 ? "next" : dir < 0 ? "prev" : "fade") : undefined}
            src={shown.img.src}
            srcSet={shown.img.srcSet}
            sizes={sizes}
            width={shown.img.width}
            height={shown.img.height}
            alt={shown.img.alt}
            onError={failed}
            style={zoom ? { transform: `scale(${scale})`, transformOrigin: origin } : undefined}
          />
        ) : null}
      </div>
      <div className="hl-tabs" role="tablist" aria-label="Views">
        {tabs.map((t, i) => (
          <button
            key={t.kind}
            type="button"
            role="tab"
            aria-selected={t.kind === target?.kind}
            tabIndex={t.kind === target?.kind ? 0 : -1}
            className="hl-tab"
            onClick={() => {
              setZoom(false);
              setView(t.kind);
            }}
            onKeyDown={(e) => {
              const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!step) return;
              e.preventDefault();
              e.stopPropagation();
              const next = tabs[(i + step + tabs.length) % tabs.length];
              setZoom(false);
              setView(next.kind);
              ((e.currentTarget.parentElement?.children[(i + step + tabs.length) % tabs.length]) as HTMLElement | undefined)?.focus();
            }}
          >
            {viewLabel(t.kind, labels)}
          </button>
        ))}
      </div>
    </figure>
  );
}

export function DetailPanel(props: {
  garment: Garment; cw: Colourway; colour: number; setColour: (i: number) => void; view: View; setView: (v: View) => void;
  labels: HanglineLabels; fmt: Fmt; accessories: Accessory[]; size: string | null; setSize: (s: string) => void;
  inBag: boolean; onAdd: () => Promise<void>; saved: boolean; onSave: () => void; onGuide: () => void; onClose: () => void;
  onWearWith: (a: Accessory) => void; zoom: boolean; setZoom: (z: boolean) => void; phase: string; phone: boolean; reduced: boolean;
  handle?: ReactNode; panelRef?: React.Ref<HTMLDivElement>; onKeyDown?: (e: React.KeyboardEvent) => void;
}) {
  const { garment, cw, labels, fmt } = props;
  const wear = (garment.wearWith ?? []).map((id) => props.accessories.find((a) => a.id === id || a.slug === id)).filter(Boolean).slice(0, 3) as Accessory[];
  const sizesRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={props.panelRef} className="hl-detail" role="dialog" aria-modal={props.phone ? "true" : "false"} aria-label={garment.name} data-phase={props.phase} onKeyDown={props.onKeyDown}>
      {props.handle}
      <div className="hl-detail-top hl-rise" style={{ "--d": 0 } as React.CSSProperties}>
        <button type="button" className="hl-back" onClick={props.onClose}>
          <Chevron dir={-1} small />
          {labels.backToRail}
        </button>
      </div>
      <div className="hl-detail-grid">
        <div className="hl-rise hl-rise-solid" style={{ "--d": 1 } as React.CSSProperties}>
          <Gallery cw={cw} view={props.view} setView={props.setView} labels={labels} zoom={props.zoom} setZoom={props.setZoom} reduced={props.reduced} />
        </div>
        <div className="hl-detail-info hl-rise" style={{ "--d": 2 } as React.CSSProperties}>
          <h3 className="hl-name" id="hl-detail-name">{garment.name}</h3>
          <Price amount={garment.price} compareAt={garment.compareAtPrice} currency={garment.currency} fmt={fmt} />
          {garment.description ? <p className="hl-line">{garment.description}</p> : null}
          <Swatches garment={garment} colour={props.colour} setColour={props.setColour} labels={labels} />
          <div className="hl-size-head">
            <span className="hl-label">{labels.size}</span>
            {garment.sizeChart ? (
              <button type="button" className="hl-link" onClick={props.onGuide}>
                {labels.sizeGuide}
              </button>
            ) : null}
          </div>
          <div ref={sizesRef}>
            <SizeTiles key={`${garment.id}-${props.colour}`} sizes={cw.sizes} value={props.size} onChange={props.setSize} labels={labels} />
          </div>
          <div className="hl-actions">
            <AddToBagPill
              key={`${garment.id}-${props.colour}`}
              size={props.size ?? (cw.sizes.length === 1 ? cw.sizes[0].label : null)}
              inBag={props.inBag}
              labels={labels}
              onAdd={props.onAdd}
              onNeedSize={() => nudgeSizes(sizesRef.current, false)}
              price={fmt(garment.price, garment.currency)}
            />
            <button type="button" className="hl-save" aria-pressed={props.saved} aria-label={props.saved ? labels.saved : labels.save} onClick={props.onSave}>
              <Heart filled={props.saved} />
            </button>
          </div>
          <dl className="hl-facts">
            {garment.material ? (
              <>
                <dt>{labels.material}</dt>
                <dd>{garment.material}</dd>
              </>
            ) : null}
            {garment.care ? (
              <>
                <dt>{labels.care}</dt>
                <dd>{garment.care}</dd>
              </>
            ) : null}
          </dl>
          {wear.length ? (
            <div className="hl-wear">
              <p className="hl-label">{labels.wearItWith}</p>
              <ul>
                {wear.map((a) => (
                  <li key={a.id}>
                    <a
                      href={a.href}
                      className="hl-wear-item"
                      onClick={(e) => {
                        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                        e.preventDefault();
                        props.onWearWith(a);
                      }}
                    >
                      <span className="hl-wear-thumb">
                        <img src={a.photo.src} alt="" width={a.photo.width} height={a.photo.height} onError={failed} />
                      </span>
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
